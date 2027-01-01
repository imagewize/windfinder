# Result: bakery, Mistral Large 4

- **How it ran:** January 1, 2027, a fresh session in `/tmp` in Mistral Vibe 3.2.10, agent
  `wp-frontend-builder`, Mistral Large 4 (high), with `wp-project-setup` 1.26.1 and the command from
  [`source/bakery.txt`](../../source/bakery.txt).
- **Score:** 48 of 48: 45 file and git checks, and 3 site checks with `--url` and `--site-path`.

## What worked

- The preflight ran before any file was written, and its table was shown.
- `/tmp` is not a parked Valet folder. The agent saw that and linked the site, which answers 200 over HTTPS.
- Only the Mode B stage 4 prompt is left. Its section list has ten lines; every block and pattern named
  there exists in Aludra, and every pattern contains the block it is named for.
- The photos still needed are listed by number, orientation and section.

## What the score does not show

Found by reading the files:

- **A photo strip that is not in the design.** `images/CREDITS.md` asks for 4-6 photos for it and prompt 4
  maps it to `aludra/photo-grid`, but the section list in prompt 1 leaves it out.
- **A pattern without the style it is named for.** Prompt 4 says "`aludra/service-blocks`, steps style (see
  `section-service-details.php`)". The pattern with the steps style is `section-split.php`.
- **Assumptions not marked.** The report says that all assumptions are marked in the brief. Only the
  invented name and place are; the founding year, the staff of 12, the wood-fired oven and the form fields are not.

It is one run of one model. There is no run without the skill, so it does not show how much the skill adds.
