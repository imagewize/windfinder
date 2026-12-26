# Design from a brief: Mistral Vibe and Claude Code

For an agent that runs in your project, with the Windfinder skills installed. It can read files, open
the page in a browser and measure it. No shell? Use [`CHAT.md`](CHAT.md).

This builds one page. To set up a whole demo project (folder, photos, local site and the prompts for
every later stage), use the [`demo-project-setup`](../../skills/demo-project-setup/SKILL.md) skill
instead. Its stage 1 is this prompt.

```bash
cd ~/code/<project-name>
vibe --agent wp-frontend-builder                  # Mistral Vibe
# claude --agent windfinder:wp-frontend-builder   # Claude Code: run this line instead
```

Then paste this, with your filled-in [brief](BRIEF.md) in place of the second paragraph:

```
Build the page described in the brief as one self-contained index.html with embedded CSS.

<paste the brief here>

If the brief says homepage, it is a homepage, not a landing page. Images: use only the files in images/, as <img> with width, height, alt text and loading="lazy" except the hero. No url() backgrounds, no external image URLs. With no images, use inline SVG line drawings or CSS compositions.

Minimal questions: state your assumptions at the top of your reply, then build.

Design: load design-system-library and check for a system that fits this business; adapt it, never copy a brand. If none fits, load frontend-design and pick one anchor. Fonts open-licence and available as woff2 (Fontsource or Google Fonts), so the block theme can bundle them. Lock the tokens as --wp--preset--* custom properties. One <section> per future block pattern, marked with HTML comments. Mobile-first, accessible. Under 1024px the links collapse behind a menu button; the button (two lines, three lines or the word Menu), its place and the open menu follow this design, not a standard hamburger. Run the no-ai-design-slop gate before you hand off.

Checks before you report done: measure the page with html-page-review/measure.mjs at 1440 and 390. Where two sections meet, their paddings together stay within 112px at 1440 and 64px at 390. A value you did not measure is "expected", not a fact: report the numbers.
```

Use a model with image support if you can, so the agent can look at its own screenshots.

## Next

1. Review it in a fresh session with the `ux-designer` agent: `Load html-page-review and review index.html.`
2. Convert it with `html-to-block-theme`. `html-page-review/design-tokens.mjs` prints the page's
   tokens as `theme.json` presets.

## Real runs

- [`bakery-cli/`](bakery-cli/): a family bakery with photos
- [`architect-cli/`](architect-cli/): an architecture firm with no photos, drawn in SVG
