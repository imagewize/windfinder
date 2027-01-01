# Starting from a Figma file

Read this when the design comes as a Figma `.fig` file. This skill converts HTML, so the file becomes HTML first. We have no
converter of our own: use [`fig-to-html`](https://github.com/a8cteam51/claude-code-plugins/tree/trunk/plugins/fig-to-html) (MIT)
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

Install only `fig-to-html`. The same repository has another skill named `html-to-block-theme`, for WordPress Studio. If both are
there, use the one this file belongs to (`windfinder:html-to-block-theme` in Claude Code).

Not installed? Say so and give the user these commands. Do not parse the file yourself, and do not build from a screenshot of it.

## 3. From the file to the theme

1. Run `fig-to-html` for the pages, with an output folder in the project. It writes `handoff/` and `extract/`.
2. Let the user look at the HTML before you convert it. A mistake is cheaper to repair there than in the theme.
3. Convert the pages in `handoff/source/` with the normal steps. Read the files beside it first:

   | File | Use it for |
   |---|---|
   | `DESIGN.md` | the tokens for `theme.json`, and the rules of the design |
   | `decisions.md` | behaviour that the HTML does not show, and open questions: put these in your report |
   | `views.md` | which page becomes which template, and what is not converted yet |
   | `annotations.md` | the designer's own notes |

4. The HTML is the source for the parity gate. At the end, compare the theme with the picture of the Figma frame too: the HTML can
   differ from the design.

Keep the `.fig` and `extract/` out of git. The file is large, and it holds every draft the designer made.
