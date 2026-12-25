/* jiglo.ca: the cape. One long piece of red cloth, drawn live, from the gladiator's shoulders down the page. */
(() => {
  const cv = document.getElementById('cape'); if (!cv) return;
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power' }); if (!gl) return;
  const root = document.documentElement, calmPlease = matchMedia('(prefers-reduced-motion: reduce)'), inner = document.body.dataset.scene === 'inner';
  const V = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;', F = V;
  const NOISE = `
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}`;

  /* ---- background: his sky at the top, moving smoke below ---- */
  const BGV = V + `in vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}`;
  const BGF = F + NOISE + `in vec2 v;out vec4 o;uniform sampler2D uSky;uniform vec2 uView;uniform float uT,uScroll,uHero,uSkyAR;uniform vec3 uBg;
  vec3 sky(vec2 p){float ar=uView.x/uHero;vec2 u=vec2(p.x/uView.x,p.y/uHero);if(ar>uSkyAR){u.y=(u.y-.0)*uSkyAR/ar;}else{u.x=(u.x-.5)*ar/uSkyAR+.5;}
    u+=.007*vec2(sin(u.y*9.+uT*.23),cos(u.x*8.-uT*.19));vec2 fl=vec2(-.050,.004);float a=fract(uT*.045),b=fract(uT*.045+.5);
    return mix(texture(uSky,u*.94+.03+fl*(a-.5)).rgb,texture(uSky,u*.94+.03+fl*(b-.5)).rgb,abs(a*2.-1.));}
  void main(){vec2 p=vec2(v.x*uView.x,(1.-v.y)*uView.y);float y=p.y+uScroll;
    vec2 q=vec2(p.x,y*.92)/420.;float f=fbm(q+vec2(-uT*.035,uT*.008)+.6*fbm(q*1.7+uT*.02));vec3 c=uBg*(.72+.62*f);
    if(y<uHero*1.3){vec3 s=sky(vec2(p.x,min(y,uHero)));float k=smoothstep(uHero*.66,uHero*1.16,y+(f-.5)*uHero*.34);c=mix(s,c,k);}
    c+=(hash(p+fract(uT))-.5)*.012;o=vec4(c,1);}`;

  /* ---- the cloth ---- */
  const CLOTH = `
  float ridge(float x,float k){return 1.-2.*pow(abs(sin(x*.5)),k);}
  // height of the cloth in px above its own plane; q across -1..1, a along (counted in cloth widths, so ripples keep their size), w width in px
  float hgt(float q,float a,float w,float calm,float t){
    float w1=.15*sin(a*2.1+1.4*sin(a*.9-t*.22)-t*.42)+.07*sin(a*5.1-t*.8+2.1);float w2=.05*sin(a*8.3-t*1.3+q*2.);
    float f1=ridge(6.2832*(1.30*(q+w1)+.10*a),1.5)*(.80+.30*sin(a*2.7+q*2.3-t*.5));
    float f2=ridge(6.2832*(3.15*(q+w1*1.25+w2)-.22*a)+1.1,1.18)*(.70+.45*sin(a*3.9-q*3.1-t*.7+1.));
    float f3=ridge(6.2832*(7.4*(q+w1*1.1+w2*1.4)+.15*a)+.4,1.3)*(.55+.45*sin(a*6.+q*7.));
    float g=mix(1.,.40,calm);float h=w*(.080*f1+.040*f2+.0080*f3)*g;
    h+=w*mix(.078,.020,calm)*sin(a*5.6-t*3.3+q*1.7+.9*sin(a*1.3))*(.6+.4*sin(a*1.9+t*.6));
    h+=w*mix(.028,.008,calm)*sin(a*13.-t*5.4-q*2.6);return h;}`;
  const CV = V + CLOTH + `in vec2 a;uniform sampler2D uPath;uniform vec2 uView,uOff;uniform float uScroll,uT,uGrow;out vec3 vq;out vec4 vd;out vec2 vT;
  void main(){int i=int(a.x);vec4 p=texelFetch(uPath,ivec2(i,0),0),d=texelFetch(uPath,ivec2(i,1),0);vec2 e2=texelFetch(uPath,ivec2(i,2),0).xy;float ph=e2.x;vec2 T=p.zw,N=vec2(-T.y,T.x);float w=d.x,s=d.w,q=a.y,c=cos(d.y);
    float loose=1.-.75*d.z;float e=1.+loose*(.065*sin(s*.017-uT*2.3+q*2.2)+.050*sin(s*.041-uT*3.6-q*3.+1.));
    vec2 P=p.xy+N*(q*w*.5*e*c*uGrow)+vec2(0,-hgt(q,ph,w,d.z,uT)*.22)+uOff;
    vq=vec3(q,ph,e2.y);vd=vec4(w,d.y,d.z,s);vT=T;gl_Position=vec4(P.x/uView.x*2.-1.,1.-(P.y-uScroll)/uView.y*2.,0,1);}`;
  const CF = F + NOISE + CLOTH + `in vec3 vq;in vec4 vd;in vec2 vT;out vec4 o;uniform float uT,uShadow,uLen,uFrom;uniform sampler2D uKey;
  void main(){float q=vq.x,a=vq.y,s=vd.w,w=vd.x,calm=vd.z;
    float in0=smoothstep(uFrom,uFrom+80.,s);if(uShadow>0.){float k=smoothstep(0.,.42,1.-abs(q));o=vec4(0,0,0,uShadow*k*in0*in0*smoothstep(uLen,uLen-60.,s));return;}
    vec2 T=normalize(vT),N=vec2(-T.y,T.x);float h=hgt(q,a,w,calm,uT);float ep=1.4;float dq=ep*2./w;
    float hx=(hgt(q+dq,a,w,calm,uT)-h)/ep,hs=(hgt(q,a+ep/(150.+w*.55),w,calm,uT)-h)/ep;vec3 l=normalize(vec3(-hx,-hs,1.));
    float c=cos(vd.y),sn=sin(vd.y);vec3 n=vec3(N*(l.x*c-l.z*sn)+T*l.y,l.x*sn+l.z*c);float back=step(n.z,0.)*step(c,0.);if(n.z<0.)n=-n;n=normalize(n);
    vec3 K=normalize(vec3(.60,-.66,.50)),S=normalize(vec3(-.62,-.40,.66));
    float hn=h/(w*.115*mix(1.,.45,calm));float ao=mix(.20,1.,smoothstep(-1.15,.75,hn));
    float dk=pow(clamp((dot(n,K)+.28)/1.28,0.,1.),1.7),df=clamp((dot(n,S)+.45)/1.45,0.,1.);
    float weave=.94+.06*sin(s*2.6)*sin(q*w*1.3);vec3 alb=vec3(.42,.0085,.0125)*weave;alb=mix(alb,vec3(.16,.005,.009),back);
    // gold border: two lines and a Greek key
    float d=(1.-abs(q))*w*.5,k=clamp(w/290.,.42,1.12);float aa=fwidth(d);float g=0.;
    g+=smoothstep(5.*k-aa,5.*k,d)*smoothstep(7.4*k+aa,7.4*k,d);g+=smoothstep(21.5*k-aa,21.5*k,d)*smoothstep(23.4*k+aa,23.4*k,d);
    float in1=smoothstep(8.8*k-aa,8.8*k,d)*smoothstep(20.*k+aa,20.*k,d);g+=in1*texture(uKey,vec2(vq.z,(d-8.8*k)/(11.2*k))).r;{float z=uLen-s,az=fwidth(z);float g2=smoothstep(4.*k-az,4.*k,z)*smoothstep(7.*k+az,7.*k,z)+smoothstep(20.*k-az,20.*k,z)*smoothstep(23.*k+az,23.*k,z);float iz=smoothstep(8.6*k-az,8.6*k,z)*smoothstep(18.6*k+az,18.6*k,z);g2+=iz*texture(uKey,vec2(q*w*.5/(13.4*k),(z-8.*k)/(11.2*k))).r;float inside=step(z,24.*k)*step(8.*k,d);g=mix(g,g2,inside);}
    g=clamp(g,0.,1.)*smoothstep(70.,120.,w);
    alb=mix(alb,vec3(.74,.44,.115)*(.86+.14*sin(s*1.9+q*w)),g);
    vec3 col=alb*(dk*vec3(2.35,1.95,1.60)+df*vec3(.42,.50,.54)+.07)*ao;
    float tl=clamp(.62+hx*.5*N.x-hs*.35,0.,1.);col+=vec3(.40,.010,.008)*tl*.26*(1.-g)*(.35+.65*ao)*(1.-back);     // sun through the cloth
    col+=pow(1.-n.z,2.6)*vec3(.55,.055,.050)*.24*ao;vec3 H=normalize(K+vec3(0,0,1));float sp=pow(max(dot(n,H),0.),mix(22.,46.,g));col+=sp*mix(vec3(.12,.028,.022),vec3(1.5,1.0,.45),g)*ao;
    col*=mix(1.,.72,smoothstep(.35,1.,calm));col=col/(1.+.16*col);o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.)*in0;}`;

  /* ---- the gladiator, with his plume in the wind ---- */
  const GV = V + `in vec2 a;uniform vec4 uBox;uniform vec2 uView;uniform float uScroll;out vec2 v;out float vy;void main(){v=a*.5+.5;v.y=1.-v.y;vec2 P=uBox.xy+v*uBox.zw;vy=P.y;gl_Position=vec4(P.x/uView.x*2.-1.,1.-(P.y-uScroll)/uView.y*2.,0,1);}`;
  const GF = F + `in vec2 v;in float vy;out vec4 o;uniform sampler2D uImg,uMask;uniform float uT,uWind,uGlint;uniform vec2 uFade;uniform vec4 uBlade;
  void main(){float m=texture(uMask,v).r;vec2 d=vec2(sin(uT*4.3+v.y*17.)*.55+sin(uT*7.1+v.x*31.+v.y*9.)*.35,sin(uT*5.2+v.x*21.)*.35)*m*(.007+.006*uWind);vec4 c=texture(uImg,v-d);
    vec2 A=uBlade.xy,B=uBlade.zw;vec2 ab=B-A;float t=dot(v-A,ab)/dot(ab,ab);float r=abs((v.x-A.x)*ab.y-(v.y-A.y)*ab.x)/length(ab);float on=smoothstep(.075,.05,r)*step(0.,t)*step(t,1.06);
    float g=exp(-pow((t-uGlint)/.045,2.))+.35*exp(-pow((t-uGlint+.10)/.03,2.));c.rgb+=on*g*vec3(1.,.97,.88)*c.a*.95;o=c*(1.-smoothstep(uFade.x,uFade.y,vy));}`;

  const PF = F + `in vec2 v;out vec4 o;uniform sampler2D uImg;uniform vec4 uCrop;uniform float uTop;void main(){vec3 c=texture(uImg,uCrop.xy+v*uCrop.zw).rgb;float a=smoothstep(0.,uTop,v.y);o=vec4(c*a,a);}`;

  /* ---- embers ---- */
  const EV = V + `in vec4 a;uniform vec2 uView;uniform float uT,uDpr,uWind,uScroll;out float vA;out float vK;
  void main(){float life=fract(a.x+uT*(.030+.050*a.w)),y=1.15-1.35*life;float x=fract(a.y+uT*(.020+.035*a.z)+.05*sin(uT*.9+a.x*40.));vec2 p=vec2(x*1.2-.1,y+.025*sin(uT*1.7*a.w+a.z*30.));vA=smoothstep(0.,.15,life)*smoothstep(1.,.65,life)*(.45+.55*sin(uT*(3.+5.*a.w)+a.x*60.));vK=a.w;
    gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);gl_PointSize=(1.6+3.2*a.w*a.w)*uDpr;}`;
  const EF = F + `in float vA;in float vK;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.1,r)*max(vA,0.);o=vec4(mix(vec3(1.,.36,.10),vec3(1.,.72,.34),vK)*k,k*.25);}`;

  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u }; };
  let bg, cloth, body, ember, pic; try { pic = prog(GV, PF); bg = prog(BGV, BGF); cloth = prog(CV, CF); body = prog(GV, GF); ember = prog(EV, EF); } catch (e) { console.error(e); return; }

  const vao = (data, size) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0); return a; };
  const quad = vao(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2);
  const R = 900, C = 44, grid = new Float32Array(R * (C + 1) * 2), idx = new Uint32Array((R - 1) * C * 6);
  for (let i = 0, k = 0; i < R; i++) for (let j = 0; j <= C; j++) { grid[k++] = i; grid[k++] = j / C * 2 - 1; }
  for (let i = 0, k = 0; i < R - 1; i++) for (let j = 0; j < C; j++) { const a = i * (C + 1) + j, b = a + C + 1; idx.set([a, a + 1, b, b, a + 1, b + 1], k); k += 6; }
  const mesh = vao(grid, 2); const eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const NE = 64, es = new Float32Array(NE * 4).map(() => Math.random()), embers = vao(es, 4);

  const tex = (unit, o = {}) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, o.wrap || gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, o.min || gl.LINEAR], [gl.TEXTURE_MAG_FILTER, o.mag || gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const tPath = tex(0, { min: gl.NEAREST, mag: gl.NEAREST }), pathData = new Float32Array(R * 3 * 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, R, 3, 0, gl.RGBA, gl.FLOAT, pathData);
  const px = (unit, o) => { const t = tex(unit, o); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return t; };
  const tSky = px(1), tBody = px(2, { min: gl.LINEAR_MIPMAP_LINEAR }), tMask = px(3), tEnd = px(5);
  { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#fff'; x.lineWidth = 7.5; x.beginPath(); x.moveTo(-6, 58); x.lineTo(56, 58); x.lineTo(56, 8); x.lineTo(12, 8); x.lineTo(12, 40); x.lineTo(36, 40); x.lineTo(36, 26); x.stroke(); x.beginPath(); x.moveTo(50, 58); x.lineTo(70, 58); x.stroke(); tex(4, { wrap: gl.REPEAT, min: gl.LINEAR_MIPMAP_LINEAR }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); }

  const cfg = JSON.parse(cv.dataset.cfg), load = (src, unit, t, mip, pre) => new Promise(ok => { const i = new Image(); i.onload = () => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!pre); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (mip) gl.generateMipmap(gl.TEXTURE_2D); ok(i); }; i.onerror = () => ok(null); i.src = src; });

  /* ---- layout: where the cape goes ---- */
  let W = 0, H = 0, dpr = 1, hero = 0, box = [0, 0, 1, 1], base = null, len = 0, n = 0, split = 0, skyAR = 2, maxDpr = 2, end = null, endAR = 0;
  const spline = P => { // Catmull-Rom through all properties, resampled at even steps
    const out = [], keys = ['x', 'y', 'w', 'calm', 'tw', 'amp', 'front']; const N = P.length, at = i => P[Math.max(0, Math.min(N - 1, i))];
    const fine = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < 40; j++) { const t = j / 40, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), o = {}; for (const k of keys) { const lin = k === 'front' || k === 'calm' || k === 'amp'; o[k] = lin ? b[k] + (c[k] - b[k]) * (t * t * (3 - 2 * t)) : .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); } o.w = Math.max(8, o.w); fine.push(o); } fine.push({ ...P[N - 1] });
    let L = [0]; for (let i = 1; i < fine.length; i++) L[i] = L[i - 1] + Math.hypot(fine[i].x - fine[i - 1].x, fine[i].y - fine[i - 1].y); const tot = L[L.length - 1], m = Math.min(R, Math.max(60, Math.ceil(tot / 9))); let k = 0;
    for (let i = 0; i < m; i++) { const s = tot * i / (m - 1); while (k < L.length - 2 && L[k + 1] < s) k++; const t = (s - L[k]) / Math.max(1e-6, L[k + 1] - L[k]), a = fine[k], b = fine[k + 1], o = { s }; for (const q of keys) o[q] = a[q] + (b[q] - a[q]) * t; out.push(o); } for (const [K, it] of [[['x', 'y'], 70], [['w', 'calm', 'tw'], 14]]) for (let j = 0; j < it; j++) for (const q of K) { let a = out[0][q]; for (let i = 1; i < out.length - 1; i++) { const b = out[i][q]; out[i][q] = b * .5 + (a + out[i + 1][q]) * .25; a = b; } }
    out[0].s = 0; out[0].ph = out[0].pk = 0; for (let i = 1; i < out.length; i++) { const d = Math.hypot(out[i].x - out[i - 1].x, out[i].y - out[i - 1].y); out[i].s = out[i - 1].s + d; out[i].ph = out[i - 1].ph + d / (150 + out[i].w * .55); out[i].pk = out[i - 1].pk + d / (13.4 * Math.max(.42, Math.min(1.12, out[i].w / 290))); } return [out, out[out.length - 1].s]; };
  const p = (x, y, w, calm = 0, tw = 0, amp = 1, front = 1) => ({ x, y, w, calm, tw, amp, front });
  function layout() {
    W = cv.clientWidth; H = cv.clientHeight; const h = document.querySelector('.hero').getBoundingClientRect(); hero = h.height; dpr = Math.min(maxDpr, devicePixelRatio || 1);
    const w = Math.round(W * dpr), hh = Math.round(H * dpr); if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
    const phone = W < 760, G = cfg.body, ar = G.w / G.h; const eh = document.querySelector('.end'), er = eh && eh.getBoundingClientRect(); end = er ? [er.top + scrollY, er.height] : null; let bh = phone ? Math.min(hero * (inner ? 1.25 : .80), W / ar) : hero * (inner ? 1.30 : 1.02), bw = bh * ar; const bx = phone ? W * .015 : Math.min(W * .5 - bw * .16, W - bw * .98), by = inner ? hero * .06 : phone ? hero * .065 : hero * .045; box = [bx, by, bw, bh];
    const X = u => bx + u * bw, Y = v => by + v * bh; const P = [], sh = cfg.shoulder, u = phone ? W : Math.min(W, hero * 1.55), T = hero;
    P.push(p(X(sh[0]) - bw * .10, Y(sh[1]) - bh * .012, bw * .07, 0, 0, 0, 0), p(X(sh[0]) + bw * .06, Y(sh[1]) + bh * .012, bw * .20, 0, 0, .3, 0));
    if (phone) P.push(p(W * .97, T * .395, W * .44, 0, .15, 1, 0), p(W * 1.12, T * .53, W * .50, 0, .5, 1, .4), p(W * .93, T * .70, W * .42, 0, .25, .8, 1), p(W * .46, T * .800, W * .49, .30, 0, .5, 1), p(W * .13, T * .895, W * .47, .2, -.1, .5, 1), p(W * .19, T * 1.03, W * .62, .3, 0, .4, 1));
    else P.push(p(X(1.18), Y(.47), u * .20, 0, .1, 1, 0), p(X(1.62), Y(.56), u * .24, 0, .45, 1.1, .3), p(X(1.60), T * .86, u * .20, 0, .4, .9, 1), p(X(.85), T * .925, u * .19, .2, .1, .55, 1), p(W * .32, T * .90, u * .215, .40, 0, .4, 1), p(W * .06, T * .92, u * .205, .3, 0, .4, 1), p(-W * .12, T * 1.09, u * .19, .1, 0, .4, 1), p(W * .06, T * 1.25, u * .20, .1, 0, .4, 1), p(W * .29, T * 1.26, u * .22, .2, 0, .3, 1), p(W * .44, T * 1.37, u * .30, .4, 0, .3, 1));
    document.querySelectorAll('[data-cape]').forEach((el, i) => { const r = el.getBoundingClientRect(), top = r.top + scrollY; for (const q of el.dataset.cape.split(';').slice(!phone && !i ? 1 : 0)) { const [fy, fx, fw, calm, tw, amp, cap] = q.split(',').map(Number); P.push(p(W * .5 + (fx - .5) * Math.min(W, 760), top + r.height * fy, Math.min(W * fw, cap || 1e4), calm || 0, tw || 0, amp ?? .4, 1)); } });
    if (inner) { const has = document.querySelector('[data-cape]'), z = P[P.length - 1];
      if (has && !phone) { z.w *= .62; z.y += 30; P.push(p(W * .23, z.y + 300, u * .22, 0, 0, .5, 1), p(-W * .20, z.y + 400, u * .2, 0, 0, .6, 1)); }
      else { if (!has) P.length -= phone ? 1 : 5; const l = has ? z.y + 235 : T * 1.02, w = W * (phone ? .5 : .22); P.push(p(-W * .10, l, w, 0, 0, .6, 1), p(-W * .75, l + 90, w, 0, 0, .6, 1)); } }
    [base, len] = spline(P); n = base.length; quiet = Math.max(...base.map(o => o.y)) + W * .5; split = base.findIndex(o => o.front > .5); if (split < 0) split = n;
  }

  let lost = false; cv.addEventListener('webglcontextlost', () => { lost = true; running = false; root.classList.remove('gl'); });

  /* ---- wind ---- */
  let t = 0, gust = 0, lastY = scrollY, lastT = 0, glint = -1, born = 0, running = false;
  const blow = v => { gust = Math.min(2.2, gust + v); };
  addEventListener('pointermove', e => { if (e.movementX || e.movementY) blow(Math.min(.12, Math.hypot(e.movementX, e.movementY) * .0022)); }, { passive: true });
  addEventListener('cape:blow', e => blow(e.detail || .5)); addEventListener('cape:glint', () => { glint = -.1; });
  function cloth2(tt) {
    const D = pathData, g = .85 + .28 * Math.sin(tt * .55) + .14 * Math.sin(tt * 1.27 + 1) + gust * .55; let ox = 0, oy = 0;
    for (let i = 0; i < n; i++) { const b = base[i], a = base[Math.max(0, i - 1)], c = base[Math.min(n - 1, i + 1)]; let tx = c.x - a.x, ty = c.y - a.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const s = b.s, A = b.amp * g * (W < 760 ? 21 : 33) * Math.min(1, s * s / 48400), o = A * (.58 * Math.sin(s * .0112 - tt * 2.5) + .42 * Math.sin(s * .0238 - tt * 3.9 + 1.7)); const k = i * 4; D[k] = b.x - ty * o; D[k + 1] = b.y + tx * o; }
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1) * 4, c = Math.min(n - 1, i + 1) * 4, k = i * 4, b = base[i]; let tx = D[c] - D[a], ty = D[c + 1] - D[a + 1]; const l = Math.hypot(tx, ty) || 1; D[k + 2] = tx / l; D[k + 3] = ty / l; const m = (R + i) * 4; D[m] = b.w; D[m + 1] = b.tw + (1 - b.calm) * (.20 + .12 * gust) * Math.sin(b.s * .0066 - tt * 1.5); D[m + 2] = b.calm; D[m + 3] = b.s; const e = (R * 2 + i) * 4; D[e] = b.ph; D[e + 1] = b.pk; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tPath); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, R, 3, gl.RGBA, gl.FLOAT, D);
  }
  const strip = (a, b) => { if (b - a > 1) gl.drawElements(gl.TRIANGLES, (b - a - 1) * C * 6, gl.UNSIGNED_INT, a * C * 6 * 4); };
  function draw() {
    const sy = scrollY; cloth2(t); gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.BLEND);
    gl.useProgram(bg.p); gl.uniform1i(bg.u.uSky, 1); gl.uniform2f(bg.u.uView, W, H); gl.uniform1f(bg.u.uT, t); gl.uniform1f(bg.u.uScroll, sy); gl.uniform1f(bg.u.uHero, hero); gl.uniform1f(bg.u.uSkyAR, skyAR); gl.uniform3f(bg.u.uBg, .122, .161, .169); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (end && endAR && sy + H > end[0]) { const [y, h] = end, ar = W / h; let cw = 1, ch = 1; if (ar > endAR) ch = endAR / ar; else cw = ar / endAR; gl.useProgram(pic.p); gl.uniform1i(pic.u.uImg, 5); gl.uniform4f(pic.u.uBox, 0, y, W, h); gl.uniform2f(pic.u.uView, W, H); gl.uniform1f(pic.u.uScroll, sy); gl.uniform4f(pic.u.uCrop, .5 - cw / 2, 1 - ch, cw, ch); gl.uniform1f(pic.u.uTop, .42); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    const u = cloth.u, on = () => { gl.useProgram(cloth.p); gl.bindVertexArray(mesh); }; on(); gl.uniform1i(u.uPath, 0); gl.uniform1i(u.uKey, 4); gl.uniform2f(u.uView, W, H); gl.uniform1f(u.uScroll, sy); gl.uniform1f(u.uT, t); gl.uniform1f(u.uLen, len);
    const cl = (sh, dx, dy, gr) => { gl.uniform1f(u.uShadow, sh); gl.uniform2f(u.uOff, dx, dy); gl.uniform1f(u.uGrow, gr); };
    cl(0, 0, 0, 1); gl.uniform1f(u.uFrom, -1e4); strip(0, Math.min(n, split + 14));
    if (sy < hero) { gl.useProgram(body.p); const b = body.u; gl.uniform1i(b.uImg, 2); gl.uniform1i(b.uMask, 3); gl.uniform4f(b.uBox, ...box); gl.uniform2f(b.uView, W, H); gl.uniform1f(b.uScroll, sy); gl.uniform1f(b.uT, t); gl.uniform1f(b.uWind, gust); gl.uniform1f(b.uGlint, glint); gl.uniform2f(b.uFade, hero * (W < 760 ? (inner ? .68 : .77) : .87), hero * (W < 760 ? (inner ? .80 : .87) : .95)); gl.uniform4f(b.uBlade, ...cfg.blade); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); on(); }
    gl.uniform1f(u.uFrom, split < n ? base[split].s : 0); cl(.42, -6, 20, 1.10); strip(split, n); cl(0, 0, 0, 1); strip(split, n);
    gl.useProgram(ember.p); gl.uniform2f(ember.u.uView, W, H); gl.uniform1f(ember.u.uT, t); gl.uniform1f(ember.u.uDpr, dpr); gl.bindVertexArray(embers); gl.drawArrays(gl.POINTS, 0, NE);
  }
  let slow = 0, seen = 0, idle = 0, drawnY = -1, quiet = 1e9;
  function tick(now) {
    if (!running) return; const dt = Math.min(.05, (now - lastT) / 1000 || .016); lastT = now; const y = scrollY; blow(Math.min(.25, Math.abs(y - lastY) * .0035)); lastY = y; gust *= Math.exp(-dt * 1.5); t += dt * (1 + gust * .55); if (glint > -.5) glint = glint > 1.4 ? -1 : glint + dt * 1.5;
    const away = inner && y > quiet && !(end && y + H > end[0]); if (away && y === drawnY && (++idle % 8)) return requestAnimationFrame(tick); drawnY = y; draw(); if (++seen > 20 && !away) { slow = slow * .94 + dt * .06; if (slow > .027 && maxDpr > 1 && seen > 70) { maxDpr = Math.max(1, maxDpr - .5); seen = 0; slow = 0; layout(); } } requestAnimationFrame(tick);
  }
  const still = () => { if (!lost) draw(); };
  const go = () => { if (lost) return; const should = !document.hidden && !calmPlease.matches; if (should && !running) { running = true; lastT = performance.now(); requestAnimationFrame(tick); } else if (!should) { running = false; still(); } };
  const tall = innerWidth < 760; Promise.all([load(tall ? cfg.skyTall : cfg.sky, 1, tSky), load(cfg.body.src, 2, tBody, true, true), load(cfg.mask, 3, tMask)]).then(([s]) => {
    if (document.querySelector('.end')) load(cfg.end, 5, tEnd).then(i => { if (i) { endAR = i.naturalWidth / i.naturalHeight; if (!running) still(); } });
    if (!s) return; skyAR = s.naturalWidth / s.naturalHeight; root.classList.add('gl'); layout(); t = +(new URLSearchParams(location.search).get('t') || 4); if (calmPlease.matches) { addEventListener('scroll', still, { passive: true }); }
    go(); setTimeout(() => { glint = -.1; }, 900); setInterval(() => { if (scrollY < hero * .6) glint = -.1; }, 7000);
    let rt; const re = () => { clearTimeout(rt); rt = setTimeout(() => { layout(); if (!running) still(); }, 60); }; new ResizeObserver(re).observe(document.body); addEventListener('resize', re); document.addEventListener('visibilitychange', go); calmPlease.addEventListener('change', go); document.fonts && document.fonts.ready.then(re);
    window.__cape = { set(v, g = 0) { running = false; t = v; gust = g; layout(); draw(); }, glint(v) { glint = v; }, info: () => ({ len, n, split, W, H, dpr, hero, box }) };
  });
})();
