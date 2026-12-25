# Prompt: Bakkerij Lindeboom

Pasted into `vibe --agent wp-frontend-builder` in the project folder. Copied unchanged from
[`bakery-demo/PROMPTS.md`](https://github.com/imagewize/bakery-demo/blob/main/PROMPTS.md), stage 1.

```
Build the homepage for Bakkerij Lindeboom, a family bakery in Utrecht, as one self-contained index.html with embedded CSS.

Brief:
- Name and place: Bakkerij Lindeboom, Utrecht, Netherlands (invented business for a demo)
- What they do: family bakery, 12 people, since 1987
- Audience: neighbourhood customers and office caterers
- Main actions: "Order a cake" (Dutch: "Bestel een taart") and "Visit the shop" ("Kom langs in de winkel")
- Tone and language: warm, plain Dutch — all on-screen copy in Dutch
- References: example.com — take the full-bleed photos and the name-only captions; do not copy its name, logo, layout or copy

This is a homepage, not a landing page. Sections: header, hero, cakes, workshop, about, order form (fields: name, email, date, cake, message), contact, footer.

Images: use only the files in images/ (subjects, orientations and uses in images/CREDITS.md), as <img> with width, height, alt text written from the subject in CREDITS.md and loading="lazy" except the hero. Hero: images/tabitha-turner-Ns2aJ5OXKds-unsplash.jpg (croissants and pains au chocolat on a board with a rolling pin, whisk, eggs and butter, top-down, landscape), full-bleed with the text over it. Cake cards: katie-rosario-QNyRp21hb5I (pink drip cake), heather-barnes-WbZesfqwR-A (macarons), deva-williamson-S2jw81lfrG0 (strawberry cupcakes), mockup-graphics-OdE9bKLNhQs (strawberry tart slice); alternates farhan-shaikh-rVOIf6tc5DU (palmiers) and brooke-lark-V4MBq8kue3U (fruit tarts). Workshop: nadya-spetnitskaya-tOYiQxF9-Ys (hands kneading dough), alternate hamideh-jafari-974x2guatCs (sifting flour). About: alan-aprilio-FJyjcrEBsMo (sourdough loaf), alternates mae-mu-BxsGyQwjwaw and angelo-pantazis-2-U0A2tNYhM (bread shelves). Contact: do-nhu--CC1HQ0O8YY (patisserie shop front; crop to the sign and the lit kitchen, the window shows another shop's branding and Vietnamese prices), alternate yeh-xintong-go3DT3PpIw4 (bakery display). Do not use the photos marked spare. No url() backgrounds, no external image URLs.

Minimal questions: state your assumptions at the top of your reply, then build.

Design: load design-system-library and check the Food & Beverage and Retail & E-commerce categories for a fitting system; adapt it, never copy a brand. If none fits, load frontend-design and pick one anchor. No font or colour wishes were given: choose a warm, plain palette that suits a family bakery. Fonts open-licence and available as woff2 (Fontsource or Google Fonts), so the block theme can bundle them. Lock the tokens as --wp--preset--* custom properties. One <section> per future block pattern, marked with HTML comments. Mobile-first, accessible, a hamburger menu under 1024px. Run the no-ai-design-slop gate before you hand off.
```
