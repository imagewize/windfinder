#!/usr/bin/env node
/**
 * Fork a starter theme (Aviendha, Winespring): copy it, rename every mechanical identifier,
 * rename the logo files, reset the version, and verify that no old name is left in the code.
 *
 *   node fork-theme.mjs --from=/abs/aviendha --to=/abs/project/theme-acme --name="Acme" [--slug=acme]
 *                       [--description="One sentence for style.css"]
 *
 * The starter is only read. The target must not exist or must be empty.
 * Lineage docs (CHANGELOG, README, readme.txt, LICENSE) keep the starter's name on purpose.
 * CLAUDE.md is replaced with a stub that imports AGENTS.md, and the script fails while
 * AGENTS.md or .agents/ still name the starter: those are instruction files and must be
 * rewritten for the fork (see references/forking-a-starter-theme.md, step 3).
 */
import { cpSync, existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';

const args = Object.fromEntries(
	process.argv.slice( 2 ).map( ( a ) => {
		const m = a.match( /^--([a-z]+)=([\s\S]*)$/ );
		if ( ! m ) fail( `Unknown argument: ${ a }` );
		return [ m[ 1 ], m[ 2 ] ];
	} )
);

function fail( message ) {
	console.error( `fork-theme: ${ message }` );
	process.exit( 1 );
}

for ( const key of [ 'from', 'to', 'name' ] ) if ( ! args[ key ] ) fail( `--${ key }= is required` );
for ( const key of Object.keys( args ) ) {
	if ( ! [ 'from', 'to', 'name', 'slug', 'description' ].includes( key ) ) fail( `Unknown option: --${ key }` );
}
if ( /[\r\n]|\*\//.test( args.name + ( args.description ?? '' ) ) ) fail( 'name and description must be one line without */' );

// The name lands in PHP strings, JSON and SVG text, so characters with a meaning there are refused.
if ( /['"<>&\\]/.test( args.name ) ) fail( 'Use a name without quotes, &, <, > or \\ here, and write the full name in style.css afterwards' );

const from = resolve( args.from );
const to = resolve( args.to );
const headerFile = join( from, 'style.css' );
if ( ! existsSync( headerFile ) ) fail( `No style.css in ${ from }` );
const oldSlug = readFileSync( headerFile, 'utf8' ).match( /^Text Domain:\s*([a-z0-9-]+)/m )?.[ 1 ];
const oldName = readFileSync( headerFile, 'utf8' ).match( /^Theme Name:\s*(.+?)\s*$/m )?.[ 1 ];
if ( ! oldSlug || ! oldName ) fail( 'The starter style.css needs a Theme Name and a Text Domain' );

const slug = args.slug ?? args.name.normalize( 'NFD' ).replace( /[\u0300-\u036f]/g, '' ).toLowerCase().replace( /[^a-z0-9]+/g, '-' ).replace( /^-|-$/g, '' );
if ( ! /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test( slug ) ) fail( `Invalid slug "${ slug }": pass --slug=` );
if ( slug.includes( oldSlug ) ) fail( `The new slug may not contain "${ oldSlug }"` );
if ( to === from || to.startsWith( from + sep ) ) fail( 'The target may not be the starter or a folder inside it' );
if ( existsSync( to ) && readdirSync( to ).length ) fail( `${ to } is not empty` );

const skipDirs = new Set( [ '.git', 'node_modules', 'vendor' ] );
const skip = ( path ) => skipDirs.has( basename( path ) ) || /^sentinel-.*\.log\.json$/.test( basename( path ) );
cpSync( from, to, { recursive: true, filter: ( src ) => src === from || ! skip( src ) } );

const pascal = slug.split( '-' ).map( ( w ) => w[ 0 ].toUpperCase() + w.slice( 1 ) ).join( '' );
const snake = slug.replaceAll( '-', '_' );
const packageName = args.name.replace( /\s+/g, '_' );
const lineage = new Set( [ 'CHANGELOG.md', 'README.md', 'readme.txt', 'AGENTS.md', 'CLAUDE.md', 'LICENSE.md' ] );
const isCode = ( file ) => /\.(php|css|html|json|xml|js|mjs|svg|pot|yml|dist|md)$/.test( file ) || /^\.(distignore|gitattributes|gitignore)$/.test( basename( file ) );

// Functions, so a "$" in the name is never read as a replacement pattern. Specific before general.
const rename = ( text ) =>
	text
		.replace( new RegExp( `(namespace\\s+)${ oldName }\\b`, 'g' ), ( _, a ) => a + pascal )
		.replace( new RegExp( `\\b${ oldName }(?=\\\\)`, 'g' ), () => pascal )
		.replace( new RegExp( `(@package\\s+)${ oldName }\\b`, 'g' ), ( _, a ) => a + packageName )
		.replaceAll( `${ oldSlug }_`, () => `${ snake }_` )
		.replaceAll( oldSlug, () => slug )
		.replaceAll( oldName, () => args.name )
		.replaceAll( `${ oldName.toUpperCase() }_`, () => `${ snake.toUpperCase() }_` )
		.replaceAll( oldName.toUpperCase(), () => args.name.toUpperCase() );

const files = readdirSync( to, { recursive: true, withFileTypes: true } )
	.filter( ( e ) => e.isFile() )
	.map( ( e ) => join( e.parentPath ?? e.path, e.name ) );

let changed = 0;
for ( const file of files ) {
	// .github/ and .agents/ describe the starter; review them by hand.
	if ( relative( to, file ).startsWith( '.github' ) || relative( to, file ).startsWith( '.agents' ) ) continue;
	if ( lineage.has( basename( file ) ) || ! isCode( file ) ) continue;
	const before = readFileSync( file, 'utf8' );
	const after = rename( before );
	if ( after !== before ) {
		writeFileSync( file, after );
		changed++;
	}
}

const moved = [];
for ( const file of files ) {
	if ( basename( file ).includes( oldSlug ) ) {
		const target = join( dirname( file ), basename( file ).replaceAll( oldSlug, slug ) );
		renameSync( file, target );
		moved.push( relative( to, target ) );
	}
}

const edit = ( name, change ) => {
	const file = join( to, name );
	if ( existsSync( file ) ) writeFileSync( file, change( readFileSync( file, 'utf8' ) ) );
};
edit( 'style.css', ( css ) => {
	const end = css.indexOf( '*/' );
	let head = css.slice( 0, end ).replace( /^Version:.*$/m, 'Version: 1.0.0' ).replace( /^Theme URI:.*\n/m, '' );
	if ( args.description ) head = head.replace( /^Description:.*$/m, () => `Description: ${ args.description }` );
	return `${ head }\nForked from the ${ oldName } starter theme.\n${ css.slice( end ) }`;
} );
edit( 'readme.txt', ( t ) => t.replace( /^Stable tag:.*$/m, 'Stable tag: 1.0.0' ) );
edit( 'package.json', ( t ) => t.replace( /("version":\s*)"[^"]*"/, '$1"1.0.0"' ) );
edit( 'package-lock.json', ( t ) => {
	const lock = JSON.parse( t );
	lock.version = '1.0.0';
	if ( lock.packages?.[ '' ] ) lock.packages[ '' ].version = '1.0.0';
	return JSON.stringify( lock, null, t.match( /^[\t ]+/m )?.[ 0 ] ?? '\t' ) + '\n';
} );

// CLAUDE.md is an instruction file, not a lineage doc: Claude Code loads it, so the starter's
// copy (demo site, release steps, "ships no patterns") must not survive the fork. Replace it
// with a stub that points at AGENTS.md, which the agent rewrites for the fork by hand.
writeFileSync(
	join( to, 'CLAUDE.md' ),
	`# ${ args.name }\n\nThis project is built and maintained with AI agents. The project instructions live in\n[AGENTS.md](AGENTS.md) — read it first; its rules beat anything remembered.\n`
);

const left = [];
for ( const file of readdirSync( to, { recursive: true, withFileTypes: true } ).filter( ( e ) => e.isFile() ).map( ( e ) => join( e.parentPath ?? e.path, e.name ) ) ) {
	const name = relative( to, file );
	if ( lineage.has( basename( file ) ) || name.startsWith( '.github' ) || name.startsWith( '.agents' ) || ! isCode( file ) ) continue;
	readFileSync( file, 'utf8' ).split( '\n' ).forEach( ( line, i ) => {
		if ( line.toLowerCase().includes( oldSlug ) && ! line.startsWith( 'Forked from the ' ) ) left.push( `${ name }:${ i + 1 }: ${ line.trim().slice( 0, 120 ) }` );
	} );
}

// Instruction files (AGENTS.md, CLAUDE.md, .agents/) are loaded by agents, so the starter's copy
// must not survive the fork. CLAUDE.md was replaced with a stub above; AGENTS.md and .agents/
// are rewritten by hand, and this check fails while they still name the starter.
const staleInstructions = [];
for ( const file of readdirSync( to, { recursive: true, withFileTypes: true } ).filter( ( e ) => e.isFile() ).map( ( e ) => join( e.parentPath ?? e.path, e.name ) ) ) {
	const name = relative( to, file );
	if ( name !== 'AGENTS.md' && name !== 'CLAUDE.md' && ! name.startsWith( `.agents${ sep }` ) ) continue;
	readFileSync( file, 'utf8' ).split( '\n' ).forEach( ( line, i ) => {
		const low = line.toLowerCase();
		if ( low.includes( oldSlug ) || low.includes( oldName.toLowerCase() ) ) staleInstructions.push( `${ name }:${ i + 1 }: ${ line.trim().slice( 0, 120 ) }` );
	} );
}

console.log( `Forked ${ oldName } to ${ to }` );
console.log( `Name "${ args.name }", slug ${ slug }, functions ${ snake }_*, namespace ${ pascal }` );
console.log( `${ files.length } files copied, ${ changed } changed, renamed: ${ moved.join( ', ' ) || 'none' }` );
console.log( 'CLAUDE.md replaced with a stub that imports AGENTS.md.' );
let failed = false;
if ( left.length ) {
	console.error( `Old name still present in the code:\n${ left.join( '\n' ) }` );
	failed = true;
}
if ( staleInstructions.length ) {
	console.error( `Instruction files still name the starter — rewrite AGENTS.md and .agents/ for the fork before building (step 3 of references/forking-a-starter-theme.md):\n${ staleInstructions.join( '\n' ) }` );
	failed = true;
}
if ( failed ) process.exit( 1 );
console.log( `Check: no "${ oldSlug }" left in the code or the instruction files` );
console.log( 'By hand: style.css Author, Description and Tags, README.md, readme.txt, CHANGELOG.md, .github/, screenshot.png, logo artwork, palette and fonts. Rewrite: AGENTS.md, .agents/.' );
