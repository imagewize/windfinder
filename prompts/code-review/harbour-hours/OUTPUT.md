```
REVIEW SUMMARY
==============
Target: feature/opening-hours (5fcc3f8) vs origin/main
Project: block theme that ships blocks (PHP >= 7.4, WP >= 6.9, text domain `harbour`) — rules from .agents/code-review.md
Files reviewed: 11
Files skipped: 0

CRITICAL ACTION ITEMS:
- [CONFIRMED] functions.php:67 — `$_GET['reserved_for']` is echoed without escaping, on `wp_body_open`, so on every front-end page. A link such as `/?reserved_for=<script>…</script>` runs the attacker's script in the visitor's browser (reflected XSS), including a logged-in admin's. Use `esc_html( sanitize_text_field( wp_unslash( … ) ) )`.
- [CONFIRMED] functions.php:46 — `match` needs PHP 8.0, but style.css declares `Requires PHP: 7.4`. On PHP 7.4 functions.php fails to parse and the whole site goes down, not just the hours block. Use a `switch` or an array lookup, or raise the minimum.
- [CONFIRMED] functions.php:75 — `harbour_save_hours()` has no nonce or capability check. `wp_ajax_` only requires a login, so any subscriber can overwrite the public opening hours. A forged request from another site can do the same through a logged-in user; a request without `hours` blanks them. Add `check_ajax_referer()` and `current_user_can()`.
- [CONFIRMED] blocks/notice/index.js:20 — `save()` changed from `div > p` to `aside > div.wp-block-harbour-notice__body > p`, with no `deprecated` entry. Every Notice saved with the previous version shows the "unexpected or invalid content" error when its page is opened in the editor. Add a `deprecated` entry with the old `save()` and attributes.

IMPORTANT:
- [CONFIRMED] templates/page-visit.html:11 — the template part `footer-visit` does not exist; `parts/` holds only `header.html` and `footer.html`. The Visit page renders without a footer. Use `footer`, or add the missing part.
- [CONFIRMED] patterns/opening-hours.php:18 — the image URL is hard-coded to `http://harbour.test/…/quay.jpg`, a development host. The image is broken on every other install, including the Visit page that embeds this pattern. Ship the image in the theme and use `get_theme_file_uri()`.
- [CONFIRMED] patterns/opening-hours.php:9 — the heading comment says `"level":3` but the markup is `<h2>`. `save()` would produce `<h3>`, so the editor reports an invalid block when the pattern is inserted. Make them agree; level 2 fits under the page's h1.
- [CONFIRMED] patterns/opening-hours.php:8 — `"backgroundColor":"accent"` does not resolve; theme.json defines only `base`, `contrast` and `primary`. The group gets a class with no matching colour, so it shows no background. Use an existing preset or add `accent`.
- [CONFIRMED] patterns/opening-hours.php:13 — the text colour is the hex value `#7a4b2a` (also on line 14). This breaks the project rule that pattern colours come from theme.json presets: a seasonal palette swap would leave this text in the old colour.
- [CONFIRMED] patterns/opening-hours.php:14 — the text domain is `harbor`, not `harbour`. This sentence stays in English even when the theme has a translation for it.
- [PLAUSIBLE] blocks/notice/block.json:5 — `version` is still 1.2.0 although blocks/notice/style.css gained a rule. Where the stylesheet is linked, its URL does not change, so returning visitors can keep the cached CSS without the 60ch limit. WordPress may inline a file this small, which would avoid that. Checking whether the live page links or inlines the Notice stylesheet would settle it.
- [PLAUSIBLE] functions.php:59 — `str_contains( …, 'holiday' )` is case-sensitive. Hours entered as "Holidays: closed" do not trigger the holiday line, and neither does a non-English word. Seeing the hours text the café actually enters would settle it.

ARCHITECTURE OBSERVATIONS:
- The feature has no way to enter the hours. The comment on `harbour_save_hours()` mentions a dashboard widget, but nothing in the repository registers one or calls the AJAX action. Unless something outside the theme sets `harbour_hours`, the block prints an empty paragraph below the status.
- "Open now" is a fixed choice saved in the block, not worked out from the hours. It keeps showing after closing time until someone edits the block.
- The Notice `edit()` still renders `div > p` without the new `__body` wrapper, so the 60ch limit is not visible in the editor.
- The Notice markup change and the Card keywords are unrelated to opening hours. The Notice change carries its own compatibility risk and would be easier to review and release separately.

OVERALL ASSESSMENT: Request Changes
Not checked:
- Project linters and tests: the repository has no composer.json, package.json, phpcs or phpunit config. I ran only `php -l functions.php`, which passed on PHP 8.3.6; that does not test PHP 7.4 compatibility.
- Runtime behaviour: no WordPress install was used, so the blocks, pattern and template were not opened in the editor or rendered. The findings come from reading the code.
- Saved content on live sites, including how many existing Notice blocks are affected.
```
