#!/usr/bin/env node
// Prints the ready-to-paste initial prompt for demo-project-setup (Option A in
// docs/start-a-site.md), filled in from flags or asked for interactively:
//
//   node new-demo-prompt.mjs                                  # asks the questions
//   node new-demo-prompt.mjs --type "a garden design company" --dir ~/code/garden-demo
//   node new-demo-prompt.mjs --type "a bakery" --dir ~/code/bakery-demo --env valet \
//       --theme aviendha-mode-b --pages "Over ons, Diensten, Contact" --blog Nieuws \
//       --lang Dutch --visuals photos --out ~/code/bakery-demo/INITIAL-PROMPT.md
//
// Flags:
//   --type "a garden design company"   required; --landing "one offer" instead for a landing page
//   --dir ~/code/garden-demo           required
//   --env valet|ddev|trellis|existing  left out of the prompt when not given (the agent detects)
//   --theme aviendha-mode-b|winespring-mode-b|core-blocks-mode-a|elayne-child   same
//   --pages "About, Services, Contact"|none    default: About, Services, Contact
//   --blog "News"|none                        default: none
//   --lang English                            default: English
//   --visuals photos|drawings                 default: photos (added after setup)
//   --repo owner/name                         adds "Create a private GitHub repository ... and push."
//   --out PATH                                also write the prompt to PATH (e.g. the project's
//                                             INITIAL-PROMPT.md)
//
// No packages, Node 18+.

import { mkdirSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { dirname, resolve } from 'node:path';

const ENVS = ['valet', 'ddev', 'trellis', 'existing'];
const THEMES = ['aviendha-mode-b', 'winespring-mode-b', 'core-blocks-mode-a', 'elayne-child'];
const VISUALS = ['photos', 'drawings'];

function usage() {
  console.error('usage: node new-demo-prompt.mjs --type "a garden design company" --dir ~/code/garden-demo [flags]');
  console.error('       run without --type/--dir in a terminal to be asked; --help lists all flags');
  process.exit(1);
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--help' || flag === '-h') {
      console.log('Flags: --type --landing --dir --env --theme --pages --blog --lang --visuals --repo --out');
      process.exit(0);
    }
    if (!flag.startsWith('--') || i + 1 >= argv.length) usage();
    args[flag.slice(2)] = argv[++i];
  }
  return args;
}

function oneOf(value, allowed, flag) {
  if (!allowed.includes(value)) {
    console.error(`${flag}: ${JSON.stringify(value)} not allowed, use one of: ${allowed.join(', ')}`);
    process.exit(1);
  }
  return value;
}

async function ask(rl, question, fallback) {
  const hint = fallback === undefined ? '' : ` [${fallback}]`;
  const answer = (await rl.question(`${question}${hint}: `)).trim();
  return answer === '' ? fallback : answer;
}

async function interactive(args) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    if (!args.type) {
      const type = await ask(rl, 'Type of site, e.g. "a garden design company" (or "landing page for <offer>")');
      if (type.startsWith('landing page for ')) args.landing = type.slice('landing page for '.length);
      else args.type = type;
    }
    args.dir ??= await ask(rl, 'Project folder, e.g. ~/code/garden-demo');
    args.env = await ask(rl, `Environment (${ENVS.join('|')})`, '') ?? undefined;
    if (args.env === '') delete args.env;
    args.theme = await ask(rl, `Base theme (${THEMES.join('|')})`, '') ?? undefined;
    if (args.theme === '') delete args.theme;
    args.pages = await ask(rl, "Other pages, comma list or 'none'", 'About, Services, Contact');
    args.blog = await ask(rl, "Blog title or 'none'", 'none');
    args.lang = await ask(rl, 'Language', 'English');
    args.visuals = await ask(rl, `Visuals (${VISUALS.join('|')})`, 'photos');
    args.repo = await ask(rl, 'GitHub repository owner/name', 'none');
    if (args.repo === 'none') delete args.repo;
    args.out = await ask(rl, 'Also save the prompt to a file (path, empty for no)');
    if (args.out === '') delete args.out;
  } finally {
    rl.close();
  }
  return args;
}

function buildPrompt(a) {
  const lines = [];
  if (a.landing) lines.push(`Load demo-project-setup. Set up a new landing page for ${a.landing} in ${a.dir}.`);
  else lines.push(`Load demo-project-setup. Set up a new demo for ${a.type} in ${a.dir}.`);
  if (a.env && a.theme) lines.push(`Use ${a.env} and ${a.theme}.`);
  else if (a.env) lines.push(`Use ${a.env}.`);
  else if (a.theme) lines.push(`Use ${a.theme}.`);
  const pages = a.pages === 'none' ? 'none' : (a.pages ?? 'About, Services, Contact');
  const blog = !a.blog || a.blog === 'none' ? 'no blog' : a.blog;
  lines.push(`Other pages: ${pages}. Blog: ${blog}. All copy in ${a.lang ?? 'English'}.`);
  lines.push(`Visuals: ${a.visuals === 'drawings' ? 'inline drawings' : 'photos, added after setup'}.`);
  if (a.repo) lines.push(`Create a private GitHub repository ${a.repo} and push.`);
  lines.push('Ask no questions: invent the business, audience, sections and tone, list your assumptions, and go on.');
  return lines.join('\n');
}

const args = parseArgs(process.argv.slice(2));
if ((!args.type && !args.landing) || !args.dir) {
  if (process.stdin.isTTY) await interactive(args);
  else usage();
}
if (args.landing) delete args.type;
if (args.env) oneOf(args.env, ENVS, '--env');
if (args.theme) oneOf(args.theme, THEMES, '--theme');
if (args.visuals) oneOf(args.visuals, VISUALS, '--visuals');

const prompt = buildPrompt(args);
console.log(prompt);
console.error('\nStart a session with "vibe --agent wp-frontend-builder" (Mistral Vibe) or');
console.error('"claude --agent windfinder:wp-frontend-builder" (Claude Code), then paste the prompt above.');
if (args.out) {
  const target = resolve(args.out);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, prompt + '\n');
  console.error(`Saved to ${target}`);
}
