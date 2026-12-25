# Code review rules — Harbour

Harbour is a block theme for a small café. The theme folder is what ships.

## Disable core rules
- Enqueued styles carry a version — the files in `assets/css/` have a content hash in their name,
  so `functions.php` passes `null` on purpose.

## Rules
### Patterns
- Colours in patterns come from `theme.json` presets, never from hex values.
  Why: the seasonal palettes swap the preset values; a hex colour keeps the old one.
