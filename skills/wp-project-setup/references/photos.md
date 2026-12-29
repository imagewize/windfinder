# Step 7: photos added

Step numbers, `SKILL_DIR` and file paths mean the same as in `SKILL.md`.

Run when the user has downloaded the photos into `images/` after the set-up, or in step 2 when
they were there already. Read `PROMPTS.md`, `README.md` and `images/CREDITS.md` first.

**0. No photos yet?** Offer to search for them instead of waiting for manual downloads, and wait for
a yes. There are two sources, chosen per need:

| Source | Use it for | Needs | Licence |
|--------|------------|-------|---------|
| `unsplash` | mood photos: hero, people, materials, food | `UNSPLASH_ACCESS_KEY` in `<project-dir>/.env`; a demo key allows 50 requests per hour | Unsplash License, no credit required |
| `openverse` | a real place, building or event | no key, but only 10 searches a day | CC0, public domain, CC BY or CC BY-SA; the last two need a visible credit on the site |

`grep -c UNSPLASH_ACCESS_KEY <project-dir>/.env` prints a count and never the key. Without a key, say
so in one line, offer Openverse for the needs it suits and give the manual list from step 6 for the rest.

Write `<project-dir>/scripts/photo-needs.json` from the "photos still needed" list in
`images/CREDITS.md`: a JSON array with one entry per slot (`use`; a concrete `query` taken from the
brief; `orientation` landscape, portrait or squarish; `source`, default `unsplash`; optional
`candidates`, default 8). Check that `photo-candidates/` is in the project's `.gitignore`. Then search:

```bash
node <project-dir>/scripts/fetch-photos.mjs search <project-dir>/scripts/photo-needs.json
```

This puts nothing in `images/`. It saves previews and a numbered contact sheet in
`<project-dir>/photo-candidates/`, reads the key from `.env` itself (do not pass it) and refuses to run
when `.env` is not in `.gitignore`. Take one screenshot of the sheet, with a window height of about
300 × rows + 60 × needs (4 photos per row):

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --hide-scrollbars --window-size=1280,2400 --screenshot=<project-dir>/photo-candidates/sheet.png file://<project-dir>/photo-candidates/sheet.html
```

Open it and choose by tile number; open a pick's own preview (`photo-candidates/<number>.jpg`) when the
tile is too small to judge. The first result is often not the right one, and Openverse also returns
maps, scans and drawings. When this session cannot see images (point 4), ask the user to open
`sheet.html` and name the numbers. Download only the chosen ones:

```bash
node <project-dir>/scripts/fetch-photos.mjs get 3 12 17
```

It saves them in `images/` and prints a `CREDITS.md` row for each, with the photographer, source page
and licence: use those rows in point 3. A new search replaces the candidates and their numbers, so
download first, then search again with a better query, with only the open needs in the file. A need that
stays without a good photo goes to the user for manual download. When all needs are covered:

```bash
rm -r <project-dir>/photo-candidates
```

**A photo of a real place** may only be named as that place when its source page says so. **CC BY and
CC BY-SA** photos need the maker, the licence and a link on the site itself, near the photo or in a
credits line: add that to prompt 1. An edited CC BY-SA photo keeps that licence. Openverse does not
check licences, so open the source page of every photo you use from it.

**1. Resize**, if the project has the script:

```bash
<project-dir>/scripts/resize-images.sh
```

**2. List sizes** in one call per format (a glob is fine, it is not a loop):

```bash
file <project-dir>/images/*.jpg
```

Each JPEG line shows width x height; run it again with `*.png` or `*.webp` if those exist. Portrait
is taller than wide, landscape wider than tall.

**3. Credits from the filenames.** Unsplash names a download
`<photographer-name>-<photo-id>-unsplash.jpg`. The photo ID is always the last 11 characters before
`-unsplash` and may itself contain `-` or `_`: in `rafaella-mendes-diniz-AoL-mVxprmk-unsplash.jpg`
the ID is `AoL-mVxprmk` and the photographer is Rafaella Mendes Diniz. Write one row per photo:

| File | Orientation | Use | Photographer | Source page | Licence |
|------|-------------|-----|--------------|-------------|---------|
| `rafaella-mendes-diniz-AoL-mVxprmk-unsplash.jpg` | portrait | featured models | Rafaella Mendes Diniz | https://unsplash.com/photos/AoL-mVxprmk | [Unsplash License](https://unsplash.com/license) |

Capitalise the name from the filename; it may lose accents or a surname particle, so tell the user
to check names that look odd. For any other file without a row from `fetch-photos.mjs`, leave
Photographer, Source page and Licence empty and list it in the report: never guess a name or an ID. Remove the
"photos still needed" list once every need is covered, or shorten it to what is still missing.

**4. Look at the photos.** Orientation alone is not enough: a landscape photo of a man with a phone
is not a bakery hero. And looking is easy to get wrong: on the first real run the agent scrolled a
contact sheet in four slices, reported that it had checked every photo, and still described most of
them wrongly (it called a row of cupcakes "bread and butter on a work table" and made it the hero).
The likeliest cause: that session ran a model without image support (in Vibe, no
`supports_images = true` in its `[[models]]` entry), so no image ever reached it and it described
photos it had not seen. Scrolling in slices may have added to it.

**First, can this session see images?** If you do not know which model the session runs, ask the
user. Read its `[[models]]` entry in `~/.vibe/config.toml`. Without `supports_images = true`, do
not build the sheet: write "uses by orientation only, not checked by eye" above the credits table,
assign by orientation, and tell the user to run this step again after switching with `/model` to a
model that has it (for example Mistral Large 4 or Medium 3.5). A screenshot tool that returns an error or
"too large to process" also means you did not see it.

With image support, build the sheet so a photo cannot be mixed up with its neighbour:

- Write `<project-dir>/contact-sheet.html` with `write_file`: a grid of 4 columns, one `<figure>`
  per photo, `<img src="images/<file>">` 300px wide and 220px high with `object-fit: contain`, and
  a large tile number (1, 2, 3 …) plus the filename as `<figcaption>` directly under each image.
- Below the grid, a numbered list: tile number, filename.
- Take **one** screenshot of the whole sheet, not slices. Each row of 4 is about 210px high, so set
  the window height to about 210 × rows + 200 (2400 fits 32 photos). Absolute paths; on Linux the
  binary is `google-chrome` or `chromium`:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --hide-scrollbars --window-size=1400,2400 --screenshot=<project-dir>/contact-sheet.png file://<project-dir>/contact-sheet.html
```

Open the PNG with `read_file`. Prefer it to browser tools: the headless screenshot needs no
extension and shows the whole sheet at once, and a browser-tool screenshot reaches the model the same
way, so it needs the same image support. Describe each tile by its number first, then
look the filename up in the list; never describe a filename from memory. Before writing the
credits, look again at every photo you are about to name as a primary (hero, first card, workshop,
about, shop front) and confirm its description matches. Then delete both files:

```bash
rm <project-dir>/contact-sheet.html <project-dir>/contact-sheet.png
```

If neither way shows you the images, say so plainly: write "uses by orientation only, not checked
by eye" above the credits table, and ask the user to look at the photos before stage 1. Never
describe a photo you have not seen; an Unsplash URL slug is a hint, not a check.

**5. Assign a use** to each photo from what it shows, its orientation and the sections in prompt 1
(landscape for the hero and wide strips, portrait for cards). Put the subject in the Use column
("cake card — layered cream cake"). Name one primary photo per section and the rest as alternates;
mark a photo that fits no section as "spare — <why>" so the build skips it. If an orientation or a
subject the sections need is missing, say which, and adjust prompt 1 instead of asking for photos
that are not there (for example: build the campaign strip from portrait crops, or shorten it).

**6. Choose the design.** Follow `references/design-choice.md`: three mock-ups from systems that suit this
type of site, with the project's own photos and matching open-licence fonts; the user picks one. That file
says when to skip it. Wait for the choice before you go on.

**7. Fit prompt 1.** Write the chosen design into it. Name the hero file and the primary photo per section in it. Check the hero
block in prompt 4 against the hero photo: a full-bleed photo needs `core/cover` or the hero
carousel, not `aludra/hero-split` (see the table in step 2), so fix that line too. Check that no
placeholder is left, as in step 2.

**8. Commit:**

Check `git -C <project-dir> status --short` first (the contact sheet and the mock-ups must not be in it), then stage only
the photos, the credits and the prompts (a folder argument, not `-A`, so nothing else slips in):

```bash
git -C <project-dir> add images PROMPTS.md
git -C <project-dir> commit -m "chore: add photos and credits"
```

Push only if the project has a remote and the user asked for it.

**9. Report** the chosen design and fonts, the primary photo per section, the spares and why, whether the photos were checked by
eye, the names to check, any missing orientation or subject, and how prompts 1 and 4 changed, then
the command and prompt 1 for stage 1. Ask the user to open the primaries before stage 1: the build
writes alt text and picks crops from these descriptions, so a wrong one ends up on the page.
