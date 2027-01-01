#!/usr/bin/env node
// Scores a theme that html-to-block-theme built from source/index.html.
// Usage: node score.mjs <theme-dir> [--url http://site.test [--site-path /abs/site]]
// Without --url the files are checked; with it, the photo and the layout are checked on the site. --site-path
// (the WordPress folder, for WP-CLI) adds the check that a change in Site Editor > Styles reaches the page.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args.splice(args.indexOf(name), 2)[1] : null);
const url = option('--url');
const sitePath = option('--site-path');
if (!args[0]) {
	console.error('Usage: node score.mjs <theme-dir> [--url http://site.test [--site-path /abs/site]]');
	process.exit(2);
}
const theme = resolve(args[0]);
const expected = JSON.parse(readFileSync(join(here, 'expected.json'), 'utf8'));
let failed = 0;
const check = (ok, label, detail = '') => {
	failed += ok ? 0 : 1;
	console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok || !detail ? '' : `\n${detail}`}`);
};
const read = (folder) => existsSync(join(theme, folder))
	? readdirSync(join(theme, folder), { recursive: true }).filter((f) => /\.(html|php)$/.test(f)).map((f) => readFileSync(join(theme, folder, f), 'utf8'))
	: [];

const folders = ['templates', 'parts', 'patterns'].filter((f) => existsSync(join(theme, f)));
const markup = folders.flatMap(read).join('\n');

const blocks = spawnSync(process.execPath, [join(here, 'validate.mjs'), ...folders.map((f) => join(theme, f))], { encoding: 'utf8' });
check(folders.length > 0 && blocks.status === 0, 'block markup is valid and unchanged on save', (blocks.stdout + blocks.stderr).trim());
check(!/<!-- wp:html\b|<style\b|<script\b/.test(markup), 'no core/html, <style> or <script> in block markup');

const groups = markup.match(/<!-- wp:group\b[\s\S]*?-->/g) ?? [];
const unnamed = groups.filter((g) => !/"metadata":\{[^}]*"name":"[^"]+"/.test(g));
check(groups.length > 0 && unnamed.length === 0, `every group has a name (${groups.length} groups)`, unnamed.map((g) => g.slice(0, 120)).join('\n'));

const audit = spawnSync('python3', [join(here, '../../skills/theme-rules/scripts/theme_rules.py'), theme, '--audit', '--strict'], { encoding: 'utf8' });
check(audit.status === 0, 'the theme audit finds no fault', (audit.stdout + audit.stderr).trim());

let palette = [];
try {
	const json = JSON.parse(readFileSync(join(theme, 'theme.json'), 'utf8'));
	check(json.version === 3 && json.settings?.useRootPaddingAwareAlignments === true, 'theme.json is version 3 with root padding aware alignments');
	palette = (json.settings?.color?.palette ?? []).map((c) => c.color.toLowerCase());
} catch (error) {
	check(false, 'theme.json parses', String(error.message));
}
const missing = Object.values(expected.tokens).filter((hex) => !palette.includes(hex));
check(missing.length === 0, 'every source colour is in the palette', `missing: ${missing.join(', ')}`);

const plain = markup.replace(/&#0?39;|\\'/g, "'");
const lost = expected.text.filter((t) => !plain.includes(t));
check(lost.length === 0, 'the source text is in the theme', `missing: ${lost.join(' | ')}`);

if (url) {
	const html = await (await fetch(url)).text();
	const images = (html.match(/<main[\s\S]*<\/main>/)?.[0] ?? '').match(/<img\b[^>]*>/g) ?? [];
	const inTheme = images.filter((i) => !/\bwp-image-\d+/.test(i) || !/ src="[^"]*\/uploads\//.test(i));
	check(images.length > 0 && inTheme.length === 0, 'the photo comes from the media library', inTheme.join('\n') || 'no image in main');

	if (sitePath) {
		const review = join(here, '../../skills/html-page-review');
		const wp = spawnSync('wp', [`--path=${sitePath}`, 'eval-file', join(review, 'styles-reach.php')], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
		const json = join(mkdtempSync(join(tmpdir(), 'score-')), 'styles.json');
		writeFileSync(json, wp.stdout.slice(wp.stdout.indexOf('{"theme"')));
		const reach = spawnSync(process.execPath, [join(review, 'styles-reach.mjs'), url, json], { encoding: 'utf8' });
		check(reach.status === 0, 'a change in Site Editor > Styles reaches the page', (reach.stdout + reach.stderr).trim());
		rmSync(dirname(json), { recursive: true });
	}

	const source = pathToFileURL(join(here, 'source/index.html')).href;
	const parity = spawnSync(process.execPath, [
		join(here, '../../skills/html-page-review/parity.mjs'), source, url,
		// Measure y from the top of the page, or a gap between two sections is not reported.
		'--section', 'body',
		...expected.pairs.flatMap((p) => ['--pair', p]),
	], { encoding: 'utf8' });
	console.log(`\nLayout against the source (judge by hand):\n${parity.stdout || parity.stderr}`);
	check(parity.status === 0, 'parity.mjs ran');
}
console.log(`\n${failed} check(s) failed`);
process.exit(failed ? 1 : 0);
