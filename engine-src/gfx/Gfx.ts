import * as THREE from 'three';
import { COLOR, FULLSCREEN_VS, HASH, HEADER_FS } from './glsl';

export interface RTMeta {
  scale: number;
  fixed: boolean;
  owner: object | null;
  parked: boolean;
}
export type RT = THREE.WebGLRenderTarget & { meta: RTMeta };

export interface TargetOptions {
  /** size relative to the internal render resolution */
  scale?: number;
  /** fixed pixel size (ignores scale and resizes) */
  w?: number;
  h?: number;
  depth?: boolean;
  samples?: number;
  type?: THREE.TextureDataType;
  filter?: THREE.MagnificationTextureFilter;
  mips?: boolean;
  /** attach a sampleable depth texture (for depth-aware compositing, motion blur, fog) */
  depthTexture?: boolean;
}

export interface Pass {
  uniforms: Record<string, THREE.IUniform>;
  material: THREE.RawShaderMaterial;
  render(target: RT | null, clear?: boolean): void;
  dispose(): void;
}

type UniformInit = Record<string, unknown>;

/**
 * GFX layer: a thin, explicit wrapper around WebGLRenderer.
 *  - render target registry with ownership, parking and scale-relative resizing
 *  - fullscreen-triangle shader passes (RawShaderMaterial + GLSL3)
 *  - present pass (dither, fade to black) into the canvas
 */
export class Gfx {
  readonly renderer: THREE.WebGLRenderer;
  readonly gl: WebGL2RenderingContext;
  /** internal render resolution (after adaptive quality scale) */
  W = 2;
  H = 2;
  /** canvas drawing buffer resolution */
  canvasW = 2;
  canvasH = 2;
  aspect = 1;
  /** current owner: targets created while set belong to it */
  owner: object | null = null;
  private targets = new Set<RT>();
  private tri: THREE.BufferGeometry;
  private cam = new THREE.Camera();
  private copyPass: Pass;
  private presentPass: Pass;

  constructor(canvas: HTMLCanvasElement, { preserve = false } = {}) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      stencil: false,
      depth: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: preserve,
    });
    const r = this.renderer;
    r.autoClear = false;
    r.toneMapping = THREE.NoToneMapping;
    r.setPixelRatio(1);
    r.debug.checkShaderErrors = true;
    this.gl = r.getContext() as WebGL2RenderingContext;
    if (!(this.gl instanceof WebGL2RenderingContext)) throw new Error('WebGL2 is required');
    this.gl.getExtension('EXT_color_buffer_float');
    this.gl.getExtension('OES_texture_float_linear');

    this.tri = new THREE.BufferGeometry();
    this.tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

    this.copyPass = this.pass('uniform sampler2D tSrc; void main(){ fragColor = texture(tSrc, vUv); }', { tSrc: null });
    this.presentPass = this.pass(
      HASH + COLOR + /* glsl */ `
      uniform sampler2D tSrc; uniform float uBlack, uDither;
      void main(){
        vec3 c = texture(tSrc, vUv).rgb * (1.0 - uBlack);
        // triangular-PDF dither, +-1 LSB, keeps pure white and pure black exact
        float n = ign(gl_FragCoord.xy + fract(uTime * 7.31) * 113.0) + ign(gl_FragCoord.yx * 1.37 + fract(uTime * 3.17) * 71.0) - 1.0;
        vec3 d = c + n * uDither / 255.0;
        bool keep = all(greaterThan(c, vec3(0.9995))) || all(lessThan(c, vec3(0.0005)));
        fragColor = vec4(clamp(keep ? c : d, 0.0, 1.0), 1.0);
      }`,
      { tSrc: null, uBlack: 0, uDither: 1 },
    );
  }

  target(o: TargetOptions = {}): RT {
    const scale = o.scale ?? 1;
    const fixed = !!(o.w && o.h);
    const w = fixed ? o.w! : Math.max(1, Math.round(this.W * scale));
    const h = fixed ? o.h! : Math.max(1, Math.round(this.H * scale));
    const filter = o.filter ?? THREE.LinearFilter;
    const rt = new THREE.WebGLRenderTarget(w, h, {
      type: o.type ?? THREE.HalfFloatType,
      depthBuffer: !!o.depth || !!o.depthTexture,
      stencilBuffer: false,
      samples: o.samples ?? 0,
      magFilter: filter,
      minFilter: o.mips ? THREE.LinearMipmapLinearFilter : filter,
      generateMipmaps: !!o.mips,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
    }) as RT;
    if (o.depthTexture) {
      rt.depthTexture = new THREE.DepthTexture(w, h);
      rt.depthTexture.type = THREE.UnsignedIntType;
    }
    rt.meta = { scale, fixed, owner: this.owner, parked: false };
    this.targets.add(rt);
    return rt;
  }

  free(rt: RT) {
    this.targets.delete(rt);
    rt.dispose();
  }

  /** Shrink (or restore) every resizable target owned by `owner`. */
  park(owner: object, parked: boolean) {
    for (const rt of this.targets) {
      if (rt.meta.owner !== owner || rt.meta.fixed || rt.meta.parked === parked) continue;
      rt.meta.parked = parked;
      if (parked) rt.setSize(2, 2);
      else rt.setSize(Math.max(1, Math.round(this.W * rt.meta.scale)), Math.max(1, Math.round(this.H * rt.meta.scale)));
    }
  }

  parkedCount() {
    let n = 0;
    for (const rt of this.targets) if (rt.meta.parked) n++;
    return { parked: n, total: this.targets.size };
  }

  resize(internalW: number, internalH: number, canvasW: number, canvasH: number) {
    this.W = Math.max(2, internalW);
    this.H = Math.max(2, internalH);
    this.canvasW = canvasW;
    this.canvasH = canvasH;
    this.aspect = canvasW / canvasH;
    this.renderer.setSize(canvasW, canvasH, false);
    for (const rt of this.targets) {
      if (rt.meta.fixed || rt.meta.parked) continue;
      rt.setSize(Math.max(1, Math.round(this.W * rt.meta.scale)), Math.max(1, Math.round(this.H * rt.meta.scale)));
    }
  }

  /** Fullscreen shader pass. `frag` is the body after the shared header. */
  pass(
    frag: string,
    init: UniformInit = {},
    { blending = THREE.NoBlending as THREE.Blending, defines = {} as Record<string, string | number>, premultiplied = false } = {},
  ): Pass {
    const uniforms: Record<string, THREE.IUniform> = { uRes: { value: new THREE.Vector2() }, uTime: { value: 0 } };
    for (const k in init) {
      const v = init[k] as { value?: unknown } | null;
      uniforms[k] = v && typeof v === 'object' && 'value' in v ? (v as THREE.IUniform) : { value: v };
    }
    const material = new THREE.RawShaderMaterial({
      vertexShader: FULLSCREEN_VS,
      fragmentShader: HEADER_FS + frag,
      uniforms,
      defines,
      glslVersion: THREE.GLSL3,
      depthTest: false,
      depthWrite: false,
      blending,
      transparent: blending !== THREE.NoBlending,
      premultipliedAlpha: premultiplied,
    });
    if (premultiplied) {
      material.blending = THREE.CustomBlending;
      material.blendSrc = THREE.OneFactor;
      material.blendDst = THREE.OneMinusSrcAlphaFactor;
    }
    const mesh = new THREE.Mesh(this.tri, material);
    mesh.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(mesh);
    scene.matrixWorldAutoUpdate = false;
    return {
      uniforms,
      material,
      render: (target, clear = false) => {
        (uniforms.uRes.value as THREE.Vector2).set(target ? target.width : this.canvasW, target ? target.height : this.canvasH);
        this.renderer.setRenderTarget(target);
        if (clear) {
          this.renderer.setClearColor(0x000000, 0);
          this.renderer.clear(true, true, false);
        }
        this.renderer.render(scene, this.cam);
      },
      dispose: () => material.dispose(),
    };
  }

  draw(scene: THREE.Object3D, camera: THREE.Camera, target: RT | null, { clear = true, color = 0x000000, alpha = 1, depthOnly = false } = {}) {
    this.renderer.setRenderTarget(target);
    if (clear) {
      this.renderer.setClearColor(color, alpha);
      this.renderer.clear(!depthOnly, true, false);
    }
    this.renderer.render(scene, camera);
  }

  copy(src: RT | THREE.Texture, dst: RT | null) {
    this.copyPass.uniforms.tSrc.value = (src as RT).texture ?? src;
    this.copyPass.render(dst);
  }

  present(src: RT, { time = 0, black = 0, dither = 1 } = {}) {
    const u = this.presentPass.uniforms;
    u.tSrc.value = src.texture;
    u.uTime.value = time;
    u.uBlack.value = black;
    u.uDither.value = dither;
    this.presentPass.render(null);
  }

  /** read back the canvas (requires preserveDrawingBuffer) — used by tests */
  readCanvas(): Uint8Array {
    const gl = this.gl;
    this.renderer.setRenderTarget(null);
    const px = new Uint8Array(this.canvasW * this.canvasH * 4);
    gl.readPixels(0, 0, this.canvasW, this.canvasH, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return px;
  }
}
