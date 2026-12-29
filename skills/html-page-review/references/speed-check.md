# Speed check of the built site

`/ABS/SKILL/DIR` is this skill's folder, as in `SKILL.md`.

A separate run, on the finished block theme on its WordPress site. Not on an HTML prototype: it
has no WordPress CSS, plugin scripts or media handling, so its numbers do not carry over, and
`perf.mjs` refuses `file://`.

```
node /ABS/SKILL/DIR/perf.mjs https://example.test/
```

It loads the page as a phone on a slow connection (390px, 1.6 Mbps, 150 ms per request, CPU 4x
slower, cache off) and prints JSON: `findings` first, `fail` before `warn`, then the metrics, the
LCP element, what shifted, bytes by type, render-blocking files, scripts, and the fonts of the
first screen. Run one page per call: the homepage, one other page and, with a blog, one post.
Each template loads different CSS and images.

Reading it:

- LCP and TTFB on a local site are for before and after on the same machine. They are not a
  PageSpeed score; run PageSpeed on the deployed URL too.
- Layout shift varies between runs, because it depends on what arrives first. A 0 from one run is
  weak evidence: run a page three times before calling a shift fixed.
- `image-size` on theme-file images: they have no `srcset`, so a phone gets the desktop file. See
  `html-to-block-theme/references/asset-optimization.md`, "Image Optimization".
- A budget that is wrong for a project (a shop, a photo portfolio) is changed with
  `--budget totalKb=1500`, and the report says which limit was changed and why.

A speed fix can break the layout: loading a stylesheet late, for example, makes the page paint
unstyled and then jump. After any fix, run `perf.mjs` again and compare the layout with
`parity.mjs` or full-page screenshots.
