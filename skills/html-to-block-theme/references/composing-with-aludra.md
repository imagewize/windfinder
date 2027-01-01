# Composing Pages from Aludra Blocks (Mode B)

Read this when the build is **Mode B**: the theme is an Aviendha fork (or another theme on the
Imagewize stack) and the page content comes from the Aludra plugin (`~/code/aludra`). Aviendha
ships no patterns and no content blocks on purpose. The theme provides the palette, typography,
header and footer, and Aludra provides the sections. WordPress.org theme review forbids
theme-registered blocks, which is why the blocks live in a plugin.

**The rule:** every section of the source design starts as an `aludra/*` block. Build a section
from core blocks in two cases only, and name it in the report:

- **Gap:** no Aludra block fits the section.
- **Exception:** a block fits, but nothing of its look would be left. See "Aludra block or core blocks?" in
  step 1.

A Mode B theme whose patterns are mostly `core/group` with a large `style.css`
is a Mode A conversion in the wrong place, even when every check passes.

## 1. Know what the plugin offers. Read it, don't guess.

The plugin is the source of truth. Start with its block catalog, which Aludra generates from the
blocks and patterns themselves (Aludra 2.45+):

```bash
ls ~/code/aludra/docs/catalog.md
```

Read the file. Per block it gives the description, the style variations, the colour slug the block
**starts on** (`main` is dark in the Aviendha palette; `–` means it has no background and shows the
page), its BEM parts, its inner blocks, the colour slugs it reads and every pattern that shows it.
`docs/catalog.json` holds the same data. Without a catalog (an older checkout), list the blocks
with one description each:

```bash
python3 -c "import json,glob; [print(json.load(open(f))['name'], '|', json.load(open(f)).get('description','')[:100]) for f in sorted(glob.glob('$HOME/code/aludra/blocks/*/src/block.json'))]"
```

Aludra's own patterns are the working examples. Each one shows a block's exact saved markup:

```bash
ls ~/code/aludra/patterns/ ~/code/aludra/patterns-dev/
```

`patterns-dev/` holds one example for each block and style variation no shipped pattern shows,
such as the light styles of the dark-by-default blocks and `photo-grid`. It is not in the release
zip, so it exists only in a Git checkout; the catalog lists which file shows what.

`section-*.php` holds one section per block (`section-hero-split.php`, `section-about.php`,
`section-testimonials.php`, …). `page-*.php` shows whole pages, and `carousel-*.php` the carousel
variants.

A starting map from typical page sections to blocks. Check it against the listing above, because
the plugin changes:

| Source section | First choice | Alternatives |
|---|---|---|
| Hero with text and an image or drawing | `aludra/hero-split` | `aludra/hero-banner` (text only, dark) |
| Hero with a full-bleed photo and the text over it | `aludra/hero-photo` (Bottom left, Middle left or Centered style; light, medium or strong overlay). For dark text on a light photo: overlay None together with "Text below the photo", so the text does not land on the subject on phones (Aludra 2.48+) | `aludra/carousel` + `aludra/slide` + `core/cover` for several rotating photos |
| Inline SVG drawing (hero art, a media slot, card art) | `aludra/svg` with `file` (see below) | `core/image` with the `.svg` file, which loses the page's fonts and `currentColor` |
| Key figures under the hero | `aludra/stat-rail` + `aludra/stat-item` | — |
| Project, portfolio or case cards in a **grid** (image + title + meta) | `aludra/feature-cards` | `aludra/carousel` with `slidesToShow` set to the source's column count, no `variableWidth` |
| Project cards that are a **slider** in the source | `aludra/carousel` + `aludra/slide` (see `carousel-portfolio-showcase.php`) | `aludra/photo-grid` (square images, no text) |
| Steps, process, "how we work" | `aludra/service-blocks` (numbered) | `aludra/feature-list-grid`, `aludra/icon-grid`, `aludra/spine-section` |
| About, studio, facts | `aludra/about` | `aludra/split-section` (media + content), `aludra/spine-section` |
| One or more client quotes | `aludra/testimonial-grid` | `aludra/review-profiles` |
| Contact with form | `aludra/contact-section` (form card needs Contact Form 7) | — |
| Closing call to action | `aludra/cta-banner` | `aludra/cta-columns` |
| FAQ | `aludra/faq-tabs` + `aludra/faq-tab-answer` | — |
| Pricing | `aludra/pricing-tiers` | — |

**Inline SVG goes in `aludra/svg`, never in `core/html`.** Since WordPress 7.1 a Custom HTML block in
a pattern loses its content in the editor (imagewize/aludra#87). Save each drawing as a file in the
theme, `assets/svg/<name>.svg`, and point the block at it, with a `label` when the drawing carries
meaning (without one it is decorative, `aria-hidden`):

```html
<!-- wp:aludra/svg {"file":"assets/svg/hero-shop.svg","label":"Drawing of the shop front"} /-->
```

Use `file`, not the `svg` attribute with pasted markup: WordPress strips HTML from block attributes
on save for every user without `unfiltered_html`, so pasted markup disappears the first time an
editor saves the page. The block sanitises the SVG on every render, so `<script>`, `<style>`
elements and `style="…"` attributes are dropped; put presentation in SVG attributes (`fill`,
`stroke`, `font-family`) or in the theme's CSS.

Match the source's **layout**, not only its content: a 3-column grid stays a grid, not a carousel
with one and a half slides visible. Several blocks have style variations (`is-style-night`,
`is-style-light`, `is-style-steps`, …) in their `block.json` `styles`. Many blocks are dark by
default (`hero-banner`, `stat-rail`, `contact-section`, `cta-banner`), so a light source design
needs their `light` variation. List the variations per block:

```bash
python3 -c "import json,glob; [print(json.load(open(f))['name'], [s['name'] for s in json.load(open(f)).get('styles',[])]) for f in sorted(glob.glob('$HOME/code/aludra/blocks/*/src/block.json'))]"
```

### Aludra block or core blocks?

Decide per section, before writing markup. Compare the block (its pattern and `style.scss`) with the source
section on three points:

1. **Frame:** background, border, shadow, bars, hover lift, padding
2. **Heading style:** size, alignment, labels above the heading
3. **Grid:** number and width of columns, image shape

| What the design overrides | Build it as |
|---------------------------|-------------|
| None, one or two of the three | The Aludra block, with a style variation or a little CSS |
| All three | A core-block pattern: the block would be an empty wrapper that you first undo |
| Little, but one missing option causes most of the CSS | The Aludra block now. When other sites would want the option too, propose it to the user as an Aludra pull request |

A block that brings **behaviour** (carousel, tabs, menu, form card) stays an Aludra block, also when all three
change. Never register a custom block in the theme. A layout that comes back on a second or third site is a
candidate for Aludra.

**What it saves, measured once.** On a fashion page with little decoration, three sections were built both
ways with the same pixels as result. The model cards (`feature-cards`, all three points overridden) went from
145 to 98 lines of CSS. The boards (`split-section`) did not get shorter and the contact section
(`spine-section`) went from 50 to 41. So the exception is worth it for a section like the first, and not as a
way to shrink the stylesheet: most of the CSS was the page's own layout. The hero was the third case:
`hero-photo` lacked two options, which became part of Aludra 2.48.

Write the outcome in a table before you build, and put it in the report:

| Section | Block or core | Pattern copied | Why |
|---------|---------------|----------------|-----|
| Hero | `aludra/hero-photo` | `section-hero-photo.php` | fits, Middle left style |
| Models | core blocks | – | frame, heading and grid all differ |

## 2. Copy the wrapper markup. Don't write it from scratch.

Almost every Aludra block is **static**: its `save()` writes the wrapper HTML
(`<div class="wp-block-aludra-hero-split alignfull" style="margin-top:0;margin-bottom:0"><div class="hero-split__inner">…`)
and the content sits in inner core blocks with BEM class names (`hero-split__title`,
`hero-split__lead`). The editor compares the saved markup with what `save()` produces. One missing
class, inline style or wrapper `div` makes the block invalid ("This block contains unexpected or
invalid content").

So for each section:

1. Open the matching pattern: the catalog names it, in `~/code/aludra/patterns/` or `patterns-dev/`.
2. Copy the block from its opening comment to its closing comment.
3. Change only the inner content: headings, paragraphs, images, buttons. Keep the wrapper, the
   BEM class names and the inner group structure.
4. Wrap translatable text in `esc_html_e()` / `esc_html__()`, and image URLs in
   `esc_url( get_theme_file_uri( 'assets/img/…' ) )`. Theme photos need smaller copies for phones:
   `asset-optimization.md`, "Image Optimization".
5. Run sentinel on the pattern (step 5) before going on to the next section.

The few **dynamic** blocks (those with a `render.php` in `blocks/<name>/src/`, such as
`instagram-embed` and `mega-menu`) save only their comment and attributes, and the server renders
the markup.

## 3. Palette: define every slug the blocks read

Aludra's styles use `var(--wp--preset--color--<slug>, <fallback>)`. A slug the theme doesn't define
falls back to Aludra's default colours (rose, cream, olive), so the client's palette shows only in
some places. List the slugs the blocks actually use:

```bash
grep -rhoE "var\(--wp--preset--color--[a-z-]+" ~/code/aludra/blocks/*/src | sort | uniq -c | sort -rn
```

List the source's tokens as ready-made presets with
`node <html-page-review skill folder>/design-tokens.mjs file://<path>/index.html`, and give each slug above
a value from them in `theme.json`. At least these:
`base`, `contrast`, `main`, `primary`, `secondary`, `tertiary`, `accent`, `border-light`, `white`,
`primary-accent`, `main-accent`. When the source design has fewer colours, map several slugs to the
same value and say which in the report (for example `main` = `contrast` for a two-colour design).
Don't keep a second set of slugs named after the source design (`paper`, `ink`, …) next to them.
That gives the Site Editor two names for one colour.

**Write the mapping down, and port colours by value, never by name.** A source design that already
uses `--wp--preset--color--*` names will share some of them with Aludra's slugs while meaning
another colour. In the bakery demo the source's `secondary` was a light cream (`#f5ebd9`) and its
`tertiary` the berry red, while the theme's `secondary` became the muted brown and `tertiary` the
cream. A design-layer rule copied as `var(--wp--preset--color--secondary)` painted the mobile menu
brown, with menu text at 2.35:1. So:

1. Put the mapping at the top of the design-layer block in `style.css`, one line per source token:
   `source --wp--preset--color--secondary #f5ebd9 → theme tertiary`. Mark every name that exists
   in both with a different value.
2. When a design-layer rule needs a source colour, look the token up in that table and write the
   theme slug it maps to. Never copy a `var(--wp--preset--color--*)` from the source as it is.
3. Check it before reporting (step 5).

**The same goes for every `--wp--preset--*` token, not only colours.** A prototype built for the
conversion locks its spacing and type as `--wp--preset--spacing--*` and `--wp--preset--font-size--*`
too, and the design layer copies those names. Two traps, both from the bakery demo, where they
made every padding and gap 25–33% tighter and body text 20px instead of 17px:

- **Spacing slugs the theme does not define.** The source used `spacing--20` to `--80`
  (0.5–6rem); the fork kept the starter's named sizes (`x-small` … `x-large`). WordPress then fills
  the numbered names from its default spacing scale, with other values (0.44, 0.67, 1, 1.5, 2.25,
  3.38, 5.06rem), so `var(--wp--preset--spacing--60)` silently means 2.25rem instead of 3rem.
  Define every spacing slug the source uses in `settings.spacing.spacingSizes`, with the source's
  exact values (next to the starter's named sizes if its patterns use them). A theme slug with the
  same name replaces the generated one. `"spacingScale": { "steps": 0 }` stops WordPress
  generating its own scale at all.
- **Fluid type turns fixed sizes into ranges.** With `settings.typography.fluid: true`, WordPress
  outputs a `fontSizes` entry of `1.0625rem` (17px) as `clamp(14px, …, 20px)`: right in
  `theme.json`, wrong in the browser. When the source uses fixed sizes, set
  `settings.typography.fluid: false`, or `"fluid": false` on each fixed size; a size that is already
  a `clamp()` in the source keeps it.
- **Core's default font sizes win over the theme's.** `fluid: false` alone still served
  `large: 36px` and `medium: 20px` in the bakery demo: WordPress keeps its own default sizes
  (`small`, `medium`, `large`, `x-large`) while `settings.typography.defaultFontSizes` is true,
  its default, and those overrode the theme's sizes with the same slugs.
  `wp eval 'print_r( wp_get_global_settings( array( "typography", "fontSizes" ) ) );'` shows both sets.
  Set `"defaultFontSizes": false` and define every size the design uses in the theme.
- **There are two gaps to close, and `blockGap: "0"` on `main` closes only one.** With
  `styles.spacing.blockGap` set, blocks in a flow layout get that value as `margin-block-start`.
  `"style":{"spacing":{"blockGap":"0"}}` on the template's `main` group removes it between the sections
  inside `main`; no extra CSS is needed. The header, `main` and the footer get the same margin from
  `.wp-site-blocks`, which no block setting on `main` reaches for the footer. Close that one in the
  stylesheet: `.wp-site-blocks > * + * { margin-block-start: 0; }`. Measure the top margin of `main`,
  of the second section and of the footer; each must be 0 where the source's parts touch.

Compare what WordPress serves, not what `theme.json` says (step 5, check 6).

## 4. Port the design layer. Colours are not enough.

Aludra blocks and the Aviendha fork bring their own look: pill buttons, rounded cards, shadows,
monospace eyebrows, dark sections, Aviendha's header with a WooCommerce cart. With only the
palette changed, the page has the client's colours but the starter's design. The source's design
rules have to be moved into the theme as well, in this order:

1. **Write down the source's design rules** from its `:root` tokens and base CSS: border radius,
   shadows, button shape and hover, heading weight and letter-spacing, link style, eyebrow/kicker
   style, section separators (lines, bands), card frames, form fields (labels, borders), and the
   font families. These are facts from the source, like its copy.
2. **Style variations** of the chosen blocks (step 1 above), e.g. `is-style-light` on a block that
   is dark by default.
3. **`theme.json`** for everything it can express:
   - `settings.border.radiusSizes` and `settings.shadow.presets`: replace the starter's values
     (Aviendha's `pill` radius, its shadows) with the source's, e.g. `0` and none
   - `styles.elements`: `button` (shape, colours, `:hover`), `link`, `heading`, `h1`–`h6`.
     Colours go under `color`, also inside `:hover` and `:focus`:
     `":hover": {"color": {"background": "…", "text": "…"}}`. A `"background"` key directly under
     `:hover` is valid JSON, but WordPress ignores it, so the button keeps its colour on hover
   - `styles.blocks["aludra/<name>"]`: colours, spacing, typography and border per Aludra block
   - `settings.typography.fontFamilies`: only the source's families. Remove the starter's (e.g. a
     mono family) **and** every reference to them, or eyebrows keep a monospace fallback
4. **Header and footer parts**: rebuild them from the source's header and footer (site title,
   tagline, navigation, CTA, footer columns). Remove starter-only blocks the client doesn't need
   (WooCommerce mini-cart and account, "Start a project"). Set the site's `blogname` and
   `blogdescription` (`wp option update`), since the header shows the site title.
5. **Plugin output the theme renders** (e.g. the Contact Form 7 form inside
   `aludra/contact-section`): its template must keep the source's visible labels. Placeholders
   instead of labels are an accessibility regression. Four things to know about Contact Form 7:
   - The form template lives in the database (`_form` post meta), not in the theme. Keep a copy in
     the theme (`assets/forms/contact-form-7-<name>.txt`) and document how to load it
     (`wp post meta update <form-id> _form "$(cat assets/forms/<file>.txt)"`), or a fresh install
     gets an empty form.
   - CF7 wraps fields in `<p>` and `<br>`, and `aludra/contact-section` lays the form out as a
     two-column grid with 11px uppercase labels. To get stacked, sentence-case labels, override
     `.contact-section__card form { display: block }`, hide `br`, and reset the label's
     `font-size`, `letter-spacing` and `text-transform`. Use `display: block` on the label (not
     flex), or the required star and the hint land on separate lines.
   - Check the rendered form: the field tops in one row must line up, and the submit button must
     not inherit Aludra's uppercase, arrow icon and `translateY` hover.
   - A form outside `aludra/contact-section` goes in a `core/shortcode` block. If that block sits
     in a pattern that a template includes with `<!-- wp:pattern {"slug":"…"} /-->`, the shortcode
     prints as raw text: the template's `do_shortcode()` runs on its markup before `do_blocks()`
     expands the pattern, and `render_block_core_pattern()` does not run it again. This is core
     behaviour, not a version change. Put the shortcode block in the template itself, or add a
     `render_block` filter to the theme that runs `do_shortcode()` on `core/shortcode` blocks only.
6. **Theme CSS only for what is left**, in one block at the end of `style.css` headed
   `/* <Client> design layer */`, one comment per rule naming the section and why `theme.json` or a
   variation can't do it. Don't edit the starter's own rules in place. Override them in that block,
   so the fork's diff with the starter stays readable.

7. **Specificity.** Aludra's CSS is nested under the block class and, for some blocks, under
   `.wp-block-group.<class>` (e.g. `.wp-block-aludra-testimonial-grid .wp-block-group.testimonial-grid__card`
   at 0,3,0). A rule with fewer classes loses silently: the quote card stayed white with a 12px
   radius, the CTA button kept `border-radius: 10px` and the hero button its drop shadow. Copy the
   block's own selector and add a class (or repeat it). Use `!important` only where the installed
   Aludra rule has it, with a comment saying so. Aludra releases after 2.48.3 drop most of them
   (imagewize/aludra#104), so don't carry them over from an older fork. `carousel` and `mega-menu`
   still use it, as do a few rules that beat inline styles (`cta-columns` and the canvas hero search
   on phones). Check the installed version's `style.scss`, then the computed style in the browser.
8. **Layout classes on grid containers.** A `core/group` with `"layout":{"type":"constrained"}`
   gets `has-global-padding` (56px of side padding inside a full-width block), and its children
   get `margin-inline: auto` and `max-width`, which staircases headings and pulls grid items off
   the left edge. For a group that the design layer turns into a grid (project cards, footer
   columns, a contact intro), omit `layout` entirely. For a row that must not wrap (title + folio
   number), set `"flexWrap":"nowrap"` on the group.
9. **Header.** Brand left and navigation + CTA right is `justifyContent: space-between` on the
   header row, with the navigation and the button inside one inner group. Three siblings in one
   flex row leave the nav next to the brand.

    **Keep the hamburger.** A static prototype usually has no mobile menu: its nav is just a row
    that wraps under 760px. Don't copy that into the part as `"overlayMenu":"never"`, because the
    forked starter's responsive overlay (and its breakpoint CSS) is then dead code and phones get
    a nav row instead of a hamburger. Use `"overlayMenu":"mobile","icon":"menu"`, put the nav
    *after* the CTA in the inner group (the starter's CSS pulls it back in front on desktop), and
    delete the prototype's mobile nav-row CSS. Keep `"never"` only for the footer nav. Check the
    header at 375px and 1280px: hamburger opens the overlay on the former, inline links on the latter.
10. **Scroll-triggered SVG animation.** If the source plays draw-on animations inside SVG files
    loaded as `<img>`, they run when the image loads, so below-the-fold drawings finish before
    they are seen (half-drawn and static in screenshots). Port the source's
    `IntersectionObserver` script to `assets/js/draw-on-scroll.js` and enqueue it with
    `wp_enqueue_script` (footer, `defer`). It swaps below-the-fold images to a placeholder and
    restores the `src` when they scroll into view, and does nothing under reduced motion. Grep the
    source for `IntersectionObserver` before declaring the page done.
11. **Tell users the plugins are required.** In Mode B the homepage is made of `aludra/*` blocks
    (and often a Contact Form 7 form). Without those plugins the blocks render as empty
    placeholders, so the theme must say so: a "required plugins" section in its README and
    `readme.txt`, and the dismissible admin notice from `~/code/winespring/inc/plugin-recommendations.php`
    (copy it, change the namespace, slugs and wording, and `require_once` it in `functions.php`
    inside `is_admin()`).
12. **Three recurring layout faults, and their fixes.** These survive a size-only parity check
    (equal box, wrong place or paint), so check them by name in the design layer and confirm with
    `parity.mjs`, which reports position, order, colour and containment per named pair:
    - **Contact Form 7 inputs:** set `box-sizing: border-box` on them. With the default
      `content-box`, a date input set to `width: 100%` is its padding and border wider than its
      grid cell and overlaps the next field, without any horizontal page scroll.
    - **Core navigation toggle as a text button:** when restyling the hamburger as a word, set
      `align-items: center` on it, or the word sits at the top of its 44px tap target.
    - **`max-width` inside a constrained group:** a child of a `layout: constrained` group gets
      `margin-inline: auto` from core; adding `max-width` on top keeps those auto side margins
      and indents the text instead of capping the measure. Core sets those margins with
      `!important`, so a plain `margin-inline: 0` does nothing: set the group's layout to
      `"justifyContent":"left"` (all its children align left), or for one element write
      `margin-inline: 0 !important`.

**Size as a signal, both ways.** A design layer of hundreds of lines is a reason to look per
section, not proof of a mistake: a page with its own layout needs CSS with any block. Give every section one
comment that starts with its name (`/* Models: … */`) and count the lines per section:

```bash
awk '/design layer/{f=1} f&&/^\/\* /{s=$0; sub(/^\/\* /,"",s); sub(/[:,.*(].*/,"",s)} f{n[s]++} END{for(k in n) print n[k], k}' style.css
```

For the longest ones, check whether a block or variation was skipped, whether the block should have been core
blocks, or whether one missing option causes it (step 1). Put the counts in the report. If the layer is empty while the source has a clear design of
its own, the design layer was skipped, and the page will look like the starter. A `style.css` the
same size as the starter's is not a success by itself.

## 5. Checks

Run each as one command, from the fork's own directory:

1. **Block names exist.** Every `aludra/*` name in the theme's patterns, parts and templates must
   have a folder in `~/code/aludra/blocks/`:
   ```bash
   grep -rhoE "wp:aludra/[a-z0-9-]+" patterns parts templates | sort -u
   ```
   Compare that list with `ls ~/code/aludra/blocks`. A missing name renders as an "unsupported
   block". If `blocks/<name>/build/` is missing or older than `src/`, run
   `npm run build --workspaces --if-present` in `~/code/aludra` first.
2. **The plugin is active** on the local site: `wp plugin list --path="$HOME/code/<site>"` shows
   `aludra` as active (plus `contact-form-7` when `aludra/contact-section` is used).
3. **Sentinel passes** on every pattern. `npm run validate` prompts for a URL and hangs a
   non-interactive agent, and a Valet/local site has no Trellis vault, so pass the site and login as
   flags: `npx sentinel --log --url=https://<site>.test --user=<admin> --pass=<password> patterns/`
   (the local dev login is in the project notes or `AGENTS.md`; ask the user if it is not). See
   `references/forking-a-starter-theme.md`. The site sentinel validates against must have Aludra
   active, or every `aludra/*` block fails. Re-run it after every batch of
   pattern or part changes.
   **Coding standards.** Run `composer install` once in the fork, then
   `vendor/bin/phpcs --standard=phpcs.xml .` and fix what it reports (`vendor/bin/phpcbf` for the
   auto-fixable). A fork that adds PHP (the plugin notice, an enqueue) must stay clean.
4. **The rendered page uses the blocks.** For each block you used, check that its wrapper class
   appears in the HTML of the front page:
   ```bash
   curl -sk https://<site>.test/ -o "$TMPDIR/front.html"
   grep -oE "wp-block-aludra-[a-z-]+" "$TMPDIR/front.html" | sort | uniq -c
   ```

5. **The page looks like the source.** Take screenshots of the source HTML and the local site at
   1440px and 390px wide with headless Chrome, before and after the design pass:
   ```bash
   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --hide-scrollbars --force-prefers-reduced-motion --window-size=1440,6000 --screenshot="$TMPDIR/site-1440.png" https://<site>.test/
   ```
   Run it again with `file://<path>/index.html` for the source. For phones, do not use
   `--window-size=390,…`: headless Chrome on macOS will not go below 500px, so the page is laid out
   at 500px and the screenshot cuts off its right side. Use `html-page-review/frame.html`, which
   shows the page in an iframe at the exact width, with a window wider than that:
   `--allow-file-access-from-files --window-size=600,9000 --screenshot="$TMPDIR/site-390.png" "file:///<toolbox>/skills/html-page-review/frame.html?target=https://<site>.test/&w=390&h=9000"`
   (and `target=file://<path>/index.html` for the source). For long pages crop the full-page screenshot into slices of about 1300px, so each
   section is readable, and look at every slice. Measure what the eye can miss with the browser's
   computed styles: padding on grid containers, the tops of form fields in one row, button radius
   and shadow. List per section what still differs. Passing sentinel and the block checks says nothing
   about the look. If you can't view images, say so in the report and ask the user to compare.

6. **Tokens by value.** Run
   `node <html-page-review skill folder>/design-tokens.mjs file://<path>/index.html https://<site>.test/`,
   with one `--map 'color/<source slug>=<theme slug>'` per deliberate rename in the mapping table. It
   compares what WordPress serves with the source's `:root` and must end with "Nothing to judge", or
   the report says why each remaining line is fine. It does not see which names the design layer
   uses, so check those against the mapping table. By hand, without Node 22: list the preset tokens the design layer uses with
   `grep -o "var(--wp--preset--[a-z-]*--[a-z0-9-]*" style.css | sort -u` (from the design-layer line
   on), and the values WordPress serves for them with
   `curl -s https://<site>.test/ | grep -o -e "--wp--preset--spacing--[a-z0-9-]*: [^;]*" -e "--wp--preset--font-size--[a-z0-9-]*: [^;]*" -e "--wp--preset--color--[a-z0-9-]*: [^;]*" | sort -u`
   (the `: ` matches the definitions only, not the `var(…, fallback)` uses in block CSS).
   Each must equal the value in the source's `:root` (`grep -n -- "--wp--preset--" index.html`), or
   the source value the mapping table names for a colour. A mismatch is a token copied by name, a
   slug the theme does not define, or fluid type. Check that `theme.json` is valid JSON with
   `jq empty theme.json` (allowlisted; `php -r` with `json_decode` asks for approval).
7. **Hover and focus states.** Screenshots do not show them. Every `:hover` and `:focus` rule in the
   source (`grep -n -e ':hover' -e ':focus' index.html`) must have a counterpart in the CSS
   WordPress generates (`curl -s https://<site>.test/ | grep -o ':hover[^}]*}'`) or in the design
   layer (`grep -n -e ':hover' -e ':focus' style.css`). A `theme.json` hover that is missing from
   the curl output did not apply: colours go under `color`, also inside `:hover` (step 4.3).

## 6. Report

Write the report to `conversion-report.md` in the project root as well as in your reply, so it
survives the session; the next run (the design pass) starts from it.

End with:

- A section-to-block table: source section, the `aludra/*` block used (or "core: gap"), the source
  pattern copied, and the style variation.
- The gaps: what the source design has that no Aludra block covers, and how it was built instead.
  These are candidates for a new Aludra block or variation. Don't build one unless asked.
- The palette mapping, including slugs mapped to the same value, and every source token name
  that means a different colour in the theme.
- The design layer: the source's design rules from step 4.1, where each one landed (variation,
  `theme.json` path, or design-layer CSS rule), and the design-layer line count.
- The hover and focus states from check 7, one line per source rule: where it landed, or missing.
- Per section, what still differs from the source after the screenshot comparison.
