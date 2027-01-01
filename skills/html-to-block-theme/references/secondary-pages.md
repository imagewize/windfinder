# Secondary Pages and Blog Templates

Read this when the homepage of a theme is done and the rest of the site has to follow: about,
services, contact, the blog index, category archives, single posts, search and 404. The homepage has
already settled the design, so these pages get **no HTML prototype of their own**. They are composed
in the theme from sections that exist. Make a prototype only for a page whose layout the client has
to choose, and say so first.

## 1. The homepage must be in sections

A page can only reuse what is a pattern of its own. Each homepage section is one file,
`patterns/section-<name>.php` (slug `<theme>/section-<name>`), and the page is a list of references:

```html
<!-- wp:pattern {"slug":"acme/section-hero"} /-->

<!-- wp:pattern {"slug":"acme/section-services"} /-->
```

Is the homepage still one large pattern? Split it first, as its own commit: move each top-level
block with its markup unchanged into a section file, keep the anchors (`anchor` and `id`), and leave the
references in the page pattern. Measure the homepage before and after at 1440 and 390 with
`html-page-review/measure.mjs`: section heights must be equal.

A section used on several pages with the same text (closing call to action, contact details) is
referenced, not copied. A section that needs other text on another page becomes a new section
file: a pattern reference takes no parameters for its content.

**The design layer must work outside the homepage.** Rules in `style.css` that are scoped to a front-page
class (`.acme-front .feature-cards__inner`) leave the same section unstyled on every other page. Scope
them to a class for any page made of sections, `.<theme>-sections`, and put that class on the direct
parent of the sections: `main` in `front-page.html`, and the `post-content` block in the template below.
The same goes for PHP: a script or style loaded on `is_front_page()` only has to load on every page that
has the section.

**Links to an anchor in a section** need a leading slash in every section that can stand on another
page (`/#request`, not `#request`). When a script ties sections together, such as a product card that fills in a
choice in the form further down, click it from another page too: the choice has to travel in the URL
(`/?boat=sloop#request`).

## 2. Plan the pages before writing

Make one table and check it against the brief, before any file:

| Page | Sections in order | Source of each | Facts missing |
|---|---|---|---|

Choose the source in this order:

1. a section of this theme, referenced as it is;
2. a section of this theme, copied to a new file with other content;
3. Mode B: a block from Aludra's page patterns (`~/code/aludra/patterns/page-about.php`,
   `page-services.php`, `page-service.php`, `page-contact.php`, `page-team.php`, `page-pricing.php`).
   Take the blocks that the page needs, never the whole page with its sample content;
4. core blocks, reported as a gap.

Usual content, to cut down to what the brief can fill:

| Page | Sections |
|---|---|
| About | page header, story beside a photo, how we work or what we stand for, call to action |
| Services | page header, services with price or scope, steps, FAQ, call to action |
| Contact | page header, form beside address, hours and phone |

- **A page has a page header, not a second homepage hero.** One H1, one or two lines, at most a small
  photo. Use one `section-page-header-<page>.php` per page, all with the same markup.
- **New photos go straight into `assets/img/`**, then run `scripts/theme-image-sizes.sh` on that
  folder again (`asset-optimization.md`, "Image Optimization").
- **Do not repeat the homepage.** A page linked from a homepage section says more than that section.
- **Never invent facts.** Team names, years, reviews, prices, addresses and certificates come from the
  brief. Show the brief's "to confirm" label where one is missing, and leave out a section that would
  consist of such labels only.
- **No new CSS by default.** A page made from finished sections needs none. A rule that is needed goes
  into the design layer with a comment that names the page; more than a few means the wrong section
  was chosen.

## 3. Build all pages, then check once

1. Write the section files and one `patterns/page-<slug>.php` per page, holding references only.
2. Create all WordPress pages in one command. Each page gets the blocks of its pattern
   `<theme>/page-<slug>`, with the references expanded and the photos imported into the media library, so
   that the client can edit both on the page itself (`client-editing.md`). A page whose slug exists is left alone; ask before you replace its content.

   ```bash
   wp --path="/abs/site" --user=admin eval-file <this skill's folder>/scripts/create-pages.php over-ons="Over ons" contact="Contact"
   ```

   From then on the page holds its own copy: a later change to a pattern does not reach it. So get the
   patterns right first, or, on a local site where nobody has edited the page, delete it and run this again.
3. Give these pages their own template, `templates/page-sections.html`, listed under `customTemplates` in
   `theme.json` (before step 2, `create-pages.php` assigns it when it exists). It has no title, because the page
   header holds the H1. Keep `page.html` for plain text such as a privacy policy, which needs its
   paragraph spacing:

   ```html
   <!-- wp:group {"metadata":{"name":"Page"},"tagName":"main","style":{"spacing":{"blockGap":"0","margin":{"top":"0"}}},"layout":{"type":"default"}} -->
   <main class="wp-block-group" style="margin-top:0"><!-- wp:post-content {"className":"acme-sections","layout":{"type":"default"}} /--></main>
   <!-- /wp:group -->
   ```
4. Replace the homepage's anchor links in the header and footer with links to the new pages where a page
   now covers the subject. Check that the menu still fits on one line just above its breakpoint.
5. Run the checks once for the whole batch: `php -l`, PHPCS, one sentinel run over `patterns/` and
   `parts/`, then every page at 1440 and 390 (status 200, one H1, no horizontal scroll, section
   boundaries inside the rhythm budget, a screenshot that you look at). Collect the faults, fix them in one
   pass and run once more. A shared section is judged once, not on every page.

## 4. Blog templates

Aviendha and Winespring ship a designed `single.html`, but the blog index, archive, search and
404 page are plain, the first two without a page title. In a fork, replace those four with the bundled ones:

```bash
node <this skill's folder>/scripts/blog-templates.mjs --theme=/abs/project/theme-acme --title="Nieuws" --lang=nl
```

It writes `home.html` (blog index), `archive.html` (category, tag, author and date) `search.html`: a
title band and a responsive grid of post cards with pagination, in the theme's own colours, sizes and
radius. `404.html` gets the same title band with a search field. It adds one block to `style.css`. It stops without writing when `theme.json` lacks a preset
that the templates use, and leaves a customised template alone unless you pass `--force`. `--lang` is `en` or `nl`;
for another language run it in `en` and translate the few words in the templates.

Then:

- Set a posts page: the homepage as `page_on_front`, an empty page as `page_for_posts`, and
  `show_on_front` to `page`. The blog index does not exist without it.
- Read `single.html`, `404.html` and `search.html` for the starter's leftover English text and sample call to
  action. Remove the avatar, author card or comments when the site does not use them.
- Test with content: on a local site, add at least one more post than `posts_per_page`, with and
  without a featured image, one long title and one category description. Give the posts an
  author and an excerpt: `single.html` shows both, and without an excerpt it repeats the first lines. Name them "Demo: …" and delete
  them before launch. An empty blog proves nothing.
- Check the blog index, its page 2, a category, a single post, search with and without results, and an
  unknown address (must give status 404), all at 1440 and 390.
- No blog in the brief? Skip the posts page, the menu item and the demo posts, and still check
  the 404 page.

## 5. Report

The page table with what was used, new sections, CSS lines added, facts still missing, the measured
checks per page, and what you did not check.
