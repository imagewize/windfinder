# The brief

Fill this in first. The same brief goes into [`CLI.md`](CLI.md) and [`CHAT.md`](CHAT.md). Copy the
block, replace every `<…>`, and delete lines you have no answer for. The model then has to state what
it assumed.

```
Brief:
- Page: <homepage | landing page | about page>, for <what the business is>
- Name and place: <name, town, country> <(invented business for a demo), if it is>
- What they do: <what they sell or make, size, since when>
- Audience: <who comes to this page, and what they want to know>
- Main actions: <one or two, in the words of the button, e.g. "Order a cake" and "Visit the shop">
- Tone and language: <e.g. warm, plain Dutch; all on-screen copy in Dutch>
- Sections: <header, hero, …, contact, footer; with counts and form fields>
- Facts to use: <prices, opening hours, address, services; only what is true>
- References: <URL> for <what to take from it>; do not copy its name, logo, layout or copy
- Fonts and colours: <wishes, brand colours, or "none given">
- Images: <file names with subject and orientation, or "none, draw with inline SVG">
```

## What makes a brief work

- **A name, an audience and a main action** keep the copy specific. Without them you get a page that
  fits any company.
- **Say "homepage, not a landing page"** when you mean it. Otherwise the page narrows to one
  conversion goal.
- **Say what to take from a reference.** A URL alone gives a model nothing when it cannot open the
  site.
- **Describe each photo:** file name, subject, orientation. A chat model cannot see your folder, and a
  model without image support cannot see the photo.
- **Mark an invented business as invented.** Then the model may make up details. For a real client it
  may not.
