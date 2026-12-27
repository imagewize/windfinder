# Eval: html-page-review parity gate

Tests that [`parity.mjs`](../../skills/html-page-review/parity.mjs) reports the layout faults
that size-only comparison misses (issue #199): position, order, colour, text offset inside the
box and containment. Run it when you change `parity.mjs` or `measure.mjs`, before a release.

`fixture/source.html` is the reference page. `fixture/build.html` is the same page with six
planted faults, one per row of the issue: the menu toggle's word at the top of its 44px box,
story paragraphs indented by `max-width` with auto side margins, the contact image below the
form (`order: 2`), a `content-box` date input 30px wider than its grid cell, a footer padded
twice, and dark instead of muted links. [`expected.json`](expected.json) is the answer key: the
report line each fault must produce.

## Run it

```bash
node evals/html-page-review/run.mjs
```

Deterministic; needs Node 22+ and Chrome, nothing else. It runs `parity.mjs` on the fixture pair
at 390 and 1280px with the pairs from `expected.json`, writes the full report to
`last-report.md` (gitignored) and exits 0 only when every expected fault is reported.

## Change it

Add a fault to `fixture/build.html`, then its entry to `expected.json`: `pattern` is a regular
expression matched against the report line, `width` the report section (`390`, `1280`) or
`"any"`. Do not leave hints in the fixture's comments — the comment naming the fault is fine,
the expected report line is not.

Last recorded run: 6 of 6 faults reported.
