# Start a new site

The one page to read before a new demo or client theme. It says what to tell the agent and what
happens next. The rules for each stage live in the skills and their `references/`, which this page
links to rather than repeats.

## 1. Open the agent

Open it anywhere, for example in `~/code`. `wp-project-setup` creates the project folder
itself, from the path you give it in the prompt.

Both tools start the agent with `--agent`: the agent profile carries the instructions that say
which skill to load for which task, so a plain session lacks them. The only difference is the
plugin namespace prefix in Claude Code:

| Tool | Command |
|------|---------|
| Mistral Vibe | `vibe --agent wp-frontend-builder` |
| Claude Code (windfinder plugin) | `claude --agent windfinder:wp-frontend-builder` |

In Claude Code, asking a plain session to "use the wp-frontend-builder agent" starts it as a
subagent, which cannot stop to ask you questions — so the choices in step 3 get made without
you. Always start with `--agent`.

For every later stage, `cd` into the project folder first and open a fresh session there.

**Fewer approval prompts.** The setup and the stages run `wp`, `valet` or `ddev`, `git`, `node` and
the toolbox scripts. In Vibe, put them in the project's `[tools.bash] allowlist` and grant the
toolbox paths, as in [Install → Fewer approval prompts](install.md). In Claude Code, allow them in
the project's `.claude/settings.json` (or with `/permissions`):

```json
{
  "permissions": {
    "allow": ["Bash(wp:*)", "Bash(valet:*)", "Bash(ddev:*)", "Bash(git:*)", "Bash(node:*)"]
  }
}
```

## 2. Start the setup

Only want one designed page, or working in a chat app? Use [`prompts/design-from-brief/`](../prompts/design-from-brief/) instead.

The recommended way is the slash command in Option 0 — one line, nothing to look up. Paste a
prompt (Options A and B) when you want the text itself. Everything on this page works in both tools;
only the slash command's name differs:

| Tool | Slash command |
|------|---------------|
| Mistral Vibe | `/wp-project-setup` |
| Claude Code (windfinder plugin) | `/windfinder:wp-project-setup` |

The prompts in Options A and B start with "Load wp-project-setup", which is the same in both.

### Option 0: slash command — the recommended start

Start the agent session, then type one line. In Mistral Vibe:

```
/wp-project-setup a bakery in ~/code/bakery-demo
```

In Claude Code:

```
/windfinder:wp-project-setup a bakery in ~/code/bakery-demo
```

More arguments can follow — environment, base theme, `pages …`, `blog …`, language, visuals
(`photos` or `drawings`), `repo owner/name`. In Mistral Vibe:

```
/wp-project-setup a garden design company in ~/code/garden-demo valet aviendha-mode-b pages Over ons, Diensten, Contact blog Nieuws Dutch photos
```

In Claude Code:

```
/windfinder:wp-project-setup a garden design company in ~/code/garden-demo valet aviendha-mode-b pages Over ons, Diensten, Contact blog Nieuws Dutch photos
```

Leave out what you do not care about — the rest gets the defaults of Option A below, stated as
assumptions. The full grammar is in the skill under "Slash-command arguments".

Use a folder that does not exist yet, or one with only your photos in `images/`. When the folder
already holds a project, the agent stops and asks before it writes anything.

**Rather be asked?** Type the command with nothing after it. In Mistral Vibe:

```
/wp-project-setup
```

In Claude Code:

```
/windfinder:wp-project-setup
```

The agent asks for the details in three short rounds
(what and where, the business, the site), and "you decide" is fine for everything but the type of
site. It then shows the whole brief and writes nothing until you agree. Use this when the business is
real or you care about the name, audience and tone; the one-line form invents what you leave out.

### Option A: paste a short prompt, the agent fills the gaps

Name the type of site and the choices you care about, and let the agent invent the rest. The type
steers the design direction, so always give it. The agent drafts the business, audience, sections
and tone, and states every assumption instead of asking a string of questions:

```
Load wp-project-setup. Set up a new demo for <type of site, e.g. a gardening equipment shop, a law firm, a restaurant> in ~/code/<project-name>.
Use <valet | ddev | trellis | existing> and <aviendha-mode-b | winespring-mode-b | core-blocks-mode-a | elayne-child>.
Other pages: <e.g. About, Services, Contact, or none>. Blog: <title, or no blog>. All copy in <language>.
Visuals: <photos, added after setup | inline drawings>.
Ask no questions: invent the business, audience, sections and tone, list your assumptions, and go on.
```

Filled in, for a Dutch garden designer on Laravel Valet:

```
Load wp-project-setup. Set up a new demo for a garden design company in ~/code/garden-demo.
Use valet and aviendha-mode-b.
Other pages: Over ons, Diensten, Contact. Blog: Nieuws. All copy in Dutch.
Visuals: photos, added after setup.
Ask no questions: invent the business, audience, sections and tone, list your assumptions, and go on.
```

Replace the placeholders in `<…>` with your own choices. Leave "Ask no questions" out to get one
message listing what is missing instead. Environment and base theme are optional: delete the
"Use …" sentence and the agent detects what the machine has and proposes both (step 3). Without the
"Other pages" line it proposes about, services and contact, and a blog only when the brief mentions
news or articles. The other pages and the blog are built after the homepage, in stages 6 and 7. Anything
invented lands in the project's `README.md` brief, so you can correct it before stage 1.

**No Unsplash key is needed here.** After setup you add photos yourself or
[let the agent search](#let-the-agent-search-for-photos). Only the Unsplash search needs a key, which
you put in the project's `.env`, never in a prompt.

**How many pages?**

| You want | Write |
|----------|-------|
| One page for a business | `Other pages: none. Blog: no blog.` |
| A small business site | `Other pages: About, Services, Contact. Blog: no blog.` |
| A full site | `Other pages: About, Services, Pricing, Team, Contact. Blog: News.` |
| A landing page: one offer, one action, for example for an ad campaign | "Set up a new landing page for <offer>" instead of "Set up a new demo for …", with `Other pages: none. Blog: no blog.` |

Any page name works. You can also [add pages later](#add-pages-later).

### Option B: full brief

Use this when you have a real client, reference sites or a layout in mind. The prompt below is a
template: the gardening equipment shop is only an illustration. The type of site steers the design
direction, so it is the first thing to fill in. Fill in what you know; anything you leave out, the
agent proposes and asks you to confirm.

```
Load wp-project-setup. Set up a new demo for <type of site, e.g. a gardening equipment shop, a law firm, a restaurant>:
- Project folder: ~/code/<project-name>
- Business: <name, place, size, what they sell>
- Audience: <who buys>
- Main actions: <1–2, e.g. "Browse tools", "Visit the shop">
- Tone and language: <e.g. practical, plain English>
- Page and sections: <homepage or landing page: header, hero, categories, …>
- Other pages: <e.g. About, Services, Contact, or none; blog "News" or no blog>
- References: <url> (take: <layout, density, photo treatment>; not its name, logo or copy)
- Visuals: own photos in images/ (or inline drawings)
- Environment: <valet | ddev | trellis | existing>   (optional, detected if left out)
- Base theme: <aviendha-mode-b | winespring-mode-b | core-blocks-mode-a | elayne-child>   (optional, default aviendha-mode-b)
```

Whichever prompt you paste, the setup run saves it verbatim as `INITIAL-PROMPT.md` in the project
folder and keeps it in the first commit, so the project records exactly how it was started. (Before
this was automatic, you asked for the file in the prompt itself — europa-demo's initial prompt ends
with "Keep this file (INITIAL-PROMPT.md) in the first commit.") When you let the agent ask, the brief
you agreed to is saved below the command.

## 3. Confirm the choices

The agent checks the machine (`valet`, `ddev`) and proposes the environment and base theme. It then
runs [`project-preflight`](../skills/project-preflight/SKILL.md) for that choice: a table shows every tool
checked, the install command for what is missing and a verdict (Ready, Ready with gaps or Not ready). It
installs nothing itself. To check a machine beforehand, paste "Load project-preflight. I want to use
valet and aviendha-mode-b." After that the agent writes `setup.yml` at the project root:

```yaml
environment: ddev
base_theme: aviendha-mode-b
pages: [About, Services, Contact]
blog: News
```

The allowed values are listed in [`wp-project-setup`](../skills/wp-project-setup/SKILL.md)
under "setup.yml". Edit the file and say so in the next session to change a choice.

## 4. What you get

A project folder with `README.md` (the brief), `AGENTS.md` (session rules), `PROMPTS.md` (one
ready-to-paste prompt per stage), `INITIAL-PROMPT.md` (the verbatim prompt you pasted, so the
project records how it was started — see
[europa-demo](https://github.com/imagewize/europa-demo/blob/main/INITIAL-PROMPT.md)),
`images/CREDITS.md`, `setup.yml`, a local site with the plugins
for the chosen environment, and a first commit that includes `INITIAL-PROMPT.md`. The agent ends by naming the next command.

A setup run ends with three design mock-ups to choose from — `wp-project-setup` from one brief,
sped up, with some log lines removed:

![Terminal recording of Mistral Vibe's wp-frontend-builder setting up a demo for an invented café-restaurant: brief, local Valet site, Unsplash photos and three design mock-ups](assets/europa-demo.gif)

![Three homepage mock-ups for the café Europa: a warm off-white layout, an editorial layout with a large condensed headline, and a dark layout with the headline in a white box over the photo](assets/europa-designs.jpg)

## 5. Then run the stages from `PROMPTS.md`

Open a fresh session in the project folder for each stage, with the stage's agent, and paste its
prompt. The numbers match the stages in `PROMPTS.md`, which gives each command for both
tools: `vibe --agent <agent>` and `claude --agent windfinder:<agent>`.

| # | Stage | Agent | What | Rules live in |
|---|-------|-------|------|---------------|
| 0 | Setup and photos | `wp-frontend-builder` | This page, steps 1–4. Then download the photos into `images/` and run "Load wp-project-setup. Photos added to images/…", or [let the agent search for them](#let-the-agent-search-for-photos). In that run you also pick the design from three mock-ups | `wp-project-setup` steps 1–7 |
| 1 | Build from brief | `wp-frontend-builder` | Brief to one `index.html` prototype | `frontend-design`, `no-ai-design-slop` |
| 2 | Review the built page | `ux-designer` | Numbered notes in `REVIEW.md`; the page is not edited | `html-page-review` |
| 3 | Apply review notes | `wp-frontend-builder` | A few notes from `REVIEW.md` per run, fixed in `index.html` and checked in screenshots | `html-page-review` |
| 4 | Convert to a block theme | `wp-frontend-builder` | The prototype as a theme, Mode A or B | `html-to-block-theme` ([forking a starter](../skills/html-to-block-theme/references/forking-a-starter-theme.md), [validation](../skills/html-to-block-theme/references/validation-checklist.md)) |
| 5 | Design pass against `index.html` | `wp-frontend-builder` | The live site compared with the prototype in a report-only round, then apply rounds | `html-to-block-theme`, `html-page-review` |
| 6 | Secondary pages | `wp-frontend-builder` | About, services, contact and so on, composed from the homepage's sections without a prototype per page | `html-to-block-theme` ([secondary pages](../skills/html-to-block-theme/references/secondary-pages.md)) |
| 7 | Blog and other templates | `wp-frontend-builder` | Blog index, category, single post, search and 404, tested with demo posts | same reference, section 4 |
| 8 | Speed check | `wp-frontend-builder` | The built theme loaded as a phone on a slow connection: a report-only round, then apply rounds. Not the HTML prototype | `html-page-review` (speed check), `html-to-block-theme` ([assets](../skills/html-to-block-theme/references/asset-optimization.md)) |

The `PROMPTS.md` of each project is its playbook. It is generated per project, so a stage rule
changes in the skill and reaches new projects without a second document to keep in sync.

A worked example with the commands and what went wrong is the
[`architect-demo`](https://github.com/imagewize/architect-demo) `PROMPTS.md`.

### Add pages later

A site that started with only a homepage can get more pages at any time, once its block theme is built
(stage 4). Open a fresh `wp-frontend-builder` session in the project folder and paste:

```
Load html-to-block-theme and follow references/secondary-pages.md.
Add these pages: <e.g. Pricing, Team>. Update the menus, setup.yml and PROMPTS.md.
```

The agent composes them from the homepage's sections and leaves existing pages alone. For a blog, add
"Also add a blog called <title>".

### Let the agent search for photos

The agent can search two sources, make a numbered contact sheet and download only the photos you or it
choose:

- **Unsplash** for mood photos. Create a free app at
  [unsplash.com/oauth/applications](https://unsplash.com/oauth/applications) and put its Access Key in
  the project's `.env` yourself, never in a prompt (the generated `.gitignore` already lists `.env`).
  A demo key allows 50 requests per hour.
- **Openverse** for real places and buildings: openly licensed photos from Wikimedia Commons, Flickr and
  others. No key, but 10 searches a day. CC BY and CC BY-SA photos need a visible credit on the site.

```
UNSPLASH_ACCESS_KEY=<key>
```

Then paste the "Or let the agent search" prompt from stage 0 of the project's `PROMPTS.md`. The agent
looks for the photos listed in `images/CREDITS.md`, chooses by eye and fills in the credits, licence
included.
