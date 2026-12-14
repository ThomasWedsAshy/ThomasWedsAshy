(function () {
  "use strict";

  const C = window.INVITE;
  const $ = (id) => document.getElementById(id);
  const all = (sel) => Array.from(document.querySelectorAll(sel));
  const root = document.documentElement;
  const reduced = root.classList.contains("calm");

  const start = new Date(C.start);
  const end = new Date(+start + C.durationHours * 36e5);
  // calendar fields as they read in Kerala, whatever the guest's time zone
  const [Y, M, D] = C.start.slice(0, 10).split("-").map(Number);
  const coupleShort = `${C.bride.short} & ${C.groom.short}`;

  /* ── text from config ── */
  all("[data-bind]").forEach((el) => {
    const v = el.dataset.bind.split(".").reduce((o, k) => o && o[k], C);
    if (v) el.textContent = v;
  });
  const utc = new Date(Date.UTC(Y, M - 1, D));
  const fmt = (opts) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...opts }).format(utc);
  $("date-long").textContent = `${fmt({ weekday: "long" })}, ${D} ${fmt({ month: "long" })} ${Y}`;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  if (C.schedule.length) {
    $("timeline").replaceChildren(...C.schedule.map((s) => {
      const li = el("li"), t = el("p", "t"), body = el("div");
      t.append(el("b", "", s.time), el("span", "", s.meridiem));
      body.append(el("h3", "script", s.title), el("p", "", s.note));
      li.append(t, body);
      return li;
    }));
  }
  if (C.dressCode.length) {
    $("swatches").append(...C.dressCode.map((s) => {
      const li = el("li"), dot = el("i");
      dot.style.background = s.color;
      li.append(dot, el("span", "", s.name));
      return li;
    }));
    $("dress").hidden = false;
  }
  if (C.notes.length) {
    $("notes").append(...C.notes.map((n) => {
      const a = el("article");
      a.append(el("h3", "script", n.title), el("p", "", n.text));
      return a;
    }));
    $("notes").hidden = false;
  }

  /* ── links ── */
  const q = encodeURIComponent(C.venue.mapQuery);
  $("directions").href = `https://www.google.com/maps/search/?api=1&query=${q}`;
  $("map").src = `https://maps.google.com/maps?q=${q}&z=13&output=embed`;
  const stamp = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  $("gcal").href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({
    action: "TEMPLATE",
    text: `${coupleShort} wedding`,
    dates: `${stamp(start)}/${stamp(end)}`,
    location: C.venue.address,
    details: `The wedding of ${C.bride.full} and ${C.groom.full}.`,
  });

  /* ── calendar pages, ending on the wedding month ── */
  const heart = '<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M16 29C6 21 1 15.500 1 9.500 1 4.800 4.600 1.500 8.800 1.500c3 0 5.600 1.700 7.200 4.300 1.600-2.600 4.200-4.300 7.200-4.300 4.200 0 7.800 3.300 7.800 8 0 6-5 11.500-15 19.500z"/></svg>';
  const PAGES = 2; // the month before, then the wedding month
  for (let i = PAGES - 1; i >= 0; i--) {
    // appended last = on top, so the earliest month is added last
    const offset = PAGES - 1 - i;
    const first = new Date(Date.UTC(Y, M - 1 - offset, 1));
    const y = first.getUTCFullYear(), m = first.getUTCMonth();
    const page = el("div", "month");
    page.setAttribute("aria-hidden", "true");
    page.append(el("h3", "", new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(first)), el("p", "yr", y));
    const grid = el("div", "grid");
    "SMTWTFS".split("").forEach((d) => grid.append(el("i", "", d)));
    for (let b = 0; b < first.getUTCDay(); b++) grid.append(el("span"));
    const len = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    for (let d = 1; d <= len; d++) {
      const cell = el("span", "", d);
      if (offset === 0 && d === D) { cell.className = "the-day beat"; cell.insertAdjacentHTML("afterbegin", heart); }
      grid.append(cell);
    }
    page.append(grid);
    $("cal").append(page);
  }

  /* ── countdown ── */
  function tick() {
    const left = start - Date.now();
    if (left <= 0) {
      $("count").hidden = true;
      $("count-done").hidden = false;
      $("count-done").textContent = Date.now() < +end + 12 * 36e5 ? "Today is the day" : "Happily married";
      return;
    }
    const v = { d: left / 864e5, h: (left / 36e5) % 24, m: (left / 6e4) % 60, s: (left / 1e3) % 60 };
    all("#count b").forEach((b) => (b.textContent = String(Math.floor(v[b.dataset.u])).padStart(2, "0")));
    setTimeout(tick, 1000 - (Date.now() % 1000));
  }
  tick();

  /* ── music and video ── */
  const audio = $("music"), musicBtn = $("music-btn"), video = $("dance");
  let wantsMusic = true;
  audio.src = C.music;
  audio.volume = 0.75; // iPhones ignore this and use the phone volume
  const playMusic = () => { if (wantsMusic && audio.paused) audio.play().catch(() => {}); };
  audio.addEventListener("play", () => { musicBtn.setAttribute("aria-pressed", "true"); musicBtn.setAttribute("aria-label", "Pause music"); });
  audio.addEventListener("pause", () => { musicBtn.setAttribute("aria-pressed", "false"); musicBtn.setAttribute("aria-label", "Play music"); });
  audio.addEventListener("error", () => (musicBtn.hidden = true));
  musicBtn.addEventListener("click", () => {
    wantsMusic = audio.paused;
    if (wantsMusic) playMusic(); else audio.pause();
  });
  let resume = false;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { resume = !audio.paused; audio.pause(); }
    else if (resume) playMusic();
  });
  // phones only allow sound after a tap, so retry on the next one if the first try was blocked
  addEventListener("touchend", () => { if (!root.classList.contains("locked")) playMusic(); }, { once: true, passive: true });

  const stage = $("stage");
  const playVideo = () => { video.play().catch(() => {}); };
  let rolling = false; // true once the curtains have started to part

  Opening.init({
    onOpen() {
      musicBtn.hidden = false;
      playMusic();
      // unlock the video inside the tap, then hold on the first frame until the curtains move
      // (on a slow phone this can resolve after the curtains part, so never pause a rolling video)
      video.play().then(() => { if (!rolling) { video.pause(); video.currentTime = 0; } }).catch(() => {});
    },
    onGesture() { if (root.classList.contains("locked")) playMusic(); },
    onReveal() { rolling = true; playVideo(); stage.classList.add("revealed"); },
    onDone() {
      rolling = true;
      stage.classList.add("revealed");
      if (video.paused && !video.ended) playVideo();
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    },
  });
  Opening.start();

  // phones in battery saver can refuse to autoplay, so any later tap starts the dance
  addEventListener("touchend", () => {
    if (rolling && video.paused && !video.ended && stage.getBoundingClientRect().bottom > 0) playVideo();
  }, { passive: true });

  // the dance restarts when a guest scrolls back up to it
  new IntersectionObserver(([e]) => {
    if (root.classList.contains("locked")) return;
    if (!e.isIntersecting) video.pause();
    else if (!video.ended) playVideo();
  }, { threshold: 0.2 }).observe(stage);

  $("replay").addEventListener("click", () => {
    stage.classList.remove("revealed");
    video.pause();
    video.currentTime = 0;
    rolling = false;
    Opening.start();
  });

  /* ── one-time entrances ── */
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -10% 0px" });
  all(".rings").forEach((n) => seen.observe(n));

  /* ── scroll choreography ── */
  // waits for the animation library, so a slow network never holds up the opening
  function choreograph() {
  if (window.gsap && window.ScrollTrigger) {
    root.classList.add("motion");
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    all(".day-sec .title, .day-sec .sub, .timeline li, .moments .title, .moments .arch, #where-h, .venue-arch, #reply-h")
      .forEach((n) => { n.classList.add("rise"); seen.observe(n); });

    if (!reduced) gsap.to("#stage-copy", { yPercent: -18, opacity: 0, ease: "none", scrollTrigger: { trigger: stage, start: "top top", end: "70% top", scrub: true } });
    if (!reduced) gsap.to(video, { yPercent: 14, ease: "none", scrollTrigger: { trigger: stage, start: "top top", end: "bottom top", scrub: true } });

    // letter rises out of the pocket, then the pocket drops away
    gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".letter-sec", start: "top 60%", end: "bottom bottom", scrub: 0.6 } })
      .fromTo(".envelope", { y: 80, scale: 0.94 }, { y: 0, scale: 1, duration: 0.25 })
      .fromTo(".letter", { yPercent: 62 }, { yPercent: 0, duration: 0.5, ease: "power1.inOut" }, 0.22)
      .fromTo(".pocket", { yPercent: 0 }, { yPercent: 44, duration: 0.25, ease: "power1.inOut" }, 0.66)
      .to({}, { duration: 0.12 });

    // calendar pages tear off one by one until January
    const pages = all(".month").reverse(); // top page first
    const tl = gsap.timeline({ scrollTrigger: { trigger: ".date-scroll", start: "top top", end: "bottom bottom", scrub: 0.4 } });
    pages.slice(0, -1).forEach((p, i) => {
      tl.to(p, { rotationX: 35, yPercent: 105, rotation: i % 2 ? 18 : -18, duration: 1, ease: "power2.in" }, i)
        .to(p, { autoAlpha: 0, duration: 0.3 }, i + 0.7);
    });
    tl.to({}, { duration: 1.2 });

    if (!reduced) all(".arch img").forEach((img) => {
      gsap.fromTo(img, { yPercent: -4.5 }, { yPercent: 4.5, ease: "none", scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
    });

    addEventListener("load", () => ScrollTrigger.refresh());
    if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  } else {
    // without scrubbing, show only the wedding month
    all(".month").slice(0, -1).forEach((p) => (p.hidden = true));
  }
  }
  if (document.readyState === "complete") choreograph();
  else addEventListener("DOMContentLoaded", choreograph);

  /* ── floating reply button ── */
  const pill = $("reply-pill");
  const visible = new Set();
  const gatekeeper = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    pill.classList.toggle("show", visible.size === 0);
  }, { threshold: 0.05 });
  [stage, $("letter"), document.querySelector(".date-scroll"), $("reply"), document.querySelector(".closing")].forEach((n) => gatekeeper.observe(n));

  /* ── reply ── */
  const form = $("rsvp");
  let guests = 1;
  all(".stepper button").forEach((b) => b.addEventListener("click", () => {
    guests = Math.min(10, Math.max(1, guests + Number(b.dataset.step)));
    $("g-count").textContent = guests;
  }));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const going = data.get("going");
    const wish = String(data.get("wish") || "").trim();
    $("name-err").hidden = !!name;
    $("go-err").hidden = !!going;
    form.elements.name.setAttribute("aria-invalid", String(!name));
    if (!name) return form.elements.name.focus();
    if (!going) return form.querySelector('[name="going"]').focus();
    const lines = [
      `Wedding reply for ${coupleShort}`,
      `Name: ${name}`,
      `Coming: ${going}`,
      going.startsWith("Yes") ? `Guests: ${guests}` : "",
      wish ? `Message: ${wish}` : "",
    ].filter(Boolean);
    const url = `https://wa.me/${C.rsvp.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(lines.join("\n"))}`;
    $("status").textContent = "Opening WhatsApp. Press send there to deliver your reply.";
    if (!window.open(url, "_blank", "noopener")) {
      // some in-app browsers return null even when the window opened, so only offer a link
      const a = el("a", "", "Tap here if WhatsApp did not open");
      a.href = url;
      $("status").append(document.createElement("br"), a);
    }
  });

  /* ── share ── */
  $("share").addEventListener("click", async () => {
    const data = { title: `${coupleShort} are getting married`, text: `You're invited: ${$("date-long").textContent}, ${C.venue.name}.`, url: location.href.split("#")[0] };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(data.url); $("share-status").textContent = "Link copied."; }
    } catch (err) {
      if (err.name !== "AbortError") $("share-status").textContent = `Copy this link: ${data.url}`;
    }
  });
})();
