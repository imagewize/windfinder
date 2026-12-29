# Design tokens: `design-tokens.mjs`

`/ABS/SKILL/DIR` is this skill's folder, as in `SKILL.md`.

`design-tokens.mjs` reads the custom properties a page defines on `:root`. With one URL it prints them as
proposed `theme.json` settings. With two it checks the prototype's tokens against the values the live
WordPress site serves:

```
node /ABS/SKILL/DIR/design-tokens.mjs file:///ABS/PROJECT/index.html
node /ABS/SKILL/DIR/design-tokens.mjs file:///ABS/PROJECT/index.html https://site.test/ --map 'color/secondary=tertiary'
```

Values are resolved in Chrome at 390, 820 and 1440 (`--widths` changes that), so `1.0625rem` equals
`17px`, and a fixed size that WordPress made fluid shows up. Font families compare by their first
family only. The comparison sorts every token:

- **Same name, different value:** CSS copied by name gets the wrong value. Fix `theme.json`, or, when
  the rename is deliberate, use the slug it names and confirm it with `--map`.
- **Missing:** neither the name nor the value is on the site. Add it, or leave it when the build does
  not need it.
- **Same value under another name:** fine; use the new name in the design layer.

It exits 1 while something is left to judge and 0 when nothing is. It only sees tokens: a size written
directly in a CSS rule is not checked, and neither is where a token is used. `parity.mjs` and
`measure.mjs` cover the rendered result.
