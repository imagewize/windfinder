---
name: real-browser-control
description: "Drive the user's real, logged-in Chrome from the agent via Real Browser MCP (local MCP server + MV3 extension over a localhost WebSocket — no debug port, no cloud relay): verify in the browser that is already past SSO, read open tabs, use existing sessions. MIT, adapted from ofershap/real-browser-mcp."
user-invocable: true
license: MIT
metadata:
  version: "1.4.0"
  source: "github.com/ofershap/real-browser-mcp skills/real-browser-control @ 173c964c3df3ea247a7b65ef519f664771709f12 (MIT, LICENSE copied alongside)"
---

# Real Browser Control (Real Browser MCP)

Drive the user's **actual** Chrome profile through [Real Browser MCP](https://github.com/ofershap/real-browser-mcp): a local MCP server plus an MV3 Chrome extension talking over a localhost WebSocket. Not a headless browser, not Playwright's fresh Chromium, not a cloud agentic browser — the agent talks MCP, the user's real Chrome executes, and sessions stay on the machine.

Chrome 136+ blocks `--remote-debugging-port` on the default profile, so CDP attach to an everyday logged-in Chrome fails or forces a throwaway profile that loses logins. The extension path works on the default profile, with cookies, SSO and open tabs intact.

## When to use vs alternatives

| Need | Real Browser MCP | Headless Playwright MCP | Cloud agentic browser | Chrome DevTools MCP (CDP) |
| ---- | ---------------- | ----------------------- | --------------------- | ------------------------- |
| Human's existing logins / SSO | Yes | Replay or inject state | Separate login | Hard on default profile after Chrome 136 |
| Tab already open with the bug | Yes | New window | Remote session | Attach path dependent |
| CI / repeatable clean runs | No | Yes | Sometimes | Weak fit |
| Local agent verify loop | Yes | Cold start | Not local | Debugging-oriented |

## Setup (Vibe)

Two parts: the MCP server (local stdio process) and the Chrome extension (executes in your real Chrome). **Recommended: install both from the pinned source, not the store** — the store listing has a thin review base, the repo is MIT and auditable.

1. Clone and pin the source (audited at this commit — no external URLs, WebSocket only to `ws://localhost`, no fetch/XHR/beacon):

   ```bash
   git clone https://github.com/ofershap/real-browser-mcp.git ~/code/real-browser-mcp
   git -C ~/code/real-browser-mcp checkout 173c964c3df3ea247a7b65ef519f664771709f12
   npm --prefix ~/code/real-browser-mcp install
   npm --prefix ~/code/real-browser-mcp run build
   ```

2. Load the extension from source:
   - Open `chrome://extensions`, enable **Developer mode** (toggle, top right).
   - Click **Load unpacked** and select `~/code/real-browser-mcp/extension/`.
   - Click the Real Browser MCP icon in the toolbar: **green dot = connected** to the local server, gray = waiting for the server.
   - Alternative: the Chrome Web Store listing ("Real Browser MCP", ID `fkkimpklpgedomcheiojngaaaicmaidi`) packages the same code.

3. Add the MCP server to `~/.vibe/config.toml`, running the audited build from the clone:

   ```toml
   [[mcp_servers]]
   name = "real-browser"
   transport = "stdio"
   command = "node"
   args = ["/Users/jasperfrumau/code/real-browser-mcp/mcp-server/dist/index.js"]
   ```

   (The published package is the alternative: `command = "npx"`, `args = ["-y", "real-browser-mcp@1.4.0"]`.)

4. Restart Vibe, or `/mcp` reconnect in a running session. The server listens on `ws://localhost:7225` by default. Confirm the bridge with the `browser_tabs` tool (action `list`) — it only answers once the extension shows green.

## Tools

| Tool | When to use |
| ---- | ----------- |
| `browser_navigate` | Open a URL in the active tab |
| `browser_tabs` | List, create, focus or close tabs |
| `browser_run_action` | **Start here on JS-heavy apps (Google, GitHub, SPAs).** Run a JS action object `{name, execute(params)}` via CDP. Returns the result directly and bypasses CSP — use it to read values, scrape tables, paginate and click (query + click in one call) |
| `browser_snapshot` | Accessibility tree + refs (default first step on simple pages) |
| `browser_screenshot` | Visual proof; heavier than snapshot |
| `browser_click` / `browser_click_text` | Act on a ref or visible text |
| `browser_type` | Fill inputs (contentEditable needs care) |
| `browser_press_key` | Enter, Escape, shortcuts |
| `browser_scroll` / `browser_wait` | Lazy feeds, SPAs, overlays |
| `browser_text` / `browser_find` | Read content or locate elements (innerText — misses shadow-DOM text) |
| `browser_console` / `browser_network` | Debug failures |
| `browser_evaluate` | The extension wraps the input as a function body, so a bare expression returns `{success:true}` with no value (upstream issue #91). Write `return location.href`, not `location.href`. Prefer `browser_run_action` for anything longer |
| `browser_handle_dialog` | Register before alert/confirm/prompt |

## Workflow

1. `browser_tabs` → confirm connection; focus the tab the user cares about.
2. Stay on the current page when the task lives there; navigate only when needed.
3. `browser_snapshot` (optionally scoped with `selector`) → collect refs.
4. Interact via refs (`browser_click`, `browser_type`, `browser_click_text` for menus).
5. After navigation, scroll or overlay: snapshot again — refs go stale.
6. Dropdowns: click trigger → wait ~400 ms → read menu → click option.
7. Verify with a snapshot or `browser_text`, not a screenshot alone.
8. Budget: if the same call fails or no-ops twice (a click that does not change the page, a read that returns no value), change tool instead of retrying — go to `browser_run_action`. A paging loop belongs inside one `execute` (scrape → click → wait, repeat), not one tool call per page; a Dec 19 run burned ~85 calls on `browser_evaluate` reads and Next-page clicks that never advanced.
9. Batch: plan a whole read as one sequence of calls (one driver `--calls` file or one program), and wait on selectors — `browser_wait({ selector, state: "attached" })` — instead of fixed `delay`s. Many small calls with fixed waits make the extension flap disconnect/reconnect; on a cold start, `scripts/real-browser-driver.mjs` already retries while the extension reconnects (backoff up to 30 s).

## Exports first — read data from disk, not from the DOM

When a site offers an export (GSC EXPORT → Download CSV/Excel, analytics CSVs, …), try it once and read the file from disk — a file that lands is faster and more reliable than a scraped JS table. **A JS click does not download:** in two runs (Dec 19) clicking the export item from inside `browser_run_action` produced no file. The extension calls `Runtime.evaluate` without `userGesture: true`, so Chrome blocks the download (upstream issue #92). Open the menu inside `run_action`, then click the item with `browser_click` / `browser_click_text` (a trusted `Input.dispatchMouseEvent`) — untested, so this is still one attempt. Cap it at one attempt (about three calls). Flow: open EXPORT, then click the download item with `browser_click_text` right away (menus can close between calls, so do not pause), wait, then verify the file landed (`ls -lat ~/Downloads`) and copy it into the repo (e.g. `results/gsc/…`). If nothing lands after one attempt, do not retry — fall back to the scrape playbook below and write the CSV yourself from the scraped rows.

## GSC / JS-heavy app playbook (learned Dec 19, 2026)

- GSC tables are plain `tr`/`td` in the light DOM; `role="table"` exists only in the accessibility tree, and `browser_text` (innerText) misses shadow-DOM content. Scrape with `browser_run_action`:
  `[...document.querySelectorAll('tr')].map(tr => [...tr.querySelectorAll('td')].map(td => td.textContent.trim()).join('|'))`
- Snapshot refs go stale on every re-render of a live SPA — never click a ref from an older snapshot. Query the element and click it **atomically in one `run_action`**.
- Menus and listboxes (EXPORT, rows-per-page) close between tool calls: open → wait ~1 s → click the item, all inside one `execute: async function() { … }`.
- Rows per page: click `[aria-label*="rows per page"]`, then the visible `[role="option"]` with text `500` — one view then holds all rows (346 queries in a single scrape).
- Pagination: click `button[aria-label="Next page"]` via `run_action` (ref/selector clicks silently no-op on this button). Check the row count first: if every row already fits on the 500-row page there is nothing to paginate (a run clicked Next ~12 times for no effect). Otherwise loop scrape → click → wait until the button is disabled.
- Set the report directly in the URL: `…/performance/search-analytics?resource_id=…&num_of_days=28&breakdown=page|query` — no radio clicking.
- Save scraped data as CSV following the repo's export convention (`results/gsc/imagewize.com-Performance-on-Search-YYYY-MM-DD/{Pages,Queries}.csv`, header `Top pages,Clicks,Impressions,CTR,Position`) so later reads diff on disk.

## Defaults and guardrails

- If the Claude-in-Chrome tools (`mcp__claude-in-chrome__*`) are available in the session, prefer them for read-only scraping of JS-heavy apps; they were markedly faster than this extension in the same task.
- **Read-only first on authenticated surfaces** (search consoles, admin panels, inboxes, dashboards): read before any click; never submit forms, post, send, delete or change settings unless the user's prompt explicitly asks for that action.
- Prefer `browser_run_action` for reading values — it returns results and bypasses CSP, so it works on Google/GitHub. `browser_evaluate` needs an explicit `return` (see the tools table). Use `browser_snapshot` for interaction refs and re-snapshot after every DOM change.
- Never close tabs you did not create; never leave the user's work tab without saying so.
- Large pages: scope the snapshot with `selector`.
- Social feeds: scroll 2000–3000 px, wait ~2 s, re-snapshot.

## Packaging note

Upstream also ships `plugin.json` / `mcp.json` / `server.json`, so the repo can be installed as an Agent Plugins 1.0 plugin (e.g. symlinked into `~/.vibe/plugins/`) or from the MCP registry. This skill deliberately does not: the plugin's `mcp.json` runs `npx -y real-browser-mcp` (latest published), while the setup above pins the audited clone at `173c964c…` for both the extension (load unpacked) and the server (the `[[mcp_servers]]` entry). Do not vendor a copy of the upstream repo into this toolbox either — it is MIT and actively maintained, so a copy would drift from upstream; the pinned clone outside this repo already carries the upstream `LICENSE` (recorded in `metadata.source`, `docs/sources.md`, `NOTICE.md`).

## Error scenarios

| Symptom | Action |
| ------- | ------ |
| `Chrome extension not connected` on the first call | Cold start: wait ~5 s and retry once before asking the user. It reconnected on its own in the Dec 19 run. |
| First call on a signed-in site blocked by the client's approval prompt | Vibe's smart-approve flags reads of authenticated pages as sensitive. Approve it (or add the site to the approved list); it is not a skill or extension fault. |
| `run_typescript` wrapper fails on `setTimeout` | Vibe's program sandbox rejects zero-delay timers. Use a nonzero delay or `browser_wait`. |
| Tools fail / timeout | Extension disconnected. Ask the user to open the popup (green ON) and check the WebSocket port matches. |
| Extension flapping (connect/disconnect cycles) | Usually self-inflicted: too many small calls with fixed `delay` waits. Batch calls, wait on selectors, and let the driver retry cold starts. |
| Wrong page or account | `browser_tabs` list + focus; confirm work vs personal Chrome profile. |
| Stale ref errors | Re-run `browser_snapshot` after DOM changes; on live SPAs prefer query+click inside one `browser_run_action`. |
| `browser_evaluate` returns `{success:true}` with no value | The input has no `return`: write `return <expr>`, or use `browser_run_action`, which returns the action result directly. |
| Menu/dropdown closed between calls, or a ref click does nothing | Open → wait → click inside a single `browser_run_action`; re-query the element in the same call instead of reusing a stale ref. |
| EXPORT click produced no file (seen twice, Dec 19) | A JS click has no user gesture, so Chrome blocks the download. Do not retry the menu from `run_action`; try `browser_click_text` once on the item. Verify with `ls -lat ~/Downloads`; if missing, scrape the table via `run_action` and write the CSV from the rows. |
| `browser_evaluate` blocked by CSP | Stop evaluating; use `browser_run_action` (bypasses CSP) or snapshot + click/type. |
| contentEditable did not update | Reload the page and re-type; do not rely on `clear: true` alone. |
| User asked for CI automation | Recommend a headless Playwright MCP run instead, not this skill. |
