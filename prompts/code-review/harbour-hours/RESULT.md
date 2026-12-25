# Result: Harbour, opening hours

- **How it ran:** December 25, 2026, one fresh Claude Opus 5.6 subagent in Claude Code, with `code-review` 1.1.1. It read `SKILL.md` from a copy and could not see the answer key. It was not run through the installed plugin, the `wp-reviewer` agent or Mistral Vibe.
- **Output:** [`OUTPUT.md`](OUTPUT.md), first answer, not edited.
- **Score:** 11 of 11 planted bugs found, 0 of 6 decoys reported.

## What worked

- Every planted bug has the right file and line, and says what breaks.
- It used the project's rules file: the hex colour is a finding because of the rule there, and the stylesheet without a version is not mentioned.
- It found real faults that were not planted. Nothing in the theme calls the save action, and `edit()` of the notice block does not show the new wrapper.
- It said what it had not checked, including that `php -l` on PHP 8.3 says nothing about PHP 7.4.

## What to know about the score

- The first scoring reported one decoy, `str_contains()`. The review never said that the function is missing on PHP 7.4; it said that the search is case-sensitive, which is true. The answer key matched any mention of the function, so it was narrowed after this run.
- It is one run of one strong model. There is no run without the skill, so it does not show how much the skill adds.
