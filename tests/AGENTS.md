# Test instructions

Follow the root AGENTS.md. Tests are part of the production contract.

- Run `node --test` from the root (Node 22+). Deterministic model tests use a fixed local timestamp. Test changes to attributes with baseline, multiple inherited modifiers, invalid ranges, level transitions and undo.
- Test migrations for actual prior schemas, including preservation of profile IDs, XP, timer state, daily redemption IDs, history and configured effective values. A migration must not issue historical coin allowances before the currency existed.
- For stamina, test independent children, pause fractions, offline expiry, recharge after expiry, rate changes and zero-budget start prevention. For ruby currency and V3-to-V4 scaling, test independent wallets, daily allowance, repeat opens, multi-day gaps, negative adjustments, shop affordability, price-stable refunds, and wallet bounds. Test exact gem denominations, XP pieces across variable thresholds, 60-minute nested rings, and optional fragments with capacity/credit/undo.
- Run the browser smoke suite with Chrome installed:
  `npm install --no-save --ignore-scripts playwright-core@1.55.1`
  then `python3 -m http.server 8112 --bind 127.0.0.1` and `node tests/browser.cjs`. Set `CHROME_PATH` when using a nonstandard executable.
- The smoke test exercises 320, 390, 768 and 1440 px, dark/light modes, offline reload, read-only child view, tasks, timers, shop purchases, attribute editing and companion names. Screenshot artifacts go to `layouts/` in CI; inspect them if the visual UI changed. Do not commit screenshots, dependencies or actual family exports.
- Add a regression test when fixing a bug. Do not relax assertions only to make CI pass.
