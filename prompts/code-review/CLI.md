# Review a branch: Mistral Vibe and Claude Code

For an agent that runs in your project, with the Windfinder skills installed. It reads the diff and
the project's own rules, and changes nothing.

Check out the branch you want reviewed, then start the agent there:

```bash
vibe --agent wp-reviewer                  # Mistral Vibe
# claude --agent windfinder:wp-reviewer   # Claude Code: run this line instead
```

Then paste this:

```
Use the code-review skill to review this branch against origin/main. Follow its report format and print the full report. Change nothing.
```

- Another base branch? Replace `origin/main`.
- Rules that only your project has go in `.agents/code-review.md`; the
  [skill](../../skills/code-review/SKILL.md) has a template. Give each rule a **Why**: the review tests its findings against it.
- To audit one block or pattern instead of a branch, use `/code-review <name>`
  (`/windfinder:code-review <name>` in Claude Code).

## Real run

| Run | What was reviewed | Result |
|-----|-------------------|--------|
| [harbour-hours](harbour-hours/) | A theme change with 11 planted bugs | [All 11 found, no decoy reported](harbour-hours/RESULT.md) |
