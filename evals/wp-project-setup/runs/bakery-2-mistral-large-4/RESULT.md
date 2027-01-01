# Result: bakery, second run, Mistral Large 4

- **How it ran:** January 1, 2027, in Mistral Vibe with the agent `wp-frontend-builder`, with
  `wp-project-setup` 1.27.0 and the command from [`source/bakery.txt`](../../source/bakery.txt), with the folder
  `/tmp/bakery-demo-2`.
- **Score:** 49 of 49: 46 file and git checks, and 3 site checks with `--url` and `--site-path`.

## Compared with the first run

[The first run](../bakery-mistral-large-4/RESULT.md), with 1.26.1, had three slips that the score did not show:

- **Sections that do not match: fixed.** Every homepage section in prompt 1 has a line in the section-to-block
  list, every photo in `images/CREDITS.md` belongs to one of them, and lines for other pages name the page.
- **Assumptions not marked: mostly fixed.** The name and place, the staff of 12, the year, the audience and the
  form fields have "(assumed)". The wood-fired oven and the tone do not.
- **A pattern without the style it is named for: not tested.** This run named no block style. Every pattern it
  names exists and contains its block.

## What the score does not show

- **A new claim outside the brief.** The trust strip in prompt 1 says "local flour". The brief does not
  mention it and it has no mark, so it can reach the page as a fact.
- **Reviews without a source.** The list maps the Over ons page to `aludra/review-profiles`, but the brief has
  no reviews.

One run per version, so the difference can also be chance.
