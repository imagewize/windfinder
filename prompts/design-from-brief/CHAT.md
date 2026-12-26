# Design from a brief: chat apps

For Claude, Le Chat, ChatGPT and other chat apps. A chat cannot load the Windfinder skills or measure
the page, so the rules that matter are in the prompt itself. Working in Vibe or Claude Code? Use
[`CLI.md`](CLI.md).

1. Fill in the [brief](BRIEF.md).
2. Paste the prompt below into a new chat, with the brief at the end. Attach your photos if the app
   takes images.
3. Save the result as `index.html`, with your photos in `images/` next to it, and open it in a browser.

```
You are a senior web designer. Build the page in the brief at the end as one self-contained HTML file with embedded CSS. It will later become a WordPress block theme, so structure and naming matter.

Before the code, state in a few lines: your assumptions, the design direction and why it suits this business, and the one memorable thing about the page. Do not ask questions unless the brief contradicts itself.

DESIGN
- Choose one direction that comes from this business: its material, trade, place or customers. If the page would still fit another company after changing the name, choose again.
- One accent colour with a clear job. One or two font families, open licence, on Google Fonts.
- Vary the section layouts. Do not make every section a row of three equal cards.
- Avoid these defaults: purple or blue gradients, glass effects, a small uppercase label above every heading, icons in tinted squares, emoji as icons, everything centred, a fade-in on every block.

CONTENT
- Real copy in the language of the brief. No lorem ipsum, no "replace this" text.
- Use the facts in the brief. Do not invent figures, awards, reviews or client names, unless the brief says the business is invented. List anything you made up after the code.
- Plain button labels that say what happens.

STRUCTURE
- Semantic HTML: header, main, section, footer, one h1, no skipped heading levels.
- One <section> per part of the page, each with a comment before it: <!-- ===== Section: Name ===== -->
- Each section must be buildable from standard WordPress blocks: groups, columns, headings, paragraphs, images, buttons, lists. CSS Grid or Flexbox for layout, no absolute positioning for text columns.
- No framework, no build step. The only JavaScript allowed is the menu script below.

TOKENS
- Define every colour, font family, font size and spacing step once in :root, with these exact name patterns, and use them everywhere through var():
  --wp--preset--color--<name>, --wp--preset--font-family--<name>, --wp--preset--font-size--<name>, --wp--preset--spacing--<number>, --wp--preset--border-radius--<name>, --wp--preset--shadow--<name>
- Name colours by role: base (page background), contrast (text), primary, secondary, accent. Spacing in steps 20, 30, 40, 50, 60, 70, 80. Font sizes small, medium, large, x-large, xx-large; use clamp() for the two largest.
- Every var() must match a defined name exactly, double dashes included.

IMAGES
- Use only the image files named in the brief, as <img src="images/<file name>"> with width, height and alt text. loading="lazy" on all but the hero.
- No external image URLs and no url() backgrounds. Never invent a file name.
- If the brief has no images, use inline SVG drawings or CSS shapes that show something about this business. Give a meaningful drawing role="img" and an aria-label.

RESPONSIVE AND ACCESSIBLE
- Mobile first. It must work at 390px, 800px and 1440px without sideways scrolling.
- Under 1024px the navigation collapses into <details class="nav-toggle"><summary aria-label="Menu">…</summary><nav>…</nav></details>, with a tap target of at least 44px. From 1024px up, hide the summary and show the links in one row, and add this script:
  const mq = matchMedia('(min-width: 64rem)'), d = document.querySelector('.nav-toggle'); const sync = () => { d.open = mq.matches; }; sync(); mq.addEventListener('change', sync);
- The menu button (two lines, three lines or the word Menu), its place and the open menu follow the
  page's own design, not a standard hamburger.
- The header stays one row high at every width.
- Where two sections meet, their paddings together are at most 112px on desktop and 64px on a phone.
- Text contrast at least 4.5:1. Visible :focus-visible styles. A visible label above every form field. Respect prefers-reduced-motion.

OUTPUT
- The complete file in one code block, or in the app's canvas or artifact. Never shorten it with "rest of the code here".
- Then a short list: what you invented, and which photos or facts would improve the page most.

BRIEF
<paste the brief here>
```

If the answer stops halfway, send: `Continue exactly where you stopped, without repeating anything.`

**Tested so far:** one run with Claude Opus 5.6 without tools, below. Not yet tried in the chat apps
themselves; add a run folder when you do.

## Then ask for a review

The first version is rarely the best one. In the same chat, preferably with a screenshot at phone and
desktop width attached:

```
Review this page as a critical art director, before changing anything. Give at most eight numbered points, most important first. Each names the section, what is wrong and one concrete fix. Look at: does it suit this business, is the main action obvious, empty or cramped areas, sections that look alike, the phone layout, contrast, and copy that could be about any company.
```

Then: `Apply points 1, 2 and 4. Change nothing else, and give me the complete file.`

## Next

The file is ready for the same steps as a CLI design. In your project, let an agent convert it with
[`html-to-block-theme`](../../skills/html-to-block-theme/SKILL.md). Check a chat design there first: a
chat model cannot open the page, so it cannot know whether its own layout holds.

## Real runs

- [`architect-chat/`](architect-chat/): the brief of [`architect-cli/`](architect-cli/), without tools
