/*
 * Love under your finger.
 *  - touch and scroll: hearts and sparkles bloom around the finger
 *  - lift the finger: they melt away
 *  - tap: a little burst
 *  - press and hold still: the hearts gather into one big heart
 */
(function () {
  "use strict";

  const cv = document.getElementById("hearts");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const root = document.documentElement;
  const MAX = 110;
  let W = 0, H = 0, dpr = 1, raf = 0, prev = 0;
  let parts = [];
  const finger = { down: false, x: 0, y: 0, sx: 0, sy: 0, moved: false, since: 0, holdTimer: 0, trail: 0, glow: 0 };

  /* draw each shape once, then stamp it */
  function sprite(paint) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    paint(c.getContext("2d"));
    return c;
  }
  function heartPath(g) {
    g.beginPath();
    g.moveTo(32, 56);
    g.bezierCurveTo(6, 39, 4, 28, 4, 21);
    g.bezierCurveTo(4, 12, 11, 6, 19, 6);
    g.bezierCurveTo(25, 6, 30, 10, 32, 15);
    g.bezierCurveTo(34, 10, 39, 6, 45, 6);
    g.bezierCurveTo(53, 6, 60, 12, 60, 21);
    g.bezierCurveTo(60, 28, 58, 39, 32, 56);
    g.closePath();
  }
  const heart = (fill, edge) => sprite((g) => {
    heartPath(g);
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = edge;
    g.stroke();
  });
  const spark = sprite((g) => {
    g.fillStyle = "#fff0c2";
    g.beginPath();
    g.moveTo(32, 4);
    g.quadraticCurveTo(36, 28, 60, 32);
    g.quadraticCurveTo(36, 36, 32, 60);
    g.quadraticCurveTo(28, 36, 4, 32);
    g.quadraticCurveTo(28, 28, 32, 4);
    g.fill();
  });
  const HEARTS = [heart("#c81f3d", "#f6d98d"), heart("#f6d98d", "#a87d38"), heart("#ff6f7d", "#fff0e0"), heart("#8f1426", "#f6d98d")];

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function add(p) {
    if (parts.length >= MAX) parts.shift();
    parts.push(Object.assign({ vx: 0, vy: 0, g: 0, age: 0, life: 1.1, size: 22, rot: 0, spin: 0, img: HEARTS[0] }, p));
    if (!raf) { prev = performance.now(); raf = requestAnimationFrame(frame); }
  }

  const rand = (a, b) => a + Math.random() * (b - a);
  const any = () => (Math.random() < 0.25 ? spark : HEARTS[(Math.random() * HEARTS.length) | 0]);

  // around and above the fingertip, so the finger does not hide them
  function bloom(x, y) {
    add({ x: x + rand(-34, 34), y: y - rand(16, 52), vx: rand(-22, 22), vy: rand(-80, -30), size: rand(14, 30), rot: rand(-0.4, 0.4), spin: rand(-0.8, 0.8), img: any(), life: rand(0.8, 1.3) });
  }

  function burst(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(-0.2, 0.2), v = rand(70, 160);
      add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 160, size: rand(12, 24), rot: rand(-0.5, 0.5), img: any(), life: rand(0.6, 1) });
    }
  }

  function bigHeart(x, y) {
    const n = 30;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const hx = 16 * Math.sin(t) ** 3;
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      // fly out from the fingertip and come to rest on the outline
      add({ x, y: y - 40, tx: x + hx * 6.5, ty: y - 70 + hy * 6.5, size: 18, img: HEARTS[i % 3], life: 1.9 });
    }
    add({ x, y: y - 70, size: 54, img: HEARTS[0], life: 1.9, beat: true });
    if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(18);
  }

  function frame(now) {
    const real = (now - prev) / 1000; // hearts expire on time even when frames are slow
    const dt = Math.min(0.05, real);
    prev = now;
    ctx.clearRect(0, 0, W, H);

    finger.glow += ((finger.down ? 1 : 0) - finger.glow) * Math.min(1, dt * 12);
    if (finger.glow > 0.02) {
      const r = 46 + Math.sin(now / 180) * 4;
      const g = ctx.createRadialGradient(finger.x, finger.y, 4, finger.x, finger.y, r);
      g.addColorStop(0, `rgba(255,224,160,${0.42 * finger.glow})`);
      g.addColorStop(1, "rgba(255,120,130,0)");
      ctx.fillStyle = g;
      ctx.fillRect(finger.x - r, finger.y - r, r * 2, r * 2);
    }

    // a resting finger keeps breathing out the odd heart
    if (finger.down && (finger.trail += dt) > 0.22) { finger.trail = 0; bloom(finger.x, finger.y); }

    // once the finger lifts, everything melts away quickly
    const rate = finger.down || finger.since === 0 ? 1 : 2.2;
    parts = parts.filter((p) => (p.age += real * (p.tx === undefined ? rate : 1)) < p.life);
    for (const p of parts) {
      if (p.tx !== undefined) {
        const k = Math.min(1, dt * 9);
        p.x += (p.tx - p.x) * k;
        p.y += (p.ty - p.y) * k;
      } else {
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.spin * dt;
      }
      const t = p.age / p.life;
      let s = p.size * Math.min(1, 0.3 + p.age * 7); // pop in
      if (p.beat) s *= 1 + 0.12 * Math.max(0, Math.sin(p.age * 11));
      ctx.globalAlpha = t < 0.65 ? 1 : (1 - t) / 0.35;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.drawImage(p.img, -s / 2, -s / 2, s, s);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    if (parts.length || finger.down || finger.glow > 0.02) raf = requestAnimationFrame(frame);
    else { raf = 0; ctx.clearRect(0, 0, W, H); }
  }

  const ignore = (target) => root.classList.contains("locked") || (target.closest && target.closest("input, textarea, iframe, .moments-stage, .lightbox"));

  function down(x, y, target) {
    if (ignore(target)) return;
    Object.assign(finger, { down: true, x, y, sx: x, sy: y, moved: false, since: performance.now(), trail: 0 });
    clearTimeout(finger.holdTimer);
    finger.holdTimer = setTimeout(() => { if (finger.down && !finger.moved) bigHeart(finger.x, finger.y); }, 550);
    bloom(x, y);
  }

  function move(x, y) {
    if (!finger.down) return;
    const step = Math.hypot(x - finger.x, y - finger.y);
    if (Math.hypot(x - finger.sx, y - finger.sy) > 12) finger.moved = true;
    finger.x = x;
    finger.y = y;
    if (step > 7) { bloom(x, y); finger.trail = 0; }
  }

  function up() {
    if (!finger.down) return;
    finger.down = false;
    clearTimeout(finger.holdTimer);
    if (!finger.moved && performance.now() - finger.since < 300) burst(finger.x, finger.y - 10, 12);
  }

  size();
  addEventListener("resize", size);

  // touch events keep firing while the page scrolls (pointer events are cancelled)
  addEventListener("touchstart", (e) => { const t = e.changedTouches[0]; down(t.clientX, t.clientY, e.target); }, { passive: true });
  addEventListener("touchmove", (e) => { const t = e.touches[0]; move(t.clientX, t.clientY); }, { passive: true });
  addEventListener("touchend", up, { passive: true });
  addEventListener("touchcancel", up, { passive: true });

  // on a computer: drag with the mouse button held, or scroll with the cursor over the page
  addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button === 0) down(e.clientX, e.clientY, e.target); });
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") move(e.clientX, e.clientY); });
  addEventListener("pointerup", (e) => { if (e.pointerType === "mouse") up(); });
  let lastWheel = 0;
  addEventListener("wheel", (e) => {
    if (ignore(e.target) || e.timeStamp - lastWheel < 90) return;
    lastWheel = e.timeStamp;
    bloom(e.clientX, e.clientY);
  }, { passive: true });
  addEventListener("blur", up);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { up(); parts = []; } });
})();
