# A Site the Client Can Edit

Read this while you write markup (names) and when the theme matches its source (handover). A page can match its
design to the pixel and still be one the client cannot change: text inside a template, photos that are theme
files, a list of blocks that all read "Group", a colour that stays when they change it in Styles.

## 1. Name every group

Every `core/group` has a name in `metadata.name`, in templates, parts, patterns and pages:

```html
<!-- wp:group {"metadata":{"name":"Opening hours"},"layout":{"type":"constrained"}} -->
<div class="wp-block-group"></div>
<!-- /wp:group -->
```

- The client sees the name in List View. It prints nothing on the page.
- Say what it is, in the language of the site: `Opening hours`, `Service card`. Not what it looks like (`Dark
  band`, `Row`). Repeated groups may share a name.
- `metadata` is one object. Keep `bindings` or other keys beside the name.
- A pattern with one outer block gives that block the pattern's `Title`, over the name you wrote. So the `Title` is
  a name for the client too: `Opening hours`, not `Section 4`.

## 2. Handover: move the pages out of the theme

**While you build**, the sections are patterns, `front-page.html` points at them, and photos are files in
`assets/img/`. That is easy to check and to change. A theme file cannot hold an attachment ID: it differs per site.

**When the page matches its source and the patterns are final**, do this without being asked, also when
the request is for a "self-contained" theme. That means no starter theme and no plugins, not that the page text stays in the theme:

1. Make `patterns/page-home.php` (slug `<theme>/page-home`, `Inserter: no`) with the same `wp:pattern` references as
   `front-page.html`, in the same order. An existing pattern that holds only the references can be renamed.
2. In `front-page.html`, replace those references with the page's content. Classes that were on `main` for the
   sections go on this block:

   ```html
   <!-- wp:post-content {"className":"acme-sections","layout":{"type":"default"}} /-->
   ```

3. Create the pages. `front:` marks the homepage:

   ```bash
   wp --path="/abs/site" --user=admin eval-file <this skill's folder>/scripts/create-pages.php front:home="Home"
   ```

   It makes the page from the pattern, imports the photos of image, cover and media-text blocks into the media
   library, gives the blocks their attachment IDs, and sets the homepage under Settings > Reading. A page that
   exists is left alone. It lists the images that stay theme files: SVG, and images in blocks of other plugins.
   Import those by hand where the client should be able to replace them.
4. Run `parity.mjs` again. Library images get `width`, `height` and `srcset`, so a rule that sets only an image's width
   also needs `height: auto`. From now on `editor-parity.mjs` takes `--post <ID>` for the homepage.

Say in the report:

- The pages and photos are in the site's database and uploads, not in the theme. A move to production takes both.
- Without a page set as the homepage, this `front-page.html` shows the latest post. Every new site needs step 3.

**Leave the homepage in the template** when there is no local site, or when the theme is a product that must look
finished on activation. Then say that the homepage is edited in the Site Editor, that its photos are theme files,
and give the steps above for later.

Header and footer stay template parts, edited in the Site Editor. A logo is `core/site-logo`.

## 3. Check that a change in Styles reaches the page

The client changes the accent colour in Site Editor > Styles and expects every button to follow. A raw value in the
theme's CSS, or in a block, stays behind. `html-page-review` has the check. It makes the changes in memory and saves
nothing:

```bash
wp --path="/abs/site" eval-file <html-page-review skill folder>/styles-reach.php > /tmp/styles.json
node <html-page-review skill folder>/styles-reach.mjs https://<site>.test/ /tmp/styles.json
```

Fix every `FAIL`:

| Line | Fix |
|---|---|
| `… is the palette colour "x" but does not follow it (set by the theme's CSS)` | `var(--wp--preset--color--x)` in the CSS |
| the same, `(set by the block)` | the slug in the block: `"backgroundColor":"x"`, not `"style":{"color":{"background":"#…"}}` |
| the same, `(set by theme.json)` | `var:preset|color|x` in `theme.json` |
| `Styles > Colors > Headings: the theme's CSS keeps color at …` | move the colour to `styles.elements.heading` in `theme.json` and delete the rule |

A `note` is a value that follows no preset, or an element that the theme's CSS gives another palette colour. Judge it:
a one-off display size may stay, a body size may not. Run the check on one page of each kind, not only the homepage.
