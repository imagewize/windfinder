# Quality Rules — Non-Negotiable

These rules apply to EVERY file in the generated theme. Violations result in failed WordPress.org reviews, accessibility issues, or production bugs.

## FAIL NEVER

### In Block Markup (Templates / Parts / Patterns)

- **NEVER** hand-write a `style=""` that no block attribute produces, and **never** delete one that an attribute does
  - FAIL `<!-- wp:group --><div class="wp-block-group" style="background:red">`
  - FAIL `<!-- wp:group {"style":{"spacing":{"padding":{"top":"2rem"}}}} --><div class="wp-block-group">` (the saved style is missing)
  - PASS `<!-- wp:group {"style":{"spacing":{"padding":{"top":"2rem"}}}} --><div class="wp-block-group" style="padding-top:2rem">`
  - PASS For a palette colour use the slug, which saves classes and no style: `<!-- wp:group {"backgroundColor":"primary"} -->`

- **NEVER** write an `id` on a block's element without the same `anchor` in its block comment, or the other way round
  - FAIL `<!-- wp:group --><div class="wp-block-group" id="services">` (the editor rewrites the block on save)
  - FAIL `<!-- wp:group {"anchor":"services"} --><div class="wp-block-group">` (invalid block)
  - PASS `<!-- wp:group {"metadata":{"name":"Services"},"anchor":"services"} --><div class="wp-block-group" id="services">`

- **NEVER** leave a `core/group` without a name. The client sees a list of blocks that all read "Group"
  - FAIL `<!-- wp:group {"layout":{"type":"constrained"}} -->`
  - PASS `<!-- wp:group {"metadata":{"name":"Opening hours"},"layout":{"type":"constrained"}} -->`
  - The short examples in this file leave the name out. See `client-editing.md`

- **NEVER** include `<style>` tags
  - FAIL `<style>.hero { color: red; }</style>`
  - PASS Put CSS in `assets/css/style.css` and pass that file to `add_editor_style()`

- **NEVER** include `<script>` tags
  - FAIL `<script>document.querySelector(...)</script>`
  - PASS Enqueue via `wp_enqueue_script()` in `inc/enqueue.php`

- **NEVER** hardcode asset paths
  - FAIL `<img src="/wp-content/themes/my-theme/assets/img.jpg">`
  - PASS `<img src="<?php echo esc_url( get_template_directory_uri() ); ?>/assets/img.jpg">`

- **NEVER** hardcode user-facing strings
  - FAIL `<h1>Welcome to our site</h1>`
  - PASS `<h1><?php esc_html_e( 'Welcome to our site', 'theme-slug' ); ?></h1>`

### In CSS (assets/css/*.css)

- **NEVER** hardcode colors
  - FAIL `color: #0F172A;`
  - PASS `color: var(--wp--preset--color--primary);`

- **NEVER** hardcode font sizes (when a preset exists)
  - FAIL `font-size: 1.5rem;`
  - PASS `font-size: var(--wp--preset--font-size--large);`

- **NEVER** hardcode spacing
  - FAIL `padding: 2rem;`
  - PASS `padding: var(--wp--preset--spacing--50);`

- **NEVER** use IDs for styling
  - FAIL `#hero { ... }`
  - PASS `.wp-block-group.is-style-hero { ... }`

- **NEVER** use `!important` (except as a last resort to override WordPress core styles)

- **NEVER** use physical directional properties when logical alternatives exist (for RTL support)
  - FAIL `margin-left: 1rem;`
  - PASS `margin-inline-start: 1rem;`
  - FAIL `text-align: left;`
  - PASS `text-align: start;`

### In PHP

- **NEVER** echo unescaped output
  - FAIL `<?php echo $user_input; ?>`
  - PASS `<?php echo esc_html( $user_input ); ?>`
  - PASS `<?php echo esc_attr( $attribute_value ); ?>`
  - PASS `<?php echo esc_url( $url ); ?>`
  - PASS `<?php echo wp_kses_post( $rich_text ); ?>`

- **NEVER** double-escape translation functions
  - FAIL `<?php echo esc_html( __( 'text', 'domain' ) ); ?>`
  - PASS `<?php esc_html_e( 'text', 'domain' ); ?>`
  - PASS `<?php echo esc_html__( 'text', 'domain' ); ?>`

- **NEVER** use deprecated WordPress functions
  - Check against: https://developer.wordpress.org/reference/since/

- **NEVER** make direct database queries
  - FAIL `$wpdb->query("SELECT * FROM wp_posts WHERE ...")`
  - PASS `WP_Query` or core functions like `get_posts()`

- **NEVER** use `eval()`, `exec()`, `system()`, `passthru()`, `popen()`

- **NEVER** use `file_get_contents()` on user input

- **NEVER** trust `$_GET`, `$_POST`, `$_REQUEST`, or `$_COOKIE` data
  - Always sanitize with `sanitize_text_field()`, `absint()`, `wp_verify_nonce()`, etc.

- **NEVER** put real CSS in `style.css`
  - The root `style.css` file is ONLY for the theme header (Theme Name, Author, etc.)
  - Real CSS goes in `assets/css/style.css`

### In JavaScript

- **NEVER** include inline JS in patterns or templates (CSP-unsafe)
- **NEVER** assume libraries exist without checking (`if ( typeof jQuery !== 'undefined' )`)
- **NEVER** ignore `prefers-reduced-motion` for animations
- **NEVER** block the main thread with synchronous operations
- **NEVER** use Alpine.js when the Interactivity API can handle the same interaction — Alpine adds unnecessary bundle weight when WordPress provides native reactivity
- **NEVER** write inline expressions in Interactivity API directives — all logic must be in the `store()` definition

### In theme.json

- **NEVER** mix `version: 2` and `version: 3` syntax
- **NEVER** use color names like "white", "black" as slugs — use semantic names
- **NEVER** name a colour `text`, `link`, `border`, `icon` or `inline`, or a font size `custom`. WordPress turns each slug into a
  class with `!important` (`.has-text-color { color: … !important }`), and core puts `has-text-color`,
  `has-link-color`, `has-border-color`, `has-icon-color` (Social Icons), `has-inline-color` (highlighted text) and
  `has-custom-font-size` on every block with such a setting, so the preset
  overrides them all. Use `foreground` and `border-light`. When a source token is called `--text`, rename the slug
  and keep its value
- **NEVER** forget the `$schema` declaration
- **NEVER** include trailing commas (invalid JSON)

---

## PASS ALWAYS

### In Block Markup

- **ALWAYS** use semantic HTML via `tagName`
  - `<!-- wp:group {"tagName":"section"} -->` for `<section>`
  - `<!-- wp:group {"tagName":"main"} -->` for `<main>`

- **ALWAYS** include alt text on images
  - `alt="<?php esc_attr_e( 'Description', 'text-domain' ); ?>"`
  - For decorative images, use `alt=""`

- **ALWAYS** use template parts for header/footer
  - `<!-- wp:template-part {"slug":"header","tagName":"header"} /-->`

- **ALWAYS** wrap content in `<!-- wp:group {"layout":{"type":"constrained"}} -->` to respect content/wide widths

### In CSS

- **ALWAYS** pass the front-end stylesheet to `add_editor_style()` so the editor matches the frontend; never copy its rules into `editor.css`

- **ALWAYS** prefix custom classes with theme slug
  - `.{{theme-slug}}-card`
  - `.{{theme-slug}}-hero`

- **ALWAYS** use CSS custom properties from theme.json
  - `var(--wp--preset--color--primary)`
  - `var(--wp--preset--spacing--40)`

- **ALWAYS** include focus styles
  - `:focus-visible { outline: 2px solid var(--wp--preset--color--accent); outline-offset: 2px; }`

### In PHP

- **ALWAYS** check for ABSPATH at the top of every PHP file
  - `<?php defined( 'ABSPATH' ) || exit;`

- **ALWAYS** prefix function names with theme slug
  - `function {{theme_slug_underscored}}_enqueue_scripts() { ... }`

- **ALWAYS** version assets with `filemtime()`
  - `wp_enqueue_style( 'handle', $src, [], filemtime( $path ), 'all' );`

- **ALWAYS** wrap WooCommerce-specific code in feature checks
  - `if ( class_exists( 'WooCommerce' ) ) { ... }`

- **ALWAYS** load text domain in `after_setup_theme`
  - `load_theme_textdomain( 'text-domain', get_template_directory() . '/languages' );`

- **ALWAYS** use Yoda conditions
  - `if ( null === $value ) { }` not `if ( $value === null ) { }`

- **ALWAYS** follow WordPress Coding Standards
  - Yoda conditions, spaces inside parens, proper alignment, etc.

### In JavaScript

- **ALWAYS** use `defer` strategy for non-critical classic scripts
- **ALWAYS** check `prefers-reduced-motion` before animations
- **ALWAYS** use `wp_localize_script()` to pass dynamic values (for classic scripts)
- **ALWAYS** use `@wordpress/i18n` package for JS strings
  - `import { __ } from '@wordpress/i18n';`
  - `__( 'Loading...', 'text-domain' )`
- **ALWAYS** use Interactivity API (`@wordpress/interactivity`) for simple interactive patterns (modals, tabs, toggles, dropdowns)
- **ALWAYS** register Interactivity API scripts via `wp_register_script_module()` (not `wp_enqueue_script()`)
- **ALWAYS** include proper ARIA attributes in Interactivity API patterns (`aria-expanded`, `aria-hidden`, `aria-label`, `role`)
- **ALWAYS** use `wp_enqueue_block_style()` to load per-block CSS conditionally (WordPress 6.3+)

### In theme.json

- **ALWAYS** include `$schema` declaration
- **ALWAYS** use `version: 3`
- **ALWAYS** set `appearanceTools: true`
- **ALWAYS** set `useRootPaddingAwareAlignments: true`
- **ALWAYS** define `layout.contentSize` and `layout.wideSize`
- **ALWAYS** set `defaultPalette: false` if you provide a custom palette (otherwise editor shows BOTH yours and WP's)
- **ALWAYS** include `:hover`, `:focus`, and `:active` for `elements.button` and `:hover` and `:focus` for `elements.link`

### In Patterns

- **ALWAYS** include the full PHP header docblock
- **ALWAYS** register pattern categories before patterns reference them
- **ALWAYS** use `<?php esc_html_e()` for all visible text
- **ALWAYS** use `<?php echo esc_url( get_template_directory_uri() )` for asset URLs

---

## Accessibility Rules (WCAG 2.1 AA)

- **ALWAYS** give every template exactly one `<main>`, so core prints its skip link
- **NEVER** add a second skip link in the header part
- **ALWAYS** ensure heading hierarchy is logical (no skipped levels)
- **ALWAYS** ensure color contrast ≥ 4.5:1 for body text
- **ALWAYS** ensure color contrast ≥ 3:1 for large text (18pt+ or 14pt+ bold)
- **ALWAYS** provide visible focus indicators on all interactive elements
- **ALWAYS** associate form labels with inputs
- **ALWAYS** use `aria-label` for icon-only buttons
- **NEVER** auto-play video or audio with sound
- **NEVER** use color alone to convey meaning
- **NEVER** use font sizes below 12px for body text

## Performance Rules (Core Web Vitals)

Target metrics:

- **LCP** (Largest Contentful Paint) < 2.5s
- **CLS** (Cumulative Layout Shift) < 0.1
- **INP** (Interaction to Next Paint) < 200ms

Required practices:

- Self-host fonts via `assets/fonts/`
- Use `loading="eager"` and `fetchpriority="high"` on the LCP image
- Use `loading="lazy"` on below-fold images (WP core default since 5.5)
- Defer all non-critical JS via `'strategy' => 'defer'`
- Inline critical above-fold CSS via `wp_add_inline_style()`
- Set explicit dimensions on all images (prevents CLS)
- Preload key fonts: `<link rel="preload" href="..." as="font" type="font/woff2" crossorigin>`

## i18n Rules

- **ALWAYS** wrap user-facing strings in translation functions
- **ALWAYS** use the same text-domain everywhere (matches theme slug)
- **ALWAYS** use `_n()` for plural-aware strings
- **ALWAYS** use `_x()` when context disambiguates meaning
- **NEVER** concatenate translated strings (use `sprintf()` with placeholders)
  - FAIL `__( 'Posted on ' ) . $date`
  - PASS `sprintf( __( 'Posted on %s', 'domain' ), $date )`

## Security Rules

- **ALWAYS** sanitize input
  - `sanitize_text_field()` for plain text
  - `sanitize_email()` for emails
  - `sanitize_url()` for URLs
  - `absint()` for positive integers
  - `wp_kses_post()` for HTML that allows post-content tags
- **ALWAYS** escape output (covered above)
- **ALWAYS** use nonces for forms and AJAX
  - `wp_create_nonce( 'action_name' )`
  - `wp_verify_nonce( $_POST['nonce'], 'action_name' )`
- **ALWAYS** check user capabilities
  - `current_user_can( 'manage_options' )` before admin actions
- **NEVER** trust user input
- **NEVER** include database credentials or API keys in theme files
