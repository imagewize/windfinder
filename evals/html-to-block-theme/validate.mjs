#!/usr/bin/env node
// Validates block markup with WordPress's own block parser (@wordpress/blocks): every core block is
// re-serialised from its attributes and compared with the saved HTML. It also reports markup the editor
// accepts but rewrites on save (an old form of a block can match and drop a setting without an error). Reads .html and .php files
// (PHP is replaced by its text, never executed) and, with --markdown, the code blocks in .md files.
// Usage: node validate.mjs [--markdown] <file or folder> …   (run `npm install` here first)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://example.test/', pretendToBeVisual: true });
for (const key of ['window', 'document', 'navigator', 'Node', 'Element', 'HTMLElement', 'DOMParser', 'MutationObserver', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'CSS', 'localStorage']) {
	Object.defineProperty(globalThis, key, { value: key === 'window' ? dom.window : dom.window[key], configurable: true, writable: true });
}
const match = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
dom.window.matchMedia = globalThis.matchMedia = match;
globalThis.ResizeObserver = globalThis.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };

// The parser logs every invalid block in full; the report below is enough.
const out = console.log;
console.log = console.warn = console.error = console.info = () => {};
// The CommonJS build: the ES module build imports JSON in a way Node refuses.
const require = createRequire(import.meta.url);
const { parse, serialize, getBlockType, validateBlock } = require('@wordpress/blocks');
const { registerCoreBlocks } = require('@wordpress/block-library');
registerCoreBlocks();

const unphp = (s) => s
	.replace(/^\s*<\?php\s*\/\*\*[\s\S]*?\?>\s*/, '')
	.replace(/<\?(?:php|=)([\s\S]*?)\?>/g, (_, code) => {
		if (/get_(template|stylesheet)_directory_uri|get_theme_file_uri|home_url/.test(code)) {
			return 'https://example.test';
		}
		const text = code.match(/(?:__|_e|_x|_ex)\s*\(\s*(['"])((?:\\.|(?!\1).)*)\1/);
		return text ? text[2].replace(/\\(['"])/g, '$1') : '';
	});

const markdown = process.argv.includes('--markdown');
const files = (p) => statSync(p).isDirectory()
	? readdirSync(p).filter((n) => !['node_modules', 'vendor', '.git'].includes(n)).flatMap((n) => files(join(p, n)))
	: (markdown ? /\.md$/ : /\.(html|php)$/).test(p) ? [p] : [];

const chunks = (file) => {
	const text = readFileSync(file, 'utf8');
	if (!markdown) {
		return [{ at: file, code: text }];
	}
	return [...text.matchAll(/^[ \t]*```\w*\n([\s\S]*?)^[ \t]*```/gm)]
		.map((m) => ({ at: `${file}:${text.slice(0, m.index).split('\n').length}`, code: m[1] }));
};

// What must survive a save: the settings in each block comment, and each element's classes and styles.
const sorted = (v) => v && typeof v === 'object' && !Array.isArray(v)
	? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])]))
	: v;
const parts = (markup) => {
	const found = [];
	for (const m of markup.matchAll(/<!--\s+wp:(\S+)\s+(\{[\s\S]*?\})\s+\/?-->/g)) {
		try {
			for (const [key, value] of Object.entries(JSON.parse(m[2]))) {
				const name = m[1].includes('/') ? m[1] : `core/${m[1]}`;
				// A default is dropped on save, and the editor may add metadata: neither loses anything.
				if (key === 'metadata' || JSON.stringify(getBlockType(name)?.attributes?.[key]?.default) === JSON.stringify(value)) {
					continue;
				}
				found.push(`${m[1]} "${key}":${JSON.stringify(sorted(value))}`);
			}
		} catch {
			found.push(`${m[1]} has broken JSON`);
		}
	}
	const body = new dom.window.DOMParser().parseFromString(markup.replace(/<!--[\s\S]*?-->/g, ''), 'text/html').body;
	for (const el of body.querySelectorAll('[class], [style]')) {
		const style = (el.getAttribute('style') ?? '').split(';').map((d) => d.replace(/\s*:\s*/, ':').trim()).filter(Boolean).sort().join(';');
		const cls = [...el.classList].sort().join(' ');
		found.push(`<${el.localName} class="${cls}" style="${style}">`);
	}
	return found;
};
const without = (a, b) => {
	const left = [...b];
	return a.filter((x) => (left.includes(x) ? (left.splice(left.indexOf(x), 1), false) : true));
};

let blocks = 0;
const bad = [];
const walk = (list, at) => {
	for (const block of list) {
		if (block.name === 'core/missing') {
			// Blocks of other plugins and dynamic blocks without a save function cannot be checked.
		} else if (block.name !== 'core/freeform') {
			blocks++;
			// parse() alone is not enough: it marks a paragraph with a stray style or a wrong class as valid.
			// core/html is left out: its content is not in its attributes, so validateBlock() always rejects it.
			const [valid, issues] = block.name === 'core/html' ? [true] : validateBlock(block);
			if (!block.isValid || !valid) {
				const issue = (block.validationIssues?.[0] ?? issues?.[0])?.args ?? [];
				let i = 1;
				const why = String(issue[0] ?? '').replace(/%[so]/g, () => JSON.stringify(issue[i++]) ?? '');
				bad.push(`${at}  ${block.name}  ${why.slice(0, 200)}`);
			}
		}
		walk(block.innerBlocks, at);
	}
};

for (const path of process.argv.slice(2).filter((a) => a !== '--markdown')) {
	for (const file of files(path)) {
		for (const { at, code } of chunks(file)) {
			if (code.includes('<!-- wp:')) {
				// Documentation examples abbreviate with comments and "..."; in a theme those would be real faults.
				const source = markdown ? unphp(code).replace(/<!--(?!\s*\/?wp:)[\s\S]*?-->/g, '').replace(/^\s*(\.\.\.|…)\s*$/gm, '').replace(/>\s*(\.\.\.|…)\s*</g, '><') : unphp(code);
				const parsed = parse(source);
				const before = bad.length;
				walk(parsed, at);
				if (bad.length === before && parsed.every((b) => b.name !== 'core/missing')) {
					const [was, now] = [parts(source), parts(serialize(parsed))];
					const lost = without(was, now);
					const added = without(now, was);
					if (lost.length || added.length) {
						bad.push(`${at}  changes on save  lost: ${lost.slice(0, 2).join(' ') || '-'}  added: ${added.slice(0, 2).join(' ') || '-'}`);
					}
				}
			}
		}
	}
}

bad.forEach((line) => out(line));
out(`${blocks} blocks checked, ${bad.length} problems`);
process.exit(bad.length || !blocks ? 1 : 0);
