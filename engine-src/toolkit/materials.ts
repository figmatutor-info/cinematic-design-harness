import * as THREE from 'three';
import { LIGHTING, FOG } from './shading';
import { DEFORMERS, deformChunk } from './deform';
import { NOISE, COLOR, AA } from '../gfx/glsl';

export interface LightParams {
  dir: THREE.Vector3;
  color: THREE.Color;
  sky: THREE.Color;
  ground: THREE.Color;
  rim: number;
  spec: number;
  gloss: number;
  wrap: number;
}

export interface FogParams {
  color: THREE.Color;
  density: number;
  /** > 0 enables height falloff (per metre) */
  height: number;
  sunColor: THREE.Color;
}

export interface LitOptions {
  color?: THREE.ColorRepresentation;
  /** sRGB texture (decoded in the shader) multiplied into albedo; uses `uv` */
  map?: THREE.Texture | null;
  emissive?: THREE.ColorRepresentation;
  /** per-instance attributes iPos (xyz, scale), iRot (quaternion), iColor (rgb, mix), iData (user) */
  instanced?: boolean;
  /** GLSL body operating on `vec3 p` (local space); may use uTime, iData, and DEFORMERS */
  deform?: string;
  /** GLSL run after instancing, operating on `vec3 wp` (world position) — e.g. GPU animation */
  worldVertex?: string;
  /** GLSL fragment snippet: may modify `albedo`, `n`, `emissive`, `alpha` before lighting */
  surface?: string;
  /** GLSL functions inserted before the fragment main() (e.g. REFLECT_GLSL) */
  prelude?: string;
  /** GLSL fragment snippet: may modify the final linear `col` */
  post?: string;
  uniforms?: Record<string, THREE.IUniform>;
  light?: Partial<LightParams>;
  fog?: Partial<FogParams> | false;
  transparent?: boolean;
  side?: THREE.Side;
  depthWrite?: boolean;
  /** additive emissive-only material (glows, lines) */
  unlit?: boolean;
  /** V2: blending. Omit for V1 behaviour (transparent = premultiplied over, unlit + transparent = additive) */
  blend?: 'normal' | 'add' | 'premultiplied' | 'multiply' | 'opaque';
  /** V2: extra varyings, written in deform/worldVertex, read in surface/post: { vSeed: 'float' } */
  varyings?: Record<string, 'float' | 'vec2' | 'vec3' | 'vec4'>;
  /** V2: extra per-instance attributes (instanced only), readable in deform/worldVertex: { iExtra: 4 } */
  instanceAttributes?: Record<string, 1 | 2 | 3 | 4>;
  /** V2: per-instance non-uniform scale attribute iScale (vec3), multiplied with iPos.w */
  instanceScale3?: boolean;
  /** V2: extra #defines */
  defines?: Record<string, string>;
}

/** V2: procedural environment radiance from the scene light (sky, ground, key softbox), for reflections */
export const ENV_GLSL = /* glsl */ `
vec3 envRadiance(vec3 r, float rough){
  r = normalize(r); float up = r.y;
  vec3 hor = mix(uLGround, uLSky, 0.55) * 1.1;
  vec3 c = up < 0.0 ? mix(hor, uLGround * 0.8, smoothstep(0.0, 0.6, -up)) : mix(hor, uLSky * 1.05, smoothstep(0.0, 0.7, up));
  float spread = mix(96.0, 3.0, clamp(rough, 0.0, 1.0));
  float box = min(pow(max(dot(r, normalize(uLDir)), 0.0), spread) * (spread + 2.0) / 24.0, 2.5);
  c += uLColor * box * mix(1.0, 0.3, rough);
  return mix(c, (uLSky + uLGround) * 0.5, rough * rough * 0.6);
}
`;

export const defaultLight = (): LightParams => ({
  dir: new THREE.Vector3(0.45, 0.7, 0.55).normalize(),
  color: new THREE.Color(2.2, 2.0, 1.8),
  sky: new THREE.Color(0.32, 0.38, 0.5),
  ground: new THREE.Color(0.12, 0.1, 0.09),
  rim: 0.25,
  spec: 0.4,
  gloss: 48,
  wrap: 0.15,
});

const linearColor = (c: THREE.ColorRepresentation) => {
  const col = new THREE.Color(c);
  return new THREE.Vector3(col.r, col.g, col.b).applyMatrix3(new THREE.Matrix3()); // three.Color stores linear-sRGB
};

/**
 * Lit, fogged, optionally instanced and deformed RawShaderMaterial (GLSL3). Outputs linear HDR,
 * intended for a scene target that is graded by PostFX. Light/fog uniforms can be shared between
 * materials: pass the same `light` object to several materials and mutate it.
 */
export function litMaterial(o: LitOptions = {}) {
  const L = { ...defaultLight(), ...(o.light ?? {}) };
  const F = o.fog === false ? null : { color: new THREE.Color(0.5, 0.55, 0.65), density: 0.0, height: 0, sunColor: new THREE.Color(0, 0, 0), ...(o.fog ?? {}) };
  const defines: Record<string, string> = {};
  if (o.instanced) defines.INSTANCED = '1';
  if (o.map) defines.USE_MAP = '1';
  if (F) defines.USE_FOG = '1';
  if (o.unlit) defines.UNLIT = '1';
  if (o.instanced && o.instanceScale3) defines.INSTANCE_SCALE3 = '1';
  if (o.blend === 'multiply') defines.BLEND_MULTIPLY = '1';
  Object.assign(defines, o.defines ?? {});
  const vary = Object.entries(o.varyings ?? {});
  const varyVS = vary.map(([k, t]) => `out ${t} ${k};`).join('\n');
  const varyFS = vary.map(([k, t]) => `in ${t} ${k};`).join('\n');
  const instAttr = o.instanced ? Object.entries(o.instanceAttributes ?? {}).map(([k, n]) => `in ${n === 1 ? 'float' : 'vec' + n} ${k};`).join('\n') : '';
  const extraU = Object.keys(o.uniforms ?? {}).map((k) => {
    const v = o.uniforms![k].value;
    const t = typeof v === 'number' ? 'float' : v instanceof THREE.Vector2 ? 'vec2' : v instanceof THREE.Vector3 || v instanceof THREE.Color ? 'vec3' : v instanceof THREE.Vector4 ? 'vec4' : v instanceof THREE.Matrix4 ? 'mat4' : 'sampler2D';
    return `uniform ${t} ${k};`;
  }).join('\n');

  const vs = /* glsl */ `precision highp float;
in vec3 position; in vec3 normal; in vec2 uv;
#ifdef INSTANCED
in vec4 iPos; in vec4 iRot; in vec4 iColor; in vec4 iData;
out vec4 vInst; out vec4 vData;
#ifdef INSTANCE_SCALE3
in vec3 iScale;
#endif
${instAttr}
#endif
${varyVS}
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform float uTime;
${extraU}
out vec3 vW; out vec3 vN; out vec2 vUv; out vec3 vL;
${NOISE}
${DEFORMERS}
${deformChunk(o.deform ?? '')}
vec3 qrot(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  vec3 p = deformP(position);
  vec3 n = ${o.deform ? 'deformedNormal(position, normal)' : 'normal'};
  vL = position;
#ifdef INSTANCED
#ifdef INSTANCE_SCALE3
  p = qrot(iRot, p * iPos.w * iScale) + iPos.xyz;
  n = qrot(iRot, normalize(n / max(iScale, vec3(1e-4))));
#else
  p = qrot(iRot, p * iPos.w) + iPos.xyz;
#endif
#ifndef INSTANCE_SCALE3
  n = qrot(iRot, n);
#endif
  vInst = iColor; vData = iData;
#endif
  vec4 w = modelMatrix * vec4(p, 1.0);
  vec3 wp = w.xyz;
  ${o.worldVertex ?? ''}
  vW = wp; vN = normalize(mat3(modelMatrix) * n); vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;

  const fs = /* glsl */ `precision highp float;
precision highp int;
in vec3 vW; in vec3 vN; in vec2 vUv; in vec3 vL;
#ifdef INSTANCED
in vec4 vInst; in vec4 vData;
#endif
${varyFS}
out vec4 fragColor;
uniform vec3 cameraPosition;
uniform vec3 uColor, uEmissive, uLDir, uLColor, uLSky, uLGround; uniform vec4 uLParams;
uniform vec3 uFogColor, uFogSun; uniform vec2 uFog; uniform float uOpacity, uTime; uniform vec4 uClip;
uniform sampler2D tMap;
${extraU}
${NOISE}
${COLOR}
${LIGHTING}
${FOG}
${AA}
${ENV_GLSL}
${o.prelude ?? ''}
void main(){
  if (dot(vW, uClip.xyz) + uClip.w < 0.0) discard;
  vec3 albedo = uColor; vec3 emissive = uEmissive; float alpha = uOpacity;
#ifdef USE_MAP
  vec4 tx = texture(tMap, vUv); albedo *= toLinear(tx.rgb); alpha *= tx.a;
#endif
#ifdef INSTANCED
  albedo = mix(albedo, vInst.rgb, vInst.a);
#endif
  vec3 v = normalize(cameraPosition - vW);
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  ${o.surface ?? ''}
  if (alpha <= 0.002) discard;
#ifdef UNLIT
  vec3 col = albedo + emissive;
#else
  Light L = Light(uLDir, uLColor, uLSky, uLGround, uLParams.x, uLParams.y, uLParams.z, uLParams.w);
  vec3 col = shadeLit(albedo, n, v, L, 1.0) + emissive;
#endif
#ifdef USE_FOG
  col = applyFog(col, cameraPosition, vW, uFogColor, uFog.x, uFog.y, uLDir, uFogSun);
#endif
  ${o.post ?? ''}
#ifdef BLEND_MULTIPLY
  fragColor = vec4(mix(vec3(1.0), col, clamp(alpha, 0.0, 1.0)), 1.0);
#else
  fragColor = vec4(col * (${o.transparent || (o.blend && o.blend !== 'opaque' && o.blend !== 'multiply') ? 'alpha' : '1.0'}), alpha);
#endif
}`;

  const col = new THREE.Color(o.color ?? '#cccccc');
  const em = new THREE.Color(o.emissive ?? '#000000');
  const mat = new THREE.RawShaderMaterial({
    vertexShader: vs,
    fragmentShader: fs,
    glslVersion: THREE.GLSL3,
    defines,
    side: o.side ?? THREE.FrontSide,
    transparent: !!o.transparent,
    depthWrite: o.depthWrite ?? !o.transparent,
    blending: o.transparent ? THREE.CustomBlending : THREE.NormalBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: {
      uColor: { value: new THREE.Vector3(col.r, col.g, col.b) },
      uEmissive: { value: new THREE.Vector3(em.r, em.g, em.b) },
      uLDir: { value: L.dir },
      uLColor: { value: L.color },
      uLSky: { value: L.sky },
      uLGround: { value: L.ground },
      uLParams: { value: new THREE.Vector4(L.rim, L.spec, L.gloss, L.wrap) },
      uFogColor: { value: F ? F.color : new THREE.Color() },
      uFogSun: { value: F ? F.sunColor : new THREE.Color() },
      uFog: { value: new THREE.Vector2(F ? F.density : 0, F ? F.height : 0) },
      uOpacity: { value: 1 },
      uTime: { value: 0 },
      uClip: { value: new THREE.Vector4(0, 0, 0, 1) },
      tMap: { value: o.map ?? null },
      ...(o.uniforms ?? {}),
    },
  });
  if (!o.blend) { if (o.unlit && o.transparent) mat.blendDst = THREE.OneFactor; } // V1: additive glow
  else if (o.blend === 'opaque') { mat.transparent = false; mat.blending = THREE.NormalBlending; mat.depthWrite = o.depthWrite ?? true; }
  else {
    mat.transparent = true; mat.blending = THREE.CustomBlending; mat.depthWrite = o.depthWrite ?? false;
    if (o.blend === 'add') { mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.OneFactor; }
    else if (o.blend === 'multiply') { mat.blendSrc = THREE.DstColorFactor; mat.blendDst = THREE.ZeroFactor; }
    else { mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.OneMinusSrcAlphaFactor; }
  }
  void linearColor;
  return mat;
}

/** set a clip plane (world): fragments with dot(p, n) + d < 0 are discarded (planar reflections) */
export function setClip(mat: THREE.RawShaderMaterial, n: THREE.Vector3 | null, d = 0) {
  (mat.uniforms.uClip.value as THREE.Vector4).set(n ? n.x : 0, n ? n.y : 0, n ? n.z : 0, n ? d : 1);
}
