# Starting from a Figma file

Read this when the design comes as a Figma `.fig` file. We have no reader of our own: use [`fig-to-html`](https://github.com/a8cteam51/claude-code-plugins/tree/trunk/plugins/fig-to-html) (MIT)
by a8cteam51. It reads the file itself, without the Figma app, an account or the API.

## 1. What to ask for

- The `.fig` file: in Figma, **File → Save local copy**. A link to the design is not enough.
- Which pages, and which mobile frame belongs to which desktop frame.
- What was agreed outside the file. Figma comments are not in it.
- The licence of each font. The file names the fonts and does not contain them.

## 2. Install it

Needs Node 22.15 or later, `unzip` and Chrome.

- **Claude Code:** `claude plugin marketplace add a8cteam51/claude-code-plugins`, then
  `claude plugin install fig-to-html@a8cteam51-claude-code-plugins`, and start a new session.
- **Mistral Vibe:** clone the repository and add `<clone>/plugins/fig-to-html/skills` to `skill_paths`. The skill writes
  `${CLAUDE_PLUGIN_ROOT}` in its commands: read that as `<clone>/plugins/fig-to-html`.

Is the a8cteam51 repository gone? Use the fork [`imagewize/claude-code-plugins`](https://github.com/imagewize/claude-code-plugins) in
its place; the install command stays the same. It is a backup and can be behind, so use it only then.

Install only `fig-to-html`. The same repository has another skill named `html-to-block-theme`, for WordPress Studio. If both are
there, use the one this file belongs to (`windfinder:html-to-block-theme` in Claude Code).

Not installed? Say so and give the user these commands. Do not parse the file yourself, and do not build from a screenshot of it.

## 3. From the file to the theme

Choose the route and say which one you take:

| | Through HTML | Straight to the theme |
|---|---|---|
| Use when | The user wants to see or change the page before it is a theme, there are several pages, or someone else builds the theme | One or two pages, and the user wants the theme |
| `fig-to-html` does | The whole skill: it writes `handoff/` and `extract/` | Only its reader: `extract` and `render` for each frame |
| Source for the checks | The HTML, with the parity gate; at the end the picture of the frame too | The pictures of the frames |

**Through HTML.** Let the user look at the HTML before you convert it: a mistake is cheaper to repair there. Then convert the pages in
`handoff/source/` with the normal steps. Read `DESIGN.md` for the tokens, `decisions.md` for behaviour and open questions, `views.md` for
which page becomes which template, and `annotations.md` for the designer's notes.

**Straight to the theme.** Take values from `layers.txt` and `tokens.json`, never from a picture. Draw the desktop **and** the mobile frame
with `render`. `parity.mjs` has no page to compare with, so make screenshots at the widths of the frames with
`html-page-review/measure.mjs <site> --width 1440 --screenshot FILE.png --full`, and compare section by section: height, position,
line breaks. Measure a width between the two frames too; the file says nothing about it.

On both routes:

- Menus, overlays and hover states are often separate frames or components. Look for them before you invent one.
- The file shows one state of a filter, tab or slider. Report what has no content, do not make it up.
- Report contrast that is too low with its value and build it as drawn: the designer decides.
- The handover (`references/client-editing.md`) is part of the job here too.

Keep the `.fig` and `extract/` out of git. The file is large, and it holds every draft the designer made.
