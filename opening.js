/* The opening: glitter you brush (or blow) away, then velvet curtains that part. */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const gate = $("gate");
  const curtainCv = $("curtain");
  const glitterCv = $("glitter");
  const fxCv = $("fx");
  const reduced = document.documentElement.classList.contains("calm");

  let W = 0, H = 0, dpr = 1;
  let gl = null, uOpen, uRes, uTime;
  let openness = 0, opening = false, done = true, raf = 0;
  let cells, cols = 10, rows = 20, cleared = 0;
  let bits = [], glints = [];
  let micStop = null;
  const hooks = { onOpen() {}, onDone() {} };

  const gtx = glitterCv.getContext("2d");
  const ftx = fxCv.getContext("2d");

  /* ── velvet curtain shader ── */
  const FRAG = `
  precision mediump float;
  uniform vec2 R; uniform float O; uniform float T;
  float fold(float u, float y){
    float w = sin(y*3.1 + u*7.0)*0.035 + sin(y*7.3 - u*13.0)*0.012;
    float a = (u + w*y) * 6.2831;
    return sin(a*5.0)*0.62 + sin(a*9.0 + 1.7)*0.22 + sin(a*2.0 + .6)*0.16;
  }
  void main(){
    vec2 p = gl_FragCoord.xy / R; float x = p.x, y = 1.0 - p.y;
    float side = x < 0.5 ? x : 1.0 - x;
    float lag = clamp(O*1.45 - 0.45*(y*y) , 0.0, 1.0);
    lag = lag*lag*(3.0 - 2.0*lag);
    float tie = 0.30 - 0.22*exp(-pow((y-0.60)/0.22, 2.0)) + 0.07*y;
    float edge = lag < 0.6 ? mix(0.515, tie, lag/0.6) : mix(tie, -0.08, (lag-0.6)/0.4);
    edge += sin(y*9.0 + T*1.3)*0.004*(1.0-lag);
    vec3 col = vec3(0.0); float alpha = 0.0;
    if (side < edge) {
      float u = side / max(edge, 0.001);
      if (x >= 0.5) u += 0.013;
      float h = fold(u, y);
      float d = (fold(u + 0.004, y) - fold(u - 0.004, y)) / 0.008;
      float n = clamp(d / 34.0, -1.0, 1.0);
      float lit = 0.5 + 0.5*h;
      float sheen = pow(abs(n), 2.4);
      col = mix(vec3(0.10,0.004,0.016), vec3(0.50,0.022,0.07), lit*lit);
      col += vec3(0.55,0.07,0.09) * sheen * (n > 0.0 ? 0.55 : 0.18);
      col *= 0.86 + 0.55*exp(-pow((side-0.5)*2.4, 2.0)) * (1.0 - 0.35*y);
      col *= 1.0 - 0.5*smoothstep(0.82, 1.0, y);
      float lip = smoothstep(0.014, 0.0, edge - side);
      col = mix(col, vec3(0.85,0.62,0.30)*(0.55 + 0.45*sin(y*260.0)), lip*0.8*smoothstep(0.0,0.08,O));
      alpha = 1.0;
    } else {
      float s = smoothstep(0.09, 0.0, side - edge) * 0.55 * step(0.0, edge);
      alpha = s;
    }
    /* swag along the top */
    float k = fract(x*3.0) - 0.5;
    float swag = (0.052 + 0.045*(1.0 - 4.0*k*k)) - O*O*0.2;
    if (y < swag) {
      float v = sin((y - swag*0.6*(1.0-4.0*k*k))*240.0);
      col = mix(vec3(0.16,0.006,0.025), vec3(0.48,0.025,0.075), 0.5 + 0.5*v);
      col *= 0.55 + 0.6*(1.0 - abs(k));
      float trim = smoothstep(0.008, 0.0, swag - y);
      col = mix(col, vec3(0.90,0.70,0.36)*(0.6+0.4*sin(x*520.0)), trim);
      alpha = 1.0;
    }
    gl_FragColor = vec4(col*alpha, alpha);
  }`;

  function initGL() {
    gl = curtainCv.getContext("webgl", { premultipliedAlpha: true, alpha: true });
    if (!gl) return false;
    const make = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = make(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}");
    const fs = make(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return false;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    uOpen = gl.getUniformLocation(prog, "O");
    uRes = gl.getUniformLocation(prog, "R");
    uTime = gl.getUniformLocation(prog, "T");
    return true;
  }

  function drawCurtain(t) {
    if (!gl) return;
    gl.viewport(0, 0, curtainCv.width, curtainCv.height);
    gl.uniform2f(uRes, curtainCv.width, curtainCv.height);
    gl.uniform1f(uOpen, openness);
    gl.uniform1f(uTime, t / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ── glitter ── */
  const TONES = ["#fff3c9", "#f6d98d", "#d9a94f", "#ff6a5c", "#c81f35", "#8f1426", "#ffffff"];
  const pick = () => TONES[(Math.random() * TONES.length) | 0];

  function flake(ctx, x, y, r, color) {
    const a = Math.random() * Math.PI;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const t = a + (i * Math.PI) / 2, rr = r * (i % 2 ? 0.6 : 1);
      ctx.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr);
    }
    ctx.fill();
  }

  function paintGlitter() {
    gtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gtx.globalCompositeOperation = "source-over";
    const g = gtx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.5, H * 0.75);
    g.addColorStop(0, "rgba(66,3,16,.95)");
    g.addColorStop(1, "rgba(24,0,6,.97)");
    gtx.fillStyle = g;
    gtx.fillRect(0, 0, W, H);
    const count = Math.min(12000, Math.round((W * H) / 30));
    for (let i = 0; i < count; i++) {
      gtx.globalAlpha = 0.25 + Math.random() * 0.7;
      flake(gtx, Math.random() * W, Math.random() * H, 0.6 + Math.pow(Math.random(), 3) * 3.2, pick());
    }
    gtx.globalAlpha = 1;
  }

  function resize() {
    const r = gate.getBoundingClientRect();
    const nw = Math.round(r.width), nh = Math.round(r.height);
    if (!nw || !nh) return;
    const widthChanged = nw !== W;
    const grew = nh > H;
    if (!widthChanged && !grew) return; // ignore the URL bar collapsing
    W = nw; H = nh;
    dpr = Math.min(devicePixelRatio || 1, 2);
    for (const c of [glitterCv, fxCv]) { c.width = W * dpr; c.height = H * dpr; }
    const cs = Math.min(dpr, 1.5);
    curtainCv.width = W * cs; curtainCv.height = H * cs;
    ftx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cells = new Uint8Array(cols * rows);
    cleared = 0;
    paintGlitter();
    glints = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, p: Math.random() * 6.3, s: 2 + Math.random() * 5 }));
    drawCurtain(0);
  }

  function burst(x, y, n, lift) {
    for (let i = 0; i < n && bits.length < 600; i++) {
      bits.push({
        x: x + (Math.random() - 0.5) * 40, y: y + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 3.4, vy: -Math.random() * lift - 0.4,
        r: 1 + Math.random() * 2.6, c: pick(), life: 1,
      });
    }
  }

  let last = null;
  function brush(x, y) {
    const R = Math.max(38, W * 0.12);
    gtx.globalCompositeOperation = "destination-out";
    const from = last || { x, y };
    const dist = Math.hypot(x - from.x, y - from.y);
    const steps = Math.max(1, Math.ceil(dist / (R / 3)));
    for (let i = 1; i <= steps; i++) {
      const px = from.x + ((x - from.x) * i) / steps;
      const py = from.y + ((y - from.y) * i) / steps;
      const g = gtx.createRadialGradient(px, py, R * 0.25, px, py, R);
      g.addColorStop(0, "rgba(0,0,0,.95)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      gtx.fillStyle = g;
      gtx.beginPath();
      gtx.arc(px, py, R, 0, 7);
      gtx.fill();
      const cx = Math.floor((px / W) * cols), cy = Math.floor((py / H) * rows);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const i2 = (cy + dy) * cols + cx + dx;
        if (cx + dx >= 0 && cx + dx < cols && cy + dy >= 0 && cy + dy < rows && !cells[i2]) { cells[i2] = 1; cleared++; }
      }
    }
    burst(x, y, 5, 3);
    last = { x, y };
    if (cleared / cells.length > 0.42) open();
  }

  function frame(t) {
    ftx.clearRect(0, 0, W, H);
    if (!opening) {
      for (const g of glints) {
        const cell = Math.floor((g.y / H) * rows) * cols + Math.floor((g.x / W) * cols);
        const a = Math.pow(Math.max(0, Math.sin(t / 420 + g.p)), 8);
        if (a < 0.05 || cells[cell]) continue;
        ftx.globalAlpha = a;
        ftx.fillStyle = "#fff6d8";
        ftx.fillRect(g.x - g.s, g.y - 0.6, g.s * 2, 1.2);
        ftx.fillRect(g.x - 0.6, g.y - g.s, 1.2, g.s * 2);
      }
    }
    bits = bits.filter((b) => b.life > 0);
    for (const b of bits) {
      b.x += b.vx; b.y += b.vy; b.vy += 0.09; b.life -= 0.016;
      ftx.globalAlpha = Math.max(0, b.life);
      flake(ftx, b.x, b.y, b.r, b.c);
    }
    ftx.globalAlpha = 1;
    drawCurtain(t);
    if (!done) raf = requestAnimationFrame(frame);
  }

  function open() {
    if (opening) return;
    opening = true;
    if (micStop) micStop();
    hooks.onOpen();
    if (reduced) { gate.classList.add("opening"); setTimeout(finish, 350); return; }
    for (let i = 0; i < 260; i++) burst(Math.random() * W, Math.random() * H, 1, 6);
    gate.classList.add("opening");
    const start = performance.now() + 550, dur = 3000;
    let revealed = false;
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - start) / dur));
      openness = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      if (!gl && k > 0) curtainCv.classList.add("fallback");
      if (!revealed && k > 0.35) { revealed = true; hooks.onReveal && hooks.onReveal(); }
      if (k < 1) requestAnimationFrame(step); else finish();
    };
    requestAnimationFrame(step);
  }

  function finish() {
    done = true;
    cancelAnimationFrame(raf);
    bits = [];
    gate.classList.add("gone");
    document.documentElement.classList.remove("locked");
    hooks.onDone();
  }

  function reset() {
    opening = false; done = false; openness = 0; last = null; W = H = 0;
    curtainCv.classList.remove("fallback");
    gate.classList.remove("gone", "opening");
    document.documentElement.classList.add("locked");
    scrollTo(0, 0);
    resize();
    if (!gl) curtainCv.classList.add("fallback");
    raf = requestAnimationFrame(frame);
    $("open-btn").focus({ preventScroll: true });
  }

  /* ── blowing on the glitter (optional, asks for the microphone) ── */
  async function listenForBlow() {
    const btn = $("blow-btn");
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !AC) {
      btn.textContent = "Blowing needs a newer browser. Swipe instead.";
      return;
    }
    const ctx = new AC();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      await ctx.resume();
      const an = ctx.createAnalyser();
      an.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(an);
      const data = new Uint8Array(an.fftSize);
      let hot = 0, live = true;
      btn.textContent = "Listening. Blow gently at your phone.";
      micStop = () => { live = false; micStop = null; stream.getTracks().forEach((t) => t.stop()); ctx.close(); };
      (function listen() {
        if (!live) return;
        an.getByteTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += ((v - 128) / 128) ** 2;
        if (Math.sqrt(sum / data.length) > 0.17) {
          hot++;
          for (let i = 0; i < 3; i++) { last = null; brush(Math.random() * W, H * (0.2 + Math.random() * 0.65)); }
          if (hot > 14) return open();
        }
        requestAnimationFrame(listen);
      })();
    } catch (e) {
      ctx.close();
      btn.textContent = "Microphone is off. Swipe the glitter instead.";
    }
  }

  function init(callbacks) {
    Object.assign(hooks, callbacks);
    if (!initGL()) { gl = null; }
    let down = false;
    const at = (e) => { const r = gate.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    gate.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button") || opening) return;
      down = true; last = null;
      gate.setPointerCapture(e.pointerId);
      brush(...at(e));
    });
    gate.addEventListener("pointermove", (e) => { if (down && !opening) brush(...at(e)); });
    const up = () => { down = false; last = null; };
    gate.addEventListener("pointerup", () => { up(); hooks.onGesture && hooks.onGesture(); });
    gate.addEventListener("pointercancel", up);
    $("open-btn").addEventListener("click", open);
    $("blow-btn").addEventListener("click", () => { if (!micStop) listenForBlow(); });
    addEventListener("resize", () => { if (!done && !opening) resize(); });
  }

  window.Opening = { init, start: reset };
})();
