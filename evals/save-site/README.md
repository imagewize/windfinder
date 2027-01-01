# Eval: save-site

Tests [`save-site.mjs`](../../skills/html-page-review/save-site.mjs), which saves pages of a live site as plain HTML files to
rebuild them. It makes a small site on your own machine with what goes wrong on real ones, saves it and checks the copy. It uses no
model and no WordPress, and runs in CI on every pull request. It needs Node 22+ and Chrome:

```bash
node evals/save-site/test.mjs
```

- **Broken input:** a page that is missing, gives a server error, or redirects to another site or to another page; a missing
  image; a folder with other files in it; a page outside the site; no permission given.
- **What a copy easily loses:** images that load on scroll, phone crops, images in CSS, text and styles that a script adds.
- **What may not happen:** a POST or beacon to the site, a script or a hidden form token in the copy, a request to the network when the copy
  is opened.

When you change the script, add the case to the small site and to the checks.
