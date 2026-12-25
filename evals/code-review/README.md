# Eval: code-review

Tests whether the [`code-review`](../../skills/code-review/SKILL.md) skill still finds what it should, and
stays quiet about what is fine. Run it when you change the skill, before a release, or to compare models.

`base/` is a small block theme on `main`. `change/` holds the files that a feature branch adds or
replaces. That change has 11 planted bugs and six decoys: code that looks wrong but is correct.
[`expected.json`](expected.json) is the answer key.

## Run it

1. Make the test repository, outside this one so that the reviewer cannot find the answers:

   ```bash
   python3 evals/code-review/eval.py setup /tmp/harbour
   ```

2. Review it in a new session in `/tmp/harbour`, with the prompt from
   [`prompts/code-review/CLI.md`](../../prompts/code-review/CLI.md). Do not say that bugs were planted.
   Save the report as `/tmp/report.md`. In Claude Code, one command does both:

   ```bash
   cd /tmp/harbour
   claude -p "Use the code-review skill to review this branch against origin/main. Follow its report format and print the full report. Change nothing." --plugin-dir ~/code/windfinder/claude-code --agent windfinder:wp-reviewer --allowedTools "Skill,Read,Grep,Glob,Bash(git *),Bash(ls *)" > /tmp/report.md
   ```

3. Score it from this repository:

   ```bash
   python3 evals/code-review/eval.py score /tmp/report.md
   ```

## Read the score

- The score counts findings under CRITICAL and IMPORTANT. It looks for file names and words, so read
  the lines it prints: a finding can match for the wrong reason, or be worded in a way it does not know.
- "Other findings" match nothing in the answer key. Judge them by hand. Some will be right: the theme
  has weak spots that were not planted.
- Results vary between runs. Before you blame a change to the skill, run it again.

Last recorded run: [11 of 11 found, no decoy reported](../../prompts/code-review/harbour-hours/RESULT.md).

## Change it

Add a bug or a decoy to `change/`, then its entry to `expected.json`: `files` are the file names a
finding may use, `says` is a regular expression for its text. Do not leave hints in the theme's comments.
The block markup in `base/` and `change/` was checked with the `@wordpress/blocks` validator; only the
planted heading is invalid.
