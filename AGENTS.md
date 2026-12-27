# AGENTS.md – Levelbande

## Project intent

Levelbande is a German-language, mobile-first family reward app. Parents configure children, activities, attributes, levels and a virtual reward shop. Children see their companions, XP/heart containers, stamina and pocket money. The child view is **read-only**, not an authentication boundary. Never add real financial transactions, advertising, external accounts, tracking or public child data. UI is an original woodland-adventure design; use original or appropriately licensed assets, not recognizable assets from existing games.

## Repository map

- `index.html`: static entry point, header, main, dialog, alarms and toast containers.
- `model.mjs`: single source of truth for state, IDs, attribute registry, level calculation, timers, wallet, shop purchases, history, validation and migrations. Keep logic DOM-independent.
- `views.mjs`: escaped HTML templates for parents and children, forms and reusable UI pieces. Render from model state; do not duplicate reward or rank calculations.
- `app.mjs`: application lifecycle, UI navigation, delegated click/submit handlers, localStorage, cross-tab reconciliation, notifications and clock updates.
- `style.css`: light/dark theme, responsive layouts, original stamina HUD, hearts, task tiles, companion scenes and forms.
- `icons.mjs`, `assets/`: bundled icon set, original illustrations and fonts. Keep assets local.
- `alerts.mjs`: notification permission, sound/vibration, wake lock. Browser/OS limits apply.
- `sw.js`, `manifest.webmanifest`: offline assets and installable app metadata. Update cache version on release; include new assets in the precache list.
- `tests/`: Node unit tests and Chromium smoke tests; see `tests/AGENTS.md`.
- `.github/workflows/check.yml`, `pages.yml`: verification and deployment from main to GitHub Pages. No bundler or runtime framework.

## State model and extension points

Current schema is **version 3**, stored under `levelbande.v3`. Older data are read in order (v2, then v1), validated, migrated and written to the new key; never overwrite or delete the original key automatically. JSON import accepts both older versions after validation. Persistent state is user-owned and local to the browser. Do not commit any exported family data. Keep migrations deterministic with respect to the supplied timestamp and idempotent on current-version inputs.

- `attributes[]`: stable UUID, kind, name, integer base value and optional unit. `attributeTypes` defines labels, units and valid ranges; `systemAttributes` binds fixed system capabilities to stable IDs. System attributes are required and may only have their base value edited, not be deleted. Custom attributes are either daily redeemable quotas or display-only numeric values.
- `TIME`: maximum playable stamina in minutes. Child `balance` is the current accumulated stamina in **milliseconds**, not the attribute's cap.
- `RECHARGE`: minutes of pause needed to regenerate one minute of stamina. Smaller values regenerate faster.
- `CURRENCY`: daily virtual coin income, not current coin balance. Each child has `wallet` and monotonic local-calendar `coinDay`. Coins persist and are credited once per calendar day; offline gaps are credited at the current effective rate. No real-money conversion.
- `levels[]`: ascending **total** XP thresholds starting at 0 XP plus sparse signed integer `mods` keyed by attribute UUID. Level 0 is configuration only; playable Level 1 starts at 0 XP. Effective value = base + all modifiers through the current level. `valuesAt` and `rank` are the only calculation entry points. `attributeIssues` validates every level, including the baseline; removing a custom attribute also removes its modifiers. Adding a new system attribute requires model bindings, versioned migration, validation, editor support, documentation and tests.
- `children[]`: profile ID, name, age, sex, companion type/name, XP, stamina balance, timestamp `anchor`, recharge remainder `carry`, running flag, daily quota redemptions, date, and wallet fields. Heart containers represent level, not health or XP deductions; show compact count for very high levels.
- `tasks[]`: repeatable task definition, XP, bonus minutes, bonus coins, icon and UUID. `grant` applies XP first, then effective cap and actual credited bonuses. No XP penalty for running out of stamina. Currency and stamina are separate resources.
- `shop[]`: virtual reward definition (UUID, name, positive integer price and icon). Parents approve purchases. `purchase` validates affordability, debits the child's wallet, and logs the historical price. Editing or deleting products must not rewrite history. Daily quotas are separate from paid shop rewards.
- `history[]`: latest first, max 3000 entries. Record actual credited/debited amounts, not requested ones. Undo is limited to the last reversible task/gift/purchase/manual coin entry per child. A purchase refund uses the recorded price, not the current shop price. Daily allowance records are not automatically reversible.

### Time and storage invariants

Call `sync()` before mutating state. `settle` accounts for time based on timestamps, not on the number of UI ticks; it consumes while running, records expiry once and recharges subsequent resting time. Pauses preserve fractional recharge. `rebaseCarry` preserves percentage of an unfinished recharge interval if the effective rate changes. A reduced cap may clip stamina; positive bonuses must never be logged as negative. Neither stamina nor wallet may be negative. Clock rollback must not credit the same daily allowance twice. Daily allowance uses local calendar dates rather than dividing elapsed milliseconds by 24h (DST). Persist on changes and before rendering. Keep the timer and wallet independently testable. OS suspension may delay browser notifications; the timer is not a console lock.

## UI and engineering conventions

- German visible strings, straightforward labels, mobile-first touch targets. Maintain existing parent/child separation, offline operation and dark mode. Use `esc` for all user-controlled HTML text/attributes, including names and units.
- Do not silently regenerate IDs, reset XP/budget, overwrite valid backups or hardcode personal details. Use versioned migrations for new stored fields and validation of imported data.
- Prefer small cohesive changes; avoid introducing a build step or a runtime dependency without a clear need. Preserve the static GitHub Pages relative URL structure.
- Update the model, views, controller and tests as appropriate for new attributes. Avoid one-off numbered level fields or parallel absolute limit arrays.
- Before completing work: run `node --test`, `git diff --check`, check mobile (320/390 px) and desktop, both themes and child mode. Prefer a CI browser run over claiming testing that did not occur. Browser tests use Playwright Core with installed Chrome.
- Release via main with the cache version bumped. GitHub Actions checks and Pages publication must succeed; report actual deployment status. The site is at https://kevni92.github.io/level-app/.
