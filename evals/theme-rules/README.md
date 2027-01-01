# Eval: theme-rules

Tests the audit of [`theme-rules`](../../skills/theme-rules/SKILL.md) (`theme_rules.py --audit`) on two small themes.
It uses no model and no WordPress, so it runs in CI on every pull request:

```bash
python3 evals/theme-rules/test.py
```

- `bad/` has one of every fault. Each must be reported, on its line.
- `good/` has what looks like a fault and is not: a hex colour in a comment, in a `var()` fallback or in an image, an `id`
  of a plugin's own block, PHP inside block attributes. Nothing may be reported.

When you add a check, add a fault to `bad/`, its lookalike to `good/`, and the expected line to `test.py`.
