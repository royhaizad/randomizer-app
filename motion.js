// Every GSAP animation in the app. index.html calls these through fx(); without GSAP, or when the device asks
// for less motion, nothing here runs and every screen simply appears.
// Only transforms and opacity move, and each element is handed back to the CSS when its animation ends.
// The wheel, the reels and a result's reveal have their own animations in index.html; they're left alone here.
(() => {
  if (!window.gsap) return;
  if (window.SplitText) gsap.registerPlugin(SplitText);
  gsap.ticker.lagSmoothing(0); // always real time: a slow phone skips frames instead of playing in slow motion

  const live = new Set(); // what's moving on the current screen
  let on = false, wanted = false, hover = false;
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => { wanted = true; check(); return () => { wanted = false; check(); }; });
  // Out of sight, a browser barely runs animations: everything is simply in place when you come back.
  function check() { on = wanted && !document.hidden; if (!on) settle(); }
  document.addEventListener("visibilitychange", check);
  mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => { hover = true; return () => { hover = false; }; });

  /* ---------- Helpers ---------- */
  const app = () => document.getElementById("app");
  const $$ = (s, root = app()) => [...root.querySelectorAll(s)];
  const look = () => document.documentElement.dataset.style || "og";
  // Pixel Art moves in steps, like its wheel and reels.
  const ease = (e) => (look() === "pixel" ? "steps(8)" : e);
  const CLEAR = "transform,translate,rotate,scale,transformOrigin,transition,opacity";
  const keep = (t) => { live.add(t); t.eventCallback("onComplete", () => live.delete(t)); return t; };
  // From `vars` to how the CSS has it. Opacity, not visibility: a button can be tapped while it arrives.
  function enter(els, vars) {
    els = (Array.isArray(els) ? els : [els]).filter(Boolean);
    if (!els.length) return null;
    gsap.set(els, { transition: "none" }); // or the CSS transitions would trail behind
    return keep(gsap.from(els, { duration: 0.7, ...vars, ease: ease(vars.ease || "power3.out"), clearProps: CLEAR }));
  }
  const spread = (els, each, most = 0.6) => ({ amount: Math.min(most, els.length * each) });
  function settle() { [...live].forEach((t) => t.progress(1)); live.clear(); }
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };

  /* ---------- Rows further down arrive as you scroll to them ---------- */
  let io = null;
  function onScroll(rows) {
    if (io) io.disconnect();
    if (!rows.length) return;
    let first = true; // the rows in view already (the page can open scrolled down)
    io = new IntersectionObserver((es) => {
      const now = es.filter((e) => e.isIntersecting).map((e) => e.target);
      now.forEach((el) => io.unobserve(el));
      if (!first && on && !document.body.classList.contains("is-dragging")) enter(now, { y: 50, scale: 0.94, opacity: 0, stagger: 0.08 });
      first = false;
    }, { rootMargin: "0px 0px 60px 0px" });
    rows.forEach((r) => io.observe(r));
  }

  /* ---------- A new screen ---------- */
  const rowsOf = () => $$(".group:not(.stack) > *");
  const bottomBar = (els, delay = 0.15) => enter(els, { y: 110, scale: 0.7, opacity: 0, delay, duration: 0.8, stagger: 0.1, ease: "back.out(1.5)" });
  const screens = {
    // The one big moment: the die rolls in, the name lands letter by letter, the lists rise.
    home(dir) {
      const rows = rowsOf().filter(seen);
      if (dir !== "first") {
        enter(rows, { x: -60, opacity: 0, duration: 0.6, stagger: spread(rows, 0.04, 0.3), ease: "power4.out" });
        enter($$(".head .iconbtn svg"), { rotation: -180, duration: 0.9, ease: "back.out(1.7)" });
        return bottomBar($$(".fab"), 0);
      }
      enter($$(".logo"), { x: -110, rotation: -540, scale: 0.4, opacity: 0, duration: 1.2, ease: "back.out(1.3)" });
      enter($$(".logo circle"), { scale: 0, transformOrigin: "50% 50%", delay: 0.75, duration: 0.6, stagger: 0.08, ease: "back.out(3)" });
      const h1 = $$(".head h1")[0];
      // Joined-up and hand-drawn letters stay whole.
      if (h1 && window.SplitText && !["synth", "paper", "pixel"].includes(look())) {
        const split = SplitText.create(h1, { type: "chars" });
        const t = enter(split.chars, { y: 60, rotation: 18, opacity: 0, delay: 0.2, duration: 0.8, stagger: 0.04, ease: "back.out(2)" });
        t.eventCallback("onComplete", () => { live.delete(t); split.revert(); });
      } else enter(h1, { x: -90, skewX: 18, opacity: 0, delay: 0.2, duration: 0.9, ease: "power4.out" });
      enter($$(".tagline"), { x: 60, opacity: 0, delay: 0.5 });
      enter($$(".head .iconbtn"), { scale: 0, rotation: -200, opacity: 0, delay: 0.35, duration: 1, ease: "back.out(1.7)" });
      enter($$(".toolbar > *"), { y: -40, scale: 0.9, opacity: 0, delay: 0.4, stagger: 0.1, ease: "power4.out" });
      enter($$(".chip"), { scale: 0.4, opacity: 0, delay: 0.55, duration: 0.6, stagger: spread($$(".chip"), 0.06, 0.4), ease: "back.out(1.7)" });
      enter(rows, { y: 90, opacity: 0, delay: 0.5, duration: 0.9, stagger: spread(rows, 0.08), ease: "power4.out" });
      enter(rows.map((r) => r.querySelector(".emoji")), { scale: 0, rotation: -60, delay: 0.75, duration: 0.8, stagger: spread(rows, 0.08), ease: "back.out(2)" });
      count($$(".list-total")[0], 0);
      bottomBar($$(".fab"), 0.9);
    },
    // A result. The icon you tapped flies up into the title.
    list(dir, was) {
      const ico = $$(".top-icon")[0], to = ico && ico.getBoundingClientRect(), s = was.icon;
      if (s && dir === "in" && to.width) {
        enter(ico, { x: s.left + s.width / 2 - to.left - to.width / 2, y: s.top + s.height / 2 - to.top - to.height / 2, scale: s.height / to.height, duration: 0.9, ease: "expo.out" });
      }
      topbar(dir);
      if (!$$(".stage.spin, .combo.reveal").length) {
        const rows = rowsOf().filter(seen);
        enter(rows, { x: dir === "in" ? 70 : -70, opacity: 0, stagger: spread(rows, 0.05, 0.35), ease: "power4.out" });
      }
      enter($$(".actions > *, .combo-stage > .linkbtn"), { y: 40, opacity: 0, delay: 0.25 });
      bottomBar($$(".rollbar > .btn"));
    },
    edit(dir) {
      topbar(dir);
      const rows = rowsOf().filter(seen);
      enter($$(".name-row > *, .desc-in, .labels-in, .follow-row, .pick-filter"), { y: 60, opacity: 0, stagger: 0.08, ease: "power4.out" });
      enter($$(".view > .label"), { x: -50, opacity: 0, delay: 0.15, stagger: 0.1 });
      enter($$(".divider"), { scaleX: 0, transformOrigin: "0 50%", delay: 0.25, duration: 1, ease: "expo.out" });
      enter(rows, { x: 80, opacity: 0, delay: 0.1, stagger: spread(rows, 0.05, 0.35), ease: "power4.out" });
      enter($$(".view > .stack, .view > .btn.ghost, .view > .dangerbtn").filter(seen), { y: 60, opacity: 0, delay: 0.3, stagger: 0.1 });
      enter($$(".addbar > *"), { y: 100, opacity: 0, delay: 0.2, duration: 0.8, stagger: 0.1, ease: "back.out(1.4)" });
    },
    // Lists slide in from both sides and meet.
    manage(dir) {
      topbar(dir);
      const rows = rowsOf().filter(seen);
      enter(rows, { x: (i) => (i % 2 ? 100 : -100), opacity: 0, duration: 0.8, stagger: spread(rows, 0.05, 0.35), ease: "power4.out" });
    },
    // Each group tips up like a card.
    settings(dir) {
      topbar(dir);
      enter($$(".view > .label"), { x: -50, opacity: 0, stagger: 0.12 });
      enter($$(".view > .group"), { y: 90, rotationX: look() === "pixel" ? 0 : -50, transformPerspective: 700, transformOrigin: "50% 0", opacity: 0, duration: 0.9, stagger: 0.12, ease: "back.out(1.2)" });
      enter($$(".menu-icon"), { scale: 0, rotation: -90, delay: 0.25, duration: 0.8, stagger: 0.07, ease: "back.out(2)" });
      enter($$(".foot"), { opacity: 0, delay: 0.5 });
      bottomBar($$(".fabs > *"), 0.3);
    },
  };
  screens.cat = screens.edit;
  function topbar(dir) {
    const x = dir === "in" ? 60 : -60;
    enter($$(".head h1, .top-title > .ellip, .top-title:not(:has(*))"), { x, opacity: 0, ease: "power4.out" });
    enter($$(".topbar > .iconbtn:first-child svg, .head > .iconbtn:first-child svg"), { x: 30, opacity: 0, duration: 0.6, ease: "back.out(2.5)" });
    enter($$(".topbar > .iconbtn:last-child, .topbar > .pill, .head > .pill"), { scale: 0.3, opacity: 0, delay: 0.1, ease: "back.out(1.7)" });
  }

  // The number of lists counts to its new value.
  function count(p, from) {
    const end = p && p.textContent, n = end && parseInt(end, 10);
    if (!n || from === n || from == null) return;
    const o = { n: from };
    const t = keep(gsap.to(o, { n, duration: 0.8, ease: "power2.out", snap: "n", onUpdate: () => { p.textContent = end.replace(/^\d+/, o.n); } }));
    t.eventCallback("onComplete", () => { live.delete(t); p.textContent = end; });
  }

  /* ---------- The same screen, changed: rows glide to their new places ---------- */
  const BLOCKS = ".view > .stack, .view > .btn.ghost, .view > .dangerbtn, .view > .group-hint";
  function snapshot() {
    const rows = new Map(), times = {};
    const add = (el, name) => {
      const k = `${name}#${(times[name] = (times[name] || 0) + 1)}`, r = el.getBoundingClientRect();
      const vals = el.matches(".combo-row") ? [...el.querySelectorAll(".combo-val, .combo-main .pill-label")].map((v) => v.textContent).join("|") : "";
      rows.set(k, { el, x: r.left, y: r.top + scrollY, vals });
    };
    rowsOf().forEach((el) => {
      const name = el.querySelector(".item-in, .row-name");
      add(el, el.dataset.id || el.dataset.cat || (name ? name.value || name.textContent : ""));
    });
    $$(BLOCKS).forEach((el) => add(el, el.className));
    const total = $$(".list-total")[0];
    return { rows, total: total && parseInt(total.textContent, 10) };
  }
  function changed(was) {
    if ($$(".stage.spin, .combo.reveal, .settings").length) return;
    const now = snapshot(), fresh = [], many = now.rows.size > 80, far = gsap.utils.clamp(-700, 700);
    if (!was.rows.size) return;
    now.rows.forEach((r, k) => {
      const old = was.rows.get(k);
      if (!old) return fresh.push(r.el);
      const x = old.x - r.x, y = old.y - r.y;
      if ((Math.abs(x) > 1 || Math.abs(y) > 1) && (!many || seen(r.el))) enter(r.el, { x, y: far(y), duration: 0.6, ease: "power4.out" });
      // A result you chose yourself.
      if (old.vals !== r.vals) enter([...r.el.querySelectorAll(".combo-val, .combo-main .pill-label, .opt-note")], { scale: 0.5, opacity: 0, transformOrigin: "0 50%", duration: 0.7, stagger: 0.08, ease: "back.out(1.7)" });
    });
    const inView = fresh.filter(seen);
    enter(inView, { scale: 0.7, opacity: 0, duration: 0.6, stagger: spread(inView, 0.05, 0.3), ease: "back.out(1.7)" });
    count($$(".list-total")[0], was.total);
  }

  /* ---------- Called by index.html ---------- */
  let last = null, was = null, tapped = null, clip = 0;
  window.motion = {
    // Around each redraw of the screen.
    before() {
      if (!on) return;
      was = { ...snapshot(), icon: tapped };
      tapped = null;
    },
    after(r, depth) {
      const now = { key: [r.view, r.id, r.sub, look()].join("/"), depth };
      const old = last;
      last = now;
      // What was moving on the last copy of the screen is gone; the rest carries on.
      [...live].forEach((t) => { if (t.targets().every((x) => x instanceof Element && !x.isConnected)) { t.kill(); live.delete(t); } });
      if (!on || !was) return;
      if (old && old.key === now.key) return changed(was);
      const dir = !old ? "first" : depth < old.depth ? "out" : "in";
      // What's still on its way in doesn't make the page longer or wider.
      app().style.overflow = "clip";
      clearTimeout(clip);
      onScroll(rowsOf().filter((el) => !seen(el)));
      gsap.ticker.tick(); // start from now, not from before the screen was drawn
      (screens[r.view] || screens.home)(dir, was);
      // Whatever happens to the animations, the screen is whole by then.
      const mine = [...live];
      clip = setTimeout(() => { app().style.overflow = ""; mine.forEach((t) => live.has(t) && t.progress(1)); }, 2600);
    },
    settle,

    // Bottom sheets: up with their rows following, and back down.
    sheetIn(el) {
      if (!on) return;
      const panel = el.querySelector(".panel"), back = el.querySelector(".backdrop");
      [panel, back].forEach((x) => x.classList.add("still"));
      gsap.from(back, { opacity: 0, duration: 0.4, clearProps: "opacity" });
      gsap.from(panel, { yPercent: 100, duration: 0.6, ease: ease("expo.out"), clearProps: "transform,translate,rotate,scale" });
      const rows = [...panel.querySelectorAll(".row, .btn-row > *, .name-row, .hint, .change-list, .sheet-label, .pick-filter")].filter((x) => x.getBoundingClientRect().top < innerHeight * 2).slice(0, 14);
      enter([...panel.querySelectorAll(".sheet-title")], { x: -50, opacity: 0, delay: 0.1 });
      enter(rows, { y: 60, opacity: 0, delay: 0.1, stagger: spread(rows, 0.06, 0.4), ease: "power4.out" });
      enter([...panel.querySelectorAll(".sheet-x svg")], { rotation: -180, scale: 0, delay: 0.25, duration: 0.8, ease: "back.out(1.7)" });
      enter([...panel.querySelectorAll(".look-pic, .menu-icon")].slice(0, 10), { scale: 0.4, delay: 0.2, duration: 0.8, stagger: 0.06, ease: "back.out(1.7)" });
      // The tick draws itself.
      panel.querySelectorAll(".check path").forEach((p) => {
        if (look() === "pixel" || !p.getTotalLength) return;
        const n = p.getTotalLength();
        gsap.fromTo(p, { strokeDasharray: n, strokeDashoffset: n }, { strokeDashoffset: 0, delay: 0.45, duration: 0.6, ease: "power3.out", clearProps: "strokeDasharray,strokeDashoffset" });
      });
    },
    // The sheet itself closes at once, so the next one can open; a copy slides away.
    sheetOut(el) {
      if (!on || el.hidden || !el.firstElementChild) return;
      const copy = el.cloneNode(true), scrolls = (x) => [...x.querySelectorAll(".panel, .sheet-list")];
      copy.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
      copy.removeAttribute("id");
      copy.inert = true;
      copy.style.pointerEvents = "none";
      copy.classList.add("leaving");
      document.body.append(copy);
      scrolls(el).forEach((x, i) => { scrolls(copy)[i].scrollTop = x.scrollTop; });
      const panel = copy.querySelector(".panel"), back = copy.querySelector(".backdrop");
      [panel, back].forEach((x) => x && x.classList.add("still"));
      gsap.to(back, { opacity: 0, duration: 0.35 });
      gsap.to(panel, { yPercent: 105, duration: 0.35, ease: ease("power3.in"), onComplete: () => copy.remove() });
      setTimeout(() => copy.remove(), 900); // even if the app is put away meanwhile
    },

    toast(el) {
      if (!on) return;
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: "transform,translate,rotate,scale,transition" });
      gsap.set(el, { transition: "opacity 0.2s" });
      gsap.from(el, { y: "+=60", scale: 0.6, duration: 0.7, ease: ease("back.out(1.9)"), clearProps: "transform,translate,rotate,scale,transition" });
    },
  };

  /* ---------- Taps ---------- */
  const shake = (el) => el && gsap.fromTo(el, { x: 0 }, { keyframes: { x: [0, -12, 11, -8, 6, -3, 0] }, duration: 0.6, ease: "power2.out", onComplete: () => gsap.set(el, { clearProps: CLEAR }) });
  const pop = (els, vars) => els.length && (gsap.set(els, { transition: "none" }), gsap.from(els, { duration: 0.9, ...vars, ease: ease(vars.ease || "back.out(2)"), overwrite: true, clearProps: CLEAR }));
  const TAPS = {
    reroll: ["svg", { rotation: -360, ease: "power3.out" }],
    lock: ["svg", { rotation: -35, scale: 0.5, ease: "elastic.out(1, 0.5)" }],
    undoEdit: ["svg", { rotation: 220 }],
    redoEdit: ["svg", { rotation: -220 }],
    filterLabel: ["", { scale: 0.75, ease: "elastic.out(1, 0.5)" }],
    badgeSheet: ["svg", { rotation: 40 }],
    ...Object.fromEntries(["itemActive", "catActive", "listActive", "toggleHide"].map((a) => [a, [".eyebtn svg", { scaleY: 0.1, duration: 0.6 }]])),
    ...Object.fromEntries(["wheel", "listWheel"].map((a) => [a, [".switch", { scale: 0.7, ease: "elastic.out(1, 0.5)" }]])),
  };
  document.addEventListener("click", (e) => {
    const el = on && e.target.closest("[data-act]");
    if (!el) return;
    const act = el.dataset.act;
    if (act === "open") tapped = el.querySelector(".emoji").getBoundingClientRect();
    // Nothing to do yet (while it spins, a tap skips to the answer instead).
    if (el.getAttribute("aria-disabled") === "true") { if (!app().querySelector(".stage.spin")) shake(el); return; }
    const d = el.dataset, sel = Object.keys(d).map((k) => `[data-${k.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())}="${CSS.escape(d[k])}"]`).join("");
    // Once the tap has done its work; the button may be a new copy by then.
    requestAnimationFrame(() => {
      const b = el.isConnected ? el : document.querySelector(sel);
      if (/^(pick|edit)Filter$/.test(act)) {
        const menu = document.querySelector(".filter-menu");
        if (!menu) return;
        menu.classList.add("still");
        pop([menu], { y: -30, scaleY: 0.6, opacity: 0, transformOrigin: "50% 0", duration: 0.6, ease: "back.out(1.5)" });
        return pop([...menu.querySelectorAll(".filter-opt")].slice(0, 12), { x: -40, opacity: 0, duration: 0.6, stagger: 0.04, ease: "power3.out" });
      }
      const t = b && TAPS[act];
      if (t) pop(t[0] ? (b.matches(".eyebtn") && t[0].startsWith(".eyebtn") ? [...b.querySelectorAll("svg")] : [...b.querySelectorAll(t[0])]) : [b], t[1]);
    });
  }, true);
  // Add, with nothing typed.
  document.addEventListener("submit", (e) => {
    const box = on && e.target.querySelector("input");
    if (box && !box.value.trim()) shake(box);
  }, true);

  /* ---------- Hover, with a mouse ---------- */
  const HOVER = ".row, .iconbtn, .fab, .btn";
  const icons = (el) => [...el.querySelectorAll(el.matches(".row") ? ".emoji, .menu-icon, .look-pic" : "svg")];
  const over = (into) => (e) => {
    const el = hover && e.target.closest && e.target.closest(HOVER);
    if (!el || (e.relatedTarget && el.contains(e.relatedTarget)) || document.body.classList.contains("is-dragging")) return;
    const t = icons(el);
    if (!t.length || t.some((x) => gsap.isTweening(x) && !x.hovering)) return; // still arriving
    t.forEach((x) => { x.hovering = true; });
    gsap.to(t, into
      ? { scale: 1.16, rotation: el.matches(".row") ? -8 : 0, duration: 0.6, ease: ease("back.out(3)"), overwrite: true }
      : { scale: 1, rotation: 0, duration: 0.6, ease: ease("power3.out"), overwrite: true, clearProps: CLEAR, onComplete: () => t.forEach((x) => { x.hovering = false; }) });
  };
  document.addEventListener("pointerover", over(true));
  document.addEventListener("pointerout", over(false));
})();
