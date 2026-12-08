// Every GSAP animation in the app. index.html calls these through fx(); without GSAP, or when the device asks
// for less motion, nothing here runs and every screen simply appears.
// Only transforms and opacity move, and each element is handed back to the CSS when its animation ends.
// The wheel, the reels and a result's reveal have their own animations in index.html; they're left alone here.
//
// Each kind of move has one animation, used everywhere it happens:
//   page    a new screen: everything on it slides in from the side you're going (from the right going in,
//           from the left coming back), one after another from the top
//   bottom  buttons fixed at the bottom of the screen, and messages, rise up into place
//   appear  something new on the same screen (an added option, a result you chose, a dropdown) grows into place
//   glide   something that moved on the same screen slides from where it was
//   sheet   bottom sheets slide up, and back down
//   tap     the icon of a button you tap bounces
//   shake   a button that can't be used yet, or Add with nothing typed, shakes
// Settings opens without any of them.
(() => {
  if (!window.gsap) return;
  gsap.ticker.lagSmoothing(0); // always real time: a slow phone skips frames instead of playing in slow motion

  const live = new Set(); // what's moving on the current screen
  let on = false, wanted = false, hover = false;
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => { wanted = true; check(); return () => { wanted = false; check(); }; });
  mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => { hover = true; return () => { hover = false; }; });
  // Out of sight, a browser barely runs animations: everything is simply in place when you come back.
  function check() { on = wanted && !document.hidden; if (!on) settle(); }
  document.addEventListener("visibilitychange", check);

  /* ---------- Helpers ---------- */
  const app = () => document.getElementById("app");
  const $$ = (s, root = app()) => [...root.querySelectorAll(s)];
  const look = () => document.documentElement.dataset.style || "og";
  // Pixel Art moves in steps, like its wheel and reels.
  const ease = (e) => (look() === "pixel" ? "steps(8)" : e);
  const CLEAR = "transform,translate,rotate,scale,transformOrigin,transition,opacity";
  const keep = (t) => { live.add(t); t.eventCallback("onComplete", () => live.delete(t)); return t; };
  function settle() { [...live].forEach((t) => t.progress(1)); live.clear(); }
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  const inOrder = (els) => [...new Set(els)].filter(Boolean).sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1));
  // From `vars` to how the CSS has it. Opacity, not visibility: a button can be tapped while it arrives.
  function from(els, vars) {
    els = (Array.isArray(els) ? els : [els]).filter(Boolean);
    if (!els.length) return null;
    gsap.set(els, { transition: "none" }); // or the CSS transitions would trail behind
    return keep(gsap.from(els, { ...vars, ease: ease(vars.ease), clearProps: CLEAR }));
  }

  /* ---------- The moves ---------- */
  const M = {
    page: (els, dir) => from(els, { x: dir === "out" ? -60 : 60, opacity: 0, duration: 0.6, ease: "power3.out", stagger: { amount: Math.min(0.3, els.length * 0.03) } }),
    bottom: (els) => from(els, { y: 80, opacity: 0, duration: 0.6, ease: "back.out(1.5)", delay: 0.1, stagger: 0.06 }),
    appear: (els, origin = "50% 50%") => from(els, { scale: 0.85, opacity: 0, transformOrigin: origin, duration: 0.5, ease: "back.out(1.7)", stagger: { amount: Math.min(0.2, els.length * 0.03) } }),
    glide: (el, x, y) => from(el, { x, y, duration: 0.5, ease: "power3.out" }),
    tap: (els) => els.length && (gsap.set(els, { transition: "none" }), gsap.from(els, { scale: 0.6, duration: 0.6, ease: ease("back.out(3)"), overwrite: true, clearProps: CLEAR })),
    shake: (el) => el && gsap.fromTo(el, { x: 0 }, { keyframes: { x: [0, -12, 11, -8, 6, -3, 0] }, duration: 0.6, ease: "power2.out", onComplete: () => gsap.set(el, { clearProps: CLEAR }) }),
  };

  /* ---------- A new screen ---------- */
  const rowsOf = () => $$(".group:not(.stack) > *");
  // What a screen is made of, top to bottom. Rows in a box come in one by one; the box stays.
  const CONTENT = [
    ".head > *", ".topbar > *", ".toolbar > *", ".chips-row", ".list-total", ".no-match", ".view > .hint", ".home-top > .hint",
    ".name-row", ".desc-in", ".view > .label", ".labels-in", ".view > .stack", ".divider", ".pick-filter",
    ".group-hint", ".view > .btn.ghost", ".dangerbtn", ".actions", ".combo-stage > .linkbtn", ".combo-stage > .prompt-btn",
  ].join(", ");
  const BOTTOM = ".fab, .fabs > *, .rollbar > .btn, .addbar > *";
  function enterScreen(view, dir, was) {
    if (view === "settings") return;
    // While the wheel spins, or a result is revealed, the result has its own animation.
    const busy = $$(".stage.spin, .combo.reveal").length > 0;
    const rows = rowsOf().filter((r) => !(busy && r.closest(".combo")));
    M.page(inOrder([...$$(CONTENT), ...rows]).filter((el) => !el.closest(".fab, .addbar, .rollbar") && seen(el)), dir);
    M.bottom($$(BOTTOM));
    // Opening a list: the icon you tapped flies up into the title.
    const ico = view === "list" && dir === "in" && $$(".top-icon")[0], s = was.icon;
    if (ico && s) {
      const to = ico.getBoundingClientRect();
      if (to.width) from(ico, { x: s.left + s.width / 2 - to.left - to.width / 2, y: s.top + s.height / 2 - to.top - to.height / 2, scale: s.height / to.height, duration: 0.6, ease: "power3.out" });
    }
  }

  /* ---------- Rows further down arrive as you scroll to them, the same way ---------- */
  let io = null;
  function onScroll(rows) {
    if (io) io.disconnect();
    if (!rows.length) return;
    let first = true; // the rows in view already (the page can open scrolled down)
    io = new IntersectionObserver((es) => {
      const now = es.filter((e) => e.isIntersecting).map((e) => e.target);
      now.forEach((el) => io.unobserve(el));
      if (!first && on && !document.body.classList.contains("is-dragging")) M.page(now, "in");
      first = false;
    }, { rootMargin: "0px 0px 60px 0px" });
    rows.forEach((r) => io.observe(r));
  }

  // The number of lists counts to its new value.
  function count(p, start) {
    const end = p && p.textContent, n = end && parseInt(end, 10);
    if (!n || start == null || start === n) return;
    const o = { n: start };
    const t = keep(gsap.to(o, { n, duration: 0.6, ease: "power3.out", snap: "n", onUpdate: () => { p.textContent = end.replace(/^\d+/, o.n); } }));
    t.eventCallback("onComplete", () => { live.delete(t); p.textContent = end; });
  }

  /* ---------- The same screen, changed ---------- */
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
    if ($$(".stage.spin, .combo.reveal, .settings").length || !was.rows.size) return;
    const now = snapshot(), fresh = [], many = now.rows.size > 80, far = gsap.utils.clamp(-700, 700);
    now.rows.forEach((r, k) => {
      const old = was.rows.get(k);
      if (!old) return fresh.push(r.el);
      const x = old.x - r.x, y = old.y - r.y;
      if ((Math.abs(x) > 1 || Math.abs(y) > 1) && (!many || seen(r.el))) M.glide(r.el, x, far(y));
      // A result you chose yourself.
      if (old.vals !== r.vals) M.appear([...r.el.querySelectorAll(".combo-val, .combo-main .pill-label, .opt-note")], "0 50%");
    });
    M.appear(fresh.filter(seen));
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
      const dir = old && depth < old.depth ? "out" : "in";
      // What's still on its way in doesn't make the page longer or wider.
      app().style.overflow = "clip";
      clearTimeout(clip);
      onScroll(rowsOf().filter((el) => !seen(el)));
      gsap.ticker.tick(); // start from now, not from before the screen was drawn
      enterScreen(r.view, dir, was);
      // Whatever happens to the animations, the screen is whole by then.
      const mine = [...live];
      clip = setTimeout(() => { app().style.overflow = ""; mine.forEach((t) => live.has(t) && t.progress(1)); }, 2000);
    },
    settle,

    sheetIn(el) {
      if (!on) return;
      const panel = el.querySelector(".panel"), back = el.querySelector(".backdrop");
      [panel, back].forEach((x) => x.classList.add("still"));
      gsap.from(back, { opacity: 0, duration: 0.4, clearProps: "opacity" });
      gsap.from(panel, { yPercent: 100, duration: 0.5, ease: ease("power3.out"), clearProps: "transform,translate,rotate,scale" });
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

    // Messages: the same move as the buttons at the bottom.
    toast(el) {
      if (!on) return;
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: "transform,translate,rotate,scale,transition" });
      gsap.set(el, { transition: "opacity 0.2s" });
      gsap.from(el, { y: "+=80", duration: 0.6, ease: ease("back.out(1.5)"), clearProps: "transform,translate,rotate,scale,transition" });
    },
  };

  /* ---------- Taps ---------- */
  // Buttons that change something on the screen you're on.
  const TAPS = ["reroll", "lock", "undoEdit", "redoEdit", "filterLabel", "badgeSheet", "itemActive", "catActive", "listActive", "toggleHide", "wheel"];
  document.addEventListener("click", (e) => {
    const el = on && e.target.closest("[data-act]");
    if (!el) return;
    const act = el.dataset.act;
    if (act === "open") tapped = el.querySelector(".emoji").getBoundingClientRect();
    // Nothing to do yet (while it spins, a tap skips to the answer instead).
    if (el.getAttribute("aria-disabled") === "true") { if (!app().querySelector(".stage.spin")) M.shake(el); return; }
    const d = el.dataset, sel = Object.keys(d).map((k) => `[data-${k.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())}="${CSS.escape(d[k])}"]`).join("");
    // Once the tap has done its work; the button may be a new copy by then.
    requestAnimationFrame(() => {
      const b = el.isConnected ? el : document.querySelector(sel);
      if (/^(pick|edit)Filter$/.test(act)) {
        const menu = document.querySelector(".filter-menu");
        if (menu) { menu.classList.add("still"); M.appear([menu], "50% 0"); }
        return;
      }
      if (!b || !TAPS.includes(act)) return;
      M.tap(b.matches(".chip") ? [b] : [...b.querySelectorAll(".switch, svg")].slice(0, 1));
    });
  }, true);
  // Add, with nothing typed.
  document.addEventListener("submit", (e) => {
    const box = on && e.target.querySelector("input");
    if (box && !box.value.trim()) M.shake(box);
  }, true);

  /* ---------- Hover, with a mouse: the icon grows ---------- */
  const HOVER = ".row, .iconbtn, .fab, .btn";
  const icons = (el) => [...el.querySelectorAll(el.matches(".row") ? ".emoji, .menu-icon, .look-pic" : "svg")];
  const over = (into) => (e) => {
    const el = hover && e.target.closest && e.target.closest(HOVER);
    if (!el || (e.relatedTarget && el.contains(e.relatedTarget)) || document.body.classList.contains("is-dragging")) return;
    const t = icons(el);
    if (!t.length || t.some((x) => gsap.isTweening(x) && !x.hovering)) return; // still arriving
    t.forEach((x) => { x.hovering = true; });
    gsap.to(t, into
      ? { scale: 1.12, duration: 0.4, ease: ease("back.out(3)"), overwrite: true }
      : { scale: 1, duration: 0.4, ease: ease("power3.out"), overwrite: true, clearProps: CLEAR, onComplete: () => t.forEach((x) => { x.hovering = false; }) });
  };
  document.addEventListener("pointerover", over(true));
  document.addEventListener("pointerout", over(false));
})();
