// A woven cloth drawn with WebGL: narrow strips sewn side by side, like kente.
// Each kind of shop has its own colours. New cloth weaves in over the old one,
// and it gives a little under the pointer. No libraries.

const W = 64, H = 128, STRIP = 16;   // threads (powers of two so the texture can repeat)

export const CLOTHS = {
    chopbar: ["#0a3325", "#ffc21a", "#ff4a35", "#0e9355", "#fff4d6"],
    pharmacy: ["#16277a", "#ffffff", "#2fb7e8", "#0e9355", "#ffc21a"],
    boutique: ["#4a1248", "#ffc21a", "#f0468a", "#2743d9", "#ffe7c2"],
    salon: ["#7a1f3d", "#ffb3c7", "#ff4a35", "#fff1e0", "#ffc21a"],
    provisions: ["#8a3b12", "#ffc21a", "#fff1d0", "#2743d9", "#0e9355"],
};

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

// Weft-faced motifs on a 16 by 16 block. Each returns a colour index.
const MOTIFS = [
    // stepped diamond
    (x, y) => { const d = Math.floor(Math.abs(x - 7.5) / 2) + Math.floor(Math.abs(y - 7.5) / 2); return d < 2 ? 2 : d < 4 ? 1 : d < 6 ? 0 : 3; },
    // bars
    (x, y) => [1, 1, 2, 0, 1, 1, 3, 3, 3, 3, 1, 1, 0, 2, 1, 1][y],
    // ladder
    (x, y) => (y < 2 || y > 13) ? 1 : (x > 3 && x < 12) ? (Math.floor(y / 2) % 2 ? 4 : 2) : 0,
    // zigzag
    (x, y) => { const z = (y + Math.abs(x - 7.5) * 0.9) % 8; return z < 2.6 ? 1 : z < 4.6 ? 2 : z < 6.4 ? 4 : 3; },
    // hourglass
    (x, y) => (Math.abs(x - 7.5) > Math.abs(y - 7.5) + 0.5 ? 2 : Math.abs(y - 7.5) > 6 ? 4 : 1),
];
// Warp stripes between the blocks, one colour per thread across the strip.
const WARPS = [
    [1, 1, 0, 0, 0, 3, 3, 0, 0, 3, 3, 0, 0, 0, 1, 1],
    [1, 0, 0, 2, 2, 0, 0, 1, 1, 0, 0, 2, 2, 0, 0, 1],
];

function buildPattern(kind) {
    const pal = (CLOTHS[kind] || CLOTHS.chopbar).map(rgb);
    const out = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const s = Math.floor(x / STRIP), lx = x % STRIP, band = Math.floor(y / STRIP), ly = y % STRIP;
            const block = (band + s) % 2 === 0;
            const idx = block ? MOTIFS[(band * 3 + s * 2) % MOTIFS.length](lx, ly) : (ly === 7 || ly === 8) ? 1 : WARPS[s % 2][lx];
            const weft = block || ly === 7 || ly === 8;
            const o = (y * W + x) * 4;
            out[o] = pal[idx][0]; out[o + 1] = pal[idx][1]; out[o + 2] = pal[idx][2]; out[o + 3] = weft ? 255 : 0;
        }
    }
    return out;
}

const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uDpr, uTime, uProg, uThread, uHasOld, uFringe, uCalm;
uniform vec3 uMouse; uniform sampler2D uNew, uOld;
float fold(vec2 p){
  float t = uTime;
  float h = sin(p.x*.0085 + sin(p.y*.0031 + t*.35)*1.5 + t*.42) * .55;
  h += sin(p.x*.0193 - p.y*.0042 - t*.31) * .24;
  h += sin(p.y*.0074 + p.x*.0027 + t*.27) * .2;
  h *= .35 + .65*smoothstep(0., uRes.y*.55, p.y);
  vec2 d = p - uMouse.xy;
  h -= uMouse.z * 1.5 * exp(-dot(d,d)/15000.);
  return h;
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1)))*43758.5); }
vec4 thread(sampler2D tex, vec2 cell, vec2 f){
  vec4 c = texture2D(tex, (cell+.5)/vec2(64.,128.));
  float weft = step(.5, c.a);
  float across = mix(f.x, f.y, weft), along = mix(f.y, f.x, weft);
  float round_ = 1. - pow(abs(across*2.-1.), 2.4);
  float over = mod(cell.x + cell.y, 2.);
  float dip = mix(.86, 1., over) * (1. - .16*pow(abs(along*2.-1.), 3.));
  float fibre = .94 + .12*hash(floor(vec2(across*3., along*5.)) + cell*7.);
  return vec4(c.rgb * (.5 + .5*round_) * dip * fibre, 1.);
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y*uDpr - gl_FragCoord.y) / uDpr;
  float h = fold(p);
  vec2 g = vec2(fold(p+vec2(3.,0.)) - h, fold(p+vec2(0.,3.)) - h) / 3.;
  vec2 q = p + g*uCalm*620.;
  vec2 u = q / uThread; vec2 cell = floor(u); vec2 f = fract(u);
  float strip = floor(cell.x/16.);
  float end = (uRes.y - uFringe) / uThread;
  float lag = hash(vec2(strip, 3.))*.38;
  float edge = clamp((uProg*1.4 - lag), 0., 1.02) * end;
  float light = 1. + g.x*uCalm*34. - g.y*uCalm*12. + h*.07;
  vec4 col;
  float woven = step(cell.y, edge);
  if (cell.y > end) woven = 0.;
  if (woven > .5) {
    col = thread(uNew, cell, f);
    float fresh = smoothstep(7., 0., edge - cell.y) * step(edge, end);
    col.rgb += fresh*.25;
  } else if (uHasOld > .5 && cell.y <= end) {
    col = thread(uOld, cell, f);
  } else {
    // loose warp threads: before weaving, and the fringe at the bottom
    float w = q.x/uThread*.5 + .16*sin(p.y*.05 + floor(q.x/uThread*.5)*2.1 + uTime*1.3)*smoothstep(end, end+14., cell.y);
    float fx = fract(w);
    float body = smoothstep(.2,.34,fx)*smoothstep(.8,.66,fx);
    float len = uFringe/uThread * (.62 + .38*hash(vec2(floor(w), 9.)));
    float tail = cell.y > end ? step(u.y, end + len) : .38;
    vec3 c = texture2D(uNew, (vec2(floor(w)*2.+.5, 20.5))/vec2(64.,128.)).rgb;
    float a = body*tail;
    col = vec4(c*(.62+.38*body)*a, a);
  }
  float seam = smoothstep(0.,.9, min(mod(u.x,16.), 16.-mod(u.x,16.)));
  col.rgb *= mix(.55, 1., seam) * clamp(light, .42, 1.42);
  gl_FragColor = col;
}`;

function program(gl) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("cloth link");
    return p;
}

/** Starts the cloth on a canvas. Returns null when WebGL is not available. */
export function startCloth(canvas, { kind = "chopbar", thread = 6, fringe = 70, calm = 1, woven = false } = {}) {
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) return null;
    let prog;
    try { prog = program(gl); } catch (e) { console.warn("Cloth is off:", e.message); return null; }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.5);
    const U = Object.fromEntries(["uRes", "uDpr", "uTime", "uProg", "uThread", "uHasOld", "uFringe", "uCalm", "uMouse", "uNew", "uOld"].map(n => [n, gl.getUniformLocation(prog, n)]));
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const tex = unit => {
        const t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        return t;
    };
    tex(0); tex(1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const upload = (unit, k) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, buildPattern(k));
    };
    upload(0, kind); upload(1, kind);
    gl.uniform1i(U.uNew, 0); gl.uniform1i(U.uOld, 1);
    gl.uniform1f(U.uThread, thread); gl.uniform1f(U.uFringe, fringe); gl.uniform1f(U.uCalm, calm);

    let raf = 0, visible = false, hasOld = false, current = kind, dead = false;
    let prog01 = woven || still ? 1 : 0, last = 0, time = 4;
    const m = { x: -999, y: -999, z: 0, tx: -999, ty: -999, tz: 0 };

    function draw() {
        gl.uniform2f(U.uRes, canvas.clientWidth, canvas.clientHeight);
        gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uTime, time);
        gl.uniform1f(U.uProg, 1 - Math.pow(1 - prog01, 1.7));
        gl.uniform1f(U.uHasOld, hasOld ? 1 : 0);
        gl.uniform3f(U.uMouse, m.x, m.y, m.z);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function frame(now) {
        raf = 0;
        if (dead || !visible) return;
        const dt = Math.min(0.05, (now - (last || now)) / 1000);
        last = now; time += dt;
        prog01 = Math.min(1, prog01 + dt / (hasOld ? 1.3 : 2.2));
        m.x += (m.tx - m.x) * 0.12; m.y += (m.ty - m.y) * 0.12; m.z += (m.tz - m.z) * 0.07;
        draw();
        raf = requestAnimationFrame(frame);
    }
    const wake = () => { if (!raf && visible && !still && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
    const size = () => {
        const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
        draw();
    };
    const ro = new ResizeObserver(size); ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }); io.observe(canvas);
    const onVis = () => wake();
    document.addEventListener("visibilitychange", onVis);
    const onMove = e => {
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        const inside = x > -60 && y > -60 && x < r.width + 60 && y < r.height + 60;
        if (inside && m.tz === 0) { m.x = x; m.y = y; }
        m.tx = x; m.ty = y; m.tz = inside ? 1 : 0;
    };
    if (!coarse) window.addEventListener("pointermove", onMove, { passive: true });

    return {
        weave(next) {
            if (next === current) return;
            upload(1, current); upload(0, next);
            current = next; hasOld = true; prog01 = still ? 1 : 0;
            if (still) draw(); else wake();
        },
        stop() {
            dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
            document.removeEventListener("visibilitychange", onVis);
            window.removeEventListener("pointermove", onMove);
        },
    };
}
