# Open-licence matches for commercial fonts

Most systems in the catalog use fonts that a client theme may not bundle. Match them by **character**, not
by name: contrast between thick and thin, width, the shape of the letters and how the font behaves at
large sizes. A popular free font in place of the real match is what makes different sites look the same.

Every font in the right-hand columns is OFL-1.1 and has woff2 files on [Fontsource](https://fontsource.org)
(checked 2026-12-26). `opsz` means an optical size axis: load it, and leave `font-optical-sizing` on `auto`.

**How sure is the match?** "Compared" means both fonts were set next to each other. "By class" means the
commercial font was not available to compare, so the match rests on the type of font. Look at the result
before you decide.

## Serifs

| Commercial | Use | Why, and what to watch | Match |
|------------|-----|------------------------|-------|
| Didot; Walbaum, Ambroise | Bodoni Moda (`opsz`) | Same high contrast and near-equal width. Without `opsz` the thin strokes are too heavy in headlines and too thin in text | Didot compared, others by class |
| Roslindale Condensed, ITC Garamond Condensed, Serrif Compressed | Instrument Serif | Tall and narrow. One weight only: do not set it bold | By class |
| Tiempos Headline, Heldane Display | Source Serif 4 (`opsz`) | Sturdy newspaper serif; wide range of weights | By class |
| Financier Display, Lyon, Reckless, Sanomat, Henderson serif | Newsreader (`opsz`) | Light weights work at large sizes; good italic | By class |
| GT Super Display, Noe | DM Serif Display, or Gloock | Strong contrast with sharp serifs. One weight only, heavy: headlines, not text | By class |
| Canela, Saol Display | Cormorant | Thin and elegant. Small letters: set it larger and never as body text | By class |
| Times-like (PS Times) | Libre Caslon Display | Narrow and light, headlines only; body in Libre Caslon Text | By class |
| Optima; Canto Roman | Marcellus | Flared strokes without real serifs. One weight, no italic. Ysabeau when more weights are needed, but it is lighter | Optima compared, Canto by class |

## Sans-serifs

| Commercial | Use | Why, and what to watch | Match |
|------------|-----|------------------------|-------|
| Helvetica Now, Helvetica Neue, Neue Haas Grotesk | Inter Tight | Same even shapes, about 5% narrower at the same size | Compared |
| Suisse Intl, ABC Diatype, Aeonik, Basel Grotesk | Instrument Sans, or Geist | Slightly more character than Helvetica | By class |
| Neue Montreal, Saans, Europa-Grotesk | Host Grotesk, or Schibsted Grotesk | Wider and a little quirky; the & of Host Grotesk stands out | By class |
| Maison Neue, Ginto, FT Base, GT Eesti, Lettera Text | Hanken Grotesk | Neutral, friendly, reads well small | By class |
| Avenir, Avenir Next, Whitney | Nunito Sans | Almost the same width and shapes as Avenir Next | Avenir Next compared, Whitney by class |
| Futura, Futura PT | Jost | Same geometric skeleton, somewhat lighter: go one weight up | Compared |
| Gotham | Montserrat | Wide capitals. Very common: consider Figtree | By class |
| Euclid, GT Walsheim | Outfit | Round and geometric. No italic | By class |
| ABC Solar and other very heavy display fonts | Bricolage Grotesque 800 (`opsz`, `wdth`) | Heavy with visible notches. No italic | By class |

## Condensed and monospaced

| Commercial | Use | Why, and what to watch | Match |
|------------|-----|------------------------|-------|
| Trade Gothic Condensed, Toronto Gothic | Oswald, or Barlow Condensed | Oswald is heavier; Barlow Condensed has an italic and more weights | By class |
| Mangogrotesque, Knockout, Druk | League Gothic (narrow), or Anton (heavy) | Capitals at very large sizes only | By class |
| GT America Mono, Maison Mono, Aeonik Mono, Diatype Mono, Arket Mono | DM Mono, or Geist Mono | DM Mono is softer and stops at weight 500 | By class |
| GT Alpina Typewriter | Courier Prime | Typewriter feel, but wide: keep it to short texts | By class |

## Files

For a quick mock-up, link the file from Fontsource's CDN. Fixed weight, then variable with one axis:

```
https://cdn.jsdelivr.net/fontsource/fonts/instrument-serif@latest/latin-400-normal.woff2
https://cdn.jsdelivr.net/fontsource/fonts/inter-tight:vf@latest/latin-wght-normal.woff2
https://cdn.jsdelivr.net/fontsource/fonts/bodoni-moda:vf@latest/latin-opsz-normal.woff2
```

For the real page, download the files into the project. A theme bundles its own fonts.

A font that is not in these tables: search [fontsource.org](https://fontsource.org), check the licence on its
page, and set it next to the original (or a picture of it) before you choose.
