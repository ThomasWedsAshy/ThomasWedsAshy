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
  $("reception-directions").href = C.reception.mapUrl;
  const receptionQuery = encodeURIComponent(C.reception.mapQuery);
  $("reception-map").src = `https://maps.google.com/maps?q=${receptionQuery}&z=15&output=embed`;
  const stamp = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  $("gcal").href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({
    action: "TEMPLATE",
    text: `${coupleShort} wedding`,
    dates: `${stamp(start)}/${stamp(end)}`,
    location: `${C.venue.name}, ${C.venue.address}`,
    details: `The wedding of ${C.bride.full} and ${C.groom.full}. Reception from 6:30 pm onwards at ${C.reception.name}, ${C.reception.address}.`,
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

    all(".day-sec .title, .day-sec .sub, .timeline li, .moments .title, .moments-sub, .moments-bar, #where-h, .venue-arch, #blessing-h")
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

  /* ── keepsake folio ── */
  function initMoments() {
    const stage = $("moments-stage"), cards = all("#moments-stage .moment-card");
    if (!stage || !cards.length) return;

    const dots = $("moments-dots"), caption = $("moments-caption"), count = $("moments-count");
    const lightbox = $("lightbox"), lightboxImage = document.querySelector(".lightbox-image");
    const lightboxCaption = $("lightbox-caption"), lightboxCount = $("lightbox-count");
    let active = 0, captionTimer, lastFocus = null, suppressCardClick = false;
    const pad = (n) => String(n).padStart(2, "0");
    const names = cards.map((card) => card.dataset.caption || card.querySelector("img").alt);
    const imageFor = (index) => cards[index].querySelector("img");
    const modulo = (n) => (n + cards.length) % cards.length;

    cards.forEach((card, i) => {
      card.querySelector(".moment-index").textContent = pad(i + 1);
      card.querySelector(".moment-expand").setAttribute("aria-label", `View ${names[i]} full screen`);
      const dot = el("button", "moment-dot");
      dot.type = "button";
      dot.setAttribute("aria-label", `Show portrait ${pad(i + 1)}: ${names[i]}`);
      dot.append(el("span"));
      dot.addEventListener("click", () => changeTo(i));
      dots.append(dot);
    });
    const dotButtons = Array.from(dots.children);

    function paintStack() {
      cards.forEach((card, i) => {
        const distance = modulo(i - active);
        card.classList.remove("pos-0", "pos-1", "pos-2", "pos-rest");
        card.classList.add(distance === 0 ? "pos-0" : distance === 1 ? "pos-1" : distance === 2 ? "pos-2" : "pos-rest");
        card.setAttribute("aria-label", `${distance === 0 ? "Open" : "Select"} portrait: ${names[i]}`);
      });
      dotButtons.forEach((dot, i) => dot.setAttribute("aria-current", String(i === active)));
      count.textContent = `${pad(active + 1)} / ${pad(cards.length)}`;
      caption.classList.add("is-changing");
      clearTimeout(captionTimer);
      captionTimer = setTimeout(() => {
        caption.textContent = names[active];
        caption.classList.remove("is-changing");
      }, 160);
    }

    function changeTo(index, direction) {
      index = modulo(index);
      if (index === active) return;
      const old = cards[active];
      const delta = direction || (modulo(index - active) <= cards.length / 2 ? 1 : -1);
      old.classList.remove("is-leaving-left", "is-leaving-right");
      old.classList.add(delta > 0 ? "is-leaving-left" : "is-leaving-right");
      clearTimeout(old.leaveTimer);
      old.leaveTimer = setTimeout(() => old.classList.remove("is-leaving-left", "is-leaving-right"), 700);
      active = index;
      paintStack();
      if (!lightbox.hidden) paintLightbox();
    }

    $("moments-prev").addEventListener("click", () => changeTo(active - 1, -1));
    $("moments-next").addEventListener("click", () => changeTo(active + 1, 1));

    const lightboxClose = document.querySelector(".lightbox-close");
    function paintLightbox() {
      const image = imageFor(active);
      lightboxImage.src = image.currentSrc || image.src;
      lightboxImage.alt = image.alt;
      lightboxCaption.textContent = names[active];
      lightboxCount.textContent = `${pad(active + 1)} / ${pad(cards.length)}`;
    }
    function openLightbox() {
      if (!lightbox || !lightboxImage) return;
      lastFocus = document.activeElement;
      paintLightbox();
      lightbox.hidden = false;
      root.classList.add("lightbox-open");
      lightboxClose.focus();
    }
    function closeLightbox() {
      lightbox.hidden = true;
      root.classList.remove("lightbox-open");
      if (lastFocus && lastFocus.isConnected) lastFocus.focus();
    }
    lightboxClose.addEventListener("click", closeLightbox);
    document.querySelector(".lightbox-prev").addEventListener("click", () => changeTo(active - 1, -1));
    document.querySelector(".lightbox-next").addEventListener("click", () => changeTo(active + 1, 1));
    lightbox.addEventListener("click", (event) => { if (event.target === lightbox) closeLightbox(); });
    document.addEventListener("keydown", (event) => {
      if (lightbox.hidden) return;
      if (event.key === "Escape") { event.preventDefault(); closeLightbox(); }
      if (event.key === "ArrowLeft") { event.preventDefault(); changeTo(active - 1, -1); }
      if (event.key === "ArrowRight") { event.preventDefault(); changeTo(active + 1, 1); }
    });
    let lightboxStart = null;
    lightbox.addEventListener("pointerdown", (event) => {
      if (event.target.closest(".lightbox-figure")) lightboxStart = { x: event.clientX, y: event.clientY };
    });
    lightbox.addEventListener("pointerup", (event) => {
      if (!lightboxStart) return;
      const dx = event.clientX - lightboxStart.x, dy = event.clientY - lightboxStart.y;
      lightboxStart = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.15) changeTo(active + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
    lightbox.addEventListener("pointercancel", () => { lightboxStart = null; });

    cards.forEach((card, i) => {
      card.addEventListener("click", (event) => {
        if (suppressCardClick) { suppressCardClick = false; return; }
        if (event.target.closest(".moment-expand")) {
          if (i !== active) changeTo(i);
          openLightbox();
        } else if (i === active) openLightbox();
        else changeTo(i, (modulo(i - active) <= cards.length / 2) ? 1 : -1);
      });
      card.addEventListener("keydown", (event) => {
        if (event.target !== card || (event.key !== "Enter" && event.key !== " ")) return;
        event.preventDefault();
        if (i === active) openLightbox(); else changeTo(i);
      });
    });

    let drag = null;
    stage.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.button !== 0 || event.target.closest("button")) return;
      const card = event.target.closest(".moment-card");
      if (!card || !card.classList.contains("pos-0")) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, locked: false, card };
    });
    addEventListener("pointermove", (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.locked) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dx) <= Math.abs(dy) * 1.15) return;
        drag.locked = true;
        stage.classList.add("is-dragging");
        drag.card.setPointerCapture(event.pointerId);
      }
      event.preventDefault();
      drag.dx = dx;
      const rect = drag.card.getBoundingClientRect();
      drag.card.style.transform = `translateX(calc(-50% + ${dx}px)) rotate(${dx * -.035}deg) scale(1.015)`;
      drag.card.style.setProperty("--sx", `${Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100))}%`);
      drag.card.style.setProperty("--sy", `${Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100))}%`);
    }, { passive: false });
    function endDrag(event) {
      if (!drag || event.pointerId !== drag.id) return;
      const finished = drag;
      drag = null;
      stage.classList.remove("is-dragging");
      finished.card.style.removeProperty("transform");
      if (finished.locked) {
        suppressCardClick = true;
        setTimeout(() => { suppressCardClick = false; }, 80);
        if (finished.dx < -55) changeTo(active + 1, 1);
        else if (finished.dx > 55) changeTo(active - 1, -1);
      }
    }
    addEventListener("pointerup", endDrag);
    addEventListener("pointercancel", endDrag);

    const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
    if (!reduced && finePointer.matches) {
      cards.forEach((card) => {
        card.addEventListener("pointermove", (event) => {
          if (!card.classList.contains("pos-0") || drag) return;
          const rect = card.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width, y = (event.clientY - rect.top) / rect.height;
          card.style.setProperty("--ry", `${(x - .5) * 5}deg`);
          card.style.setProperty("--rx", `${(.5 - y) * 4}deg`);
          card.style.setProperty("--sx", `${x * 100}%`);
          card.style.setProperty("--sy", `${y * 100}%`);
        });
        card.addEventListener("pointerleave", () => {
          card.style.removeProperty("--rx");
          card.style.removeProperty("--ry");
          card.style.setProperty("--sx", "50%");
          card.style.setProperty("--sy", "22%");
        });
      });
    }

    paintStack();
    if (reduced) stage.classList.add("fanned");
    else new IntersectionObserver(([entry], observer) => {
      if (entry.isIntersecting) { stage.classList.add("fanned"); observer.disconnect(); }
    }, { threshold: 0.18 }).observe(stage);
  }
  initMoments();

  /* ── floating blessing button ── */
  const pill = $("reply-pill");
  if (pill) {
    const visible = new Set();
    const gatekeeper = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
      pill.classList.toggle("show", visible.size === 0);
    }, { threshold: 0.05 });
    [stage, $("letter"), document.querySelector(".date-scroll"), $("blessings"), document.querySelector(".closing")]
      .filter(Boolean).forEach((n) => gatekeeper.observe(n));
  }

  /* ── blessings ── */
  const form = $("blessing-form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const wish = String(data.get("wish") || "").trim();
    $("name-err").hidden = !!name;
    $("wish-err").hidden = !!wish;
    form.elements.name.setAttribute("aria-invalid", String(!name));
    form.elements.wish.setAttribute("aria-invalid", String(!wish));
    if (!name || !wish) return form.elements[!name ? "name" : "wish"].focus();
    const lines = [
      `Wedding blessing for ${coupleShort}`,
      `From: ${name}`,
      `Blessing: ${wish}`,
    ];
    const phone = (C.blessings?.whatsapp || C.rsvp?.whatsapp || "").replace(/\D/g, "");
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(lines.join("\n"))}`;
    $("status").textContent = "Opening WhatsApp. Press send there to share your blessing.";
    if (!window.open(url, "_blank", "noopener")) {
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
