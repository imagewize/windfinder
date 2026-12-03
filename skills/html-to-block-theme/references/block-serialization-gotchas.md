# Block serialization gotchas (forks and sentinel)

Markup that looks right but fails the browser sentinel's save validation, so it costs an edit,
a 40–120 s sentinel run and often a regression elsewhere. Each entry: the wrong form, the right
form, the sentinel symptom and where it was verified. The sentinel runs Gutenberg's real JavaScript
`save()` serializer, so these are serializer rules, not PHP `parse_blocks()` rules — `wp pattern
validate` alone does not catch them (see `forking-a-starter-theme.md` step 5).

## 1. Deprecated `fontSize` attribute form

- **Wrong:** `{"fontSize":"x-small"}` as a root-level block attribute.
- **Right:** `"style":{"typography":{"fontSize":"var:preset|font-size|x-small"}}`.
- A button's `fontSize` should not serialize to a wrapper style at all — drop the attribute instead
  of moving it.
- **Symptom:** save validation fails on WP 7.x (deprecated serialization).
- **Verified:** on real Aviendha forks (also listed under "Failures seen on forks" in
  `forking-a-starter-theme.md`).

## 2. `clamp()` spacing values with spaces in block comments

- **Wrong:** `"style":{"spacing":{"padding":{"top":"clamp( 1rem, 2vw, 3rem )"}}}` with spaces
  inside `clamp()`.
- **Right:** write it without spaces: `clamp(1rem,2vw,3rem)`.
- This applies to inline `style` values in block comments. `theme.json` spacing preset sizes may
  keep spaces — core's own presets use `clamp(0.5rem, 5vw, 0.75rem)`, and the style engine outputs
  CSS functions like `clamp()` since Gutenberg PR #43004.
- **Symptom:** the sentinel's save validation reports a content mismatch on the spacing attribute.
- **Verified:** on a WP 7.x fork, where the spaced form was rejected repeatedly.

## 3. `aria-label` on `core/group`

- **Wrong:** removing `aria-label` from the saved markup to silence a validation warning.
- **Right:** keep the block attribute and let it serialize to the wrapper:
  `<!-- wp:group {"ariaLabel":"Section: contact"} -->` saves with `aria-label="Section: contact"` on
  the `div.wp-block-group`. `ariaLabel` serializes to the block wrapper by default in core
  (Gutenberg PR #75192 adds an opt-out for skipping that, for blocks that apply it to an inner
  element — group is not one of them).
- **Symptom:** with the attribute removed, the saved HTML and the editor's re-serialization still
  disagree on other attributes, and the intended label is lost.
- **Verified:** against Gutenberg core behavior (#75192) and on forks.

## 4. Navigation blocks need an explicit label

- **Wrong:** a `wp:navigation` block with no explicit `ariaLabel`.
- **Right:** set `"ariaLabel":"Main menu"` (or the part's name) on every `wp:navigation` block.
- **Symptom:** a fork's navigation rendered with a junk `aria-label=" 2"`.
- **Verified:** on a real fork.

## 5. `sed` clashes with preset references

- **Wrong:** `sed` patterns over files containing `var:preset|color|slug` — the `|` is a regex
  alternation in sed, so the pattern matches the wrong text.
- **Right:** use the editor's exact-string replace for any value containing `|`, quotes or `$`.
- **Symptom:** silent wrong replacements that fail later in sentinel or review.
- **Verified:** repo rule, see `forking-a-starter-theme.md` step 2 (bulk in-place edits are blocked;
  use exact-string replace, one expression at a time).
