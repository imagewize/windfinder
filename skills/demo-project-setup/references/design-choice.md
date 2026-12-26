# Choose the design from three mock-ups

Text cannot show what a design will look like. So before prompt 1 is filled, the user picks from three
small mock-ups made with the project's own photos. It costs one short session and saves a rebuild.

**When:** in step 7 after the photos have a use, or in step 2 when the photos are there already or the
site uses drawings.

**Skip it** and write the design into prompt 1 directly when:

- the client has a brand guide, a `DESIGN.md` or a design that has to be followed
- the user named the design
- the session cannot see images (step 7, point 4): it cannot judge a mock-up. Give the three candidates
  in words and let the user choose
- the user asked for a run without questions: take the best fit and record why

## 1. Pick three systems

Load `design-system-library`. Open `references/site-types.md`, take the closest type of site and choose
three systems:

- They differ in **structure**: where the headline sits, how photos are arranged, how dense the page is.
  Three colour variants of one layout is not a choice.
- They fit the business, not only the list: a boat rental with a request form was well served by a system
  from the trades list.
- The project has what the "Needs" column asks for. Do not offer a design that lives on a strong portrait
  when there is none.
- Leave out designs, fonts and hero types of recent projects ("Recent designs" in `SKILL.md`, step 2),
  unless the brief asks for one.

Read each spec, vendored or from the pinned URL in that skill. Never work from memory.

## 2. Match the fonts

For a font that is not open licence, take the match from `references/font-matches.md` in the same skill. Note
the original and the match for each option, and whether the match was compared or is by class only.

## 3. Build the mock-ups

One HTML file per option, in a folder that is not committed (`design-options/` is in the project's
`.gitignore`):

```bash
mkdir -p <project-dir>/design-options
```

Write `option-a.html`, `option-b.html` and `option-c.html`. Each holds the header, the hero and **one** more
section, the same section in all three (the one that shows the most: the work, the products, the people).

- The project's own photos (`../images/<file>`), name and headline. The same words in all three, so the
  user compares design and not copy.
- Fonts from the Fontsource CDN; `font-matches.md` has the address format.
- Colours, sizes and corners from the spec, moved towards this client. No name, logo, copy or exact layout
  of the source brand.
- No menu script, no form logic and no other sections. This is a picture, not a start for `index.html`.

Take a screenshot of each on desktop and phone:

```bash
node <html-page-review-dir>/measure.mjs file://<project-dir>/design-options/option-a.html --width 1440 --full --screenshot <project-dir>/design-options/option-a.png
node <html-page-review-dir>/measure.mjs file://<project-dir>/design-options/option-a.html --width 390 --full --screenshot <project-dir>/design-options/option-a-phone.png
```

Then put the three next to each other, one image per width. Side by side shows at once whether they really
differ:

```bash
magick <project-dir>/design-options/option-a.png <project-dir>/design-options/option-b.png <project-dir>/design-options/option-c.png -resize 660x -gravity north -background white +append <project-dir>/design-options/desktop.jpg
magick <project-dir>/design-options/option-a-phone.png <project-dir>/design-options/option-b-phone.png <project-dir>/design-options/option-c-phone.png -gravity north -background white +append <project-dir>/design-options/phone.jpg
```

Look at both before you show them. Fix a headline that covers a face, unreadable text on a photo and
sideways scroll, and check that photos with a white background keep an edge on a white page. An option that does not work with these photos is replaced, not shown.

## 4. Let the user choose

Show or link both images and the three files, with two lines per option: what it does for this business, and its weak spot.
Recommend one and say why. The user can also combine ("A, with the colours of C"); if that changes the look a
lot, update that one mock-up and show it again.

## 5. Record the choice

In prompt 1, replace the sentences from "load design-system-library" up to and including the font and
"Variety" sentences with the choice:

> Design: load design-system-library and use the `<slug>` system (<category>), chosen by the user from
> three options; adapt it, never copy the brand. <The look in one sentence: page, type, corners, how photos
> are arranged>. Fonts: <heading font> for headings (in place of <original>; <what to watch>) and <body font> for
> the rest (in place of <original>), both OFL, as woff2 in fonts/. <Accent colour and how much of it>. Hero:
> <file>, <image and text position>.

Keep what follows it in prompt 1 (tokens, sections, mobile, the slop gate). Add one line to "Why it is written
this way" that names the three options. Then check the hero block in prompt 4 against the chosen hero.

When the user has chosen, the mock-ups have done their work. They are yours to delete:

```bash
rm -r <project-dir>/design-options
```
