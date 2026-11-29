import * as THREE from 'three';
import type { Gfx, RT } from '../gfx/Gfx';
import { setClip } from './materials';

/**
 * Planar reflection for a horizontal plane y = h. Renders the scene from the mirrored camera
 * into its own (scene-owned) target; floors sample it projectively with `REFLECT_GLSL`.
 *
 *   const refl = new PlanarReflection(gfx, { scale: 0.5 });
 *   // per frame, before the main draw:
 *   refl.render(scene, cam, 0, [mat1, mat2]);   // materials made with litMaterial get clipped below the plane
 *   refl.bind(floorMat);
 */
export class PlanarReflection {
  readonly rt: RT;
  readonly cam = new THREE.PerspectiveCamera();
  readonly viewProj = new THREE.Matrix4();
  hidden: THREE.Object3D[] = [];
  constructor(private gfx: Gfx, { scale = 0.5 } = {}) {
    this.rt = gfx.target({ scale, depth: true });
  }
  get texture() {
    return this.rt.texture;
  }
  /** copy texture + matrix into a material made with reflectUniforms() */
  bind(mat: THREE.RawShaderMaterial) {
    mat.uniforms.tRefl.value = this.rt.texture;
    (mat.uniforms.uReflVP.value as THREE.Matrix4).copy(this.viewProj);
  }
  render(scene: THREE.Object3D, cam: THREE.PerspectiveCamera, h: number, clipMaterials: THREE.RawShaderMaterial[] = [], clear = 0x000000) {
    const c = this.cam;
    c.copy(cam);
    c.position.y = 2 * h - cam.position.y;
    const look = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    look.y = -look.y; up.y = -up.y;
    c.up.copy(up);
    c.lookAt(c.position.clone().add(look));
    c.updateMatrixWorld(true);
    c.updateProjectionMatrix();
    this.viewProj.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    for (const m of clipMaterials) setClip(m, new THREE.Vector3(0, 1, 0), -h);
    for (const o of this.hidden) o.visible = false;
    this.gfx.draw(scene, c, this.rt, { color: clear, alpha: 1 });
    for (const o of this.hidden) o.visible = true;
    for (const m of clipMaterials) setClip(m, null);
  }
}

/** uniforms to pass to litMaterial({ uniforms }) for REFLECT_GLSL */
export const reflectUniforms = () => ({ tRefl: { value: null as THREE.Texture | null }, uReflVP: { value: new THREE.Matrix4() } });

/** Fragment helper (use as litMaterial `prelude`): sample the planar reflection for world point `wp`. */
export const REFLECT_GLSL = /* glsl */ `
vec3 planarReflection(vec3 wp, vec3 n, float distort){
  vec4 c = uReflVP * vec4(wp, 1.0);
  vec2 uv = c.xy / c.w * 0.5 + 0.5 + n.xz * distort;
  return texture(tRefl, clamp(uv, 0.001, 0.999)).rgb;
}
`;
