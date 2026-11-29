import * as THREE from 'three';
import { litMaterial, type LitOptions } from './materials';
import type { Gfx, RT } from '../gfx/Gfx';

/**
 * Material presets (V2). Built on litMaterial: share the scene's `light`/`fog` objects as usual.
 * Reflections come from a procedural environment derived from the light (sky, ground, key softbox),
 * so they stay consistent with the scene light without HDR files.
 */
export interface SurfaceOptions extends LitOptions {
  /** 0 mirror .. 1 matte */
  roughness?: number;
  /** 0 dielectric .. 1 metal (tints reflections, darkens diffuse) */
  metalness?: number;
  /** reflection strength multiplier */
  reflect?: number;
}
const vec3 = (c: THREE.ColorRepresentation) => { const k = new THREE.Color(c); return new THREE.Vector3(k.r, k.g, k.b); };

const SURFACE = (extra: string) => `
  { float cosT = clamp(dot(n, v), 0.0, 1.0);
    vec3 F0 = mix(vec3(0.04), albedo, uMetal);
    vec3 F = F0 + (1.0 - F0) * pow(1.0 - cosT, 5.0) * (1.0 - uRough * 0.7);
    emissive += envRadiance(reflect(-v, n), uRough) * F * uReflect;
    albedo *= (1.0 - uMetal * 0.92);
    ${extra} }`;

/** Generic physically-flavoured surface: plastic, lacquer, stone, metal. */
export function surfaceMaterial(o: SurfaceOptions = {}) {
  const r = o.roughness ?? 0.5, m = o.metalness ?? 0;
  return litMaterial({
    ...o,
    light: { spec: 0.15 + (1 - r) * 0.9, gloss: 8 + (1 - r) * (1 - r) * 180, ...(o.light ?? {}) },
    uniforms: { uRough: { value: r }, uMetal: { value: m }, uReflect: { value: o.reflect ?? 1 }, ...(o.uniforms ?? {}) },
    surface: (o.surface ?? '') + SURFACE(''),
  });
}
export const metalMaterial = (o: SurfaceOptions = {}) => surfaceMaterial({ roughness: 0.3, metalness: 1, ...o });
export const plasticMaterial = (o: SurfaceOptions = {}) => surfaceMaterial({ roughness: 0.45, metalness: 0, ...o });

/** Paper / card: matte, wrapped light, faint fibres. */
export function paperMaterial(o: SurfaceOptions & { fibre?: number } = {}) {
  return litMaterial({
    ...o,
    light: { spec: 0.04, gloss: 6, wrap: 0.45, ...(o.light ?? {}) },
    uniforms: { uFibre: { value: o.fibre ?? 0.06 }, ...(o.uniforms ?? {}) },
    surface: `albedo *= 1.0 - uFibre * (fbm2(vUv * vec2(180.0, 60.0)) * 0.6 + fbm2(vW.xz * 40.0) * 0.4);\n` + (o.surface ?? ''),
  });
}

/**
 * Readable screen / printed surface: unlit texture with an exposure ceiling (keeps readable content at or
 * under 1.0 linear, see the exposure guide) plus a faint glass reflection.
 */
export function screenMaterial(o: LitOptions & { exposure?: number; glare?: number } = {}) {
  return litMaterial({
    ...o, unlit: true,
    uniforms: { uExposure: { value: o.exposure ?? 0.9 }, uGlare: { value: o.glare ?? 0.12 }, ...(o.uniforms ?? {}) },
    surface: (o.surface ?? '') + `
      albedo *= uExposure;
      { float cosT = clamp(dot(n, v), 0.0, 1.0); float F = 0.04 + 0.96 * pow(1.0 - cosT, 5.0);
        emissive += envRadiance(reflect(-v, n), 0.15) * F * uGlare; }`,
  });
}

export interface GlassOptions extends LitOptions {
  tint?: THREE.ColorRepresentation;
  /** 0 clear .. 1 frosted (blurs refraction when a ScreenRefraction is given) */
  roughness?: number;
  ior?: number;
  /** body opacity without refraction (0..1) */
  body?: number;
  /** colour and strength of light gathered at panel borders (uv edges) and grazing angles */
  edge?: THREE.ColorRepresentation;
  edgeWidth?: number;
  edgeGain?: number;
  /** screen-space refraction source; without it the glass is a reflective, tinted veil */
  refraction?: ScreenRefraction | null;
  /** refraction offset strength */
  bend?: number;
}

/** Glass (V2): Fresnel reflection of the procedural environment, border light, optional screen-space refraction. */
export function glassMaterial(o: GlassOptions = {}) {
  const R = o.refraction ?? null;
  const uniforms: Record<string, THREE.IUniform> = {
    uTint: { value: vec3(o.tint ?? '#d8e6ec') }, uRough: { value: o.roughness ?? 0.05 }, uIor: { value: o.ior ?? 1.5 },
    uBody: { value: o.body ?? 0.08 }, uEdgeCol: { value: vec3(o.edge ?? '#bfe6ff') }, uEdgeW: { value: o.edgeWidth ?? 0.02 },
    uEdgeGain: { value: o.edgeGain ?? 0.6 }, uBend: { value: o.bend ?? 0.035 },
    ...(R ? R.uniforms : {}), ...(o.uniforms ?? {}),
  };
  return litMaterial({
    side: THREE.DoubleSide, ...o, unlit: true, transparent: true, blend: 'normal', depthWrite: o.depthWrite ?? false,
    defines: { ...(o.defines ?? {}), ...(R ? { GLASS_REFRACT: '1' } : {}) },
    uniforms,
    prelude: `uniform mat4 viewMatrix;\n` + (o.prelude ?? ''),
    surface: (o.surface ?? '') + `
      float cosT = abs(dot(n, v));
      float f0 = pow((uIor - 1.0) / (uIor + 1.0), 2.0);
      float F = f0 + (1.0 - f0) * pow(1.0 - cosT, 5.0);
      vec3 refl = envRadiance(reflect(-v, n), uRough) * F;
      vec2 e2 = min(vUv, 1.0 - vUv); float ed = min(e2.x, e2.y);
      float border = uEdgeW > 0.0 ? 1.0 - aaStep(uEdgeW, ed) : 0.0;
      vec3 edgeL = uEdgeCol * uEdgeGain * (border + pow(1.0 - cosT, 3.0) * 0.6);
#ifdef GLASS_REFRACT
      vec3 vn = normalize((viewMatrix * vec4(n, 0.0)).xyz);
      vec2 suv = gl_FragCoord.xy / uRefractRes - vn.xy * uBend * (1.0 - 1.0 / uIor) * 2.0;
      vec3 behind = textureLod(tRefract, clamp(suv, vec2(0.001), vec2(0.999)), uRough * 6.0).rgb;
      emissive = behind * uTint * (1.0 - F) + refl + edgeL; albedo = vec3(0.0); alpha = 1.0;
#else
      float a = clamp(uBody + F + border * 0.5, 0.0, 1.0);
      emissive = (uTint * uBody * 0.3 + refl + edgeL) / max(a, 1e-3); albedo = vec3(0.0); alpha = a;
#endif
    `,
  });
}

/**
 * Screen-space refraction source (V2). Draw the opaque scene, capture it, then draw glass that samples it:
 *   gfx.draw(opaqueScene, cam, rt); refr.capture(rt); gfx.draw(glassScene, cam, rt, { clear: false });
 */
export class ScreenRefraction {
  readonly rt: RT;
  readonly uniforms: { tRefract: THREE.IUniform; uRefractRes: THREE.IUniform };
  constructor(private gfx: Gfx, { scale = 1 } = {}) {
    this.rt = gfx.target({ scale, mips: true });
    this.uniforms = { tRefract: { value: this.rt.texture }, uRefractRes: { value: new THREE.Vector2(1, 1) } };
  }
  capture(src: RT) {
    this.gfx.copy(src, this.rt);
    (this.uniforms.uRefractRes.value as THREE.Vector2).set(src.width, src.height);
  }
}
