# Step 3 for a shop: WooCommerce

Step numbers, `SKILL_DIR` and file paths mean the same as in `SKILL.md`.

Run these after the plugins for Mode B and the permalinks in step 3.

**WooCommerce**, when `base_theme` is `winespring-mode-b` or the brief sells products online.
Winespring brings the store templates, not the plugin: without it there is no shop, category or cart.

```bash
wp plugin install woocommerce --activate --path=<parent-dir>/<site>
wp option update woocommerce_currency EUR --path=<parent-dir>/<site>
wp rewrite flush --path=<parent-dir>/<site>
```

Activation creates the shop, cart, checkout and account pages; do not create them by hand. Then add
the categories and a few products from the brief. Each command prints the new ID, which goes into
the next one:

```bash
wp wc product_cat create --name="Accessories" --slug=accessories --user=admin --porcelain --path=<parent-dir>/<site>
wp media import <project-dir>/images/<file>.jpg --title="Leather belt" --alt="Chestnut leather belt" --porcelain --path=<parent-dir>/<site>
wp wc product create --name="Leather Belt" --type=simple --status=publish --regular_price=89 --categories='[{"id":<category-id>}]' --images='[{"id":<image-id>}]' --user=admin --porcelain --path=<parent-dir>/<site>
```

Photos not there yet: create the products without `--images` and add them in step 7 with
`wp wc product update <product-id> --images='[{"id":<image-id>}]' --user=admin`. Every category the
menus link to needs at least one product. If `wp option get woocommerce_coming_soon` prints `yes`,
visitors see a placeholder: set it to `no`. An "option does not exist" error is fine.

Check a category by what the page is, not by its status:

```bash
curl -s -o /tmp/<site>-category.html https://<site>.test/product-category/accessories/
grep -o "tax-product_cat term-[a-z0-9-]*" /tmp/<site>-category.html
```

It must print `tax-product_cat term-accessories`. Nothing printed means WooCommerce is inactive, the
category is missing or permalinks are plain.
