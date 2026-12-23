# Working rules for this repo

## Parallel mode
More than one Claude session pushes to this repo at the same time. Never undo another session's work.

1. **Before any task that changes code or files:** fetch origin and merge `origin/roy` into local `roy`, in the same command as your first step. Skip this for questions and chat. Never reset, discard or overwrite local work.
2. **Push only to the branches the user names.** "push all" means roy, main, adam and default.
3. **Before each push:** fetch that branch, merge it in, test, then push. Never force-push. Never rebase or reset pushed commits.
4. **Copying to main, adam or default:** bring only the new change (cherry-pick or merge). Keep each branch's own label, offline cache name and starting lists.
5. **If both sides changed the same lines:** stop, show the user both versions in plain words, and wait for their choice.

## Branches
- All four branches deploy together to GitHub Pages (`.github/workflows/deploy.yml`, which must stay the same on every branch):
  - `main` → `/`
  - `roy` → `/roy/`
  - `adam` → `/adam/`
  - `default` → `/default/`
- Each branch differs only in:
  - `EDITION` in `index.html` (label, starting lists, keepDeleted)
  - the cache name in `sw.js`
- `CLAUDE.md` and `docs/` are left out of the published site.

## Home Screen widget (roy only)
- The Android widget "Randomizer" reads `/roy/widget-lists/*.json`.
- The deploy builds them with `tools/export-lists.mjs` (on roy only). It opens the app with empty storage and saves each starting list with its rules. Never commit `widget-lists/`.
- If you rename or remove a list, or change how lists store their rules, run `node tools/export-lists.mjs` and check it still writes every list.
