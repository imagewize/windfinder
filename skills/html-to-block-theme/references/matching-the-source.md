# Matching the source

Read this in step 5, and for every design pass on a finished theme. Paths and steps mean the same as in
`SKILL.md`. Order: parity gate, sentinel, editor gate, design pass.

## Screenshots

Compare screenshots of the source and the site before reporting. Take them with `html-page-review/measure.mjs --screenshot … --full` (fonts and
lazy images loaded, exact width, `file://` and `https://` alike; `frame.html` is the fallback) and slice them into
sections with one `magick … -crop` command each, as `html-page-review` step 2 shows; no
`python3`, `convert` or shell loops for image work.

## Hover and focus

A screenshot shows no hover or focus state, so compare those from the CSS. List the source's
rules with `grep -n -e ':hover' -e ':focus' index.html`, the theme's with
`curl -s https://<site>/ | grep -o ':hover[^}]*}'` (the inline styles WordPress generates from
`theme.json` and block supports) and `grep -n -e ':hover' -e ':focus' <theme>/style.css` (the design
layer), and match them element by element: buttons, navigation, links in cards, contact and
footer, form submit, focus rings. A `theme.json` hover that is missing from the curl output did
not apply. Do not write a DevTools-protocol script or install a websocket library to hover in a
browser, and do not use `node -e`, your own script or `python3` for it. To confirm a hover in a real
browser, run `html-page-review/measure.mjs --hover <selector>` and read the computed colour.

## Parity gate

**Parity gate, before the first sentinel run.** Run `html-page-review/parity.mjs` on the prototype
and the live site. It prints the differences in horizontal scroll, headings (count, text, size,
weight, line height) and, for the selector pairs you name, per width: box size, x offset, y offset
inside its section (a reordered block), markup order, text and background colour, the offset of
the text inside its box (a label at the top of its tap target) and containment (a right edge
passing its parent's content edge or its grid cell, e.g. a content-box date input overlapping
the next field). A pair with equal boxes in a different place, order or colour is still a
difference.

```bash
node <html-page-review skill folder>/parity.mjs file://<project>/index.html https://<site>.test/ --widths 390,820,1280 --pair '.card|.wp-block-group.card'
```

Fix what is wrong in one pass, then start sentinel. Not every line is a fault: `html-page-review`
explains how to read the output.

## Editor gate

**Editor gate, after sentinel passes.** Sentinel proves that the blocks are valid, not that they look
right in the editor. First list the theme CSS that cannot match there, then compare each template you
built with the same template in the Site Editor:

```bash
node <html-page-review skill folder>/editor-css.mjs <theme folder>
node <html-page-review skill folder>/editor-parity.mjs https://<site>.test/ --template <theme-slug>//front-page
```

`editor-parity.mjs` needs `WP_USER` and `WP_PASS` in the environment or in the `.env` that sentinel reads. Causes and
fixes are in `references/troubleshooting.md`, "Editor Parity Gap".

## Design pass

**After the conversion: the design pass.** Run it in two kinds of rounds, never mixed:

1. **Compare, no edits.** Screenshots of the source and the site at 1440px and 390px (open mobile
   menu included), then a numbered list of differences per section: position (x, y within the
   section), size, colour, order and containment — `parity.mjs` reports all of these for the
   selector pairs you name — plus what the source shows, what the site shows, and the file it
   likely comes from. Sorted by how visible, unsure ones marked. The user picks the numbers to
   fix. A compare round is done only after the last edit of the round, when every screenshot
   slice of both pages has been opened side by side at each width — the closed and the open menu
   included. Section heights are not evidence of a match. An "accepted difference" needs both x
   and width measured, not just a height.
2. **Apply the chosen numbers**, edits first, then the checks. Nothing else. End every apply
   round with a fresh `parity.mjs` compare run on both pages — not a re-check of only the
   numbers that were applied.

Measure with `html-page-review/measure.mjs` (boxes and computed styles on the live site at an
exact width, after a click or a hover), on both the source and the site, before and after each
edit. In the report, a layout value you did not measure after the edit is a prediction: write
"expected: 340px wide", not "is 340px wide".
