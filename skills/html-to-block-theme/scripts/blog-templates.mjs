#!/usr/bin/env node
/**
 * Give an Aviendha or Winespring fork a finished blog index, category/tag/author archive, search page
 * and 404 page.
 *
 *   node blog-templates.mjs --theme=/abs/project/theme-acme --title="Nieuws" [--lang=nl|en] [--force]
 *
 * Writes templates/home.html, archive.html, search.html and 404.html, and one marked block in style.css.
 * A template that is no longer the starter's plain version is left alone unless --force is given.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const STRINGS = {
	en: { none: 'No posts found.', noResults: 'No results found. Try another word.', search: 'Search', notFound: 'Page not found', notFoundText: 'This page does not exist, or not any more. Try a search.', previous: 'Previous', next: 'Next' },
	nl: { none: 'Geen berichten gevonden.', noResults: 'Niets gevonden. Probeer een ander woord.', search: 'Zoeken', notFound: 'Pagina niet gevonden', notFoundText: 'Deze pagina bestaat niet of niet meer. Probeer het met zoeken.', previous: 'Vorige', next: 'Volgende' },
};
const fail = ( message ) => {
	console.error( `blog-templates: ${ message }` );
	process.exit( 1 );
};
const args = {};
for ( const a of process.argv.slice( 2 ) ) {
	const m = a.match( /^--(theme|title|lang)=([\s\S]+)$/ );
	if ( m ) args[ m[ 1 ] ] = m[ 2 ];
	else if ( a === '--force' ) args.force = true;
	else fail( `Unknown argument: ${ a }` );
}
if ( ! args.theme || ! args.title ) fail( '--theme= and --title= are required' );
const strings = STRINGS[ args.lang ?? 'en' ];
if ( ! strings ) fail( `--lang must be one of ${ Object.keys( STRINGS ).join( ', ' ) }; for another language run en and translate the templates` );

const theme = resolve( args.theme );
const styleFile = join( theme, 'style.css' );
if ( ! existsSync( styleFile ) || ! existsSync( join( theme, 'theme.json' ) ) ) fail( `${ theme } is not a block theme` );
let css = readFileSync( styleFile, 'utf8' );
const slug = css.match( /^Text Domain:\s*([a-z0-9-]+)/m )?.[ 1 ];
if ( ! slug ) fail( 'style.css has no Text Domain' );
if ( [ 'aviendha', 'winespring' ].includes( slug ) ) fail( `This is the starter theme (${ slug }): run it on a fork` );

const { settings = {} } = JSON.parse( readFileSync( join( theme, 'theme.json' ), 'utf8' ) );
const slugs = ( list ) => new Set( ( list ?? [] ).map( ( p ) => p.slug ) );
const need = [
	[ 'color', slugs( settings.color?.palette ), [ 'base', 'tertiary', 'secondary', 'border-light' ] ],
	[ 'font size', slugs( settings.typography?.fontSizes ), [ 'small', 'medium', 'xx-large', 'xx-small' ] ],
	[ 'spacing', slugs( settings.spacing?.spacingSizes ), [ 'x-small', 'small', 'medium', 'large', 'x-large' ] ],
];
const missing = need.flatMap( ( [ kind, have, want ] ) => want.filter( ( s ) => ! have.has( s ) ).map( ( s ) => `${ kind } ${ s }` ) );
if ( missing.length ) fail( `theme.json lacks presets the templates use: ${ missing.join( ', ' ) }. Nothing written.` );

const escape = ( s ) => s.replaceAll( '&', '&amp;' ).replaceAll( '<', '&lt;' ).replaceAll( '>', '&gt;' );
const source = join( dirname( fileURLToPath( import.meta.url ) ), '..', 'assets', 'blog-templates' );
const values = { SLUG: slug, TITLE: escape( args.title ), NONE: strings.none, NO_RESULTS: strings.noResults, SEARCH: strings.search, NOT_FOUND: strings.notFound, NOT_FOUND_TEXT: strings.notFoundText, PREVIOUS: strings.previous, NEXT: strings.next };
const fill = ( name ) =>
	readFileSync( join( source, name ), 'utf8' )
		.replace( /\{\{([A-Z_]+)\}\}/g, ( _, key ) => values[ key ] );

for ( const name of [ 'home.html', 'archive.html', 'search.html', '404.html' ] ) {
	const file = join( theme, 'templates', name );
	const current = existsSync( file ) ? readFileSync( file, 'utf8' ) : '';
	const next = fill( name );
	if ( current === next ) {
		console.log( `unchanged  templates/${ name }` );
		continue;
	}
	const starter = name === '404.html' ? '<!-- wp:heading {"level":1,"fontSize":"x-large"} -->' : '<!-- wp:post-title {"isLink":true,"fontSize":"large"} /-->';
	const plain = current === '' || ( current.includes( starter ) && ! current.includes( `${ slug }-posts` ) );
	if ( ! plain && ! args.force ) {
		console.log( `skipped    templates/${ name } (already customised; --force replaces it)` );
		continue;
	}
	writeFileSync( file, next );
	console.log( `written    templates/${ name }` );
}

const block = fill( 'blog.css' );
if ( css.includes( `.${ slug }-posts` ) ) console.log( 'unchanged  style.css (already has the blog cards)' );
else {
	css = `${ css.trimEnd() }\n\n${ block }`;
	writeFileSync( styleFile, css );
	console.log( 'appended   style.css (blog cards)' );
}
