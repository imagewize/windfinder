#!/usr/bin/env node
// Scores a project produced by a wp-project-setup run against expected.json: the files the skill
// promises, no leftover {{…}} placeholders or template comments, the setup.yml values, the
// PROMPTS.md status-table rows and stage 4 variant, the first commit on main, and — with
// --url/--site-path — the local site's status code and active plugins. A missing file fails every
// check on it, so the total is the same for every run. No npm dependencies (Node 18+); --url needs
// curl and --site-path needs WP-CLI.
// Usage: node score.mjs <project-dir> [--url https://<site>.test] [--site-path <wp-root>]
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const projectArg = args[0] && !args[0].startsWith('--') ? args[0] : undefined;
const projectDir = projectArg && resolve(projectArg);
const flag = (name) => {
	const i = args.indexOf(name);
	return i === -1 ? undefined : args[i + 1];
};
const url = flag('--url');
const sitePath = flag('--site-path');

if (!projectDir || !existsSync(projectDir)) {
	console.error('Usage: node score.mjs <project-dir> [--url https://<site>.test] [--site-path <wp-root>]');
	process.exit(2);
}

const expected = JSON.parse(readFileSync(new URL('./expected.json', import.meta.url), 'utf8'));

let pass = 0;
let fail = 0;
const check = (name, ok, detail = '') => {
	console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
	ok ? pass++ : fail++;
};

const read = (rel) => {
	const path = join(projectDir, rel);
	return existsSync(path) ? readFileSync(path, 'utf8') : null;
};

// Detail for a check on a file that is not there.
const missing = (content) => (content === null ? 'file missing' : '');

// Required files exist and are not empty.
for (const rel of expected.required_files) {
	const content = read(rel);
	check(`file ${rel}`, content !== null && content.trim() !== '');
}

// No leftover template placeholders or guidance comments.
for (const [rel, needles] of Object.entries(expected.forbidden_in_files)) {
	const content = read(rel);
	for (const needle of needles) {
		check(`${rel} has no ${JSON.stringify(needle)}`, content !== null && !content.includes(needle), missing(content));
	}
}

// Required content per file (case-insensitive: the brief may be in Dutch).
for (const [rel, needles] of Object.entries(expected.required_in_files)) {
	const content = read(rel);
	const lower = content?.toLowerCase();
	for (const needle of needles) {
		check(`${rel} contains ${JSON.stringify(needle)}`, content !== null && lower.includes(needle.toLowerCase()), missing(content));
	}
}

// Lines that must match a pattern at least `min` times.
for (const [rel, rules] of Object.entries(expected.required_lines)) {
	const content = read(rel);
	for (const { name, pattern, min } of rules) {
		const found = content?.split('\n').filter((line) => new RegExp(pattern).test(line)).length ?? 0;
		check(`${rel} has ${name} (at least ${min})`, found >= min, missing(content) || `found ${found}`);
	}
}

// setup.yml holds the confirmed choices. Minimal parser: top-level `key: value`, inline
// `[a, b]` lists, `true`/`false`, quoted strings and # comments. Not a full YAML parser.
const unquote = (s) => s.trim().replace(/^(["'])(.*)\1$/, '$2');
const parseSetupYml = (text) => {
	const out = {};
	for (const line of text.split('\n')) {
		const m = line.match(/^([a-z_]+):\s*(.*)$/);
		if (!m) continue;
		let value = m[2].replace(/(^|\s)#.*$/, '').trim();
		if (value.startsWith('[')) {
			value = value.replace(/^\[|\]$/g, '').split(',').map(unquote).filter(Boolean);
		} else if (value === 'false') {
			value = false;
		} else if (value === 'true') {
			value = true;
		} else {
			value = unquote(value);
		}
		out[m[1]] = value;
	}
	return out;
};
const setupYml = read('setup.yml');
const parsedYml = setupYml === null ? {} : parseSetupYml(setupYml);
for (const [key, want] of Object.entries(expected.setup_yml)) {
	check(`setup.yml ${key} = ${JSON.stringify(want)}`, JSON.stringify(parsedYml[key]) === JSON.stringify(want),
		missing(setupYml) || `got ${JSON.stringify(parsedYml[key])}`);
}

// Git: expected branch, the message of the first (root) commit, clean tree. A failing git command
// fails its own check only.
const gitCheck = (name, gitArgs, test) => {
	try {
		const out = execFileSync('git', ['-C', projectDir, ...gitArgs], { encoding: 'utf8', stdio: 'pipe' }).trim();
		check(name, test(out), `got ${JSON.stringify(out.split('\n')[0])}`);
	} catch (error) {
		check(name, false, error.stderr?.trim() || error.message);
	}
};
gitCheck(`git branch is ${expected.git.branch}`, ['branch', '--show-current'], (out) => out === expected.git.branch);
gitCheck(`first commit matches /${expected.git.first_commit_matches}/`, ['log', '--reverse', '--format=%s'],
	(out) => new RegExp(expected.git.first_commit_matches).test(out.split('\n')[0]));
if (expected.git.clean_tree) {
	gitCheck('git tree is clean', ['status', '--short'], (out) => out === '');
}

// Local site, only when asked: the URL answers with the expected status, the plugins are active.
// curl, not fetch: Node does not trust Valet's own certificate authority, the system's curl does.
if (url) {
	const name = `${url} answers ${expected.site.url_status}`;
	try {
		const code = execFileSync('curl', ['-sS', '-o', '/dev/null', '-w', '%{http_code}', url], { encoding: 'utf8', stdio: 'pipe' });
		check(name, Number(code) === expected.site.url_status, `got ${code}`);
	} catch (error) {
		check(name, false, error.stderr?.trim() || error.message);
	}
}
if (sitePath) {
	let active = new Set();
	let problem = '';
	try {
		const csv = execFileSync('wp', ['plugin', 'list', `--path=${sitePath}`, '--fields=name,status', '--format=csv'], { encoding: 'utf8', stdio: 'pipe' });
		active = new Set(csv.split('\n').slice(1).map((line) => line.split(',')).filter((cols) => cols[1] === 'active').map((cols) => cols[0]));
	} catch (error) {
		problem = error.stderr?.trim() || error.message;
	}
	for (const plugin of expected.site.plugins_active) {
		check(`plugin ${plugin} is active`, active.has(plugin), problem);
	}
}

console.log(`\n${pass} of ${pass + fail} checks passed`);
process.exit(fail === 0 ? 0 : 1);
