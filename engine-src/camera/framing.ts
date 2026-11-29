import * as THREE from 'three';
import type { Quad } from '../types';
import type { View } from '../view/View';

/**
 * Framing helpers for pixel-matched portals and cinematic camera work.
 */

/** distance at which a rectangle of height h fills a vertical fov (degrees) */
export const fillDistance = (h: number, fovDeg: number) => h / 2 / Math.tan((fovDeg * Math.PI) / 360);

/** keep the HORIZONTAL field of view on screens narrower than `designAspect` (vertical fov grows) */
export const fovForAspect = (fovDeg: number, aspect: number, designAspect = 16 / 9) =>
  aspect >= designAspect ? fovDeg : (2 * Math.atan(Math.tan((fovDeg * Math.PI) / 360) * (designAspect / aspect)) * 180) / Math.PI;

/** project 4 world corners (TL, TR, BR, BL) into a clip-space Quad for portal.in / portal.out */
export function projectQuad(corners: THREE.Vector3[], cam: THREE.Camera): Quad {
  const v = new THREE.Vector3();
  return corners.map((c) => { v.copy(c).project(cam); return [v.x, v.y] as [number, number]; }) as Quad;
}

export const FULL_QUAD: Quad = [[-1, 1], [1, 1], [1, -1], [-1, -1]];

/**
 * A world-space "screen surface": a plane whose size equals the visible design area × `k` metres per
 * view unit. Paint it with a SharedDrawing; put the camera at `fillDistance(h, fov)` looking straight at
 * its centre, and it is pixel-identical to a 2D scene drawing the same thing.
 */
export function viewSurface(view: View, k: number, center = new THREE.Vector3()) {
  const w = view.w * k, h = view.h * k;
  const cx = center.x + (view.x0 + view.w / 2 - 960) * k;
  const cy = center.y - (view.y0 + view.h / 2 - 540) * k;
  const corners = [new THREE.Vector3(cx - w / 2, cy + h / 2, center.z), new THREE.Vector3(cx + w / 2, cy + h / 2, center.z), new THREE.Vector3(cx + w / 2, cy - h / 2, center.z), new THREE.Vector3(cx - w / 2, cy - h / 2, center.z)];
  return { w, h, center: new THREE.Vector3(cx, cy, center.z), corners };
}

/** fill the uniforms used by CAMERA_RAY (shading.ts) from a perspective camera */
export function rayBasis(cam: THREE.PerspectiveCamera, u: Record<string, THREE.IUniform>) {
  const m = cam.matrixWorld.elements;
  const ty = Math.tan((cam.fov * Math.PI) / 360), tx = ty * cam.aspect;
  (u.uCamPos.value as THREE.Vector3).copy(cam.position);
  (u.uCamF.value as THREE.Vector3).set(-m[8], -m[9], -m[10]);
  (u.uCamX.value as THREE.Vector3).set(m[0], m[1], m[2]).multiplyScalar(tx);
  (u.uCamY.value as THREE.Vector3).set(m[4], m[5], m[6]).multiplyScalar(ty);
  (u.uViewProj.value as THREE.Matrix4).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
}
export const rayUniforms = () => ({
  uCamPos: { value: new THREE.Vector3() }, uCamF: { value: new THREE.Vector3() }, uCamX: { value: new THREE.Vector3() },
  uCamY: { value: new THREE.Vector3() }, uViewProj: { value: new THREE.Matrix4() },
});

/** orbit pose around a target */
export function orbit(target: THREE.Vector3, radius: number, azimuth: number, elevation: number) {
  return new THREE.Vector3(
    target.x + radius * Math.cos(elevation) * Math.sin(azimuth),
    target.y + radius * Math.sin(elevation),
    target.z + radius * Math.cos(elevation) * Math.cos(azimuth),
  );
}

/** dolly-zoom: distance that keeps a subject of height h the same size when fov changes */
export const dollyZoomDistance = (h: number, fovDeg: number) => fillDistance(h, fovDeg);
