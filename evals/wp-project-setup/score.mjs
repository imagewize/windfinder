#!/usr/bin/env node
// Scores a project produced by a wp-project-setup run against expected.json: the files the skill
// promises, no leftover {{…}} placeholders or template comments, the setup.yml values, the
// PROMPTS.md status-table rows, the first commit on main, and — with --url/--site-path — the local
// site's status code and active plugins. No dependencies (Node 18+).
// Usage: node score.mjs <project-dir> [--url https://<site>.test] [--site-path <wp-root>]
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const projectDir = resolve(args[0] ?? '');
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

// Required files exist and are not empty.
for (const rel of expected.required_files) {
	const content = read(rel);
	check(`file ${rel}`, content !== null && content.trim() !== '');
}

// No leftover template placeholders or guidance comments.
for (const [rel, needles] of Object.entries(expected.forbidden_in_files)) {
	const content = read(rel);
	if (content === null) continue; // already failed above
	for (const needle of needles) {
		check(`${rel} has no ${JSON.stringify(needle)}`, !content.includes(needle));
	}
}

// Required content per file (case-insensitive: the brief may be in Dutch).
for (const [rel, needles] of Object.entries(expected.required_in_files)) {
	const content = read(rel);
	if (content === null) continue;
	const lower = content.toLowerCase();
	for (const needle of needles) {
		check(`${rel} contains ${JSON.stringify(needle)}`, lower.includes(needle.toLowerCase()));
	}
}

// setup.yml holds the confirmed choices. Minimal parser: top-level `key: value`, inline
// `[a, b]` lists and `false`; comments start with #.
const parseSetupYml = (text) => {
	const out = {};
	for (const line of text.split('\n')) {
		const m = line.match(/^([a-z_]+):\s*(.*)$/);
		if (!m) continue;
		let value = m[2].trim();
		if (value.startsWith('[')) {
			value = value.replace(/^\[|\]$/g, '').split(',').map((s) => s.trim()).filter(Boolean);
		} else if (value === 'false') {
			value = false;
		} else if (value === 'true') {
			value = true;
		}
		out[m[1]] = value;
	}
	return out;
};
const setupYml = read('setup.yml');
if (setupYml !== null) {
	const parsed = parseSetupYml(setupYml);
	for (const [key, want] of Object.entries(expected.setup_yml)) {
		check(`setup.yml ${key} = ${JSON.stringify(want)}`, JSON.stringify(parsed[key]) === JSON.stringify(want),
			`got ${JSON.stringify(parsed[key])}`);
	}
}

// Git: first commit on the expected branch, matching message, clean tree.
const git = (...gitArgs) => execFileSync('git', ['-C', projectDir, ...gitArgs], { encoding: 'utf8' }).trim();
try {
	check(`git branch is ${expected.git.branch}`, git('branch', '--show-current') === expected.git.branch,
		`got ${git('branch', '--show-current')}`);
	const firstCommit = git('log', '-1', '--format=%s');
	check(`first commit matches /${expected.git.first_commit_matches}/`,
		new RegExp(expected.git.first_commit_matches).test(firstCommit), `got ${JSON.stringify(firstCommit)}`);
	if (expected.git.clean_tree) {
		const status = git('status', '--short');
		check('git tree is clean', status === '', `git status --short: ${JSON.stringify(status)}`);
	}
} catch (error) {
	check('git checks run', false, error.message);
}

// Local site, only when asked: the URL answers with the expected status, the plugins are active.
if (url) {
	try {
		const response = await fetch(url, { redirect: 'manual' });
		check(`${url} answers ${expected.site.url_status}`, response.status === expected.site.url_status,
			`got ${response.status}`);
	} catch (error) {
		check(`${url} answers ${expected.site.url_status}`, false, error.message);
	}
}
if (sitePath) {
	try {
		const csv = execFileSync('wp', ['plugin', 'list', `--path=${sitePath}`, '--fields=name,status', '--format=csv'], { encoding: 'utf8' });
		const active = new Set(csv.split('\n').slice(1).map((line) => line.split(',')).filter((cols) => cols[1] === 'active').map((cols) => cols[0]));
		for (const plugin of expected.site.plugins_active) {
			check(`plugin ${plugin} is active`, active.has(plugin));
		}
	} catch (error) {
		check('wp plugin list runs', false, error.message);
	}
}

console.log(`\n${pass} of ${pass + fail} checks passed`);
process.exit(fail === 0 ? 0 : 1);
