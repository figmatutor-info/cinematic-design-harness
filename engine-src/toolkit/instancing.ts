import * as THREE from 'three';

/**
 * Instanced field: one draw call for thousands of objects. Per-instance attributes match
 * litMaterial({ instanced: true }): iPos (xyz + uniform scale), iRot (quaternion), iColor (rgb + mix), iData (free).
 *
 *   const field = new InstancedField(new THREE.BoxGeometry(1,1,1), 5000, litMaterial({ instanced: true }));
 *   field.each((i, o) => { o.pos.set(x, y, z); o.scale = 0.2; o.color.set('#ff6633'); o.mix = 1; o.data.set(seed, 0, 0, 0); });
 *   scene.add(field.mesh);
 *   // per frame (CPU animation): field.each(...)  — or animate on the GPU via litMaterial({ worldVertex }) using iData + uTime
 */
export class InstancedField {
  readonly mesh: THREE.Mesh;
  readonly geometry: THREE.InstancedBufferGeometry;
  readonly iPos: THREE.InstancedBufferAttribute;
  readonly iRot: THREE.InstancedBufferAttribute;
  readonly iColor: THREE.InstancedBufferAttribute;
  readonly iData: THREE.InstancedBufferAttribute;
  /** V2: optional iScale (vec3) and custom attributes */
  readonly iScale: THREE.InstancedBufferAttribute | null = null;
  readonly extra: Record<string, THREE.InstancedBufferAttribute> = {};
  private o = { pos: new THREE.Vector3(), scale: 1, quat: new THREE.Quaternion(), color: new THREE.Color(), mix: 0, data: new THREE.Vector4(),
    scale3: new THREE.Vector3(1, 1, 1), attr: {} as Record<string, THREE.Vector4> };

  constructor(base: THREE.BufferGeometry, readonly count: number, material: THREE.Material, opts: { scale3?: boolean; attributes?: Record<string, 1 | 2 | 3 | 4> } = {}) {
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    for (const k of ['position', 'normal', 'uv']) if (base.getAttribute(k)) g.setAttribute(k, base.getAttribute(k));
    const mk = (init: (i: number, a: Float32Array) => void) => {
      const a = new Float32Array(count * 4);
      for (let i = 0; i < count; i++) init(i, a);
      const at = new THREE.InstancedBufferAttribute(a, 4);
      at.setUsage(THREE.DynamicDrawUsage);
      return at;
    };
    this.iPos = mk((i, a) => { a[i * 4 + 3] = 1; });
    this.iRot = mk((i, a) => { a[i * 4 + 3] = 1; });
    this.iColor = mk(() => {});
    this.iData = mk(() => {});
    g.setAttribute('iPos', this.iPos);
    g.setAttribute('iRot', this.iRot);
    g.setAttribute('iColor', this.iColor);
    g.setAttribute('iData', this.iData);
    if (opts.scale3) {
      const a = new Float32Array(count * 3).fill(1);
      this.iScale = new THREE.InstancedBufferAttribute(a, 3); this.iScale.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iScale', this.iScale);
    }
    for (const [name, size] of Object.entries(opts.attributes ?? {})) {
      const at = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size); at.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, at); this.extra[name] = at; this.o.attr[name] = new THREE.Vector4();
    }
    g.instanceCount = count;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);
    this.geometry = g;
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
  }

  /** visit every instance; write fields of `o` (they persist between calls only via the attributes) */
  each(fn: (i: number, o: InstancedField['o']) => void, from = 0, to = this.count) {
    const P = this.iPos.array as Float32Array, R = this.iRot.array as Float32Array, C = this.iColor.array as Float32Array, D = this.iData.array as Float32Array;
    const o = this.o;
    for (let i = from; i < to; i++) {
      const k = i * 4;
      o.pos.set(P[k], P[k + 1], P[k + 2]); o.scale = P[k + 3];
      o.quat.set(R[k], R[k + 1], R[k + 2], R[k + 3]);
      o.color.setRGB(C[k], C[k + 1], C[k + 2]); o.mix = C[k + 3];
      o.data.set(D[k], D[k + 1], D[k + 2], D[k + 3]);
      const S = this.iScale ? (this.iScale.array as Float32Array) : null;
      if (S) o.scale3.set(S[i * 3], S[i * 3 + 1], S[i * 3 + 2]);
      for (const name in this.extra) { const at = this.extra[name], A = at.array as Float32Array, n = at.itemSize, v = o.attr[name]; v.set(A[i * n], n > 1 ? A[i * n + 1] : 0, n > 2 ? A[i * n + 2] : 0, n > 3 ? A[i * n + 3] : 0); }
      fn(i, o);
      if (S) { S[i * 3] = o.scale3.x; S[i * 3 + 1] = o.scale3.y; S[i * 3 + 2] = o.scale3.z; }
      for (const name in this.extra) { const at = this.extra[name], A = at.array as Float32Array, n = at.itemSize, v = o.attr[name]; A[i * n] = v.x; if (n > 1) A[i * n + 1] = v.y; if (n > 2) A[i * n + 2] = v.z; if (n > 3) A[i * n + 3] = v.w; }
      P[k] = o.pos.x; P[k + 1] = o.pos.y; P[k + 2] = o.pos.z; P[k + 3] = o.scale;
      R[k] = o.quat.x; R[k + 1] = o.quat.y; R[k + 2] = o.quat.z; R[k + 3] = o.quat.w;
      C[k] = o.color.r; C[k + 1] = o.color.g; C[k + 2] = o.color.b; C[k + 3] = o.mix;
      D[k] = o.data.x; D[k + 1] = o.data.y; D[k + 2] = o.data.z; D[k + 3] = o.data.w;
    }
    this.iPos.needsUpdate = this.iRot.needsUpdate = this.iColor.needsUpdate = this.iData.needsUpdate = true;
    if (this.iScale) this.iScale.needsUpdate = true;
    for (const name in this.extra) this.extra[name].needsUpdate = true;
  }

  /** draw only the first n instances */
  setVisible(n: number) {
    this.geometry.instanceCount = Math.max(0, Math.min(this.count, Math.floor(n)));
  }
}
