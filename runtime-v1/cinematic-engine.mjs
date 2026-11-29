/* Cinematic presentation engine (ESM). Requires "three" (r187) via import map. */
var Kt=Object.defineProperty;var se=(n,e)=>{for(var t in e)Kt(n,t,{get:e[t],enumerable:!0})};import*as ms from"three";import*as We from"three";import*as g from"three";var Pe=`precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 vUv;
out vec4 fragColor;
uniform vec2 uRes;
uniform float uTime;
`,Be=`precision highp float;
in vec3 position;
out vec2 vUv;
void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,W=`
uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float h1(float x){ return float(pcg(floatBitsToUint(x))) / 4294967295.0; }
float h21(vec2 p){ uvec2 q = uvec2(ivec2(floor(p)) + 32768); return float(pcg(q.x + pcg(q.y))) / 4294967295.0; }
vec2 h22(vec2 p){ uvec2 q = uvec2(ivec2(floor(p)) + 32768); uint a = pcg(q.x + pcg(q.y)); return vec2(float(a), float(pcg(a))) / 4294967295.0; }
float h31(vec3 p){ uvec3 q = uvec3(ivec3(floor(p)) + 32768); return float(pcg(q.x + pcg(q.y + pcg(q.z)))) / 4294967295.0; }
/** interleaved gradient noise for per-pixel jitter / dither */
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`,I=W+`
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), u.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), u.x), u.y); }
float fbm2(vec2 p){ float a = 0.5, s = 0.0; mat2 r = mat2(0.8, -0.6, 0.6, 0.8); for(int i=0;i<5;i++){ s += a*vnoise(p); p = r*p*2.02 + 17.1; a *= 0.5; } return s; }
`,S=`
vec3 toLinear(vec3 c){ return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toSRGB(vec3 c){ c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
float luminance(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
`;var ce=class{constructor(e,{preserve:t=!1}={}){this.W=2;this.H=2;this.canvasW=2;this.canvasH=2;this.aspect=1;this.owner=null;this.targets=new Set;this.cam=new g.Camera;this.renderer=new g.WebGLRenderer({canvas:e,antialias:!1,alpha:!1,stencil:!1,depth:!1,powerPreference:"high-performance",preserveDrawingBuffer:t});let r=this.renderer;if(r.autoClear=!1,r.toneMapping=g.NoToneMapping,r.setPixelRatio(1),r.debug.checkShaderErrors=!0,this.gl=r.getContext(),!(this.gl instanceof WebGL2RenderingContext))throw new Error("WebGL2 is required");this.gl.getExtension("EXT_color_buffer_float"),this.gl.getExtension("OES_texture_float_linear"),this.tri=new g.BufferGeometry,this.tri.setAttribute("position",new g.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),this.copyPass=this.pass("uniform sampler2D tSrc; void main(){ fragColor = texture(tSrc, vUv); }",{tSrc:null}),this.presentPass=this.pass(W+S+`
      uniform sampler2D tSrc; uniform float uBlack, uDither;
      void main(){
        vec3 c = texture(tSrc, vUv).rgb * (1.0 - uBlack);
        // triangular-PDF dither, +-1 LSB, keeps pure white and pure black exact
        float n = ign(gl_FragCoord.xy + fract(uTime * 7.31) * 113.0) + ign(gl_FragCoord.yx * 1.37 + fract(uTime * 3.17) * 71.0) - 1.0;
        vec3 d = c + n * uDither / 255.0;
        bool keep = all(greaterThan(c, vec3(0.9995))) || all(lessThan(c, vec3(0.0005)));
        fragColor = vec4(clamp(keep ? c : d, 0.0, 1.0), 1.0);
      }`,{tSrc:null,uBlack:0,uDither:1})}target(e={}){let t=e.scale??1,r=!!(e.w&&e.h),o=r?e.w:Math.max(1,Math.round(this.W*t)),s=r?e.h:Math.max(1,Math.round(this.H*t)),a=e.filter??g.LinearFilter,i=new g.WebGLRenderTarget(o,s,{type:e.type??g.HalfFloatType,depthBuffer:!!e.depth||!!e.depthTexture,stencilBuffer:!1,samples:e.samples??0,magFilter:a,minFilter:e.mips?g.LinearMipmapLinearFilter:a,generateMipmaps:!!e.mips,wrapS:g.ClampToEdgeWrapping,wrapT:g.ClampToEdgeWrapping});return e.depthTexture&&(i.depthTexture=new g.DepthTexture(o,s),i.depthTexture.type=g.UnsignedIntType),i.meta={scale:t,fixed:r,owner:this.owner,parked:!1},this.targets.add(i),i}free(e){this.targets.delete(e),e.dispose()}park(e,t){for(let r of this.targets)r.meta.owner!==e||r.meta.fixed||r.meta.parked===t||(r.meta.parked=t,t?r.setSize(2,2):r.setSize(Math.max(1,Math.round(this.W*r.meta.scale)),Math.max(1,Math.round(this.H*r.meta.scale))))}parkedCount(){let e=0;for(let t of this.targets)t.meta.parked&&e++;return{parked:e,total:this.targets.size}}resize(e,t,r,o){this.W=Math.max(2,e),this.H=Math.max(2,t),this.canvasW=r,this.canvasH=o,this.aspect=r/o,this.renderer.setSize(r,o,!1);for(let s of this.targets)s.meta.fixed||s.meta.parked||s.setSize(Math.max(1,Math.round(this.W*s.meta.scale)),Math.max(1,Math.round(this.H*s.meta.scale)))}pass(e,t={},{blending:r=g.NoBlending,defines:o={},premultiplied:s=!1}={}){let a={uRes:{value:new g.Vector2},uTime:{value:0}};for(let c in t){let h=t[c];a[c]=h&&typeof h=="object"&&"value"in h?h:{value:h}}let i=new g.RawShaderMaterial({vertexShader:Be,fragmentShader:Pe+e,uniforms:a,defines:o,glslVersion:g.GLSL3,depthTest:!1,depthWrite:!1,blending:r,transparent:r!==g.NoBlending,premultipliedAlpha:s});s&&(i.blending=g.CustomBlending,i.blendSrc=g.OneFactor,i.blendDst=g.OneMinusSrcAlphaFactor);let l=new g.Mesh(this.tri,i);l.frustumCulled=!1;let u=new g.Scene;return u.add(l),u.matrixWorldAutoUpdate=!1,{uniforms:a,material:i,render:(c,h=!1)=>{a.uRes.value.set(c?c.width:this.canvasW,c?c.height:this.canvasH),this.renderer.setRenderTarget(c),h&&(this.renderer.setClearColor(0,0),this.renderer.clear(!0,!0,!1)),this.renderer.render(u,this.cam)},dispose:()=>i.dispose()}}draw(e,t,r,{clear:o=!0,color:s=0,alpha:a=1,depthOnly:i=!1}={}){this.renderer.setRenderTarget(r),o&&(this.renderer.setClearColor(s,a),this.renderer.clear(!i,!0,!1)),this.renderer.render(e,t)}copy(e,t){this.copyPass.uniforms.tSrc.value=e.texture??e,this.copyPass.render(t)}present(e,{time:t=0,black:r=0,dither:o=1}={}){let s=this.presentPass.uniforms;s.tSrc.value=e.texture,s.uTime.value=t,s.uBlack.value=r,s.uDither.value=o,this.presentPass.render(null)}readCanvas(){let e=this.gl;this.renderer.setRenderTarget(null);let t=new Uint8Array(this.canvasW*this.canvasH*4);return e.readPixels(0,0,this.canvasW,this.canvasH,e.RGBA,e.UNSIGNED_BYTE,t),t}};import*as X from"three";var J=5,he=class{constructor(e){this.gfx=e;this.down=[];this.up=[];let t=e.owner;e.owner=null;for(let r=0;r<J;r++){let o=1/(2<<r);this.down.push(e.target({scale:o})),this.up.push(e.target({scale:o}))}e.owner=t,this.prefilter=e.pass(`uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold, uKnee;
      vec3 tap(vec2 o){ return min(texture(tSrc, vUv + o * uTexel).rgb, vec3(64.0)); }
      void main(){
        // 4 bilinear taps = 16-texel box; then a quadratic soft knee on the brightest channel
        vec3 c = (tap(vec2(-1,-1)) + tap(vec2(1,-1)) + tap(vec2(-1,1)) + tap(vec2(1,1))) * 0.25;
        float br = max(c.r, max(c.g, c.b));
        float k = uThreshold * uKnee + 1e-4;
        float soft = clamp(br - uThreshold + k, 0.0, 2.0 * k);
        soft = soft * soft / (4.0 * k);
        float w = max(soft, br - uThreshold) / max(br, 1e-4);
        c *= w;
        c /= 1.0 + 0.15 * dot(c, vec3(0.2126, 0.7152, 0.0722)); // tame isolated sparks
        fragColor = vec4(c, 1.0);
      }`,{tSrc:null,uTexel:new X.Vector2,uThreshold:1,uKnee:.5}),this.downPass=e.pass(`uniform sampler2D tSrc; uniform vec2 uTexel;
      void main(){
        vec3 c = texture(tSrc, vUv).rgb * 4.0;
        c += texture(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
        c += texture(tSrc, vUv + uTexel * vec2( 1.0, -1.0)).rgb;
        c += texture(tSrc, vUv + uTexel * vec2(-1.0,  1.0)).rgb;
        c += texture(tSrc, vUv + uTexel * vec2( 1.0,  1.0)).rgb;
        fragColor = vec4(c / 8.0, 1.0);
      }`,{tSrc:null,uTexel:new X.Vector2}),this.upPass=e.pass(`uniform sampler2D tSrc, tBase; uniform vec2 uTexel; uniform float uSpread;
      void main(){
        vec2 o = uTexel * uSpread;
        vec3 c = vec3(0.0);
        c += texture(tSrc, vUv + vec2(-2.0, 0.0) * o).rgb;
        c += texture(tSrc, vUv + vec2( 2.0, 0.0) * o).rgb;
        c += texture(tSrc, vUv + vec2( 0.0,-2.0) * o).rgb;
        c += texture(tSrc, vUv + vec2( 0.0, 2.0) * o).rgb;
        c += texture(tSrc, vUv + vec2(-1.0,-1.0) * o).rgb * 2.0;
        c += texture(tSrc, vUv + vec2( 1.0,-1.0) * o).rgb * 2.0;
        c += texture(tSrc, vUv + vec2(-1.0, 1.0) * o).rgb * 2.0;
        c += texture(tSrc, vUv + vec2( 1.0, 1.0) * o).rgb * 2.0;
        fragColor = vec4(c / 12.0 + texture(tBase, vUv).rgb, 1.0);
      }`,{tSrc:null,tBase:null,uTexel:new X.Vector2,uSpread:1}),this.grade=e.pass(W+S+`
      uniform sampler2D tSrc, tBloom, tWide;
      uniform float uAmount, uExposure, uTone, uKnee, uBloom, uHalation, uContrast, uSaturation, uTemp, uVignette, uGrain, uAberr;
      uniform vec3 uLift, uGamma, uGain;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
      // identity below the knee, smooth exponential shoulder above it, hue-preserving,
      // with a gentle path to white for very bright values
      vec3 shoulder(vec3 c, float k){
        float m = max(c.r, max(c.g, c.b));
        if (m <= k) return c;
        float r = 1.0 - k;
        float nm = k + r * (1.0 - exp(-(m - k) / r));
        vec3 o = c * (nm / m);
        float w = 1.0 - exp(-max(m - 1.0, 0.0) * 0.6);
        return mix(o, vec3(nm), w * 0.85);
      }
      void main(){
        vec2 d = vUv - 0.5;
        vec3 src;
        if (uAberr > 0.0) {
          vec2 k = d * dot(d, d) * uAberr * uAmount;
          src = vec3(texture(tSrc, vUv - k).r, texture(tSrc, vUv).g, texture(tSrc, vUv + k).b);
        } else src = texture(tSrc, vUv).rgb;
        src = max(src, 0.0);
        vec3 ident = src;

        vec3 c = src;
        vec3 bl = texture(tBloom, vUv).rgb;
        vec3 wide = texture(tWide, vUv).rgb;
        c += bl * uBloom;
        // halation: wide glow from highlights, shifted to red as film's red layer would scatter it
        c += wide * vec3(1.0, 0.32, 0.12) * uHalation;
        c *= exp2(uExposure);
        c *= vec3(1.0 + 0.10 * uTemp, 1.0, 1.0 - 0.12 * uTemp);
        // contrast around 18% grey in log space
        c = 0.18 * pow(max(c, 1e-6) / 0.18, vec3(uContrast));
        if (uTone > 1.5) c = aces(c);
        else if (uTone > 0.5) c = shoulder(c, uKnee);
        else c = min(c, 1.0);
        float L = luminance(c);
        c = max(mix(vec3(L), c, uSaturation), 0.0);
        vec3 g = toSRGB(c);
        g = pow(max(g * uGain + uLift * (1.0 - g), 0.0), 1.0 / uGamma);
        g *= 1.0 - uVignette * smoothstep(0.35, 1.15, length(d * vec2(uRes.x / uRes.y, 1.0)));
        if (uGrain > 0.0) {
          float n = h31(vec3(gl_FragCoord.xy, floor(uTime * 24.0))) + h31(vec3(gl_FragCoord.yx + 91.0, floor(uTime * 24.0))) - 1.0;
          float lg = luminance(g);
          g += n * uGrain * (0.25 + 4.0 * lg * (1.0 - lg)) * 0.5;
        }
        vec3 outc = mix(toSRGB(min(ident, 1.0)), g, uAmount);
        fragColor = vec4(clamp(outc, 0.0, 1.0), 1.0);
      }`,{tSrc:null,tBloom:null,tWide:null,uAmount:1,uExposure:0,uTone:1,uKnee:.9,uBloom:0,uHalation:0,uContrast:1,uSaturation:1,uTemp:0,uVignette:0,uGrain:0,uAberr:0,uLift:new X.Vector3,uGamma:new X.Vector3(1,1,1),uGain:new X.Vector3(1,1,1)})}run(e,t,r={}){let o=r.amount??1,s=(r.bloom??0)*o,a=(r.halation??0)*o;if(s>0||a>0){let h=this.prefilter.uniforms;h.tSrc.value=e.texture,h.uTexel.value.set(1/e.width,1/e.height),h.uThreshold.value=r.bloomThreshold??1,h.uKnee.value=r.bloomKnee??.5,this.prefilter.render(this.down[0]);for(let p=1;p<J;p++){let m=this.downPass.uniforms,v=this.down[p-1];m.tSrc.value=v.texture,m.uTexel.value.set(1/v.width,1/v.height),this.downPass.render(this.down[p])}this.gfx.copy(this.down[J-1],this.up[J-1]);for(let p=J-2;p>=0;p--){let m=this.upPass.uniforms,v=this.up[p+1];m.tSrc.value=v.texture,m.tBase.value=this.down[p].texture,m.uTexel.value.set(1/v.width,1/v.height),m.uSpread.value=1,this.upPass.render(this.up[p])}}let i=this.grade.uniforms;i.tSrc.value=e.texture,i.tBloom.value=this.up[0].texture,i.tWide.value=this.up[2].texture,i.uAmount.value=o,i.uExposure.value=(r.exposure??0)*o,i.uTone.value=r.tone==="aces"?2:r.tone==="none"?0:1,i.uKnee.value=r.knee??.9,i.uBloom.value=s/J,i.uHalation.value=a/J,i.uContrast.value=1+((r.contrast??1)-1)*o,i.uSaturation.value=1+((r.saturation??1)-1)*o,i.uTemp.value=(r.temperature??0)*o;let l=r.lift??[0,0,0],u=r.gamma??[1,1,1],c=r.gain??[1,1,1];i.uLift.value.set(l[0]*o,l[1]*o,l[2]*o),i.uGamma.value.set(1+(u[0]-1)*o,1+(u[1]-1)*o,1+(u[2]-1)*o),i.uGain.value.set(1+(c[0]-1)*o,1+(c[1]-1)*o,1+(c[2]-1)*o),i.uVignette.value=(r.vignette??0)*o,i.uGrain.value=(r.grain??0)*o,i.uAberr.value=r.aberration??0,i.uTime.value=r.time??0,this.grade.render(t)}};var we=class{constructor(e=1e3/60,t=()=>{}){this.targetMs=e;this.onChange=t;this.ladder=[1,.85,.72,.6,.5];this.level=0;this.ema=16.7;this.sinceChange=0;this.goodFor=0;this.upgrades=[0,0,0,0,0];this.enabled=!0}get scale(){return this.ladder[this.level]}frame(e,t=!1){!this.enabled||e<=0||e>250||(this.ema=this.ema*.93+e*.07,this.sinceChange+=e,this.goodFor=e<this.targetMs*1.12?this.goodFor+e:Math.max(0,this.goodFor-e*10),this.ema>this.targetMs*1.3&&this.sinceChange>1e3&&this.level<this.ladder.length-1?(this.level++,this.reset()):!t&&this.level>0&&this.goodFor>5e3&&this.sinceChange>6e3&&this.upgrades[this.level-1]<3&&(this.upgrades[this.level-1]++,this.level--,this.reset()))}force(e){this.level=Math.max(0,Math.min(this.ladder.length-1,e)),this.reset()}reset(){this.sinceChange=0,this.goodFor=0,this.ema=this.targetMs,this.onChange(this.scale)}};import*as St from"three";var pe=class{constructor(){this.W=1920;this.H=1080;this.x0=0;this.y0=0;this.x1=1920;this.y1=1080;this.w=1920;this.h=1080;this.scale=1;this.cam=new St.OrthographicCamera(0,1920,0,1080,-100,100)}resize(e,t){let r=Math.min(e/this.W,t/this.H);this.scale=r,this.w=e/r,this.h=t/r,this.x0=(this.W-this.w)/2,this.y0=(this.H-this.h)/2,this.x1=this.x0+this.w,this.y1=this.y0+this.h;let o=this.cam;o.left=this.x0,o.right=this.x1,o.top=this.y0,o.bottom=this.y1,o.updateProjectionMatrix()}toClip(e,t){return[(e-this.x0)/this.w*2-1,1-(t-this.y0)/this.h*2]}fromClip(e,t){return[this.x0+(e*.5+.5)*this.w,this.y0+(.5-t*.5)*this.h]}};import*as k from"three";var At=Math.PI*2,R=(n,e=0,t=1)=>n<e?e:n>t?t:n,Y=(n,e,t)=>n+(e-n)*t,A=(n,e,t)=>R((t-n)/(e-n)),bn=(n,e,t,r,o)=>Y(t,r,A(n,e,o)),P=n=>(n=R(n),n*n*(3-2*n)),Le=n=>(n=R(n),n*n*n*(n*(n*6-15)+10)),De=(n,e)=>1-Math.exp(-n*e),ee=n=>{let e=parseInt(n.replace("#",""),16);return[(e>>16&255)/255,(e>>8&255)/255,(e&255)/255]},gn=n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4),yn=(n,e,t)=>{let r=ee(n),o=ee(e);return"#"+r.map((a,i)=>Math.round(Y(a,o[i],R(t))*255)).map(a=>a.toString(16).padStart(2,"0")).join("")};var fe=class{constructor(e,t){this.gfx=e;this.view=t;this.scene=new k.Scene;this.scene.matrixWorldAutoUpdate=!0}add(...e){for(let t of e)this.scene.add(t.mesh??t);return e[0]}render(e){this.gfx.renderer.setRenderTarget(e),this.gfx.renderer.render(this.scene,this.view.cam)}},$t=`precision highp float;
in vec3 position;
uniform mat4 projectionMatrix;
uniform vec4 uRect; uniform float uRot;
out vec2 vUv; out vec2 vLocal;
void main(){
  vUv = position.xy + 0.5;
  vec2 half_ = uRect.zw * 0.5;
  vec2 q = position.xy * uRect.zw;
  float s = sin(uRot), c = cos(uRot);
  q = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  vLocal = position.xy * uRect.zw;
  gl_Position = projectionMatrix * vec4(uRect.xy + half_ + q, 0.0, 1.0);
}`,Qt=`precision highp float;
in vec2 vUv; in vec2 vLocal;
out vec4 fragColor;
uniform vec3 uColor; uniform float uAlpha, uTex, uRadius, uPx;
uniform sampler2D tMap; uniform vec4 uRect;
void main(){
  vec4 c = uTex > 0.5 ? texture(tMap, vec2(vUv.x, 1.0 - vUv.y)) : vec4(uColor, 1.0);
  float a = 1.0;
  if (uRadius > 0.0) {
    vec2 q = abs(vLocal) - uRect.zw * 0.5 + uRadius;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
    a = clamp(0.5 - d / uPx, 0.0, 1.0);
  }
  float A = c.a * a * uAlpha;
  fragColor = vec4(c.rgb * A, A);
}`,qe=class{constructor({x:e=0,y:t=0,w:r=10,h:o=10,color:s="#ffffff",map:a=null,order:i=0,radius:l=0}={}){this.mat=new k.RawShaderMaterial({vertexShader:$t,fragmentShader:Qt,glslVersion:k.GLSL3,transparent:!0,depthTest:!1,depthWrite:!1,side:k.DoubleSide,blending:k.CustomBlending,blendSrc:k.OneFactor,blendDst:k.OneMinusSrcAlphaFactor,blendSrcAlpha:k.OneFactor,blendDstAlpha:k.OneMinusSrcAlphaFactor,uniforms:{uRect:{value:new k.Vector4(e,t,r,o)},uRot:{value:0},uColor:{value:new k.Vector3(...ee(s))},uAlpha:{value:1},uTex:{value:a?1:0},tMap:{value:a},uRadius:{value:l},uPx:{value:1}}}),this.mesh=new k.Mesh(new k.PlaneGeometry(1,1),this.mat),this.mesh.frustumCulled=!1,this.mesh.renderOrder=i}set(e,t,r,o,s=0){return this.mat.uniforms.uRect.value.set(e,t,r,o),this.mat.uniforms.uRot.value=s,this}alpha(e){return this.mat.uniforms.uAlpha.value=e,this.mesh.visible=e>.001,this}color(e){return this.mat.uniforms.uColor.value.set(...ee(e)),this}map(e){return this.mat.uniforms.tMap.value=e,this.mat.uniforms.uTex.value=e?1:0,this}};import*as E from"three";var U=R,Z={linear:(n=>U(n)),inQuad:(n=>(n=U(n),n*n)),outQuad:(n=>(n=U(n),n*(2-n))),inOutQuad:(n=>(n=U(n),n<.5?2*n*n:1-2*(1-n)*(1-n))),inCubic:(n=>(n=U(n),n*n*n)),outCubic:(n=>(n=1-U(n),1-n*n*n)),inOutCubic:(n=>(n=U(n),n<.5?4*n*n*n:1-4*(1-n)**3)),outQuart:(n=>1-(1-U(n))**4),inOutQuart:(n=>(n=U(n),n<.5?8*n**4:1-8*(1-n)**4)),outQuint:(n=>1-(1-U(n))**5),outExpo:(n=>(n=U(n),n>=1?1:1-Math.pow(2,-10*n))),inOutExpo:(n=>(n=U(n),n<=0||n>=1?n:n<.5?Math.pow(2,20*n-10)/2:1-Math.pow(2,10-20*n)/2)),inOutSine:(n=>.5-.5*Math.cos(Math.PI*U(n))),outBack:(n,e=1.7)=>(n=U(n)-1,1+(e+1)*n*n*n+e*n*n),spring:(n,e=1.4,t=6)=>(n=Math.max(0,n),1-Math.exp(-t*n)*Math.cos(At*e*n))},Xt=(n,e,t,r=.5)=>{let o=t>1?e/(t-1)*r:0;return R((n-o)/(1-r))};function Yt(n=1){let e=n>>>0||2654435769;return()=>{e=e+2654435769>>>0;let t=e;return t=Math.imul(t^t>>>16,569420461),t=Math.imul(t^t>>>15,1935289751),t^=t>>>15,(t>>>0)/4294967296}}var te=n=>{let e=(n|0)^668265261;return e=Math.imul(e^e>>>15,2246822507),e=Math.imul(e^e>>>13,3266489909),((e^e>>>16)>>>0)/4294967296},Re=n=>{let e=Math.floor(n),t=n-e,r=t*t*(3-2*t);return(te(e)*(1-r)+te(e+1)*r)*2-1};var Ge=(n,e)=>`${n.style??"normal"} ${n.weight} ${e}px ${n.raw?n.family:`"${n.family}", Arial, sans-serif`}`;async function ze(n){await Promise.all(n.map(async e=>{try{let t=new FontFace(e.family,`url(${e.url})`,e.descriptors??{});await t.load(),document.fonts.add(t)}catch(t){console.warn("font failed",e.family,t.message)}}))}var Zt=`precision highp float;
in vec3 position;
in vec4 aRect, aUv, aMove, aLook, aColor, aBox;
uniform mat4 projectionMatrix, modelMatrix, viewMatrix;
out vec2 vUv; out vec4 vColor; out float vBlur; out float vClip; out vec2 vPos; out vec2 vBox;
flat out vec4 vCell;
void main(){
  vec2 c = aRect.xy + aRect.zw * 0.5;
  vec2 q = position.xy * aRect.zw * aBox.zw * aMove.w;
  q.x -= q.y * aLook.z;
  float s = sin(aMove.z), k = cos(aMove.z);
  q = vec2(q.x * k - q.y * s, q.x * s + q.y * k);
  vec2 p = c + q + aMove.xy;
  vUv = aUv.xy + (position.xy + 0.5) * aUv.zw;
  vCell = vec4(aUv.xy, aUv.xy + aUv.zw);
  vColor = aColor;
  vBlur = aLook.y;
  vClip = aLook.w;
  vPos = p;
  vBox = aBox.xy;
  vColor.a *= aLook.x;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 0.0, 1.0);
}`,Jt=`precision highp float;
in vec2 vUv; in vec4 vColor; in float vBlur; in float vClip; in vec2 vPos; in vec2 vBox;
flat in vec4 vCell;
out vec4 fragColor;
uniform sampler2D tAtlas; uniform vec2 uTexel; uniform float uAlpha, uPpu, uLinear, uGain;
float tapA(vec2 u){ return (any(lessThan(u, vCell.xy)) || any(greaterThan(u, vCell.zw))) ? 0.0 : texture(tAtlas, u).a; }
void main(){
  if (vClip > 0.5 && (vPos.y < vBox.x || vPos.y > vBox.y)) discard;
  float rad = vBlur * uPpu; // in atlas texels
  float a;
  if (rad < 0.4) a = tapA(vUv);
  else {
    a = 0.0;
    for (int i = 0; i < 24; i++) {
      float f = (float(i) + 0.5) / 24.0;
      float th = float(i) * 2.39996323;
      a += tapA(vUv + vec2(cos(th), sin(th)) * sqrt(f) * rad * uTexel);
    }
    a /= 24.0;
  }
  a *= vColor.a * uAlpha;
  vec3 c = vColor.rgb;
  if (uLinear > 0.5) c = mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)) * uGain;
  fragColor = vec4(c * a, a);
}`,me=document.createElement("canvas").getContext("2d"),de=class{constructor(e,t){this.fonts=e;this.getPpu=t;this.blocks=new Set}css(e,t){let r=this.fonts[e]??this.fonts.default??{family:"Arial",weight:400,raw:!0};return Ge(r,t)}block(e,t){return new ke(this,e,t)}refresh(){for(let e of this.blocks)e.reraster(!0)}},Ue=24,ke=class{constructor(e,t,r={}){this.engine=e;this.text="";this.glyphs=[];this.lines=[];this.width=0;this.height=0;this.words=0;this.box={x:0,y:0,w:0,h:0};this.alpha=1;this.scale=1;this.rotation=0;this.canvas=document.createElement("canvas");this.cap=0;this.ppu=0;this.fn=null;this.mod={dx:0,dy:0,rot:0,scale:1,sx:1,sy:1,skew:0,blur:0,alpha:1,clip:0,r:0,g:0,b:0};this.o={x:0,y:0,size:48,font:"default",color:"#ffffff",align:"left",valign:"baseline",leading:1.2,tracking:0,maxWidth:0,order:10,oversample:2,...r},this.x=this.o.x,this.y=this.o.y,this.tex=new E.CanvasTexture(this.canvas),this.tex.flipY=!1,this.tex.generateMipmaps=!1,this.tex.minFilter=this.tex.magFilter=E.LinearFilter,this.mat=new E.RawShaderMaterial({vertexShader:Zt,fragmentShader:Jt,glslVersion:E.GLSL3,transparent:!0,depthTest:!1,depthWrite:!1,side:E.DoubleSide,blending:E.CustomBlending,blendSrc:E.OneFactor,blendDst:E.OneMinusSrcAlphaFactor,blendSrcAlpha:E.OneFactor,blendDstAlpha:E.OneMinusSrcAlphaFactor,uniforms:{tAtlas:{value:this.tex},uTexel:{value:new E.Vector2(1,1)},uAlpha:{value:1},uPpu:{value:1},uLinear:{value:0},uGain:{value:1}}});let o=new E.InstancedBufferGeometry;this.mesh=new E.Mesh(o,this.mat),this.mesh.frustumCulled=!1,this.mesh.renderOrder=this.o.order,this.mesh.onBeforeRender=()=>{this.sync(),this.mesh.updateMatrixWorld()},e.blocks.add(this),this.set(t)}set(e){let t=typeof e=="string"?e:JSON.stringify(e),r=typeof this.text=="string"?this.text:JSON.stringify(this.text);return t===r&&this.glyphs.length?this:(this.text=e,this.layout(),this.reraster(!0),this.apply(),this)}style(e){Object.assign(this.o,e),"x"in e&&(this.x=e.x),"y"in e&&(this.y=e.y);let t=this.text;return this.text="",this.set(t)}layout(){let e=this.o,t=typeof this.text=="string"?[{t:this.text}]:this.text,r=[],o=0;for(let f of t)for(let d of f.t)r.push({ch:d,size:f.size??e.size,font:f.font??e.font,color:f.color??e.color,ci:o++});let s=[[]];for(let f of r)f.ch===`
`?s.push([]):s[s.length-1].push(f);let a=f=>{let d=[],b=0,x=0;for(;x<f.length;){let T=x;for(;T<f.length&&f[T].font===f[x].font&&f[T].size===f[x].size;)T++;me.font=this.engine.css(f[x].font,f[x].size);let V="";for(let M=x;M<T;M++)d[M]=b+me.measureText(V).width+(M-x)*e.tracking*f[M].size,V+=f[M].ch;b+=me.measureText(V).width+(T-x)*e.tracking*f[x].size,x=T}let F=b-(f.length?e.tracking*f[f.length-1].size:0);return{xs:d,w:F}};if(e.maxWidth>0){let f=[];for(let d of s){let b=[],x=[],F=()=>{if(!x.length)return;let T=b.concat(x);if(b.length&&a(T).w>e.maxWidth){for(;b.length&&b[b.length-1].ch===" ";)b.pop();for(f.push(b);x.length&&x[0].ch===" ";)x.shift();b=x}else b=T;x=[]};for(let T of d)T.ch===" "?(F(),x=[T],F()):x.push(T);F(),f.push(b)}s=f}let i=s.map(f=>Math.max(e.size,...f.map(d=>d.size))*e.leading),l=i.reduce((f,d)=>f+d,0),u=s[0]?.length?Math.max(...s[0].map(f=>f.size)):e.size,c=u*.8,h=e.valign==="baseline"?-c-(i[0]-u)/2:e.valign==="top"?0:e.valign==="middle"?-l/2:-l;this.glyphs=[],this.lines=[],this.width=0;let p=0,m=-1;s.forEach((f,d)=>{let{xs:b,w:x}=a(f),F=e.align==="center"?-x/2:e.align==="right"?-x:0,T=i[d],V=f.length?Math.max(...f.map(z=>z.size)):e.size,M=h+(T-V)/2+V*.8;this.lines.push({x:F,w:x,top:h,bottom:h+T,baseline:M}),this.width=Math.max(this.width,x);let N=!1;f.forEach((z,Te)=>{if(z.ch===" "){N=!1;return}N||(m++,N=!0),me.font=this.engine.css(z.font,z.size);let oe=me.measureText(z.ch).width;this.glyphs.push({ch:z.ch,n:p++,ci:z.ci,line:d,word:m,x:F+b[Te],y:M,adv:oe,size:z.size,font:z.font,color:ee(z.color),cx:F+b[Te]+oe/2,cy:M-z.size*.35,lineTop:h,lineBottom:h+T,rect:[0,0,0,0],uv:[0,0,0,0]})}),h+=T}),this.words=m+1,this.height=l;let v=e.align==="center"?-this.width/2:e.align==="right"?-this.width:0;if(this.box={x:v,y:this.lines[0]?.top??0,w:this.width,h:l},this.glyphs.length>this.cap||!this.buf){this.cap=Math.max(16,Math.ceil(this.glyphs.length*1.25));let f=new E.InstancedBufferGeometry,d=new E.PlaneGeometry(1,1),b=d.getAttribute("position");for(let x=0;x<b.count;x++)b.setY(x,-b.getY(x));f.index=d.index,f.setAttribute("position",b),this.buf=new E.InstancedInterleavedBuffer(new Float32Array(this.cap*Ue),Ue,1),this.buf.setUsage(E.DynamicDrawUsage),["aRect","aUv","aMove","aLook","aColor","aBox"].forEach((x,F)=>f.setAttribute(x,new E.InterleavedBufferAttribute(this.buf,4,F*4))),f.boundingSphere=new E.Sphere(new E.Vector3,1e9),this.mesh.geometry.dispose(),this.mesh.geometry=f}this.mesh.geometry.instanceCount=this.glyphs.length}reraster(e=!1){let t=Math.min(6,this.engine.getPpu()*this.o.oversample);if(!e&&Math.abs(t-this.ppu)<.001)return;this.ppu=t;let r=p=>p.size*.28+2,o=0;for(let p of this.glyphs)o+=(p.adv+2*r(p))*(p.size*1.3+2*r(p));let s=Math.min(8192,Math.max(64,Math.ceil(Math.sqrt(o*t*t)*1.2+32))),a=1,i=1,l=0,u=[];for(let p of this.glyphs){let m=Math.ceil((p.adv+2*r(p))*t),v=Math.ceil((p.size*1.3+2*r(p))*t);a+m+1>s&&(a=1,i+=l+1,l=0),u.push([a,i,m,v]),a+=m+1,l=Math.max(l,v)}let c=Math.max(4,i+l+1);(this.canvas.width!==s||this.canvas.height!==c)&&(this.canvas.width=s,this.canvas.height=c,this.tex.dispose());let h=this.canvas.getContext("2d");h.clearRect(0,0,s,c),h.fillStyle="#fff",h.textBaseline="alphabetic",this.glyphs.forEach((p,m)=>{let[v,f,d,b]=u[m],x=r(p),F=p.size*1;h.font=this.engine.css(p.font,p.size*t),h.fillText(p.ch,v+x*t,f+(x+F)*t),p.rect=[p.x-x,p.y-F-x,d/t,b/t],p.uv=[v/s,f/c,d/s,b/c]}),this.tex.needsUpdate=!0,this.mat.uniforms.uTexel.value.set(1/s,1/c),this.mat.uniforms.uPpu.value=t,this.apply()}sync(){this.mat.uniforms.uAlpha.value=this.alpha,this.mesh.position.set(this.x,this.y,0),this.mesh.scale.setScalar(this.scale),this.mesh.rotation.z=this.rotation}animate(e=this.fn){return this.fn=e,this.apply(),this}apply(){if(!this.buf)return;let e=this.buf.array,t=this.mod;for(let r of this.glyphs){t.dx=t.dy=t.rot=t.skew=t.blur=t.clip=0,t.scale=t.sx=t.sy=t.alpha=1,t.r=r.color[0],t.g=r.color[1],t.b=r.color[2],this.fn&&this.fn(r,t,this);let o=r.n*Ue;e[o]=r.rect[0],e[o+1]=r.rect[1],e[o+2]=r.rect[2],e[o+3]=r.rect[3],e[o+4]=r.uv[0],e[o+5]=r.uv[1],e[o+6]=r.uv[2],e[o+7]=r.uv[3],e[o+8]=t.dx,e[o+9]=t.dy,e[o+10]=t.rot,e[o+11]=t.scale,e[o+12]=t.alpha,e[o+13]=t.blur,e[o+14]=t.skew,e[o+15]=t.clip,e[o+16]=t.r,e[o+17]=t.g,e[o+18]=t.b,e[o+19]=1,e[o+20]=r.lineTop-r.size*.1,e[o+21]=r.lineBottom+r.size*.15,e[o+22]=t.sx,e[o+23]=t.sy}this.buf.needsUpdate=!0,this.mesh.visible=this.alpha>.001&&this.glyphs.length>0}show(e,t={}){return this.alpha=e>0&&(t.exit??0)<1?1:0,this.alpha?this.animate(this.revealFn(e,t)):(this.mesh.visible=!1,this.fn=null,this)}revealFn(e,{style:t="rise",by:r="glyph",stagger:o=.5,exit:s=0,exitStyle:a,seed:i=1}={}){let l=r==="word"?this.words:r==="line"?this.lines.length:this.glyphs.length,u=a??t;return(c,h)=>{let p=r==="word"?c.word:r==="line"?c.line:c.n,m=l>1?p/(l-1)*o:0,v=R((e-m)/(1-o)),f=R((s-m)/(1-o));Ct(t,v,c,h,i,!1),f>0&&Ct(u,f,c,h,i,!0)}}in3D(e=.01,t=1){this.mat.uniforms.uLinear.value=1,this.mat.uniforms.uGain.value=t;let r=new E.Group;return r.scale.set(e,-e,e),r.add(this.mesh),r}dispose(){this.engine.blocks.delete(this),this.tex.dispose(),this.mat.dispose(),this.mesh.geometry.dispose()}};function Ct(n,e,t,r,o,s){let a=s?Z.inCubic(e):Z.outQuart(e),i=s?a:1-a;switch(n){case"rise":r.clip=1,r.dy+=(s?-1:1)*i*t.size*1.1,s&&e>=1&&(r.alpha=0),!s&&e<=0&&(r.alpha=0);break;case"fade":r.alpha*=1-i;break;case"blur":r.alpha*=Z.outQuad(1-i),r.blur+=i*t.size*.3,r.dx+=(s?-1:1)*i*t.size*.15;break;case"type":r.alpha*=s?e<1?1:0:e>0?1:0;break;case"drift":r.alpha*=1-i,r.dy+=i*t.size*.35,r.blur+=i*t.size*.08;break;case"settle":{let l=s?1-a:Z.outBack(e,1.6);r.alpha*=R(s?1-e*1.5:e*2),r.scale*=.6+.4*l,r.dy+=(1-l)*t.size*.2;break}case"scatter":{let l=te(t.n*7+o*131)*Math.PI*2,u=i*t.size*(2+4*te(t.n*3+o));r.dx+=Math.cos(l)*u,r.dy+=Math.sin(l)*u,r.rot+=i*(te(t.n+9)-.5)*2.5,r.alpha*=1-i;break}}}var er=3,tr=2.4;function Ve(n){let e=n.length,t={t:0,dt:0,beat:0,n:e,p:new Array(e).fill(0),sinceArr:new Array(e).fill(0),enter:1,exit:0,dir:1,q:1,seeking:!1,at:r=>t.p[r]*n[r].dur,win:(r,o,s,a=Z.inOutCubic)=>a(R((t.p[r]*n[r].dur-o)/Math.max(1e-4,s-o))),since:r=>t.sinceArr[r]};return t}function Ie(n,e,t){n.dt=t,n.t+=t,n.seeking=!1;for(let r=0;r<n.n;r++){let o=e[r];r<=n.beat?(n.sinceArr[r]+=t,n.sinceArr[r]>=(o.delay??0)&&(n.p[r]=Math.min(1,n.p[r]+t/o.dur*(r<n.beat?er:1)))):(n.sinceArr[r]=0,n.p[r]=Math.max(0,n.p[r]-t/o.dur*tr))}}function Oe(n,e,t,r){let o=0;for(let s=0;s<n.n;s++){let a=e[s];if(s<t){let i=(a.delay??0)+a.dur+(a.hold??0);n.p[s]=1,n.sinceArr[s]=1e3,o+=i}else s===t?(n.sinceArr[s]=r,n.p[s]=R((r-(a.delay??0))/a.dur),o+=r):(n.p[s]=0,n.sinceArr[s]=0)}n.beat=t,n.t=o,n.dt=0,n.seeking=!0}var Ne=n=>(n.delay??0)+n.dur+(n.hold??3);var Me=class{constructor(e,t,r,o){this.def=e;this.index=t;this.ctx=r;this.gfx=o;this.inst=null;this.ready=!1;this.parked=!1;this.initP=null;this.s=Ve(e.beats)}init(){return this.ready?Promise.resolve():this.initP?this.initP:(this.initP=(async()=>{this.gfx.owner=this;let e;try{this.inst=this.def.create(this.ctx),e=this.inst.init?.()}finally{this.gfx.owner=null}e&&await e,this.ready=!0})(),this.initP)}park(e){!this.ready||this.parked===e||(this.parked=e,this.gfx.park(this,e),e||this.inst.resize?.())}reset(e=0,t=!1){let r=this.s;r.t=0,r.beat=e,r.enter=1,r.exit=0,r.dir=1;for(let o=0;o<r.n;o++){let s=t?o<=e:o<e;r.p[o]=s?1:0,r.sinceArr[o]=s?1e3:0}}step(e){Ie(this.s,this.def.beats,e),this.inst.update(this.s)}seek(e,t){Oe(this.s,this.def.beats,e,t),this.inst.update(this.s)}render(e){this.inst.render(e,this.s)}};var ve=class{constructor(e){this.o=e;this.view=new pe;this.cur=-1;this.trans=null;this.paused=!1;this.auto=!1;this.time=0;this.black=0;this.blackTarget=0;this.tInst=new Map;this.listeners=new Map;this.lastFrame=0;this.mouseT={x:0,y:0};this.raf=0;this.test={seek:async(e,t,r)=>{let o=this.hosts.findIndex(a=>a.def.id===e),s=this.hosts[o];await s.init(),s.park(!1),this.trans=null,this.cur=o,s.s.enter=1,s.s.exit=0,s.seek(t,r),this.render()},trans:async(e,t,r)=>{let o=this.hosts.findIndex(h=>h.def.id===e),s=this.hosts[o-1],a=this.hosts[o];await s.init(),await a.init(),s.park(!1),a.park(!1);let i=s.s.n-1;s.seek(i,Ne(s.def.beats[i])+30);let l=a.def.enterWith??"fade",{T:u,def:c}=this.transition(l);this.cur=o-1,this.trans={from:o-1,to:o,name:l,T:u,def:c,t:t*c.duration,dur:c.duration,progress:t,speed:1,reverse:!1},a.s.enter=t,s.s.exit=t,a.seek(0,r??t*c.duration),a.s.enter=t,s.s.exit=t,a.inst.update(a.s),s.inst.update(s.s),this.render(),this.trans=null},read:()=>this.gfx.readCanvas(),size:()=>[this.gfx.canvasW,this.gfx.canvasH],step:(e,t=1)=>{for(let r=0;r<t;r++)this.update(e);this.render()}};this.fixedSize=e.fixedSize,this.gfx=new ce(e.canvas,{preserve:!!e.headless}),this.type=new de(e.fonts,()=>this.view.scale),this.resizeNow(!1),this.post=new he(this.gfx);let t=this.gfx;this.ctx={THREE:We,gfx:t,view:this.view,type:this.type,audio:e.audio,mouse:{x:0,y:0},headless:!!e.headless,text:(r,o)=>this.type.block(r,o),layer:()=>new fe(t,this.view),sfx:(r,o)=>e.audio.hit(r,o),snapshots:{},post:this.post,deck:this},this.A=t.target({}),this.B=t.target({}),this.OUT=t.target({}),this.hosts=e.scenes.map((r,o)=>new Me(r,o,this.ctx,t)),this.quality=new we(1e3/60,()=>{this.resizeNow(),this.emit("quality")}),e.headless&&(this.quality.enabled=!1)}on(e,t){return(this.listeners.get(e)??this.listeners.set(e,[]).get(e)).push(t),this}emit(e){for(let t of this.listeners.get(e)??[])t()}get current(){return this.hosts[this.cur]}info(){let e=this.hosts[this.trans?this.trans.to:this.cur];return{scene:e?.def.id??"",title:e?.def.title??"",index:e?.index??0,beat:e?.s.beat??0,beats:e?.def.beats.length??0,notes:e?.def.notes?.[e.s.beat]??"",paused:this.paused,auto:this.auto,quality:this.quality.scale,transition:this.trans?this.trans.name:null}}resizeNow(e=!0){let t=this.o.canvas,r,o;if(this.fixedSize)[r,o]=this.fixedSize;else{let l=Math.min(window.devicePixelRatio||1,2);r=Math.round((t.clientWidth||innerWidth)*l),o=Math.round((t.clientHeight||innerHeight)*l);let u=this.o.maxPixels??2560*1440,c=Math.min(1,Math.sqrt(u/(r*o)));r=Math.round(r*c),o=Math.round(o*c)}let s=this.quality?.scale??1,a=Math.max(2,Math.round(r*s)),i=Math.max(2,Math.round(o*s));if(this.view.resize(a,i),this.gfx.resize(a,i,r,o),!!e){this.type.refresh();for(let l of this.hosts)l.ready&&!l.parked&&l.inst.resize?.()}}transition(e){let t=this.tInst.get(e),r=this.o.transitions[e]??this.o.transitions.fade;if(!t){this.gfx.owner=r;try{t=r.create(this.ctx)}finally{this.gfx.owner=null}this.tInst.set(e,t)}return this.gfx.park(r,!1),{T:t,def:r}}schedule(){this.hosts.forEach((t,r)=>t.park(Math.abs(r-this.cur)>1&&!(this.trans&&(r===this.trans.from||r===this.trans.to))));let e=new Set([this.cur,this.cur+1].map(t=>this.o.scenes[t]?.enterWith).filter(Boolean));for(let[t]of this.tInst){let r=this.o.transitions[t];r&&this.gfx.park(r,!e.has(t)&&!(this.trans&&this.trans.name===t))}}async warmAll(e){let t=this.A,r=this.hosts.length;this.o.audio.quiet=!0;for(let o=0;o<r;o++){let s=this.hosts[o];await s.init(),s.park(!1);for(let a=0;a<s.s.n;a++)for(let i of[.5,1])s.seek(a,(s.def.beats[a].delay??0)+s.def.beats[a].dur*i),s.render(t);if(o>0){let a=this.hosts[o-1],{T:i}=this.transition(s.def.enterWith??"fade");a.seek(a.s.n-1,1e3),a.render(this.A);for(let l of[.1,.5,.9])s.seek(0,0),s.s.enter=l,s.inst.update(s.s),s.render(this.B),i.render({from:this.A,to:this.B,out:this.OUT,p:l,fromScene:a.inst,toScene:s.inst,fromState:a.s,toState:s.s,time:0})}s.reset(0),e?.((o+1)/r),await new Promise(a=>setTimeout(a,0))}this.gfx.gl.finish(),this.o.audio.quiet=!1}async start(e=0,t=0){let r=typeof e=="number"?e:Math.max(0,this.hosts.findIndex(s=>s.def.id===e)),o=this.hosts[r];if(await o.init(),o.park(!1),o.reset(t,!1),o.inst.enter?.(o.s),this.cur=r,this.schedule(),this.emit("change"),!this.o.headless){this.lastFrame=performance.now();let s=a=>{this.raf=requestAnimationFrame(s),this.frame(a)};this.raf=requestAnimationFrame(s)}}advance(){if(this.trans){this.trans.speed=3;return}let e=this.current;e&&(e.s.beat<e.s.n-1?(e.s.beat++,e.s.dir=1,this.emit("change")):this.cur<this.hosts.length-1?this.go(this.cur+1):this.auto&&this.setAuto(!1))}back(){if(this.trans){this.trans.speed=3;return}let e=this.current;e&&(e.s.dir=-1,e.s.beat>0?(e.s.beat--,this.emit("change")):this.cur>0&&this.go(this.cur-1,{reverse:!0,beat:this.hosts[this.cur-1].s.n-1}))}async go(e,{reverse:t=!1,beat:r=0,with:o}={}){if(e===this.cur||e<0||e>=this.hosts.length||this.trans)return;let s=this.hosts[e];await s.init(),s.park(!1),s.reset(r,t),s.inst.enter?.(s.s);let a=t?this.hosts[this.cur]:s,i=o??a.def.enterWith??"fade",{T:l,def:u}=this.transition(i);this.captureIndex(this.cur);let c=u.duration*(t?.6:1);this.trans={from:this.cur,to:e,name:i,T:l,def:u,t:0,dur:c,progress:0,speed:1,reverse:t},l.start?.(),this.o.audio.transition(i,{dur:c,reverse:t}),this.schedule(),this.emit("change")}jump(e,t=0){let r=typeof e=="number"?e:this.hosts.findIndex(o=>o.def.id===e);r<0||(this.trans=null,this.hosts[r].init().then(()=>{let o=this.hosts[r];o.park(!1),o.reset(t,!1),o.inst.enter?.(o.s),this.cur=r,this.schedule(),this.emit("change")}))}restart(){this.paused=!1,this.jump(0,0),this.emit("pause")}setAuto(e){this.auto=e,e&&this.paused&&this.togglePause(!1),this.emit("auto")}togglePause(e=!this.paused){this.paused=e,this.emit("pause")}toggleBlack(){this.blackTarget=this.blackTarget?0:1}pointer(e,t){this.mouseT.x=e,this.mouseT.y=t}snapshot(e){let t=this.hosts.findIndex(s=>s.def.id===e);if(t<0||!this.hosts[t].ready)return null;let r=this.hosts[t],o=r.parked;return o&&r.park(!1),this.captureIndex(t),o&&r.park(!0),this.ctx.snapshots[e]??null}captureIndex(e){let t=this.hosts[e];if(!t?.ready)return;let r=this.ctx.snapshots[t.def.id];if(!r){let o=this.gfx.owner;this.gfx.owner=null,r=this.ctx.snapshots[t.def.id]=this.gfx.target({w:640,h:360,type:We.UnsignedByteType}),this.gfx.owner=o}t.render(this.A),this.gfx.copy(this.A,r)}finishTransition(){let e=this.trans,t=this.hosts[e.from],r=this.hosts[e.to];t.s.exit=0,r.s.enter=1,t.inst.exit?.(t.s),this.cur=e.to,this.trans=null,this.schedule(),this.emit("change")}update(e){let t=this.ctx.mouse,r=De(4,e);t.x+=(this.mouseT.x-t.x)*r,t.y+=(this.mouseT.y-t.y)*r,this.black+=(this.blackTarget-this.black)*De(6,e||1/60);let o=this.paused?0:e;this.time+=o;let s=this.trans;if(s){s.t+=o*s.speed,s.progress=R(s.t/s.dur);let i=this.hosts[s.from],l=this.hosts[s.to],u=s.reverse?1-s.progress:s.progress,c=s.reverse?l:i,h=s.reverse?i:l;s.def.linked!==!1&&(h.s.enter=u,c.s.exit=u),i.s.q=l.s.q=this.quality.scale,i.step(o),l.step(o),s.progress>=1&&this.finishTransition()}else if(this.cur>=0){let i=this.current;if(i.s.q=this.quality.scale,i.step(o),this.auto&&!this.paused){let l=i.def.beats[i.s.beat];i.s.sinceArr[i.s.beat]>Ne(l)&&this.advance()}}let a=this.hosts[this.trans?this.trans.to:this.cur];a&&this.o.audio.update(o,a.def.id,a.s.beat)}render(){if(this.cur<0)return;let e=this.A,t=this.trans;if(t){let r=this.hosts[t.from],o=this.hosts[t.to],s=t.reverse?o:r,a=t.reverse?r:o;s.render(this.A),a.render(this.B),t.T.render({from:this.A,to:this.B,out:this.OUT,p:t.reverse?1-t.progress:t.progress,fromScene:s.inst,toScene:a.inst,fromState:s.s,toState:a.s,time:this.time}),e=this.OUT}else this.current.render(this.A);this.gfx.present(e,{time:this.time,black:this.black})}frame(e){let t=e-this.lastFrame;this.lastFrame=e,!document.hidden&&(this.quality.frame(t,!!this.trans),this.update(Math.min(.05,Math.max(0,t/1e3))),this.render())}};var rr=[["Next","\u2192  Space  click"],["Back","\u2190"],["Play by itself","A"],["Pause / resume","P  K"],["Restart","R"],["Full screen","F"],["Sound on / off","M"],["Black screen","B"],["This help","H  ?"]];function Ft(n,e,t,r){let o=(f,d="")=>{let b=document.createElement("div");return b.className=f,b.innerHTML=d,b},s=f=>{let d=o("ce-toast",f);r.append(d),requestAnimationFrame(()=>d.classList.add("on")),setTimeout(()=>d.classList.remove("on"),1300),setTimeout(()=>d.remove(),1800)},a=null,i=()=>{if(a){a.remove(),a=null;return}a=o("ce-help",rr.map(([f,d])=>`<b>${f}</b><span>${d}</span>`).join("")),r.append(a)},l=o("ce-badge","Paused");r.append(l),n.on("pause",()=>l.classList.toggle("on",n.paused));let u=f=>{if(f.metaKey||f.ctrlKey||f.altKey)return;e.unlock();let d=f.key;["ArrowRight","ArrowDown"," ","PageDown","Enter"].includes(d)?(f.preventDefault(),f.repeat||n.advance()):["ArrowLeft","ArrowUp","PageUp","Backspace"].includes(d)?(f.preventDefault(),f.repeat||n.back()):d==="a"||d==="A"?(n.setAuto(!n.auto),s(n.auto?"Playing by itself":"Manual")):d==="p"||d==="P"||d==="k"||d==="K"?(n.togglePause(),s(n.paused?"Paused":"Playing")):d==="r"||d==="R"||d==="Home"?(n.restart(),s("From the top")):d==="End"?n.jump(n.hosts.length-1):d==="f"||d==="F"?document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>s("Full screen not available")):d==="m"||d==="M"?(e.mute(),s(e.muted?"Sound off":"Sound on")):d==="b"||d==="B"||d==="."?n.toggleBlack():(d==="h"||d==="H"||d==="?"||d==="Escape"&&a)&&i()};addEventListener("keydown",u);let c=0,h=0,p=0;t.addEventListener("pointerdown",f=>{e.unlock(),c=f.clientX,h=f.clientY,p=performance.now()}),t.addEventListener("pointerup",f=>{let d=f.clientX-c,b=f.clientY-h;if(Math.abs(d)>50&&Math.abs(d)>Math.abs(b)){d<0?n.advance():n.back();return}Math.abs(d)<10&&Math.abs(b)<10&&performance.now()-p<600&&f.button===0&&n.advance()}),t.addEventListener("contextmenu",f=>{f.preventDefault(),n.back()}),addEventListener("pointermove",f=>{let d=t.getBoundingClientRect();n.pointer((f.clientX-d.left)/d.width*2-1,1-(f.clientY-d.top)/d.height*2),document.body.classList.remove("ce-idle"),clearTimeout(m),m=setTimeout(()=>document.body.classList.add("ce-idle"),2200)});let m=setTimeout(()=>document.body.classList.add("ce-idle"),2200);addEventListener("resize",()=>n.resizeNow());let v=()=>{let f=n.info();try{history.replaceState(null,"",`#${f.scene}${f.beat?"-"+(f.beat+1):""}`)}catch{}};return n.on("change",v),{toast:s,toggleHelp:i}}var Pt=`
html,body{margin:0;height:100%;background:#000;overflow:hidden}
#stage{position:fixed;inset:0;width:100%;height:100%;display:block;outline:none;touch-action:none}
#ui{position:fixed;inset:0;pointer-events:none;font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color:#eef0f4}
#ui>*{pointer-events:auto}
body.ce-idle{cursor:none}
.ce-toast{position:absolute;left:50%;bottom:36px;transform:translateX(-50%);background:rgba(14,16,22,.88);padding:8px 16px;border-radius:6px;opacity:0;transition:opacity .35s}
.ce-toast.on{opacity:1}
.ce-badge{position:absolute;top:20px;right:24px;background:rgba(14,16,22,.8);padding:4px 10px;border-radius:4px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;opacity:0;transition:opacity .3s}
.ce-badge.on{opacity:1}
.ce-help{position:absolute;right:24px;bottom:24px;background:rgba(14,16,22,.92);padding:18px 22px;border-radius:8px;display:grid;grid-template-columns:auto auto;gap:5px 22px;max-width:calc(100vw - 48px)}
.ce-help b{font-weight:600}.ce-help span{color:#a8afbd;font-variant-numeric:tabular-nums}
.ce-load{position:absolute;inset:0;display:grid;place-content:center;gap:14px;background:#fff;color:#444;font:17px Arial,Helvetica,sans-serif}
.ce-load p{margin:0;text-align:center}
.ce-load div{width:min(320px,70vw);height:12px;border:1px solid #a0a0a0;background:#eee}
.ce-load i{display:block;height:100%;width:0;background:#4472c4}
.ce-start{margin-top:6px;justify-self:center;font:15px Arial,Helvetica,sans-serif;color:#666}
.ce-error{position:absolute;inset:0;display:grid;place-content:center;background:#111;color:#ddd;padding:24px;text-align:center}
`;var xe=class{constructor(e){this.entries=e;this.done=new Map;this.urgent=[];this.active=null;this.timer=null;this.onReady=()=>{};this.queue=Object.keys(e).sort((t,r)=>e[t].prio-e[r].prio)}get(e){return this.done.get(e)??null}has(e){return!!this.done.get(e)}need(e){!this.done.has(e)&&this.entries[e]&&this.active?.key!==e&&!this.urgent.includes(e)&&this.urgent.push(e)}stats(){return{baked:this.done.size,total:Object.keys(this.entries).length}}begin(e){try{let t=this.entries[e].make();t&&typeof t.next=="function"?this.active={key:e,it:t}:this.finish(e,t)}catch(t){console.warn("bank",e,t),this.done.set(e,null)}}finish(e,t){this.done.set(e,t),this.active=null,t&&this.onReady(e,t)}stepActive(){let e=this.active;try{let t=e.it.next();t.done&&this.finish(e.key,t.value)}catch(t){console.warn("bank",e.key,t),this.finish(e.key,null)}}nextKey(){for(;this.urgent.length;){let e=this.urgent.shift();if(!this.done.has(e))return e}for(;this.queue.length;){let e=this.queue.shift();if(!this.done.has(e))return e}return null}work(e){let t=performance.now();do if(this.active)this.stepActive();else{let r=this.nextKey();if(!r)return!1;this.begin(r)}while(performance.now()-t<e);return!0}sync(e){if(this.done.has(e)||!this.entries[e])return this.get(e);let t=this.active;for(this.active=null,this.begin(e);this.active&&this.active.key===e;)this.stepActive();return this.active=t,this.get(e)}all(){for(;this.work(1e9););}run(e=12,t=4){if(this.timer)return;let r=()=>{this.timer=this.work(this.urgent.length?t*2:t)?setTimeout(r,e):null};this.timer=setTimeout(r,200)}};var Bt={};se(Bt,{SR:()=>nr,SVF:()=>re,TAU:()=>ae,buf:()=>L,filteredNoise:()=>H,finish:()=>O,loopNoise:()=>sr,loopPad:()=>or,noiseGen:()=>D,partial:()=>_e,resampleTo:()=>Ke,reverbIR:()=>je,sweep:()=>j});var nr=48e3,ae=Math.PI*2,L=(n,e=1,t=48e3)=>Array.from({length:e},()=>new Float32Array(Math.ceil(n*t)));function D(n=1){let e=n*2654435761>>>0||1;return()=>(e^=e<<13,e>>>=0,e^=e>>>17,e^=e<<5,e>>>=0,e/4294967296*2-1)}var re=class{constructor(e=1e3,t=.707,r=48e3){this.sr=r;this.ic1=0;this.ic2=0;this.g=0;this.k=1;this.lp=0;this.bp=0;this.hp=0;this.set(e,t)}set(e,t=.707){this.g=Math.tan(Math.PI*Math.min(e,this.sr*.45)/this.sr),this.k=1/t}run(e){let t=this.g,r=this.k,o=1/(1+t*(t+r)),s=t*o,a=t*s,i=e-this.ic2,l=o*this.ic1+s*i,u=this.ic2+s*this.ic1+a*i;return this.ic1=2*l-this.ic1,this.ic2=2*u-this.ic2,this.lp=u,this.bp=l,this.hp=e-r*l-u,u}};function _e(n,e,t,r,{at:o=0,attack:s=.002,phase:a=0,sr:i=48e3}={}){if(e<=0||e>i*.45)return;let l=Math.floor(o*i),u=Math.min(n.length-l,Math.ceil(r*1.2*i)),c=Math.exp(-6.91/(r*i)),h=ae*e/i,p=Math.max(1,s*i),m=t;for(let v=0;v<u;v++){let f=v<p?v/p:1;n[l+v]+=Math.sin(a+h*v)*m*f,m*=c}}function H(n,e,{at:t=0,dur:r=.1,mode:o="bp",freq:s=c=>1e3,q:a=.8,env:i=c=>1,gain:l=1,sr:u=48e3}){let c=new re(s(0),a,u),h=Math.floor(t*u),p=Math.floor(r*u);for(let m=0;m<p&&h+m<n.length;m++){let v=m/p;(m&31)===0&&c.set(s(v),a),c.run(e()),n[h+m]+=c[o]*i(v)*l}}function j(n,{at:e=0,dur:t=.2,freq:r=i=>440,env:o=i=>1,gain:s=1,sr:a=48e3}){let i=Math.floor(e*a),l=Math.floor(t*a),u=0;for(let c=0;c<l&&i+c<n.length;c++){let h=c/l;n[i+c]+=Math.sin(u)*o(h)*s,u+=ae*r(h)/a}}function O(n,e=.5,{fade:t=.005,sr:r=48e3,dcBlock:o=!0}={}){let s=0;for(let i of n){if(o){let u=0,c=0,h=1-ae*15/r;for(let p=0;p<i.length;p++){let m=i[p]-u+h*c;u=i[p],c=m,i[p]=m}}let l=Math.floor(t*r);for(let u=0;u<l&&u<i.length;u++)i[i.length-1-u]*=u/l;for(let u=0;u<i.length;u++)s=Math.max(s,Math.abs(i[u]))}let a=s>0?e/s:0;for(let i of n)for(let l=0;l<i.length;l++)i[l]*=a;return{ch:n,sr:r}}function*or({base:n,partials:e,seconds:t=8,seed:r=1,stereo:o=!0,detune:s=.004,drift:a=.35,sr:i=48e3}){let l=Math.floor(t*i),u=L(t,o?2:1,i).map(h=>h.subarray(0,l)),c=D(r);for(let h=0;h<u.length;h++){let p=u[h];for(let[m,v]of e)for(let f of[-1,1]){let d=n*m*(1+f*s*(.5+.5*Math.abs(c()))),b=Math.max(1,Math.round(d*t)),x=ae*b/l,F=c()*Math.PI,T=1+Math.floor(Math.abs(c())*3),V=c()*Math.PI;for(let M=0;M<l;M++){let N=1-a+a*Math.sin(ae*T*M/l+V);p[M]+=Math.sin(F+x*M)*v*N*.5}yield}}return O(u,.35,{fade:0,dcBlock:!1})}function*sr({seconds:n=6,seed:e=3,lp:t=2e3,hp:r=30,stereo:o=!0,sr:s=48e3}={}){let a=Math.floor(n*s),i=Math.floor(.5*s),l=[];for(let u=0;u<(o?2:1);u++){let c=D(e+u*17),h=new Float32Array(a+i),p=new re(t,.6,s),m=new re(r,.6,s);for(let f=0;f<h.length;f++)p.run(c()),m.run(p.lp),h[f]=m.hp,(f&65535)===0&&(yield);let v=new Float32Array(a);for(let f=0;f<a;f++)v[f]=h[f];for(let f=0;f<i;f++){let d=f/i;v[f]=h[f]*d+h[a+f]*(1-d)}l.push(v)}return O(l,.35,{fade:0,dcBlock:!1})}function*je({seconds:n=3,seed:e=9,predelay:t=.015,brightness:r=.6,decay:o=3.5,early:s=10,sr:a=48e3}={}){let i=Math.floor(n*a),l=[new Float32Array(i),new Float32Array(i)];for(let u=0;u<2;u++){let c=D(e+u*101),h=new re(8e3*r+800,.5,a),p=Math.floor(t*a);for(let m=p;m<i;m++){let v=(m-p)/(i-p);(m&255)===0&&h.set((8e3*r+800)*Math.exp(-v*2.2)+300,.5),h.run(c()),l[u][m]=h.lp*Math.exp(-o*v*2)*Math.min(1,(m-p)/(.01*a)),(m&32767)===0&&(yield)}for(let m=0;m<s;m++){let v=p+Math.floor((.003+.06*Math.abs(c()))*a);v<i&&(l[u][v]+=(c()>0?1:-1)*.6*Math.exp(-m*.15))}}return O(l,.5,{fade:.05,dcBlock:!0})}function Ke(n,e){if(n.sr===e)return n;let t=n.sr/e;return{ch:n.ch.map(o=>{let s=Math.floor(o.length/t),a=new Float32Array(s);for(let i=0;i<s;i++){let l=i*t,u=Math.floor(l),c=l-u;a[i]=o[u]*(1-c)+(o[u+1]??0)*c}return a}),sr:e}}var be=class{constructor(e,t=["bed","fx","ui","transition"]){this.ctx=e;this.buses=new Map;this.bufCache=new WeakMap;this.reverbReady=!1;this.sum=e.createGain();let r=e.createDynamicsCompressor();r.threshold.value=-16,r.knee.value=8,r.ratio.value=4,r.attack.value=.005,r.release.value=.25;let o=e.createGain();o.gain.value=.7;let s=e.createWaveShaper(),a=new Float32Array(2049);for(let i=0;i<a.length;i++){let l=i/2048*2-1;a[i]=Math.tanh(1.4*l)/Math.tanh(1.4)}s.curve=a,s.oversample="2x",this.master=e.createGain(),this.sum.connect(r).connect(o).connect(s).connect(this.master).connect(e.destination),this.reverbIn=e.createGain();for(let i of t){let l=e.createGain();l.connect(this.sum),this.buses.set(i,l)}}toBuffer(e){let t=this.bufCache.get(e);return t||(t=this.ctx.createBuffer(e.ch.length,e.ch[0].length,e.sr),e.ch.forEach((r,o)=>t.copyToChannel(r,o)),this.bufCache.set(e,t),t)}attachReverb(e,t=.5){if(this.reverbReady)return;let r=this.ctx.createConvolver();r.normalize=!0,r.buffer=this.toBuffer(Ke(e,this.ctx.sampleRate));let o=this.ctx.createGain();o.gain.value=t,this.reverbIn.connect(r).connect(o).connect(this.sum),this.reverbReady=!0}bus(e="fx"){return this.buses.get(e)??this.buses.values().next().value}play(e,t,r={}){if(!e)return null;let o=this.ctx,s=o.createBufferSource();s.buffer=this.toBuffer(e),s.playbackRate.value=r.rate??1,s.loop=!!r.loop;let a=s;if(r.lowpass){let u=o.createBiquadFilter();u.type="lowpass",u.frequency.value=r.lowpass,a.connect(u),a=u}if(r.highpass){let u=o.createBiquadFilter();u.type="highpass",u.frequency.value=r.highpass,a.connect(u),a=u}let i=o.createGain(),l=r.gain??1;if(t=Math.max(t,o.currentTime),r.attack?(i.gain.setValueAtTime(0,t),i.gain.linearRampToValueAtTime(l,t+r.attack)):i.gain.value=l,a.connect(i),a=i,r.pan){let u=o.createStereoPanner();u.pan.value=Math.max(-1,Math.min(1,r.pan)),a.connect(u),a=u}if(a.connect(this.bus(r.bus)),r.send){let u=o.createGain();u.gain.value=r.send,a.connect(u),u.connect(this.reverbIn)}if(s.start(t,r.offset??0),r.dur){let u=r.release??.05;i.gain.setValueAtTime(l,t+Math.max(0,r.dur-u)),i.gain.linearRampToValueAtTime(0,t+r.dur),s.stop(t+r.dur+.02)}return s.onended=()=>{try{s.disconnect(),i.disconnect()}catch{}},{src:s,gain:i.gain}}},ge=class{constructor(e,t,r,{bus:o="bed",lowpass:s=4e3,send:a=.3,rate:i=1,pan:l=0}={}){this.mixer=e;this.bank=t;this.key=r;this.src=null;this.dead=!1;this.rate=1;let u=e.ctx;this.filter=u.createBiquadFilter(),this.filter.type="lowpass",this.filter.frequency.value=s,this.amp=u.createGain(),this.amp.gain.value=0,this.send=u.createGain(),this.send.gain.value=a;let c=this.amp;if(l){let h=u.createStereoPanner();h.pan.value=l,this.amp.connect(h),c=h}this.filter.connect(this.amp),c.connect(e.bus(o)),c.connect(this.send),this.send.connect(e.reverbIn),this.rate=i,this.tryStart()}tryStart(){if(this.src||this.dead)return;let e=this.bank.get(this.key);if(!e){this.bank.need(this.key);return}let t=this.mixer.ctx.createBufferSource();t.buffer=this.mixer.toBuffer(e),t.loop=!0,t.playbackRate.value=this.rate,t.connect(this.filter),t.start(this.mixer.ctx.currentTime,Math.random()*t.buffer.duration),this.src=t}level(e,t=.5){this.tryStart();let r=this.amp.gain,o=this.mixer.ctx.currentTime;return r.cancelScheduledValues(o),r.setTargetAtTime(e,o,Math.max(.005,t)),this}cutoff(e,t=.4){return this.filter.frequency.setTargetAtTime(e,this.mixer.ctx.currentTime,t),this}pitch(e,t=.3){return this.rate=e,this.src?.playbackRate.setTargetAtTime(e,this.mixer.ctx.currentTime,t),this}kill(e=1){if(this.dead)return;this.dead=!0;let t=this.mixer.ctx.currentTime;this.amp.gain.cancelScheduledValues(t),this.amp.gain.setTargetAtTime(0,t,e/4);let r=this.src;setTimeout(()=>{try{r?.stop(),r?.disconnect(),this.amp.disconnect(),this.send.disconnect()}catch{}},e*1500+100)}};var $e=class{constructor(e){this.kit=e;this.voices=[];this.beat=-1}pad(e,t){let r=this.kit.pad(e,t);return this.voices.push(r),r}onBeat(e,t){}step(e){}onHit(e){}onParam(e,t){}stop(e=1.5){for(let t of this.voices)t.kill(e)}},ye=class{constructor(e,{context:t=null,autoBake:r=!0}={}){this.design=e;this.ctx=null;this.mixer=null;this.kit=null;this.bed=null;this.scene="";this.beat=-1;this.sceneT=0;this.last=new Map;this.rr=new Map;this.muted=!1;this.quiet=!1;this.bank=new xe(e.bank),t&&this.attach(t),r&&typeof AudioBuffer<"u"&&this.bank.run()}get context(){return this.ctx}attach(e){this.ctx=e,this.mixer=new be(e);let t=this.mixer;this.kit={mixer:t,bank:this.bank,now:()=>e.currentTime,pad:(o,s)=>new ge(t,this.bank,o,s),play:(o,s=e.currentTime,a={})=>{let i=this.bank.get(o);if(!i){this.bank.need(o);return}t.play(i,s,a)}};let r=this.design.reverbKey;if(r){let o=this.bank.get(r),s=a=>{try{t.attachReverb(a)}catch(i){console.warn("reverb unavailable",i)}};if(o)s(o);else{this.bank.need(r);let a=this.bank.onReady;this.bank.onReady=(i,l)=>{a(i,l),i===r&&s(l)}}}this.muted&&(t.master.gain.value=0)}unlock(){if(!this.ctx&&typeof window<"u"){let t=window.AudioContext||window.webkitAudioContext;t&&this.attach(new t({latencyHint:"interactive"}))}let e=this.ctx;e&&"resume"in e&&e.state==="suspended"&&e.resume().catch(()=>{})}live(){let e=this.ctx;return!!e&&(!("state"in e)||e.state==="running"||e instanceof OfflineAudioContext)}mute(e=!this.muted){this.muted=e,this.mixer&&this.ctx&&this.mixer.master.gain.setTargetAtTime(e?0:1,this.ctx.currentTime,.05)}hit(e,{gain:t=1,pitch:r=1,pan:o=0}={}){if(this.quiet||!this.live()||!this.kit)return;let s=this.design.hits[e];if(!s||this.design.allowHit&&!this.design.allowHit(this.scene,this.beat,e))return;let a=this.ctx.currentTime;if(a-(this.last.get(e)??-9)<(s.gap??.02))return;this.last.set(e,a);let i=((this.rr.get(e)??-1)+1)%s.variants.length;this.rr.set(e,i);let l=s.jitter?1+(Math.random()*2-1)*s.jitter:1;this.kit.play(s.variants[i],a,{gain:(s.gain??1)*t,rate:r*l,pan:o,bus:s.bus??"fx",send:s.send??.15}),this.bed?.onHit(e)}param(e,t){this.quiet||this.bed?.onParam(e,t)}transition(e,t){this.quiet||!this.live()||!this.kit||this.design.transitions[e]?.(this.kit,t)}update(e,t,r){if(!(!this.live()||!this.kit)){if(t!==this.scene){this.bed?.stop(t?2.5:.5),this.scene=t,this.sceneT=0,this.beat=-1;let o=this.design.beds[t];this.bed=o?o(this.kit):null}if(this.sceneT+=e,r!==this.beat){let o=r>this.beat;this.beat=r,this.bed?.onBeat(r,o)}this.bed?.step(this.sceneT)}}};async function ar(n){let e=new URLSearchParams(location.search),t=e.has("headless"),r=document.createElement("style");r.textContent=Pt,document.head.append(r);let o=document.createElement("canvas");o.id="stage",o.tabIndex=0,o.setAttribute("aria-label","Presentation");let s=document.createElement("div");s.id="ui",document.body.append(o,s),await ze(n.fontFiles);let a=new ye(n.audio,{autoBake:!t}),i;try{let c=e.get("size")?.split("x").map(Number);i=new ve({canvas:o,scenes:n.scenes,transitions:n.transitions,audio:a,fonts:n.fonts,headless:t,fixedSize:c})}catch(c){console.error(c);let h=document.createElement("div");return h.className="ce-error",h.textContent="This presentation needs WebGL 2. Please open it in a current desktop browser.",s.append(h),null}if(window.__deck=i,e.has("q")&&i.quality.force(+e.get("q")),!t&&!e.has("quick")){let c=document.createElement("div");c.className="ce-load",c.innerHTML=`<p>${n.loadingText??"Loading presentation"}</p><div><i></i></div>`,s.append(c);let h=c.querySelector("i");await new Promise(p=>requestAnimationFrame(p)),await i.warmAll(p=>h.style.width=Math.round(p*100)+"%"),c.remove()}else t||await i.warmAll();let l=/^#([a-z0-9-]+?)(?:-(\d+))?$/.exec(location.hash),u=l&&n.scenes.some(c=>c.id===l[1])?l[1]:n.scenes[0].id;return await i.start(u,l&&l[2]?+l[2]-1:0),t||Ft(i,a,o,s),window.__ready=!0,i}import*as Qe from"three";function Lt(n,e=new Qe.Matrix3){let[t,r,o,s]=n,a=s[0],i=s[1],l=o[0],u=o[1],c=r[0],h=r[1],p=t[0],m=t[1],v=a-l+c-p,f=i-u+h-m,d,b,x,F,T,V,M,N;if(Math.abs(v)<1e-12&&Math.abs(f)<1e-12)d=l-a,b=c-l,x=a,F=u-i,T=h-u,V=i,M=0,N=0;else{let Rt=l-c,kt=p-c,Mt=u-h,Ht=m-h,Fe=Rt*Ht-kt*Mt;if(Math.abs(Fe)<1e-14)return null;M=(v*Ht-kt*f)/Fe,N=(Rt*f-v*Mt)/Fe,d=l-a+M*l,b=p-a+N*p,x=a,F=u-i+M*u,T=m-i+N*m,V=i}if(e.set(d,b,x,F,T,V,M,N,1),Math.abs(e.determinant())<1e-14)return null;e.invert();let z=(a+l+c+p)/4,Te=(i+u+h+m)/4,oe=e.elements;return oe[2]*z+oe[5]*Te+oe[8]<0&&e.multiplyScalar(-1),e}var ie=class{constructor(e){this.gfx=e;this.H=new Qe.Matrix3;this.mips=e.target({mips:!0}),this.pass=e.pass(`uniform sampler2D tBase, tTop; uniform mat3 uInv; uniform float uAlpha, uShade;
      void main(){
        vec4 base = texture(tBase, vUv);
        vec3 q = uInv * vec3(vUv * 2.0 - 1.0, 1.0);
        if (q.z <= 1e-7) { fragColor = base; return; }
        vec2 uv = q.xy / q.z;
        vec2 gx = dFdx(uv), gy = dFdy(uv);
        vec2 fw = vec2(length(vec2(gx.x, gy.x)), length(vec2(gx.y, gy.y))) + 1e-9;
        vec4 e = clamp(vec4(uv / fw, (1.0 - uv) / fw) + 0.5, 0.0, 1.0);
        float cov = e.x * e.y * e.z * e.w * uAlpha;
        if (cov <= 0.0) { fragColor = base; return; }
        vec4 top = textureGrad(tTop, clamp(uv, 0.0, 1.0), gx, gy);
        top.rgb *= uShade;
        fragColor = vec4(mix(base.rgb, top.rgb, cov), 1.0);
      }`,{tBase:null,tTop:null,uInv:this.H,uAlpha:1,uShade:1})}draw(e,t,r,o){if(!r||r.alpha<=0||!Lt(r.corners,this.H)){this.gfx.copy(e,o);return}this.gfx.copy(t,this.mips);let s=this.pass.uniforms;s.tBase.value=e.texture,s.tTop.value=this.mips.texture,s.uAlpha.value=Math.min(1,r.alpha),s.uShade.value=r.shade??1,this.pass.render(o)}};import*as qt from"three";var q=class{constructor(e,{scale:t=1,linear:r=!1}={}){this.gfx=e;this.rt=e.target({mips:!0,scale:t}),this.rt.texture.anisotropy=8,this.pass=e.pass(S+"uniform sampler2D tSrc; uniform float uLin; void main(){ vec3 c = texture(tSrc, vUv).rgb; fragColor = vec4(uLin > 0.5 ? toLinear(clamp(c, 0.0, 1.0)) : c, 1.0); }",{tSrc:null,uLin:r?1:0})}update(e){return this.pass.uniforms.tSrc.value=e.texture,this.pass.render(this.rt),this.rt.texture}},Ee=class{constructor(e,t=.25){this.gfx=e;this.a=e.target({scale:t}),this.b=e.target({scale:t}),this.pass=e.pass(`uniform sampler2D tSrc; uniform vec2 uDir; uniform float uAlpha;
      void main(){ float s = 0.0, w = 0.0; for (int i = -8; i <= 8; i++) { float k = exp(-float(i*i) / 24.0); vec4 t = texture(tSrc, vUv + uDir * float(i)); s += k * (uAlpha > 0.5 ? t.a : t.r); w += k; } fragColor = vec4(s / w, 0.0, 0.0, 1.0); }`,{tSrc:null,uDir:new qt.Vector2,uAlpha:1})}update(e,t=.01,r=!0){let o=this.pass.uniforms;return o.tSrc.value=e,o.uAlpha.value=r?1:0,o.uDir.value.set(t/8/this.gfx.aspect,0),this.pass.render(this.a),o.tSrc.value=this.a.texture,o.uAlpha.value=0,o.uDir.value.set(0,t/8),this.pass.render(this.b),this.b.texture}},Dt=new WeakMap;function ir(n,e,t){let r=Dt.get(n);if(r||Dt.set(n,r=new Map),!r.has(e)){let o=n.owner;n.owner=null;try{r.set(e,t())}finally{n.owner=o}}return r.get(e)}import*as ne from"three";var Xe=class{constructor(e,t,{mips:r=!1}={}){this.gfx=e;this.view=t;this.canvas=document.createElement("canvas");this.key="";this.texture=new ne.CanvasTexture(this.canvas),this.texture.generateMipmaps=r,this.texture.minFilter=r?ne.LinearMipmapLinearFilter:ne.LinearFilter,this.texture.magFilter=ne.LinearFilter,r&&(this.texture.anisotropy=8)}draw(e,t){let r=e+"|"+this.gfx.W+"x"+this.gfx.H+"|"+this.view.x0.toFixed(3)+","+this.view.y0.toFixed(3);if(r===this.key)return!1;this.key=r,(this.canvas.width!==this.gfx.W||this.canvas.height!==this.gfx.H)&&(this.canvas.width=this.gfx.W,this.canvas.height=this.gfx.H,this.texture.dispose());let o=this.canvas.getContext("2d"),s=this.canvas.width/this.view.w;return o.setTransform(1,0,0,1,0,0),o.clearRect(0,0,this.canvas.width,this.canvas.height),o.setTransform(s,0,0,s,-this.view.x0*s,-this.view.y0*s),t(o,this.view),this.texture.needsUpdate=!0,!0}invalidate(){this.key=""}};var Gt={};se(Gt,{all:()=>lr,breathe:()=>mr,disperse:()=>pr,lens:()=>hr,onPath:()=>ur,ramp:()=>fr,wave:()=>cr});var lr=(...n)=>(e,t,r)=>{for(let o of n)o(e,t,r)};function ur(n,{offset:e=0,amount:t=1}={}){return(r,o)=>{let s=r.cx+e,[a,i,l]=n(s);o.dx+=(a-r.cx)*t,o.dy+=(i-r.cy)*t,o.rot+=l*t}}var cr=(n,e=12,t=.02,r=3)=>(o,s)=>{s.dy+=Math.sin(o.cx*t-n*r)*e},hr=(n,e,t=200,r=.8)=>(o,s,a)=>{let i=Math.hypot(o.cx+a.x-n,o.cy+a.y-e),l=Math.max(0,1-i/t);s.scale*=1+r*l*l},pr=(n,e=600,t=2)=>(r,o,s)=>{let a=s.box.x+s.box.w/2,i=s.box.y+s.box.h/2,l=Math.atan2(r.cy-i,r.cx-a)+((r.n*9301+49297)%233280/233280-.5)*.8,u=n*n*e;o.dx+=Math.cos(l)*u,o.dy+=Math.sin(l)*u,o.rot+=n*t*(r.n%2*2-1),o.alpha*=1-n},fr=(n,e,t)=>(r,o)=>{let s=t.width>0?(r.cx-t.box.x)/t.width:0;o.r=n[0]+(e[0]-n[0])*s,o.g=n[1]+(e[1]-n[1])*s,o.b=n[2]+(e[2]-n[2])*s},mr=(n,e=.35,t=1.1)=>(r,o)=>{o.sx*=1+e*Math.sin(n*3+r.n*t)};var Ye=class{constructor(){this.prev=new Map;this.muted=!1}reset(){this.prev.clear()}at(e,t,r,o){let s=this.prev.get(e)??!1;t&&!s&&!this.muted&&r.dt>0&&r.dir>0&&!r.seeking&&o(),this.prev.set(e,t)}},dr=(n,e,t,r=18)=>n.slice(0,Math.max(0,Math.floor((e-t)*r))),vr=(n,e,t,r=26)=>n.slice(0,Math.max(0,n.length-Math.floor(Math.max(0,e-t)*r)));function xr(n,e){let t=e[0];for(let r of e)n>=r[0]&&(t=r);return t[1](n)}function Ze(n,e){let t=n.length,r=new Array(t).fill(0),o=[];for(let s=0;s<t-1;s++)o.push((e[s+1]-e[s])/(n[s+1]-n[s]));r[0]=o[0],r[t-1]=o[t-2];for(let s=1;s<t-1;s++){let a=n[s]-n[s-1],i=n[s+1]-n[s],l=(o[s-1]*i+o[s]*a)/(a+i);r[s]=(Math.sign(o[s-1])+Math.sign(o[s]))*Math.min(Math.abs(o[s-1]),Math.abs(o[s]),.5*Math.abs(l))}return s=>{if(s<=n[0])return e[0];if(s>=n[t-1])return e[t-1];let a=0,i=t-1;for(;i-a>1;){let p=a+i>>1;n[p]<=s?a=p:i=p}let l=n[i]-n[a],u=(s-n[a])/l,c=u*u,h=c*u;return(2*h-3*c+1)*e[a]+(h-2*c+u)*l*r[a]+(-2*h+3*c)*e[i]+(h-c)*l*r[i]}}var Je=(n,e,t,r,o)=>{let s=o*o,a=s*o;return(2*a-3*s+1)*n+(a-2*s+o)*t+(-2*a+3*s)*e+(a-s)*r};import*as tt from"three";var et=8,rt=class{constructor(e){this.keys=e;this.vals=e.map(t=>[...t.pos,...t.look,t.fov,t.roll??0]),this.tans=e.map((t,r)=>{let o=new Array(et).fill(0);if(t.hold||r===0||r===e.length-1)return o;let s=e[r-1],a=e[r+1];for(let i=0;i<et;i++)o[i]=(this.vals[r+1][i]-this.vals[r-1][i])/(a.t-s.t);return o})}get duration(){return this.keys[this.keys.length-1].t}sample(e,t={pos:new tt.Vector3,look:new tt.Vector3,fov:40,roll:0}){let r=this.keys;e=R(e,r[0].t,r[r.length-1].t);let o=0;for(;o<r.length-2&&e>r[o+1].t;)o++;let s=r[o+1].t-r[o].t,a=s>0?(e-r[o].t)/s:0,i=[];for(let l=0;l<et;l++)i.push(Je(this.vals[o][l],this.vals[o+1][l],this.tans[o][l]*s,this.tans[o+1][l]*s,a));return t.pos.set(i[0],i[1],i[2]),t.look.set(i[3],i[4],i[5]),t.fov=i[6],t.roll=i[7],t}};function br(n,e,t,r=0){let o=(s,a)=>Re(e*s+a+r)*.6+Re(e*s*2.31+a*1.7+r)*.4;return n.pos.x+=o(.35,1)*t,n.pos.y+=o(.29,11)*t*.7,n.look.x+=o(.23,21)*t*1.6,n.look.y+=o(.31,31)*t*1.2,n.roll+=o(.17,41)*t*.01,n}function gr(n,e,t){n.position.copy(e.pos),n.up.set(0,1,0),n.lookAt(e.look),n.rotateZ(e.roll),n.fov=e.fov,n.aspect=t,n.updateProjectionMatrix(),n.updateMatrixWorld(!0)}var Ut={};se(Ut,{FULL_QUAD:()=>Tr,dollyZoomDistance:()=>Hr,fillDistance:()=>zt,fovForAspect:()=>yr,orbit:()=>Mr,projectQuad:()=>Er,rayBasis:()=>Rr,rayUniforms:()=>kr,viewSurface:()=>wr});import*as G from"three";var zt=(n,e)=>n/2/Math.tan(e*Math.PI/360),yr=(n,e,t=16/9)=>e>=t?n:2*Math.atan(Math.tan(n*Math.PI/360)*(t/e))*180/Math.PI;function Er(n,e){let t=new G.Vector3;return n.map(r=>(t.copy(r).project(e),[t.x,t.y]))}var Tr=[[-1,1],[1,1],[1,-1],[-1,-1]];function wr(n,e,t=new G.Vector3){let r=n.w*e,o=n.h*e,s=t.x+(n.x0+n.w/2-960)*e,a=t.y-(n.y0+n.h/2-540)*e,i=[new G.Vector3(s-r/2,a+o/2,t.z),new G.Vector3(s+r/2,a+o/2,t.z),new G.Vector3(s+r/2,a-o/2,t.z),new G.Vector3(s-r/2,a-o/2,t.z)];return{w:r,h:o,center:new G.Vector3(s,a,t.z),corners:i}}function Rr(n,e){let t=n.matrixWorld.elements,r=Math.tan(n.fov*Math.PI/360),o=r*n.aspect;e.uCamPos.value.copy(n.position),e.uCamF.value.set(-t[8],-t[9],-t[10]),e.uCamX.value.set(t[0],t[1],t[2]).multiplyScalar(o),e.uCamY.value.set(t[4],t[5],t[6]).multiplyScalar(r),e.uViewProj.value.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse)}var kr=()=>({uCamPos:{value:new G.Vector3},uCamF:{value:new G.Vector3},uCamX:{value:new G.Vector3},uCamY:{value:new G.Vector3},uViewProj:{value:new G.Matrix4}});function Mr(n,e,t,r){return new G.Vector3(n.x+e*Math.cos(r)*Math.sin(t),n.y+e*Math.sin(r),n.z+e*Math.cos(r)*Math.cos(t))}var Hr=(n,e)=>zt(n,e);var Ot={};se(Ot,{daybreak:()=>ut,fade:()=>nt,flaps:()=>it,fold:()=>st,line:()=>ct,portalIn:()=>He,portalOut:()=>ot,slam:()=>lt,tear:()=>ht,transitionLibrary:()=>It,wash:()=>at});var nt={duration:.8,linked:!1,create(n){let e=n.gfx.pass("uniform sampler2D tA, tB; uniform float p; void main(){ fragColor = mix(texture(tA, vUv), texture(tB, vUv), p); }",{tA:null,tB:null,p:0});return{render({from:t,to:r,out:o,p:s}){e.uniforms.tA.value=t.texture,e.uniforms.tB.value=r.texture,e.uniforms.p.value=P(s),e.render(o)}}}},Sr=[[-1,1],[1,1],[1,-1],[-1,-1]];function Vt(n,e){let t=1-.62*n,r=.18*n;return Sr.map(([o,s])=>{let a=1+r*o;return[o*t/a+.25*n,s*t/a+.15*n*n]})}var He=(n=4)=>({duration:n,linked:!0,create(e){let t=new ie(e.gfx);return{render({from:r,to:o,out:s,p:a,toScene:i,toState:l}){if(a<=0)return e.gfx.copy(r,s);if(a>=1)return e.gfx.copy(o,s);let u=i.portal?.in,c;if(u)c=u.call(i.portal,l);else{let h=P(A(0,.95,a));c={corners:Vt(h,e.gfx.aspect),alpha:1-P(A(.6,.95,a))}}t.draw(o,r,c,s)}}}}),ot=(n=3)=>({duration:n,linked:!0,create(e){let t=new ie(e.gfx);return{render({from:r,to:o,out:s,p:a,fromScene:i,fromState:l}){if(a<=0)return e.gfx.copy(r,s);if(a>=1)return e.gfx.copy(o,s);let u=i.portal?.out,c=u?u.call(i.portal,l):{corners:Vt(1-P(a),e.gfx.aspect),alpha:P(A(0,.4,a))};t.draw(r,o,c,s)}}}});import*as ue from"three";import*as C from"three";var le=class{constructor(e){this.gfx=e;this.D=3;this.scene=new C.Scene;this.cam=new C.PerspectiveCamera(2*Math.atan(1/this.D)*180/Math.PI,1,.05,40),this.cam.position.set(0,0,this.D),this.layer=e.target({depth:!0,samples:4}),this.mipA=new q(e),this.mask=new Ee(e,.25),this.comp=e.pass(`uniform sampler2D tBase, tLayer, tMask; uniform vec2 uOff; uniform float uShadow;
      void main(){
        vec3 b = texture(tBase, vUv).rgb;
        float sh = texture(tMask, vUv - uOff).r * uShadow;
        b *= 1.0 - sh;
        vec4 l = texture(tLayer, vUv);
        fragColor = vec4(b * (1.0 - l.a) + l.rgb, 1.0);
      }`,{tBase:null,tLayer:null,tMask:null,uOff:new C.Vector2,uShadow:0})}get aspect(){return this.gfx.aspect}render(e,t,{shadow:r=.45,offset:o=[.012,-.02],blur:s=.03}={}){this.cam.aspect=this.gfx.aspect,this.cam.updateProjectionMatrix(),this.cam.updateMatrixWorld(!0),this.gfx.draw(this.scene,this.cam,this.layer,{color:0,alpha:0});let a=r>0?this.mask.update(this.layer.texture,s,!0):null,i=this.comp.uniforms;i.tBase.value=e.texture,i.tLayer.value=this.layer.texture,i.tMask.value=a??this.layer.texture,i.uOff.value.set(o[0],o[1]),i.uShadow.value=a?r:0,this.comp.render(t)}},Ar=`precision highp float;
precision highp int;
in vec3 vN; in vec3 vW; in vec2 vUv; in vec2 vLocal; in float vCrease;
out vec4 fragColor;
uniform sampler2D tA; uniform float uLit, uAlpha, uSide, uSeamOn, uTearFront, uAspect;
uniform vec3 uLight; uniform vec3 uBack;
${I}
${S}
float seamX(float y){ return uAspect * (0.035 * sin(y * 3.1 + 1.0) + 0.02 * sin(y * 7.3 + 2.0)) + (vnoise(vec2(y * 24.0, 3.0)) - 0.5) * 0.035 + (vnoise(vec2(y * 90.0, 7.0)) - 0.5) * 0.012; }
void main(){
  bool front = gl_FrontFacing;
  vec3 n = normalize(vN) * (front ? 1.0 : -1.0);
  vec3 ink = texture(tA, vUv).rgb;
  vec3 base = front ? toLinear(ink) : uBack;
  float edgeWhite = 0.0;
  if (uSeamOn > 0.5) {
    // a torn sheet: keep only this half; a frayed white core shows along the torn edge
    float d = (vLocal.x - seamX(vLocal.y)) * uSide;
    float torn = smoothstep(uTearFront - 0.02, uTearFront + 0.02, vLocal.y); // 1 where already torn
    float fray = 0.006 + 0.012 * vnoise(vec2(vLocal.y * 140.0, uSide * 5.0)) * torn;
    if (d < -fray * 0.35) discard;
    edgeWhite = (1.0 - smoothstep(0.0, fray * 1.6, d)) * torn;
    if (d < 0.0 && vnoise(vec2(vLocal.y * 400.0, d * 900.0)) < 0.45) discard; // fibres
  }
  vec3 L = normalize(uLight);
  float dif = 0.62 + 0.38 * max(dot(n, L), 0.0);
  float spec = pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 40.0) * 0.12;
  vec3 lit = base * dif + spec - vCrease * 0.12;
  vec3 c = mix(base, lit, uLit);
  c = mix(c, vec3(0.94, 0.93, 0.91), edgeWhite);
  vec3 outc = toSRGB(c);
  fragColor = vec4(outc * uAlpha, uAlpha);
}`,Cr=`precision highp float;
in vec3 position; in vec2 uv;
uniform mat4 viewMatrix, projectionMatrix;
uniform float uAspect;
out vec3 vN; out vec3 vW; out vec2 vUv; out vec2 vLocal; out float vCrease;
`,Fr=`
void main(){
  vec2 q = position.xy * vec2(uAspect, 1.0);   // plane geometry is 2\xD72; scale x to the aspect
  vec3 p = F(q);
  float e = 0.004;
  vec3 px = F(q + vec2(e, 0.0)) - p, py = F(q + vec2(0.0, e)) - p;
  vN = normalize(cross(px, py));
  vW = p; vUv = uv; vLocal = q; vCrease = crease(q);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;function Se(n,e){return new C.RawShaderMaterial({vertexShader:Cr+n+Fr,fragmentShader:Ar,glslVersion:C.GLSL3,side:C.DoubleSide,transparent:!0,blending:C.CustomBlending,blendSrc:C.OneFactor,blendDst:C.OneMinusSrcAlphaFactor,uniforms:{tA:{value:null},uLit:{value:0},uAlpha:{value:1},uSide:{value:1},uSeamOn:{value:0},uTearFront:{value:2},uAspect:{value:1},uLight:{value:new C.Vector3(-.4,.6,.7)},uBack:{value:new C.Vector3(.82,.81,.79)},...e}})}var Pr=`
uniform float uLift, uF1, uF2, uFly; uniform vec3 uTarget; uniform float uTargetScale, uSpin, uTilt;
float crease(vec2 q){ return uF1 * exp(-abs(q.x) * 40.0) + uF2 * exp(-abs(q.y) * 40.0); }
vec3 F(vec2 q){
  vec3 p = vec3(q, 0.0);
  // fold 1: the right half swings over the left about x = 0 (toward the viewer)
  if (p.x > 0.0) { float a = uF1 * 3.14159265; p = vec3(p.x * cos(a), p.y, p.x * sin(a) + 0.003 * uF1); }
  // fold 2: the upper half swings down over the lower half about y = 0
  if (p.y > 0.0) { float a = uF2 * 3.14159265; p = vec3(p.x, p.y * cos(a), p.z + p.y * sin(a) + 0.003 * uF2); }
  // lift: the whole sheet rises toward the viewer and shrinks slightly (paper leaving the table)
  p.z += uLift * 0.18;
  p.xy *= 1.0 - uLift * 0.1;
  // flight: the packet (centred at (-a/2, -1/2) after both folds) travels to its target
  vec3 c = vec3(-uAspect * 0.5 * uF1, -0.5 * uF2, 0.0) * (1.0 - uLift * 0.1);
  vec3 r = p - c;
  float s = mix(1.0, uTargetScale, uFly);
  float sp = uSpin * uFly, tl = uTilt * sin(uFly * 3.14159265);
  r.xy = mat2(cos(sp), sin(sp), -sin(sp), cos(sp)) * r.xy;
  r.yz = mat2(cos(tl), sin(tl), -sin(tl), cos(tl)) * r.yz;
  return mix(c, uTarget, uFly) + r * s + vec3(0.0, 0.0, uLift * 0.18 * 0.0);
}`,st=(n=3)=>({duration:n,linked:!0,create(e){let t=new le(e.gfx),r=Se(Pr,{uLift:{value:0},uF1:{value:0},uF2:{value:0},uFly:{value:0},uTarget:{value:new ue.Vector3},uTargetScale:{value:.3},uSpin:{value:0},uTilt:{value:0}}),o=new ue.Mesh(new ue.PlaneGeometry(2,2,96,54),r);return o.frustumCulled=!1,t.scene.add(o),{render({from:s,to:a,out:i,p:l,toScene:u,toState:c}){if(l<=0)return e.gfx.copy(s,i);if(l>=1)return e.gfx.copy(a,i);let h=e.gfx.aspect,p=r.uniforms;p.uAspect.value=h,p.tA.value=t.mipA.update(s),p.uLift.value=P(A(0,.12,l))*(1-P(A(.6,.75,l))),p.uF1.value=Le(A(.08,.4,l)),p.uF2.value=Le(A(.34,.64,l));let m=A(.6,1,l);p.uFly.value=m*m*(3-2*m),p.uLit.value=P(A(0,.1,l));let v=u.anchor?.(c),f=e.view;v?(p.uTarget.value.set(((v.x-f.x0)/f.w*2-1)*h,1-(v.y-f.y0)/f.h*2,0),p.uTargetScale.value=v.size/f.w*2,p.uSpin.value=v.angle??0,p.uTilt.value=.5,p.uAlpha.value=1-P(A(.9,1,l))):(p.uTarget.value.set(h*1.9,1.7,-1.5),p.uTargetScale.value=.35,p.uSpin.value=-1.4,p.uTilt.value=.9,p.uAlpha.value=1);let d=.5*P(A(0,.12,l))*(1-P(A(.75,1,l)));t.render(a,i,{shadow:d,offset:[.01+.03*R(m),-.02-.04*R(m)],blur:.02+.06*m})}}}});var Br=I+S+`
uniform sampler2D tA, tB; uniform float p, uAsp;
const vec2 DIR = vec2(0.5547, 0.8321); // up and to the right
float span(){ return dot(vec2(uAsp, 1.0), DIR); }
float lipPos(){ float k = clamp(p / 0.62, 0.0, 1.0); return mix(-0.35, span() + 0.35, k * (0.6 + 0.4 * k)); }
float drainPos(){ float k = smoothstep(0.42, 0.95, p); return mix(-0.45, span() + 0.3, k); }
// water thickness at q (0 outside the water body)
float H(vec2 q){
  float s = dot(q, DIR);
  float lip = lipPos() + 0.06 * (fbm2(vec2(dot(q, vec2(-DIR.y, DIR.x)) * 3.0, p * 3.0)) - 0.5);
  float dr = drainPos() + 0.08 * (fbm2(vec2(dot(q, vec2(-DIR.y, DIR.x)) * 2.2 + 7.0, p * 2.0)) - 0.5);
  float body = smoothstep(0.0, 0.08, lip - s) * smoothstep(0.0, 0.12, s - dr);
  vec2 flow = DIR * p * 1.6;
  float rip = fbm2(q * 5.0 - flow * 3.0) * 0.6 + vnoise(q * 17.0 - flow * 7.0) * 0.4;
  float swell = exp(-pow((lip - s) / 0.09, 2.0)) * 0.6;   // the lip is thicker
  return body * (0.35 + 0.65 * rip) * 0.06 + swell * 0.05 * body;
}
void main(){
  vec2 q = vUv * vec2(uAsp, 1.0);
  if (p <= 0.0) { fragColor = texture(tA, vUv); return; }
  if (p >= 1.0) { fragColor = texture(tB, vUv); return; }
  float s = dot(q, DIR);
  float h = H(q);
  float e = 0.004;
  vec2 g = vec2(H(q + vec2(e, 0.0)) - h, H(q + vec2(0.0, e)) - h) / e;
  vec3 n = normalize(vec3(-g * 1.6, 1.0));
  float underB = smoothstep(0.0, 0.25, lipPos() - s - 0.18);   // new frame appears a little behind the lip
  float drained = smoothstep(0.0, 0.1, drainPos() - s);         // water has left this point
  float wet = h > 1e-4 ? 1.0 : 0.0;
  // refraction: offset by the surface slope, blur by thickness
  vec2 off = -g * 0.09;
  vec2 uv = clamp(vUv + off / vec2(uAsp, 1.0), 0.0, 1.0);
  float lod = clamp(h * 60.0, 0.0, 4.0);
  vec3 a = toLinear(textureLod(tA, uv, lod).rgb), b = toLinear(textureLod(tB, uv, lod).rgb);
  vec3 under = mix(a, b, max(underB, drained));
  vec3 col;
  if (wet > 0.5) {
    vec3 absorb = exp(-h * 7.0 * vec3(1.6, 0.55, 0.45));
    vec3 sky = mix(vec3(0.55, 0.65, 0.72), vec3(0.95, 0.97, 1.0), n.y * 0.5 + 0.5);
    float fr = 0.04 + 0.96 * pow(1.0 - n.z, 4.0);
    float spec = pow(max(dot(n, normalize(vec3(-0.4, 0.5, 1.0))), 0.0), 160.0) * 1.1;
    col = under * absorb + vec3(0.02, 0.06, 0.07) * (1.0 - absorb.g);
    col = mix(col, sky, clamp(fr, 0.0, 0.35)) + spec;
    // foam riding the lip
    float lipD = lipPos() - s;
    float foam = smoothstep(0.035, 0.0, abs(lipD - 0.015)) * smoothstep(0.45, 0.75, vnoise(q * vec2(40.0, 40.0) + p * 9.0) * 0.7 + vnoise(q * 110.0) * 0.5);
    col = mix(col, vec3(0.95), foam * (1.0 - drained));
  } else {
    // dry ahead of the lip, or drying behind the drain: darkened sheen + beads
    float dry = drained > 0.0 ? smoothstep(0.0, 0.35, drainPos() - s + (p - 0.95) * 4.0) : 1.0;
    vec3 base = drained > 0.0 ? toLinear(texture(tB, vUv).rgb) : toLinear(texture(tA, vUv).rgb);
    float wetSheen = drained > 0.0 ? (1.0 - dry) * (1.0 - smoothstep(0.93, 1.0, p)) : 0.0;
    vec2 cell = floor(q * 60.0), f = fract(q * 60.0) - 0.5;
    float bead = step(0.8, h21(cell)) * smoothstep(0.25, 0.1, length(f)) * wetSheen;
    col = base * (1.0 - 0.18 * wetSheen) + bead * 0.25;
  }
  fragColor = vec4(toSRGB(col), 1.0);
}`,at=(n=2.6)=>({duration:n,linked:!0,create(e){let t=new q(e.gfx),r=new q(e.gfx),o=e.gfx.pass(Br,{tA:null,tB:null,p:0,uAsp:1});return{render({from:s,to:a,out:i,p:l}){if(l<=0)return e.gfx.copy(s,i);if(l>=1)return e.gfx.copy(a,i);let u=o.uniforms;u.tA.value=t.update(s),u.tB.value=r.update(a),u.p.value=l,u.uAsp.value=e.gfx.aspect,o.render(i)}}}});var Lr=W+S+`
uniform sampler2D tA, tB; uniform float p, uAsp; uniform vec2 uGrid;
float tileStart(vec2 id){ vec2 c = (id + 0.5) / uGrid; return 0.04 + 0.52 * ((c.x * 0.75 + (1.0 - c.y) * 0.45) / 1.2) + 0.08 * h21(id + 3.7); }
int tileFlips(vec2 id){ return h21(id + 17.3) > 0.6 ? 3 : 2; }
const float FLIP = 0.075;
// face k of a tile: 0 = old frame, last = new frame, between = a scrambled tile of either
vec3 face(int k, int n, vec2 id, vec2 f){
  vec2 src = id;
  sampler2D dummy;
  if (k == 0) return texture(tA, (id + f) / uGrid).rgb;
  if (k >= n) return texture(tB, (id + f) / uGrid).rgb;
  vec2 o = floor(h22(id * 7.1 + float(k) * 13.0) * uGrid);
  return (k % 2 == 1) ? texture(tB, (o + f) / uGrid).rgb : texture(tA, (o + f) / uGrid).rgb;
}
void main(){
  if (p <= 0.0) { fragColor = texture(tA, vUv); return; }
  if (p >= 1.0) { fragColor = texture(tB, vUv); return; }
  vec2 g = vUv * uGrid, id = floor(g), f = fract(g);
  int n = tileFlips(id);
  float t0 = tileStart(id);
  float lt = (p - t0) / FLIP;            // flips elapsed (fractional)
  int k = int(clamp(floor(lt), 0.0, float(n)));
  float u = lt - floor(lt);               // progress of the current flip
  vec3 col;
  float shade = 1.0;
  if (lt <= 0.0) col = face(0, n, id, f);
  else if (k >= n) col = face(n, n, id, f);
  else {
    float th = 3.14159265 * min(1.0, u * u * 1.15);   // gravity: accelerating fall
    float c = cos(th);
    bool top = f.y >= 0.5;
    if (top) {
      // upper half: the falling flap (front = current top) until it passes vertical; behind it the next top
      float hgt = 0.5 * c;                   // projected height above the hinge
      if (c > 0.0 && f.y - 0.5 <= hgt) {
        float sy = 0.5 + (f.y - 0.5) / max(c, 1e-3);
        float px = (f.x - 0.5) * (1.0 + 0.12 * sin(th) * (f.y - 0.5) * 2.0) + 0.5;  // a touch of perspective
        col = face(k, n, id, vec2(px, sy)); shade = 0.75 + 0.25 * c;
      } else { col = face(k + 1, n, id, f); shade = 0.85 + 0.15 * (1.0 - max(c, 0.0)); }
    } else {
      // lower half: current bottom until the flap lands on it; the flap's back carries the next bottom
      float hgt = -0.5 * c;                  // projected depth below the hinge once past vertical
      if (c < 0.0 && 0.5 - f.y <= hgt) {
        float sy = 0.5 - (0.5 - f.y) / max(-c, 1e-3);
        col = face(k + 1, n, id, vec2(f.x, sy)); shade = 0.7 + 0.3 * (-c);
      } else { col = face(k, n, id, f); shade = 1.0 - 0.35 * sin(th) * step(0.0, c); }
    }
  }
  // board chrome: tile gaps and the hinge line, fading in/out at the ends
  float chrome = smoothstep(0.0, 0.06, p) * (1.0 - smoothstep(0.9, 1.0, p));
  vec2 px = uGrid / uRes;
  float gap = 1.0 - (smoothstep(px.x * 1.5, 0.0, f.x) + smoothstep(1.0 - px.x * 1.5, 1.0, f.x) + smoothstep(px.y * 1.5, 0.0, f.y) + smoothstep(1.0 - px.y * 1.5, 1.0, f.y));
  float hinge = smoothstep(px.y * 1.2, 0.0, abs(f.y - 0.5));
  float k2 = mix(1.0, clamp(gap, 0.0, 1.0) * (1.0 - 0.6 * hinge) * shade, chrome);
  fragColor = vec4(col * k2, 1.0);
}`,it=(n=2.6,e=9)=>({duration:n,linked:!0,create(t){let r=t.gfx.pass(Lr.replace(`  sampler2D dummy;
`,""),{tA:null,tB:null,p:0,uAsp:1,uGrid:{value:null}});return r.uniforms.uGrid.value=new t.THREE.Vector2,{render({from:o,to:s,out:a,p:i}){if(i<=0)return t.gfx.copy(o,a);if(i>=1)return t.gfx.copy(s,a);let l=r.uniforms,u=t.gfx.aspect,c=u>=1?e:Math.round(e/u),h=Math.max(3,Math.round(c*u*.78));l.uGrid.value.set(h,c),l.tA.value=o.texture,l.tB.value=s.texture,l.p.value=i,l.uAsp.value=u,r.render(a)}}}});var Dr=I+S+`
uniform sampler2D tA, tB; uniform float p, uAsp;
float boxSD(vec2 q, vec2 b){ vec2 d = abs(q) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
void main(){
  if (p <= 0.0) { fragColor = texture(tA, vUv); return; }
  if (p >= 1.0) { fragColor = texture(tB, vUv); return; }
  vec2 c = vUv - 0.5;
  vec2 asp = vec2(uAsp, 1.0);
  float fall = clamp(p / 0.5, 0.0, 1.0);
  float hit = clamp((p - 0.5) / 0.5, 0.0, 1.0);
  float env = p > 0.5 ? exp(-5.5 * hit) * (1.0 - hit) : 0.0;          // impact envelope \u2192 0 at p = 1
  // camera jolt
  vec2 shake = env * 0.012 * vec2(sin(hit * 61.0), sin(hit * 47.0));   // starts at zero offset
  float kick = smoothstep(0.0, 0.06, hit);                            // impact terms ramp in over ~1 frame at 60 fps
  vec2 uvA = vUv + shake * 0.6;
  vec3 col;
  if (p < 0.5) {
    float s = mix(2.6, 1.0, fall * fall * fall);            // plate scale (accelerating)
    vec2 qb = c / s;                                          // where we are on the plate
    float inside = step(abs(qb.x), 0.5) * step(abs(qb.y), 0.5);
    float lod = (s - 1.0) * 3.5;
    vec3 a = toLinear(texture(tA, uvA).rgb);
    // shadow of the plate on the old frame: grows sharper and darker as it nears
    float blur = 0.02 + 0.25 * (s - 1.0);
    float sh = 1.0 - smoothstep(-blur, blur, boxSD(c * asp, vec2(0.5 * uAsp, 0.5) * mix(1.0, 1.25, s - 1.0)));
    a *= 1.0 - sh * 0.75 * smoothstep(0.0, 0.6, fall);
    vec3 b = toLinear(textureLod(tB, qb + 0.5, lod).rgb) * mix(0.35, 1.0, fall);
    float alpha = inside * smoothstep(0.0, 0.25, fall);
    col = mix(a, b, alpha);
  } else {
    // pressure ripple through the new image
    float r = length(c * asp);
    float front = hit * 1.6;
    float ring = exp(-pow((r - front) * 14.0, 2.0)) * env * kick;
    vec2 dir = normalize(c * asp + 1e-5);
    vec2 uv = vUv + shake + dir / asp * ring * 0.02;
    vec3 b = toLinear(texture(tB, uv).rgb);
    // ink squeeze: darker rim that dries from the centre outward
    float edge = 1.0 - smoothstep(0.0, 0.12, -boxSD(c, vec2(0.5)) );
    b *= 1.0 - edge * env * 0.5 * kick;
    b *= 1.0 + env * 0.25 * exp(-r * 3.0) * kick;                    // brief exposure kick at impact
    // dust ring kicked out past the edges, fading
    float dr = hit * 0.35;
    float dust = smoothstep(0.08, 0.0, abs(boxSD(c, vec2(0.5)) + 0.04 - dr * 0.4)) * smoothstep(0.55, 0.85, fbm2(c * 24.0 + hit * 3.0));
    b = mix(b, vec3(0.85, 0.82, 0.78), dust * env * 0.8);
    col = b;
  }
  fragColor = vec4(toSRGB(col), 1.0);
}`,lt=(n=1.9)=>({duration:n,linked:!0,create(e){let t=new q(e.gfx),r=e.gfx.pass(Dr,{tA:null,tB:null,p:0,uAsp:1});return{render({from:o,to:s,out:a,p:i}){if(i<=0)return e.gfx.copy(o,a);if(i>=1)return e.gfx.copy(s,a);let l=r.uniforms;l.tA.value=o.texture,l.tB.value=t.update(s),l.p.value=i,l.uAsp.value=e.gfx.aspect,r.render(a)}}}});var qr=W+S+`
uniform sampler2D tA, tB; uniform float p, uAsp;
vec3 shoulder(vec3 c){ float m = max(c.r, max(c.g, c.b)); if (m <= 0.8) return c; float nm = 0.8 + 0.2 * (1.0 - exp(-(m - 0.8) / 0.2)); return mix(c * (nm / m), vec3(nm), clamp((m - 1.0) * 0.4, 0.0, 0.9)); }
void main(){
  if (p <= 0.0) { fragColor = texture(tA, vUv); return; }
  if (p >= 1.0) { fragColor = texture(tB, vUv); return; }
  float up = smoothstep(0.0, 0.5, p), down = smoothstep(0.5, 1.0, p);
  float glare = up * (1.0 - down);                               // 0 \u2192 1 \u2192 0
  vec2 sun = vec2(0.5, mix(-0.25, 0.42, smoothstep(0.0, 0.7, p)));
  // the swap is a cross-fade buried in the brightest part of the glare
  float wB = smoothstep(0.42, 0.58, p);
  float lodA = glare * 2.0, lodB = mix(5.5, 0.0, smoothstep(0.5, 0.95, p));
  vec3 c = toLinear(mix(textureLod(tA, vUv, lodA).rgb, textureLod(tB, vUv, lodB).rgb, wB));
  vec3 bloom = toLinear(mix(textureLod(tA, vUv, 5.0).rgb, textureLod(tB, vUv, 5.0).rgb, wB));
  // light shafts: march toward the light through the blurred image
  vec2 d = (sun - vUv) / 16.0;
  vec3 rays = vec3(0.0); vec2 q = vUv + d * ign(gl_FragCoord.xy);
  for (int i = 0; i < 16; i++) { vec3 s = toLinear(mix(textureLod(tA, q, 4.0).rgb, textureLod(tB, q, 4.0).rgb, wB)); rays += s * s * (1.0 - float(i) / 16.0); q += d; }
  rays /= 16.0;
  float dist = length((vUv - sun) * vec2(uAsp, 1.0));
  vec3 warm = vec3(1.0, 0.86, 0.66);
  float exposure = exp2(glare * 3.2);
  c = c * exposure + bloom * glare * 1.6 + rays * glare * 4.0 * warm + warm * glare * glare * 2.2 * exp(-dist * 2.2);
  c = mix(c, shoulder(c), smoothstep(0.0, 0.08, glare));
  c = mix(c, c * warm, glare * 0.4);
  c = mix(c, warm * 1.05, smoothstep(0.75, 1.0, glare) * 0.92);   // near-white at the peak
  fragColor = vec4(toSRGB(c), 1.0);
}`,ut=(n=3.2)=>({duration:n,linked:!0,create(e){let t=new q(e.gfx),r=new q(e.gfx),o=e.gfx.pass(qr,{tA:null,tB:null,p:0,uAsp:1});return{render({from:s,to:a,out:i,p:l}){if(l<=0)return e.gfx.copy(s,i);if(l>=1)return e.gfx.copy(a,i);let u=o.uniforms;u.tA.value=t.update(s),u.tB.value=r.update(a),u.p.value=l,u.uAsp.value=e.gfx.aspect,o.render(i)}}}});var Gr=S+`
uniform sampler2D tA, tB; uniform float p, uAsp;
float sqz(float t){ return t * t * (3.0 - 2.0 * t); }
void main(){
  if (p <= 0.0) { fragColor = texture(tA, vUv); return; }
  if (p >= 1.0) { fragColor = texture(tB, vUv); return; }
  float close = sqz(clamp(p / 0.42, 0.0, 1.0));
  float open = clamp((p - 0.58) / 0.42, 0.0, 1.0);
  float oe = open * open * (3.0 - 2.0 * open);
  float openS = 1.0 - pow(1.0 - oe, 2.0) + 0.06 * sin(open * 3.14159265) * (1.0 - open); // gentle start, overshoot settle
  bool useB = p > 0.5;
  float sy = useB ? max(openS, 0.0035) : max(1.0 - close, 0.0035);   // vertical scale of the picture
  float sx = useB ? mix(0.96, 1.0, openS) : mix(1.0, 0.96, close);
  vec2 c = vUv - 0.5;
  vec2 src = vec2(c.x / sx, c.y / sy) + 0.5;
  float inside = step(abs(c.x), 0.5 * sx) * step(abs(c.y), 0.5 * sy);
  // column averaging grows as the picture flattens (mip along y via a tall gradient)
  float lod = clamp(log2(1.0 / sy), 0.0, 11.0);
  vec2 gx = vec2(1.0 / uRes.x, 0.0), gy = vec2(0.0, exp2(lod) / uRes.y);
  vec3 a = toLinear(textureGrad(tA, src, gx, gy).rgb), b = toLinear(textureGrad(tB, src, gx, gy).rgb);
  // while held as a line the colours slide from the old columns to the new ones
  float swap = smoothstep(0.42, 0.58, p);
  vec3 img = mix(a, b, swap);   // the swap completes while the picture is a line
  float energy = min(1.0 / sy, 18.0);                  // brightness conserved as it squeezes
  float glow = clamp((energy - 1.0) / 17.0, 0.0, 1.0);
  vec3 col = img * inside * mix(1.0, energy * 0.35 + 0.65, glow);
  // halo around the line
  float px = abs(c.y) * uRes.y;
  float lineH = sy * uRes.y * 0.5;
  float halo = exp(-max(px - lineH, 0.0) / (6.0 + 30.0 * glow)) * glow;
  vec3 colAvg = toLinear(mix(textureLod(tA, vec2(src.x, 0.5), 11.0).rgb, textureLod(tB, vec2(src.x, 0.5), 11.0).rgb, swap));
  col += colAvg * halo * 1.6 * step(abs(c.x), 0.5 * sx);
  // phosphor afterglow of the line while the new image opens
  float after = useB ? exp(-open * 5.0) * (1.0 - open) : 0.0;
  col += colAvg * exp(-px / 3.0) * after * 2.0;
  col = col / (1.0 + col * 0.15 * glow);               // soft shoulder only while glowing
  fragColor = vec4(toSRGB(col), 1.0);
}`,ct=(n=2.4)=>({duration:n,linked:!0,create(e){let t=new q(e.gfx),r=new q(e.gfx),o=e.gfx.pass(Gr,{tA:null,tB:null,p:0,uAsp:1});return{render({from:s,to:a,out:i,p:l}){if(l<=0)return e.gfx.copy(s,i);if(l>=1)return e.gfx.copy(a,i);let u=o.uniforms;u.tA.value=t.update(s),u.tB.value=r.update(a),u.p.value=l,u.uAsp.value=e.gfx.aspect,o.render(i)}}}});import*as Ae from"three";var zr=`
uniform float uSide, uFront, uOpen;
float seamX0(float y){ return uAspect * (0.035 * sin(y * 3.1 + 1.0) + 0.02 * sin(y * 7.3 + 2.0)); }
float crease(vec2 q){ return 0.0; }
vec3 F(vec2 q){
  vec3 p = vec3(q, 0.0);
  float torn = smoothstep(uFront - 0.25, uFront + 0.05, q.y);      // how far this height has torn
  float d = abs(q.x - seamX0(q.y));                                  // distance to the seam
  // torn edges curl toward the viewer and spread apart
  p.z += torn * exp(-d * 9.0) * 0.12;
  p.x += uSide * torn * 0.035 * exp(-d * 3.0);
  // swing open about the outer edge (x = side * aspect), recede, and drop
  float pivot = uSide * uAspect;
  float ang = -uSide * uOpen * 1.25;
  vec2 r = vec2(p.x - pivot, p.z);
  p.x = pivot + r.x * cos(ang) - r.y * sin(ang);
  p.z = r.x * sin(ang) + r.y * cos(ang) - uOpen * 0.4;
  p.x += uSide * uOpen * uOpen * uAspect * 1.6;
  p.y -= uOpen * uOpen * 1.2;
  return p;
}`,ht=(n=2.8)=>({duration:n,linked:!0,create(e){let t=new le(e.gfx),r=[-1,1].map(o=>{let s=Se(zr,{uFront:{value:2},uOpen:{value:0}});s.uniforms.uSide.value=o,s.uniforms.uSeamOn.value=1;let a=new Ae.Mesh(new Ae.PlaneGeometry(2,2,96,64),s);return a.frustumCulled=!1,t.scene.add(a),s});return{render({from:o,to:s,out:a,p:i}){if(i<=0)return e.gfx.copy(o,a);if(i>=1)return e.gfx.copy(s,a);let l=t.mipA.update(o),u=1.36-2.6*P(A(.04,.48,i)),c=P(A(.42,1,i));for(let p of r.map(m=>m.uniforms))p.uAspect.value=e.gfx.aspect,p.tA.value=l,p.uFront.value=u,p.uTearFront.value=u,p.uOpen.value=c,p.uLit.value=P(A(0,.12,i));let h=.5*P(A(.05,.3,i))*(1-P(A(.7,1,i)));t.render(s,a,{shadow:h,offset:[0,-.015-.04*c],blur:.015+.05*c})}}}});var It=()=>({fade:nt,portal:He(4.6),"portal-in":He(4),"portal-out":ot(3),fold:st(),wash:at(),flaps:it(),slam:lt(),daybreak:ut(),line:ct(),tear:ht()});import*as y from"three";var pt=`
struct Light { vec3 dir; vec3 color; vec3 sky; vec3 ground; float rim; float spec; float gloss; float wrap; };
vec3 shadeLit(vec3 albedo, vec3 n, vec3 v, Light L, float shadow){
  float ndl = dot(n, L.dir);
  float dif = max((ndl + L.wrap) / (1.0 + L.wrap), 0.0) * shadow;
  vec3 amb = mix(L.ground, L.sky, n.y * 0.5 + 0.5);
  vec3 h = normalize(L.dir + v);
  float sp = pow(max(dot(n, h), 0.0), L.gloss) * L.spec * shadow * step(0.0, ndl);
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0) * L.rim;
  return albedo * (L.color * dif + amb) + L.color * sp + (L.sky + L.color * 0.3) * rim;
}
`,ft=`
vec3 applyFog(vec3 col, vec3 camPos, vec3 worldPos, vec3 fogColor, float density, float heightFalloff, vec3 sunDir, vec3 sunColor){
  vec3 d = worldPos - camPos;
  float t = length(d);
  vec3 rd = d / max(t, 1e-5);
  float f;
  if (heightFalloff > 0.0) {
    float a = density * exp(-camPos.y * heightFalloff);
    float k = abs(rd.y) < 1e-4 ? t : (1.0 - exp(-t * rd.y * heightFalloff)) / (rd.y * heightFalloff);
    f = 1.0 - exp(-a * k);
  } else f = 1.0 - exp(-density * t);
  vec3 c = fogColor + sunColor * pow(max(dot(rd, sunDir), 0.0), 8.0) * 0.5;
  return mix(col, c, clamp(f, 0.0, 1.0));
}
`,Ur=`
vec3 gradientSky(vec3 rd, vec3 zenith, vec3 horizon, vec3 ground, vec3 sunDir, vec3 sunColor){
  float y = rd.y;
  vec3 c = y > 0.0 ? mix(horizon, zenith, pow(y, 0.55)) : mix(horizon, ground, pow(-y, 0.4));
  float s = max(dot(rd, sunDir), 0.0);
  return c + sunColor * (0.25 * pow(s, 6.0) + 0.9 * pow(s, 80.0) + 20.0 * smoothstep(0.9995, 0.9998, s));
}
`,Vr=`
float sdSphere(vec3 p, float r){ return length(p) - r; }
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float sdRoundBox(vec3 p, vec3 b, float r){ return sdBox(p, b - r) - r; }
float sdTorus(vec3 p, vec2 t){ vec2 q = vec2(length(p.xz) - t.x, p.y); return length(q) - t.y; }
float sdCapsule(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }
float sdPlane(vec3 p, vec3 n, float h){ return dot(p, n) + h; }
float opSmoothUnion(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float opSmoothSub(float a, float b, float k){ return -opSmoothUnion(-a, b, k); }
mat2 rot2(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
`,Ir=`
uniform vec3 uCamPos, uCamF, uCamX, uCamY;
uniform mat4 uViewProj;
vec3 cameraRay(vec2 uv){ vec2 n = uv * 2.0 - 1.0; return normalize(uCamF + uCamX * n.x + uCamY * n.y); }
/** depth buffer value for a world point (write to gl_FragDepth to composite with raster objects) */
float worldDepth(vec3 p){ vec4 c = uViewProj * vec4(p, 1.0); return clamp(c.z / c.w * 0.5 + 0.5, 0.0, 1.0); }
`,mt=`
float linearDepth(float d, float near, float far){ float z = d * 2.0 - 1.0; return (2.0 * near * far) / (far + near - z * (far - near)); }
`;var dt=`
vec3 twist(vec3 p, float k){ float a = p.y * k; float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z); }
vec3 bend(vec3 p, float k){
  if (abs(k) < 1e-4) return p;
  float r = 1.0 / k; float a = p.x * k; float c = cos(a), s = sin(a);
  return vec3(s * (r - p.y), r - c * (r - p.y), p.z);
}
vec3 taper(vec3 p, float k){ float s = 1.0 + p.y * k; return vec3(p.x * s, p.y, p.z * s); }
vec3 wave(vec3 p, float t, float amp, float freq){ return p + vec3(0.0, 0.0, sin(p.x * freq + t) * cos(p.y * freq * 0.7 + t * 0.8) * amp); }
vec3 inflate(vec3 p, vec3 n, float k){ return p + n * k; }
/** fold a sheet along x = 0: points with x > 0 rotate about the crease by angle a (0..PI) */
vec3 foldX(vec3 p, float a){ if (p.x <= 0.0) return p; float c = cos(a), s = sin(a); return vec3(p.x * c, p.y, p.x * s + p.z); }
vec3 foldY(vec3 p, float a){ if (p.y <= 0.0) return p; float c = cos(a), s = sin(a); return vec3(p.x, p.y * c, p.y * s + p.z); }
`,vt=n=>`
vec3 deformP(vec3 p){ ${n} return p; }
vec3 deformedNormal(vec3 p, vec3 n){
  vec3 t = normalize(abs(n.y) < 0.99 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0)));
  vec3 b = cross(n, t);
  float e = 0.01;
  vec3 p0 = deformP(p), p1 = deformP(p + t * e), p2 = deformP(p + b * e);
  return normalize(cross(p1 - p0, p2 - p0));
}
`;var Nt=()=>({dir:new y.Vector3(.45,.7,.55).normalize(),color:new y.Color(2.2,2,1.8),sky:new y.Color(.32,.38,.5),ground:new y.Color(.12,.1,.09),rim:.25,spec:.4,gloss:48,wrap:.15}),Or=n=>{let e=new y.Color(n);return new y.Vector3(e.r,e.g,e.b).applyMatrix3(new y.Matrix3)};function Nr(n={}){let e={...Nt(),...n.light??{}},t=n.fog===!1?null:{color:new y.Color(.5,.55,.65),density:0,height:0,sunColor:new y.Color(0,0,0),...n.fog??{}},r={};n.instanced&&(r.INSTANCED="1"),n.map&&(r.USE_MAP="1"),t&&(r.USE_FOG="1"),n.unlit&&(r.UNLIT="1");let o=Object.keys(n.uniforms??{}).map(c=>{let h=n.uniforms[c].value;return`uniform ${typeof h=="number"?"float":h instanceof y.Vector2?"vec2":h instanceof y.Vector3||h instanceof y.Color?"vec3":h instanceof y.Vector4?"vec4":h instanceof y.Matrix4?"mat4":"sampler2D"} ${c};`}).join(`
`),s=`precision highp float;
in vec3 position; in vec3 normal; in vec2 uv;
#ifdef INSTANCED
in vec4 iPos; in vec4 iRot; in vec4 iColor; in vec4 iData;
out vec4 vInst; out vec4 vData;
#endif
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform float uTime;
${o}
out vec3 vW; out vec3 vN; out vec2 vUv; out vec3 vL;
${I}
${dt}
${vt(n.deform??"")}
vec3 qrot(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  vec3 p = deformP(position);
  vec3 n = ${n.deform?"deformedNormal(position, normal)":"normal"};
  vL = position;
#ifdef INSTANCED
  p = qrot(iRot, p * iPos.w) + iPos.xyz;
  n = qrot(iRot, n);
  vInst = iColor; vData = iData;
#endif
  vec4 w = modelMatrix * vec4(p, 1.0);
  vec3 wp = w.xyz;
  ${n.worldVertex??""}
  vW = wp; vN = normalize(mat3(modelMatrix) * n); vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`,a=`precision highp float;
precision highp int;
in vec3 vW; in vec3 vN; in vec2 vUv; in vec3 vL;
#ifdef INSTANCED
in vec4 vInst; in vec4 vData;
#endif
out vec4 fragColor;
uniform vec3 cameraPosition;
uniform vec3 uColor, uEmissive, uLDir, uLColor, uLSky, uLGround; uniform vec4 uLParams;
uniform vec3 uFogColor, uFogSun; uniform vec2 uFog; uniform float uOpacity, uTime; uniform vec4 uClip;
uniform sampler2D tMap;
${o}
${I}
${S}
${pt}
${ft}
${n.prelude??""}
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
  ${n.surface??""}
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
  ${n.post??""}
  fragColor = vec4(col * (${n.transparent?"alpha":"1.0"}), alpha);
}`,i=new y.Color(n.color??"#cccccc"),l=new y.Color(n.emissive??"#000000"),u=new y.RawShaderMaterial({vertexShader:s,fragmentShader:a,glslVersion:y.GLSL3,defines:r,side:n.side??y.FrontSide,transparent:!!n.transparent,depthWrite:n.depthWrite??!n.transparent,blending:n.transparent?y.CustomBlending:y.NormalBlending,blendSrc:y.OneFactor,blendDst:y.OneMinusSrcAlphaFactor,uniforms:{uColor:{value:new y.Vector3(i.r,i.g,i.b)},uEmissive:{value:new y.Vector3(l.r,l.g,l.b)},uLDir:{value:e.dir},uLColor:{value:e.color},uLSky:{value:e.sky},uLGround:{value:e.ground},uLParams:{value:new y.Vector4(e.rim,e.spec,e.gloss,e.wrap)},uFogColor:{value:t?t.color:new y.Color},uFogSun:{value:t?t.sunColor:new y.Color},uFog:{value:new y.Vector2(t?t.density:0,t?t.height:0)},uOpacity:{value:1},uTime:{value:0},uClip:{value:new y.Vector4(0,0,0,1)},tMap:{value:n.map??null},...n.uniforms??{}}});return n.unlit&&n.transparent&&(u.blendDst=y.OneFactor),u}function Ce(n,e,t=0){n.uniforms.uClip.value.set(e?e.x:0,e?e.y:0,e?e.z:0,e?t:1)}import*as B from"three";var xt=class{constructor(e,t,r){this.count=t;this.o={pos:new B.Vector3,scale:1,quat:new B.Quaternion,color:new B.Color,mix:0,data:new B.Vector4};let o=new B.InstancedBufferGeometry;o.index=e.index;for(let a of["position","normal","uv"])e.getAttribute(a)&&o.setAttribute(a,e.getAttribute(a));let s=a=>{let i=new Float32Array(t*4);for(let u=0;u<t;u++)a(u,i);let l=new B.InstancedBufferAttribute(i,4);return l.setUsage(B.DynamicDrawUsage),l};this.iPos=s((a,i)=>{i[a*4+3]=1}),this.iRot=s((a,i)=>{i[a*4+3]=1}),this.iColor=s(()=>{}),this.iData=s(()=>{}),o.setAttribute("iPos",this.iPos),o.setAttribute("iRot",this.iRot),o.setAttribute("iColor",this.iColor),o.setAttribute("iData",this.iData),o.instanceCount=t,o.boundingSphere=new B.Sphere(new B.Vector3,1e7),this.geometry=o,this.mesh=new B.Mesh(o,r),this.mesh.frustumCulled=!1}each(e,t=0,r=this.count){let o=this.iPos.array,s=this.iRot.array,a=this.iColor.array,i=this.iData.array,l=this.o;for(let u=t;u<r;u++){let c=u*4;l.pos.set(o[c],o[c+1],o[c+2]),l.scale=o[c+3],l.quat.set(s[c],s[c+1],s[c+2],s[c+3]),l.color.setRGB(a[c],a[c+1],a[c+2]),l.mix=a[c+3],l.data.set(i[c],i[c+1],i[c+2],i[c+3]),e(u,l),o[c]=l.pos.x,o[c+1]=l.pos.y,o[c+2]=l.pos.z,o[c+3]=l.scale,s[c]=l.quat.x,s[c+1]=l.quat.y,s[c+2]=l.quat.z,s[c+3]=l.quat.w,a[c]=l.color.r,a[c+1]=l.color.g,a[c+2]=l.color.b,a[c+3]=l.mix,i[c]=l.data.x,i[c+1]=l.data.y,i[c+2]=l.data.z,i[c+3]=l.data.w}this.iPos.needsUpdate=this.iRot.needsUpdate=this.iColor.needsUpdate=this.iData.needsUpdate=!0}setVisible(e){this.geometry.instanceCount=Math.max(0,Math.min(this.count,Math.floor(e)))}};var Wt={};se(Wt,{extrude:()=>jr,heightfield:()=>Kr,lathe:()=>Qr,merge:()=>Xr,ribbon:()=>_r,sheet:()=>$r,tube:()=>Wr});import*as w from"three";function Wr(n,{radius:e=.05,radial:t=12,segments:r=0,closed:o=!1}={}){let s=new w.CatmullRomCurve3(n,o,"centripetal"),a=r||Math.max(16,n.length*8),i=s.computeFrenetFrames(a,o),l=[],u=[],c=[],h=[];for(let p=0;p<=a;p++){let m=p/a,v=s.getPointAt(m),f=typeof e=="function"?e(m):e;for(let d=0;d<=t;d++){let b=d/t*Math.PI*2,x=i.normals[p].clone().multiplyScalar(Math.cos(b)).add(i.binormals[p].clone().multiplyScalar(Math.sin(b)));l.push(v.x+x.x*f,v.y+x.y*f,v.z+x.z*f),u.push(x.x,x.y,x.z),c.push(m,d/t)}}for(let p=0;p<a;p++)for(let m=0;m<t;m++){let v=p*(t+1)+m,f=v+t+1;h.push(v,f,v+1,f,f+1,v+1)}return bt(l,u,c,h)}function _r(n,{width:e=.1,up:t=new w.Vector3(0,1,0),segments:r=0}={}){let o=new w.CatmullRomCurve3(n,!1,"centripetal"),s=r||Math.max(16,n.length*8),a=[],i=[],l=[],u=[];for(let c=0;c<=s;c++){let h=c/s,p=o.getPointAt(h),m=o.getTangentAt(h),v=new w.Vector3().crossVectors(m,t).normalize(),f=new w.Vector3().crossVectors(v,m).normalize(),d=(typeof e=="function"?e(h):e)/2;for(let b of[-1,1])a.push(p.x+v.x*d*b,p.y+v.y*d*b,p.z+v.z*d*b),i.push(f.x,f.y,f.z),l.push(h,b*.5+.5)}for(let c=0;c<s;c++){let h=c*2;u.push(h,h+2,h+1,h+1,h+2,h+3)}return bt(a,i,l,u)}function jr(n,e=.2){let t=new w.Shape(n.map(([o,s])=>new w.Vector2(o,s))),r=new w.ExtrudeGeometry(t,{depth:e,bevelEnabled:!1,curveSegments:4});return r.computeVertexNormals(),r}function Kr(n,e,t,r){let o=new w.PlaneGeometry(n,e,t,t);o.rotateX(-Math.PI/2);let s=o.getAttribute("position");for(let a=0;a<s.count;a++)s.setY(a,r(s.getX(a),s.getZ(a)));return o.computeVertexNormals(),o}var $r=(n=1,e=1,t=32,r=32)=>new w.PlaneGeometry(n,e,t,r),Qr=(n,e=48)=>new w.LatheGeometry(n.map(([t,r])=>new w.Vector2(t,r)),e);function Xr(n){let e=[],t=[],r=[],o=[],s=0;for(let a of n){let i=a.index?a:a.toNonIndexed(),l=i.getAttribute("position"),u=i.getAttribute("normal"),c=i.getAttribute("uv");for(let h=0;h<l.count;h++)e.push(l.getX(h),l.getY(h),l.getZ(h)),t.push(u?u.getX(h):0,u?u.getY(h):1,u?u.getZ(h):0),r.push(c?c.getX(h):0,c?c.getY(h):0);if(i.index)for(let h=0;h<i.index.count;h++)o.push(i.index.getX(h)+s);else for(let h=0;h<l.count;h++)o.push(h+s);s+=l.count}return bt(e,t,r,o)}function bt(n,e,t,r){let o=new w.BufferGeometry;return o.setAttribute("position",new w.Float32BufferAttribute(n,3)),o.setAttribute("normal",new w.Float32BufferAttribute(e,3)),o.setAttribute("uv",new w.Float32BufferAttribute(t,2)),o.setIndex(r),o}import*as $ from"three";var gt=class{constructor(e,{scale:t=.5}={}){this.gfx=e;this.cam=new $.PerspectiveCamera;this.viewProj=new $.Matrix4;this.hidden=[];this.rt=e.target({scale:t,depth:!0})}get texture(){return this.rt.texture}bind(e){e.uniforms.tRefl.value=this.rt.texture,e.uniforms.uReflVP.value.copy(this.viewProj)}render(e,t,r,o=[],s=0){let a=this.cam;a.copy(t),a.position.y=2*r-t.position.y;let i=new $.Vector3(0,0,-1).applyQuaternion(t.quaternion),l=new $.Vector3(0,1,0).applyQuaternion(t.quaternion);i.y=-i.y,l.y=-l.y,a.up.copy(l),a.lookAt(a.position.clone().add(i)),a.updateMatrixWorld(!0),a.updateProjectionMatrix(),this.viewProj.multiplyMatrices(a.projectionMatrix,a.matrixWorldInverse);for(let u of o)Ce(u,new $.Vector3(0,1,0),-r);for(let u of this.hidden)u.visible=!1;this.gfx.draw(e,a,this.rt,{color:s,alpha:1});for(let u of this.hidden)u.visible=!0;for(let u of o)Ce(u,null)}},Yr=()=>({tRefl:{value:null},uReflVP:{value:new $.Matrix4}}),Zr=`
vec3 planarReflection(vec3 wp, vec3 n, float distort){
  vec4 c = uReflVP * vec4(wp, 1.0);
  vec2 uv = c.xy / c.w * 0.5 + 0.5 + n.xz * distort;
  return texture(tRefl, clamp(uv, 0.001, 0.999)).rgb;
}
`;import*as _ from"three";var yt=class{constructor(e,{samples:t=12}={}){this.gfx=e;this.prev=new _.Matrix4;this.invVP=new _.Matrix4;this.has=!1;this.pass=e.pass(I+`
      uniform sampler2D tColor, tDepth; uniform mat4 uInvVP, uPrevVP; uniform float uStrength;
      void main(){
        float d = texture(tDepth, vUv).r;
        vec4 ndc = vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
        vec4 w = uInvVP * ndc; w /= w.w;
        vec4 pc = uPrevVP * w; vec2 prevUv = pc.xy / pc.w * 0.5 + 0.5;
        vec2 vel = (vUv - prevUv) * uStrength;
        float L = length(vel * uRes);
        vel *= min(1.0, uRes.y * 0.06 / max(L, 1e-4));
        if (L < 0.5) { fragColor = texture(tColor, vUv); return; }
        vec3 acc = vec3(0.0); float j = ign(gl_FragCoord.xy);
        for (int i = 0; i < ${t}; i++) { float t = (float(i) + j) / float(${t}) - 0.5; acc += texture(tColor, vUv - vel * t).rgb; }
        fragColor = vec4(acc / float(${t}), 1.0);
      }`,{tColor:null,tDepth:null,uInvVP:new _.Matrix4,uPrevVP:new _.Matrix4,uStrength:1})}render(e,t,r,o=1){let s=new _.Matrix4().multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse);this.invVP.copy(s).invert();let a=this.pass.uniforms;a.tColor.value=e.texture,a.tDepth.value=e.depthTexture,a.uInvVP.value.copy(this.invVP),a.uPrevVP.value.copy(this.has?this.prev:s),a.uStrength.value=o,this.pass.render(t),this.prev.copy(s),this.has=!0}reset(){this.has=!1}},Et=class{constructor(e){this.pass=e.pass(mt+`
      uniform sampler2D tA, tAD, tB, tBD; uniform vec2 uNearFar; uniform vec3 uFogColor; uniform float uFog, uSoft;
      void main(){
        float da = texture(tAD, vUv).r, db = texture(tBD, vUv).r;
        vec4 a = texture(tA, vUv), b = texture(tB, vUv);
        float la = linearDepth(da, uNearFar.x, uNearFar.y), lb = linearDepth(db, uNearFar.x, uNearFar.y);
        // soft intersection: blend over a small depth band instead of a hard edge
        float k = uSoft > 0.0 ? smoothstep(-uSoft, uSoft, la - lb) * b.a : (lb < la ? b.a : 0.0);
        vec3 c = mix(a.rgb, b.rgb, k);
        float z = mix(la, lb, k);
        if (uFog > 0.0) c = mix(c, uFogColor, 1.0 - exp(-uFog * z));
        fragColor = vec4(c, 1.0);
      }`,{tA:null,tAD:null,tB:null,tBD:null,uNearFar:new _.Vector2(.1,1e3),uFogColor:new _.Color,uFog:0,uSoft:0})}render(e,t,r,o,{fog:s=0,fogColor:a=new _.Color(0,0,0),soft:i=0}={}){let l=this.pass.uniforms;l.tA.value=e.texture,l.tAD.value=e.depthTexture,l.tB.value=t.texture,l.tBD.value=t.depthTexture,l.uNearFar.value.set(o.near,o.far),l.uFogColor.value.copy(a),l.uFog.value=s,l.uSoft.value=i,this.pass.render(r)}};var jt={};se(jt,{bandScale:()=>tn,drawArea:()=>sn,drawAxis:()=>an,drawLine:()=>on,linearScale:()=>Jr,logScale:()=>en,morph:()=>nn,niceTicks:()=>_t,resample:()=>rn});function Jr(n,e){let t=(r=>e[0]+(r-n[0])/(n[1]-n[0])*(e[1]-e[0]));return t.invert=r=>n[0]+(r-e[0])/(e[1]-e[0])*(n[1]-n[0]),t.domain=n,t.range=e,t.ticks=(r=5)=>_t(n[0],n[1],r),t}function en(n,e){let t=Math.log10(n[0]),r=Math.log10(n[1]),o=(s=>e[0]+(Math.log10(Math.max(s,1e-12))-t)/(r-t)*(e[1]-e[0]));return o.invert=s=>Math.pow(10,t+(s-e[0])/(e[1]-e[0])*(r-t)),o.domain=n,o.range=e,o.ticks=()=>{let s=[];for(let a=Math.floor(t);a<=Math.ceil(r);a++)s.push(Math.pow(10,a));return s.filter(a=>a>=n[0]&&a<=n[1])},o}function tn(n,e,t=.2){let r=(e[1]-e[0])/n;return Object.assign(s=>e[0]+s*r+r*t/2,{bandwidth:r*(1-t),step:r})}function _t(n,e,t=5){let r=e-n,o=r/Math.max(1,t),s=Math.pow(10,Math.floor(Math.log10(o))),a=[1,2,2.5,5,10].map(l=>l*s).find(l=>r/l<=t+.5)??10*s,i=[];for(let l=Math.ceil(n/a)*a;l<=e+a*1e-9;l+=a)i.push(+l.toFixed(10));return i}function rn(n,e,t,r=n[0],o=n[n.length-1]){let s=Ze(n,e);return Array.from({length:t},(a,i)=>{let l=Y(r,o,i/(t-1));return[l,s(l)]})}var nn=(n,e,t)=>n.map((r,o)=>[Y(r[0],e[o][0],t),Y(r[1],e[o][1],t)]);function on(n,e,{color:t="#222",width:r=2,dash:o,alpha:s=1}={},a=1){if(e.length<2||a<=0)return;let i=0,l=e.slice(1).map((c,h)=>{let p=Math.hypot(c[0]-e[h][0],c[1]-e[h][1]);return i+=p,p}),u=i*R(a);n.save(),n.globalAlpha*=s,n.strokeStyle=t,n.lineWidth=r,n.lineJoin="round",n.lineCap="round",o&&n.setLineDash(o),n.beginPath(),n.moveTo(e[0][0],e[0][1]);for(let c=1;c<e.length&&u>0;c++){let h=l[c-1];if(u>=h)n.lineTo(e[c][0],e[c][1]);else{let p=u/h;n.lineTo(Y(e[c-1][0],e[c][0],p),Y(e[c-1][1],e[c][1],p))}u-=h}n.stroke(),n.restore()}function sn(n,e,t,r="rgba(0,0,0,.1)"){n.save(),n.fillStyle=r,n.beginPath(),n.moveTo(e[0][0],t);for(let o of e)n.lineTo(o[0],o[1]);n.lineTo(e[e.length-1][0],t),n.closePath(),n.fill(),n.restore()}function an(n,e,t,r,o={},s=e.ticks()){let{color:a="#777",font:i="16px sans-serif",tick:l=6,grid:u=0,gridColor:c="rgba(0,0,0,.08)",format:h=p=>String(p)}=o;n.save(),n.fillStyle=a,n.strokeStyle=a,n.font=i,n.lineWidth=1;for(let p of s){let m=e(p);t==="left"?(u&&(n.strokeStyle=c,n.beginPath(),n.moveTo(r,m),n.lineTo(r+u,m),n.stroke(),n.strokeStyle=a),n.beginPath(),n.moveTo(r-l,m),n.lineTo(r,m),n.stroke(),n.textAlign="right",n.textBaseline="middle",n.fillText(h(p),r-l-6,m)):(u&&(n.strokeStyle=c,n.beginPath(),n.moveTo(m,r),n.lineTo(m,r-u),n.stroke(),n.strokeStyle=a),n.beginPath(),n.moveTo(m,r),n.lineTo(m,r+l),n.stroke(),n.textAlign="center",n.textBaseline="top",n.fillText(h(p),m,r+l+6))}n.restore()}var Q={},K=(n,e,t,r,o)=>_e(n,t,r,o,{at:e,attack:.001});Q["ui.click"]={prio:1,make:()=>{let[n]=L(.12),e=D(3);return H(n,e,{dur:.005,mode:"hp",freq:()=>2600,env:t=>1-t}),K(n,0,3300,.3,.012),K(n,.065,2900,.15,.01),O([n],.4)}};Q["ui.key"]={prio:1,make:()=>{let[n]=L(.08),e=D(5);return H(n,e,{dur:.012,mode:"bp",freq:()=>3200,q:.9,env:t=>Math.exp(-t*5)}),K(n,0,2e3,.25,.025),O([n],.45)}};Q["ui.tick"]={prio:1,make:()=>{let[n]=L(.25);return K(n,0,2640,.4,.08),K(n,0,3960,.15,.05),O([n],.35)}};Q["ui.whoosh"]={prio:2,make:()=>{let[n,e]=L(.9,2),t=r=>Math.sin(Math.PI*r)**2;return H(n,D(7),{dur:.9,freq:r=>300+2500*Math.sin(Math.PI*r),q:.7,env:t}),H(e,D(8),{dur:.9,freq:r=>320+2300*Math.sin(Math.PI*r),q:.7,env:t}),O([n,e],.4)}};Q["ui.pop"]={prio:2,make:()=>{let[n]=L(.4);return j(n,{dur:.15,freq:e=>880-340*Math.sqrt(e),env:e=>(1-e)**2}),K(n,.01,660,.3,.3),O([n],.45)}};Q["ui.chime"]={prio:3,make:()=>{let[n,e]=L(3,2);for(let[t,r]of[[n,0],[e,.5]])[2,2.5,3,4].forEach((o,s)=>K(t,s*.015,220*o+r,.3/(1+s*.4),2.2));return O([n,e],.4)}};Q["ir.default"]={prio:.3,make:()=>je({seconds:2.6,seed:31,decay:3.6,brightness:.6})};var wt={fold:{sec:3,make:()=>{let[n,e]=L(3.2,2),t=D(41);for(let r of[n,e])H(r,t,{dur:.4,mode:"bp",freq:o=>2500+1500*o,q:.6,env:o=>Math.sin(Math.PI*o)*.4});for(let r of[.25*3,.5*3])for(let o of[n,e])H(o,t,{at:r,dur:.22,mode:"bp",freq:s=>1800-900*s,q:1.1,env:s=>Math.exp(-s*4)}),K(o,r+.18,220,.25,.08);for(let r of[n,e])H(r,t,{at:.62*3,dur:.9,mode:"bp",freq:o=>600+3e3*o,q:.7,env:o=>Math.sin(Math.PI*o)**2*.6});return[n,e]}},wash:{sec:2.6,make:function*(){let[n,e]=L(2.8,2);for(let[t,r]of[[n,1],[e,2]]){let o=D(50+r);H(t,o,{dur:2.6,mode:"lp",freq:s=>300+2600*Math.sin(Math.PI*Math.min(1,s*1.3))**2,q:.8,env:s=>Math.sin(Math.PI*Math.min(1,s*1.1))**1.5}),yield,H(t,o,{at:1.2,dur:1.4,mode:"bp",freq:s=>900+400*Math.sin(s*40),q:3,env:s=>Math.sin(Math.PI*s)*.35}),yield}return[n,e]}},flaps:{sec:2.6,make:()=>{let[n,e]=L(2.8,2),t=D(61);for(let r=0;r<110;r++){let o=.1+1.9*Math.pow(r/110,.85)+Math.abs(t())*.05,s=r%2?n:e,a=.25+.35*Math.abs(t());H(s,t,{at:o,dur:.008,mode:"hp",freq:()=>3e3,env:i=>1-i,gain:a}),K(s,o,1400+600*Math.abs(t()),.15*a,.02)}return[n,e]}},slam:{sec:1.9,make:()=>{let[n,e]=L(2.2,2),t=D(71);for(let r of[n,e])H(r,t,{dur:.95,mode:"bp",freq:o=>300+2200*o*o,q:.7,env:o=>o*o*.7}),H(r,t,{at:.95,dur:.08,mode:"lp",freq:()=>2500,env:o=>1-o,gain:1.2}),j(r,{at:.95,dur:.6,freq:o=>70-35*o,env:o=>(1-o)**2,gain:1.1}),H(r,t,{at:1,dur:.7,mode:"bp",freq:()=>1700,q:2,env:o=>Math.exp(-o*6)*.3});return[n,e]}},daybreak:{sec:3.2,make:function*(){let[n,e]=L(3.6,2);for(let[t,r]of[[n,0],[e,.7]])[1,1.5,2,2.5,3,4].forEach((o,s)=>j(t,{dur:3.2,freq:a=>(110+r)*o*(1+.04*a),env:a=>Math.sin(Math.PI*Math.min(1,a*1.15))**2*(.5/(1+s*.5))})),yield,H(t,D(81+r*10),{dur:3.2,mode:"hp",freq:o=>3e3+5e3*o,q:.5,env:o=>Math.sin(Math.PI*o)*.15}),yield;return[n,e]}},line:{sec:2.4,make:()=>{let[n,e]=L(2.6,2);for(let t of[n,e])j(t,{dur:1,freq:r=>900*(1-r)+120,env:r=>(1-r)*.5}),j(t,{at:.95,dur:.5,freq:()=>100,env:r=>Math.sin(Math.PI*r)*.35}),j(t,{at:.95,dur:.5,freq:()=>200,env:r=>Math.sin(Math.PI*r)*.15}),j(t,{at:1.4,dur:.8,freq:r=>140+1200*r*r,env:r=>Math.sin(Math.PI*r)*.4}),H(t,D(91),{at:1.4,dur:.6,mode:"hp",freq:()=>4e3,env:r=>(1-r)*.2});return[n,e]}},tear:{sec:2.8,make:()=>{let[n,e]=L(3,2),t=D(101);for(let r of[n,e]){for(let o=0;o<160;o++){let s=.1+1.25*(o/160)+Math.abs(t())*.01;H(r,t,{at:s,dur:.012,mode:"bp",freq:()=>2e3+3e3*Math.abs(t()),q:1.5,env:a=>1-a,gain:.5+.5*Math.abs(t())})}H(r,t,{at:.1,dur:1.3,mode:"bp",freq:()=>2500,q:.6,env:o=>Math.sin(Math.PI*o)*.4}),H(r,t,{at:1.2,dur:1.4,mode:"bp",freq:o=>400+1800*o,q:.7,env:o=>Math.sin(Math.PI*o)**2*.5})}return[n,e]}},portal:{sec:4.6,make:function*(){let[n,e]=L(5,2);for(let[t,r]of[[n,1],[e,2]])H(t,D(110+r),{dur:4.6,freq:o=>180+2e3*Math.sin(Math.PI*Math.min(1,o*1.25))**2,q:.6,env:o=>Math.sin(Math.PI*Math.min(1,o*1.15))**2*.8}),yield,j(t,{dur:4.6,freq:o=>38+17*o,env:o=>Math.min(1,o*2)*(1-o)**.8,gain:.8}),[3,4,5,6].forEach((o,s)=>K(t,2+s*.01,110*o*(r===1?1:1.003),.3/(1+s*.4),3)),yield;return[n,e]}},fade:{sec:.8,make:()=>{let[n,e]=L(1,2);for(let t of[n,e])H(t,D(121),{dur:.8,freq:()=>900,q:.5,env:r=>Math.sin(Math.PI*r)*.25});return[n,e]}}};for(let[n,e]of Object.entries(wt))Q["tr."+n]={prio:2,make:function*(){let t=e.make(),r=t.next?yield*t:t;return O(r,.5)}};var Tt=n=>(e,{dur:t,reverse:r})=>e.play("tr."+n,e.now(),{bus:"transition",send:.4,gain:r?.45:.85,rate:Math.min(2,Math.max(.5,wt[n].sec/Math.max(.2,t)))});function ln(){let n={};for(let e of Object.keys(wt))n[e]=Tt(e);return n["portal-in"]=Tt("portal"),n["portal-out"]=Tt("portal"),{bank:{...Q},reverbKey:"ir.default",hits:{click:{variants:["ui.click"],gain:.8,bus:"ui",send:.05},key:{variants:["ui.key"],gain:.7,jitter:.06,gap:.03,bus:"ui"},tick:{variants:["ui.tick"],gain:.6,bus:"ui",send:.2},whoosh:{variants:["ui.whoosh"],gain:.6,send:.3},pop:{variants:["ui.pop"],gain:.7,send:.3},chime:{variants:["ui.chime"],gain:.6,send:.6}},beds:{},transitions:n}}function un(...n){return n.reduce((e,t)=>({bank:{...e.bank,...t.bank},hits:{...e.hits,...t.hits},beds:{...e.beds,...t.beds},transitions:{...e.transitions,...t.transitions},reverbKey:t.reverbKey??e.reverbKey,allowHit:t.allowHit??e.allowHit}))}export{ye as AudioDirector,xe as Bank,$e as Bed,Ir as CAMERA_RAY,S as COLOR,Ye as Cues,dt as DEFORMERS,mt as DEPTH,ve as Deck,Et as DepthComposite,ft as FOG,Be as FULLSCREEN_VS,ce as Gfx,W as HASH,Pe as HEADER_FS,xt as InstancedField,pt as LIGHTING,fe as Layer2D,q as MipCopy,be as Mixer,yt as MotionBlur,I as NOISE,ge as PadVoice,gt as PlanarReflection,he as PostFX,qe as Quad,ie as QuadCompositor,Zr as REFLECT_GLSL,rt as Rail,Vr as SDF,Ur as SKY,Xe as SharedDrawing,Ee as SoftMask,At as TAU,ms as THREE,ke as TextBlock,de as TypeEngine,pe as View,gr as applyPose,R as clamp,Ve as createBeatState,ar as createPresentation,Ge as cssFont,De as damp,jt as dataviz,Nt as defaultLight,vt as deformChunk,Bt as dsp,Z as ease,vr as erased,Ut as framing,Wt as geometry,br as handheld,te as hash1,Je as hermite,ee as hexToRgb,A as invLerp,Y as lerp,Nr as litMaterial,ze as loadFonts,un as mergeDesigns,yn as mixHex,Ze as monotone,Re as noise1,Yr as reflectUniforms,bn as remap,Yt as rng,xr as script,Oe as seekBeats,Ce as setClip,ir as shared,P as smooth,Le as smoother,ln as soundPack,Gt as spatial,Lt as squareToQuadInverse,gn as srgbToLinear,Xt as stagger,Ie as stepBeats,It as transitionLibrary,Ot as transitions,dr as typed};
