// Writes the app's starting lists as JSON for the Home Screen widget:
//   widget-lists/index.json       the lists, in the app's order
//   widget-lists/<slug>.json      one list with its options and rules
// It opens index.html in headless Chrome with empty storage, so the app seeds its lists and
// runs its updates exactly as on a new phone, then reads them back.
// Run from the branch folder: node tools/export-lists.mjs
// The deploy (.github/workflows/deploy.yml) runs it for roy only, and goes on if it fails.
import { createRequire } from "node:module";
import { existsSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const load = (name) => { try { return require(name); } catch { return null; } };
const pw = load("playwright-core") || load("playwright");
if (!pw) throw new Error("Needs playwright-core: npm i --no-save playwright-core");

const root = process.cwd(), page = resolve(root, "index.html"), out = resolve(root, "widget-lists");
const chrome = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));
const browser = await pw.chromium.launch(chrome ? { executablePath: chrome } : {});
try {
  const tab = await (await browser.newContext({ serviceWorkers: "block" })).newPage();
  const errors = [];
  tab.on("pageerror", (e) => errors.push(e.message));
  await tab.goto(pathToFileURL(page).href);
  await tab.waitForFunction(() => typeof db === "object" && db && Array.isArray(db.lists) && db.lists.length > 0, null, { timeout: 30000 });
  // Each category's options as the app rolls them: linked lists folded in, switched-off options left out.
  const lists = await tab.evaluate(() => {
    const keep = ["follow", "weights", "often", "unique", "rare", "grow", "starts", "levels", "fit"];
    const tidy = (o) => JSON.parse(JSON.stringify(o));
    return db.lists.map((l) => {
      const base = { name: l.name, emoji: l.emoji || "", type: isMulti(l) ? "multi" : "single" };
      if (!isMulti(l)) {
        const items = activeItems(l);
        const badges = {}, notes = {};
        items.forEach((it) => {
          const b = badgesOf(l, it); if (b.length) badges[it] = b;
          if (l.notes && l.notes[it]) notes[it] = l.notes[it];
        });
        return tidy({ ...base, items, weights: l.weights, rare: l.rare, badges, notes });
      }
      const cats = l.cats.filter((c) => !c.off && catOptions(c).length).map((c) => {
        const items = catOptions(c), badges = {};
        items.forEach((it) => { const b = optionBadges(l, c, it); if (b.length) badges[it] = b; });
        const own = Object.fromEntries(keep.filter((k) => c[k] != null).map((k) => [k, c[k]]));
        const lk = linkedList(c);
        if (lk && lk.weights) own.weights = { ...lk.weights, ...(c.weights || {}) };
        return { name: c.name, items, badges, ...own };
      });
      return tidy({ ...base, cats });
    });
  });
  if (errors.length) console.warn("Page errors:", errors.join(" | "));
  const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "list";
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const index = [], used = new Set();
  // `fit` tables repeat the same lists of options many times: each distinct list is stored once
  // in `pool`, and a table row holds its number in the pool. The widget puts them back.
  const pack = (l) => {
    if (!l.cats) return l;
    const pool = [], at = new Map();
    const ref = (arr) => { const k = JSON.stringify(arr); if (!at.has(k)) { at.set(k, pool.length); pool.push(arr); } return at.get(k); };
    l.cats.forEach((c) => Object.values(c.fit || {}).forEach((t) => Object.keys(t).forEach((p) => { t[p] = ref(t[p]); })));
    return pool.length ? { ...l, pool } : l;
  };
  for (const l0 of lists) {
    const l = pack(l0);
    let s = slug(l.name);
    while (used.has(s)) s += "-2";
    used.add(s);
    const text = JSON.stringify(l);
    writeFileSync(resolve(out, s + ".json"), text);
    index.push({ name: l.name, emoji: l.emoji, type: l.type, file: s + ".json", bytes: Buffer.byteLength(text) });
  }
  writeFileSync(resolve(out, "index.json"), JSON.stringify({ lists: index }));
  index.forEach((x) => console.log(`${x.file}  ${(x.bytes / 1024).toFixed(1)} KB`));
} finally {
  await browser.close();
}
