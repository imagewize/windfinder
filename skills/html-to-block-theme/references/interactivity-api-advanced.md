# Interactivity API — Advanced Patterns

Deep-dive reference for advanced WordPress Interactivity API usage. The basics (directives, simple store, `data-wp-context`) are in `references/modern-blocks.md`. This file covers shared stores, server state, pagination, optimistic UI, ARIA live regions, complex state patterns, and testing.

Read this file when:

- An interactive feature requires state shared across multiple block instances
- Server-side data must hydrate client-side state
- Infinite scroll, real-time search, or live filtering is required
- ARIA live regions are needed for dynamic content updates
- Interactivity API tests are being written

---

## Table of Contents

1. [Shared Store Across Block Instances](#shared-store-across-block-instances)
2. [Server-Side State Hydration](#server-side-state-hydration)
3. [Derived State (Getters)](#derived-state-getters)
4. [Pagination and Infinite Scroll](#pagination-and-infinite-scroll)
5. [Real-Time Search and Filter](#real-time-search-and-filter)
6. [Optimistic UI](#optimistic-ui)
7. [ARIA Live Regions](#aria-live-regions)
8. [Focus Management](#focus-management)
9. [Cross-Block Communication](#cross-block-communication)
10. [Async Actions](#async-actions)
11. [store() Across Multiple Files](#store-across-multiple-files)
12. [Testing Interactivity API Blocks](#testing-interactivity-api-blocks)
13. [Common Mistakes](#common-mistakes)

---

## Shared Store Across Block Instances

**Problem:** Two separate block instances (e.g., two separate toggle buttons controlling the same panel) need to share state.

**Solution:** Use `state` in the store, not `context`. `state` is global across all instances of the namespace.

```js
// assets/js/interactions.js
import { store } from '@wordpress/interactivity';

const { state } = store( 'myTheme', {
    state: {
        isFilterOpen: false,
        activeTab: 'all',
    },
    actions: {
        toggleFilter() {
            state.isFilterOpen = ! state.isFilterOpen;
        },
        setTab( event ) {
            state.activeTab = event.target.dataset.tab;
        },
    },
} );
```

Block A (the toggle button — any instance anywhere on the page):

```html
<button
    data-wp-interactive="myTheme"
    data-wp-on--click="actions.toggleFilter"
    data-wp-bind--aria-expanded="state.isFilterOpen"
    aria-controls="filter-panel"
>
    <?php esc_html_e( 'Toggle Filters', 'my-theme' ); ?>
</button>
```

Block B (the panel — any instance anywhere on the page):

```html
<div
    id="filter-panel"
    data-wp-interactive="myTheme"
    data-wp-class--is-open="state.isFilterOpen"
    data-wp-bind--aria-hidden="!state.isFilterOpen"
>
    <!-- filter content -->
</div>
```

**Key rule:** State changes to `state.isFilterOpen` in ANY instance affect ALL instances in the `myTheme` namespace.

---

## Server-Side State Hydration

Pass PHP data to the client-side store without a REST API call.

**In render.php:**

```php
<?php
// Hydrate initial state for this block instance.
$initial_posts = get_posts( array(
    'post_type'      => 'post',
    'posts_per_page' => 6,
    'post_status'    => 'publish',
    'no_found_rows'  => true,
) );

$posts_data = array_map( function( WP_Post $post ): array {
    return array(
        'id'      => $post->ID,
        // data-wp-text prints plain text, so decode entities such as &#8217;.
        'title'   => html_entity_decode( get_the_title( $post ), ENT_QUOTES, 'UTF-8' ),
        'url'     => get_permalink( $post ),
        'excerpt' => get_the_excerpt( $post ),
        'image'   => get_the_post_thumbnail_url( $post, 'card' ) ?: '',
    );
}, $initial_posts );

// Pass server state — merges with client-side store state.
wp_interactivity_state( 'myTheme', array(
    'posts'      => $posts_data,
    'totalPosts' => (int) wp_count_posts()->publish,
    'page'       => 1,
    'isLoading'  => false,
) );

// Pass config (static, non-reactive) — available as config.restUrl etc.
wp_interactivity_config( 'myTheme', array(
    'restUrl'  => esc_url_raw( rest_url( 'wp/v2/posts' ) ),
    'nonce'    => wp_create_nonce( 'wp_rest' ),
    'perPage'  => 6,
) );

$wrapper_attributes = get_block_wrapper_attributes();
?>
<div <?php echo $wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
    <!-- block markup rendered here -->
</div>
```

**In assets/js/interactions.js:**

```js
import { store } from '@wordpress/interactivity';

const { state, actions } = store( 'myTheme', {
    state: {
        // posts, totalPosts, page and isLoading come from wp_interactivity_state().
        get hasMore() {
            return state.posts.length < state.totalPosts;
        },
    },
    // actions below...
} );
```

**Do not declare hydrated keys again in `store()`.** The server state is loaded first, and the values
passed to `store()` overwrite it: with `posts: []` in the store, the posts that PHP rendered disappear as
soon as the script runs. Declare only getters and state that PHP does not set.

**`wp_interactivity_state()` vs `wp_interactivity_config()`:**

| | `wp_interactivity_state()` | `wp_interactivity_config()` |
|--|----------------------------|------------------------------|
| Reactive? | Yes — changes trigger re-renders | No — read-only |
| Access in JS | `state.key` | `getConfig('namespace').key` |
| Access in directives | `state.key` | Not directly (read in store callbacks) |
| Best for | Initial data, loading state, filters | API URLs, nonces, per-page counts |

---

## Derived State (Getters)

Use JavaScript getters in `state` for computed values. They re-evaluate whenever their dependencies change.

```js
const { state } = store( 'myTheme', {
    state: {
        items: [],
        searchQuery: '',
        activeCategory: 'all',

        get filteredItems() {
            const q = state.searchQuery.toLowerCase();
            return state.items.filter( ( item ) => {
                const matchesSearch = item.title.toLowerCase().includes( q );
                const matchesCategory =
                    state.activeCategory === 'all' ||
                    item.category === state.activeCategory;
                return matchesSearch && matchesCategory;
            } );
        },

        get resultCount() {
            return state.filteredItems.length;
        },

        get isEmpty() {
            return state.filteredItems.length === 0 && ! state.isLoading;
        },

        get resultText() {
            return getConfig( 'myTheme' ).labels.results.replace( '%d', state.resultCount );
        },
    },
} );
```

In a directive:

```html
<p data-wp-text="state.resultText"></p>
<div data-wp-class--is-empty="state.isEmpty">
    <p><?php esc_html_e( 'No results found.', 'my-theme' ); ?></p>
</div>
```

**A directive value is a path, not an expression.** It is a dotted path into `state`, `context`,
`actions` or `callbacks`, optionally with `!` in front. Joined strings, comparisons and ternaries are
looked up as a path, find nothing and give an empty value. Put them in a getter. Texts for a getter
come from PHP, translated:

```php
wp_interactivity_config( 'myTheme', array(
    'labels' => array(
        /* translators: %d: number of results. */
        'results' => __( 'Results: %d', 'my-theme' ),
        'like'    => __( 'Like', 'my-theme' ),
        'unlike'  => __( 'Unlike', 'my-theme' ),
    ),
) );
```

**Getters are the primary tool for avoiding stale state.** Never manually compute derived values inside actions — use a getter instead.

---

## Pagination and Infinite Scroll

### Load More Pattern

The REST API does not return the shape that `render.php` hydrates: the title is an object
(`title.rendered`, HTML with entities) and the address is called `link`. Convert each post before adding
it to the list, or the new items render without a title and a link.

```js
import { store, getConfig } from '@wordpress/interactivity';

const decodeHtml = ( html ) =>
    new DOMParser().parseFromString( html, 'text/html' ).body.textContent;

// REST post -> the item shape render.php hydrates. Add excerpt or image here if the list shows them.
const toItem = ( post ) => ( {
    id: post.id,
    title: decodeHtml( post.title.rendered ),
    url: post.link,
} );

const { state, actions } = store( 'myTheme', {
    state: {
        // posts, totalPosts, page and isLoading are hydrated from the server: not declared here.
        hasError: false,
        get hasMore() {
            return state.posts.length < state.totalPosts;
        },
        get isEmpty() {
            return state.posts.length === 0 && ! state.isLoading;
        },
    },
    actions: {
        *loadMore() {
            if ( state.isLoading || ! state.hasMore ) return;

            state.isLoading = true;
            state.hasError = false;
            const config = getConfig( 'myTheme' );
            const nextPage = state.page + 1;

            // URL keeps the ?rest_route= that restUrl has on sites with plain permalinks.
            const url = new URL( config.restUrl );
            url.searchParams.set( 'per_page', config.perPage );
            url.searchParams.set( 'page', nextPage );
            url.searchParams.set( '_fields', 'id,title,link' );

            try {
                const response = yield fetch( url, {
                    headers: {
                        'X-WP-Nonce': config.nonce,
                    },
                } );

                if ( ! response.ok ) throw new Error( response.statusText );

                const newPosts = yield response.json();
                state.posts = [ ...state.posts, ...newPosts.map( toItem ) ];
                state.page = nextPage;
            } catch ( error ) {
                // Shown by the error message in the markup — don't expose error details to users
                state.hasError = true;
            } finally {
                state.isLoading = false;
            }
        },
    },
} );
```

**Note: Async actions use generator functions (`function*`) with `yield` for promises.** This is the Interactivity API pattern for async — do NOT use `async/await` directly.

Block markup for "Load More" button:

```html
<div
    data-wp-interactive="myTheme"
    data-wp-context="{}"
>
    <!-- Post list -->
    <ul>
        <template data-wp-each="state.posts" data-wp-each-key="context.item.id">
            <li>
                <a data-wp-bind--href="context.item.url" data-wp-text="context.item.title"></a>
            </li>
        </template>
    </ul>

    <!-- Load More button -->
    <button
        data-wp-on--click="actions.loadMore"
        data-wp-bind--aria-disabled="state.isLoading"
        data-wp-class--is-loading="state.isLoading"
        data-wp-bind--hidden="!state.hasMore"
    >
        <span data-wp-bind--hidden="state.isLoading">
            <?php esc_html_e( 'Load More', 'my-theme' ); ?>
        </span>
        <span data-wp-bind--hidden="!state.isLoading" aria-live="polite">
            <?php esc_html_e( 'Loading…', 'my-theme' ); ?>
        </span>
    </button>

    <!-- Error message -->
    <p data-wp-bind--hidden="!state.hasError" role="alert">
        <?php esc_html_e( 'Loading failed. Please try again.', 'my-theme' ); ?>
    </p>

    <!-- No results message -->
    <p
        data-wp-bind--hidden="!state.isEmpty"
        role="status"
        aria-live="polite"
    >
        <?php esc_html_e( 'No posts found.', 'my-theme' ); ?>
    </p>
</div>
```

### Infinite Scroll (IntersectionObserver)

```js
callbacks: {
    initInfiniteScroll() {
        const sentinel = document.querySelector( '.scroll-sentinel' );
        if ( ! sentinel ) return;

        const observer = new IntersectionObserver(
            ( entries ) => {
                if ( entries[0].isIntersecting && state.hasMore && ! state.isLoading ) {
                    actions.loadMore();
                }
            },
            { rootMargin: '200px' }
        );

        observer.observe( sentinel );
        // Store observer to disconnect later (cleanup)
        state._observer = observer;
    },
},
```

In markup — a sentinel element at the end of the list:

```html
<div
    class="scroll-sentinel"
    aria-hidden="true"
    data-wp-init="callbacks.initInfiniteScroll"
></div>
```

---

## Real-Time Search and Filter

### Debounced Search Pattern

```js
import { store, getConfig } from '@wordpress/interactivity';

let debounceTimer;

const { state } = store( 'myTheme', {
    state: {
        searchQuery: '',
        // allItems, the full dataset, is hydrated from the server: not declared here.
        get filteredItems() {
            const q = state.searchQuery.toLowerCase().trim();
            if ( ! q ) return state.allItems;
            return state.allItems.filter( ( item ) =>
                item.title.toLowerCase().includes( q ) ||
                item.tags.some( ( tag ) => tag.toLowerCase().includes( q ) )
            );
        },
        get resultCount() {
            return state.filteredItems.length;
        },
        get resultText() {
            return getConfig( 'myTheme' ).labels.results.replace( '%d', state.resultCount );
        },
        get isEmpty() {
            return state.resultCount === 0;
        },
    },
    actions: {
        onSearchInput( event ) {
            clearTimeout( debounceTimer );
            debounceTimer = setTimeout( () => {
                state.searchQuery = event.target.value;
            }, 300 );
        },
    },
} );
```

In markup:

```html
<div data-wp-interactive="myTheme">
    <label for="filter-search">
        <?php esc_html_e( 'Search', 'my-theme' ); ?>
    </label>
    <input
        id="filter-search"
        type="search"
        data-wp-on--input="actions.onSearchInput"
        placeholder="<?php esc_attr_e( 'Search…', 'my-theme' ); ?>"
    >

    <!-- Announce result count to screen readers -->
    <p
        aria-live="polite"
        aria-atomic="true"
        class="screen-reader-text"
        data-wp-text="state.resultText"
    ></p>

    <ul>
        <template data-wp-each="state.filteredItems" data-wp-each-key="context.item.id">
            <li>
                <a data-wp-bind--href="context.item.url" data-wp-text="context.item.title"></a>
            </li>
        </template>
    </ul>

    <p data-wp-bind--hidden="!state.isEmpty">
        <?php esc_html_e( 'No results match your search.', 'my-theme' ); ?>
    </p>
</div>
```

---

## Optimistic UI

Update state immediately on user action, then sync with the server. Revert on failure.

**Use case:** Like button, follow button, bookmark — needs instant feedback.

```js
import { store, getConfig } from '@wordpress/interactivity';

const { state } = store( 'myTheme', {
    state: {
        // liked and likeCount are hydrated from the server: not declared here.
        isLiking: false,
        get likeLabel() {
            const { labels } = getConfig( 'myTheme' );
            return state.liked ? labels.unlike : labels.like;
        },
    },
    actions: {
        *toggleLike() {
            if ( state.isLiking ) return;

            // Optimistic update — change immediately
            const prevLiked = state.liked;
            const prevCount = state.likeCount;
            state.liked = ! state.liked;
            state.likeCount += state.liked ? 1 : -1;
            state.isLiking = true;

            const config = getConfig( 'myTheme' );

            try {
                const response = yield fetch( config.likeEndpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-WP-Nonce': config.nonce,
                    },
                    body: JSON.stringify( { liked: state.liked } ),
                } );

                if ( ! response.ok ) throw new Error();

                const data = yield response.json();
                // Sync with server's authoritative count
                state.likeCount = data.count;
            } catch {
                // Revert on failure
                state.liked = prevLiked;
                state.likeCount = prevCount;
            } finally {
                state.isLiking = false;
            }
        },
    },
} );
```

In markup:

```html
<button
    data-wp-interactive="myTheme"
    data-wp-on--click="actions.toggleLike"
    data-wp-class--is-liked="state.liked"
    data-wp-class--is-loading="state.isLiking"
    data-wp-bind--aria-label="state.likeLabel"
>
    <span aria-hidden="true">♥</span>
    <span data-wp-text="state.likeCount"></span>
    <span class="screen-reader-text">
        <?php esc_html_e( 'likes', 'my-theme' ); ?>
    </span>
</button>
```

---

## ARIA Live Regions

Announce dynamic content changes to screen readers.

### When to Use

| Situation | `aria-live` value | `aria-atomic` |
|-----------|------------------|---------------|
| Search results count updating | `polite` | `true` |
| Form validation errors | `assertive` | `true` |
| Load more completion | `polite` | `false` |
| Toast / status notification | `polite` | `true` |
| Loading spinner (start/stop) | `polite` | `true` |
| Error message | `assertive` | `true` |

### Status Announcement Pattern

```html
<!-- Visually hidden, announces to screen readers on content change -->
<div
    role="status"
    aria-live="polite"
    aria-atomic="true"
    class="screen-reader-text"
    data-wp-interactive="myTheme"
    data-wp-text="state.statusMessage"
></div>
```

In store:

```js
const { state } = store( 'myTheme', {
    state: {
        statusMessage: '',
        // posts is hydrated from the server: not declared here.
        get filteredCount() {
            return state.posts.length;
        },
    },
    actions: {
        *loadMore() {
            state.statusMessage = 'Loading more posts…';
            // ... fetch ...
            state.statusMessage = `${ state.filteredCount } posts loaded.`;
        },
    },
} );
```

### Screen Reader Text CSS

```css
.screen-reader-text {
    clip: rect(1px, 1px, 1px, 1px);
    clip-path: inset(50%);
    height: 1px;
    width: 1px;
    margin: -1px;
    overflow: hidden;
    padding: 0;
    position: absolute;
    word-wrap: normal !important;
}
```

---

## Focus Management

When content changes dynamically, move focus to the relevant element.

### Modal Focus Trap

One `data-wp-watch` callback handles both opening and closing. The function it returns is its cleanup:
it runs before the next run, so when `isModalOpen` turns false, and when the modal is removed.

```js
import { store, getElement } from '@wordpress/interactivity';

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

let triggerElement = null; // A DOM node, not something to render: keep it out of the state.

const { state } = store( 'myTheme', {
    state: {
        isModalOpen: false,
    },
    actions: {
        openModal() {
            // The element with the directive, also when an icon inside the button was clicked
            triggerElement = getElement().ref;
            state.isModalOpen = true;
        },
        closeModal() {
            state.isModalOpen = false;
        },
    },
    callbacks: {
        onModalToggle() {
            if ( ! state.isModalOpen ) return;

            // Move focus to first focusable element in modal
            const { ref } = getElement();
            ref.querySelector( FOCUSABLE )?.focus();

            const handleKeydown = ( event ) => {
                if ( event.key === 'Escape' ) {
                    state.isModalOpen = false;
                    return;
                }
                if ( event.key !== 'Tab' ) return;

                // Trap focus inside modal
                const focusable = Array.from( ref.querySelectorAll( FOCUSABLE ) );
                const first = focusable[0];
                const last = focusable[ focusable.length - 1 ];

                if ( event.shiftKey && document.activeElement === first ) {
                    event.preventDefault();
                    last.focus();
                } else if ( ! event.shiftKey && document.activeElement === last ) {
                    event.preventDefault();
                    first.focus();
                }
            };

            document.addEventListener( 'keydown', handleKeydown );

            // Cleanup on close: stop listening and return focus to the trigger
            return () => {
                document.removeEventListener( 'keydown', handleKeydown );
                triggerElement?.focus();
                triggerElement = null;
            };
        },
    },
} );
```

In markup:

```html
<!-- Trigger -->
<button
    data-wp-interactive="myTheme"
    data-wp-on--click="actions.openModal"
    aria-haspopup="dialog"
    data-wp-bind--aria-expanded="state.isModalOpen"
    aria-controls="modal-dialog"
>
    <?php esc_html_e( 'Open', 'my-theme' ); ?>
</button>

<!-- Modal -->
<div
    id="modal-dialog"
    role="dialog"
    aria-modal="true"
    aria-labelledby="modal-title"
    data-wp-interactive="myTheme"
    data-wp-class--is-open="state.isModalOpen"
    data-wp-bind--hidden="!state.isModalOpen"
    data-wp-watch="callbacks.onModalToggle"
    hidden
>
    <h2 id="modal-title"><?php esc_html_e( 'Dialog Title', 'my-theme' ); ?></h2>
    <button data-wp-on--click="actions.closeModal">
        <?php esc_html_e( 'Close', 'my-theme' ); ?>
    </button>
    <!-- modal content -->
</div>
```

`hidden` keeps the closed modal out of the tab order and away from screen readers; `aria-hidden` alone
leaves its buttons focusable. A `display` rule on the modal overrides `hidden`, so put it on `.is-open`.

---

## Cross-Block Communication

Two separate custom blocks in the same namespace can share state.

### Approach 1: Same namespace store

Both blocks register themselves in the same namespace. State is shared automatically:

```js
// Block A: filter-panel/view.js
import { store } from '@wordpress/interactivity';
store( 'myTheme', {
    actions: {
        setCategory( event ) {
            // state.activeCategory is shared with Block B
            const { state } = store( 'myTheme' );
            state.activeCategory = event.target.dataset.cat;
        },
    },
} );

// Block B: post-grid/view.js
import { store } from '@wordpress/interactivity';
store( 'myTheme', {
    state: {
        activeCategory: 'all',  // Block A writes here; Block B reads here
        get filteredPosts() {
            const { state } = store( 'myTheme' );
            if ( state.activeCategory === 'all' ) return state.allPosts;
            return state.allPosts.filter( p => p.category === state.activeCategory );
        },
    },
} );
```

**`store()` calls with the same namespace are additive** — they merge state, actions, and callbacks without overwriting each other.

### Approach 2: `wp_interactivity_state()` as shared server context

```php
// Both blocks' render.php share state via the same namespace.
// Then leave activeCategory and allPosts out of the store() calls, or they overwrite these values.
wp_interactivity_state( 'myTheme', array(
    'activeCategory' => 'all',
    'allPosts'       => $posts_data,
) );
```

---

## Async Actions

All async operations in the Interactivity API use generator functions with `yield`.

### Pattern

```js
actions: {
    // PASS Correct — generator function with yield
    *fetchData() {
        state.isLoading = true;
        try {
            const response = yield fetch( url );
            const data = yield response.json();
            state.data = data;
        } finally {
            state.isLoading = false;
        }
    },

    // FAIL Wrong — async/await is NOT supported
    async fetchData() {
        const response = await fetch( url ); // Will not work
    },
},
```

### Fetch with WordPress REST API

```js
import { store, getConfig } from '@wordpress/interactivity';

// toItem() is in "Load More Pattern" above
const { state } = store( 'myTheme', {
    actions: {
        *fetchPosts() {
            const config = getConfig( 'myTheme' );

            const url = new URL( config.restUrl );
            url.searchParams.set( 'page', state.page );
            url.searchParams.set( 'per_page', config.perPage );
            url.searchParams.set( '_fields', 'id,title,link' );

            const response = yield fetch( url, {
                headers: {
                    'X-WP-Nonce': config.nonce,
                    'Accept': 'application/json',
                },
            } );

            if ( ! response.ok ) {
                state.error = `HTTP ${ response.status }`;
                return;
            }

            // Total post count from response header
            const total = parseInt( response.headers.get( 'X-WP-Total' ) ?? '0', 10 );
            state.totalPosts = total;

            const posts = yield response.json();
            state.posts = posts.map( toItem );
        },
    },
} );
```

---

## store() Across Multiple Files

For large themes, split the store across files using the additive `store()` pattern.

```js
// assets/js/store/modal.js
import { store } from '@wordpress/interactivity';
export const { state: modalState, actions: modalActions } = store( 'myTheme', {
    state: { isModalOpen: false },
    actions: {
        openModal() { modalState.isModalOpen = true; },
        closeModal() { modalState.isModalOpen = false; },
    },
} );

// assets/js/store/posts.js
import { store } from '@wordpress/interactivity';
export const { state: postsState } = store( 'myTheme', {
    // posts, page and isLoading are hydrated from the server: not declared here.
    actions: { /* ... */ },
} );

// assets/js/interactions.js — main entry point, imports all store modules
import './store/modal.js';
import './store/posts.js';
import './store/search.js';
```

All modules contribute to the same `myTheme` namespace store. Vite bundles them into one output file.

---

## Testing Interactivity API Blocks

### Unit Testing the Store

```js
// tests/store.test.js
import { store } from '@wordpress/interactivity';

// Mock the store before importing the block's view file
jest.mock( '@wordpress/interactivity', () => ( {
    store: jest.fn( ( namespace, config ) => config ),
    getContext: jest.fn( () => ( { isOpen: false } ) ),
    getElement: jest.fn( () => ( { ref: document.createElement( 'button' ) } ) ),
    getConfig: jest.fn( () => ( { restUrl: 'https://example.com/wp-json/', nonce: 'abc' } ) ),
} ) );

// Import the store definition
import '../blocks/my-block/view.js';

const { state, actions } = store.mock.calls[0][1];

describe( 'myTheme store', () => {
    beforeEach( () => {
        state.isModalOpen = false;
        state.posts = [];
    } );

    it( 'opens the modal', () => {
        expect( state.isModalOpen ).toBe( false );
        actions.openModal();
        expect( state.isModalOpen ).toBe( true );
    } );

    it( 'computes filteredItems correctly', () => {
        state.allItems = [
            { id: 1, title: 'Hello World', category: 'news' },
            { id: 2, title: 'Another Post', category: 'events' },
        ];
        state.searchQuery = 'hello';
        expect( state.filteredItems ).toHaveLength( 1 );
        expect( state.filteredItems[0].id ).toBe( 1 );
    } );
} );
```

### Integration Testing with Playwright

```js
// tests/e2e/filter.spec.js
import { test, expect } from '@playwright/test';

test( 'filter updates post list', async ( { page } ) => {
    await page.goto( '/blog/' );

    const searchInput = page.locator( '[data-wp-on--input="actions.onSearchInput"]' );
    const resultCount = page.locator( '[aria-live="polite"]' );

    await searchInput.fill( 'WordPress' );

    // Wait for debounce + re-render
    await page.waitForTimeout( 400 );
    await expect( resultCount ).not.toBeEmpty();
} );

test( 'modal traps focus', async ( { page } ) => {
    await page.goto( '/' );

    await page.click( '[aria-haspopup="dialog"]' );
    await expect( page.locator( '[role="dialog"]' ) ).toBeVisible();

    // Tab through focusable elements — should stay inside modal
    await page.keyboard.press( 'Tab' );
    const focusedEl = await page.evaluate( () => document.activeElement?.tagName );
    expect( focusedEl ).not.toBe( 'BODY' );

    // Escape closes modal
    await page.keyboard.press( 'Escape' );
    await expect( page.locator( '[role="dialog"]' ) ).not.toBeVisible();
} );
```

---

## Common Mistakes

| Mistake | Correct approach |
|---------|-----------------|
| Using `async/await` in actions | Use generator functions with `yield` |
| Mutating context directly from a store | Use `getContext()` inside the action |
| Sharing state via global variables | Use the shared `state` in `store()` |
| Using `data-wp-text` for HTML content | Use `data-wp-text` for text only; use `data-wp-bind--innerHTML` is NOT available — use a callback with `getElement().ref.innerHTML` (carefully — escape first) |
| Forgetting to handle loading states | Always set `isLoading = true` before fetch and `= false` in `finally` |
| Inline expressions in directives | All logic in `store()` — no `data-wp-on--click="state.x = !state.x"`, no ternaries, comparisons or joined strings; use an action or a getter |
| `data-wp-each` on the `<ul>` or `<li>` | Only on a `<template>` inside the list, with `data-wp-each-key` |
| Declaring a hydrated key again in `store()` (`posts: []`) | Leave it out: `store()` values overwrite the server state |
| Adding REST API posts to a hydrated list as they are | Convert them to the hydrated shape first (`title.rendered` → `title`, `link` → `url`) |
| Not announcing dynamic changes to screen readers | Add `aria-live="polite"` region that reflects state changes |
| Not returning focus after closing modal | Store trigger element reference; restore focus in the cleanup function the `data-wp-watch` callback returns |
| Calling `wp_interactivity_state()` with user input | Always sanitize — `esc_html()`, `absint()`, `sanitize_text_field()` before passing to state |
| Multiple `store()` calls for different namespaces on same element | One `data-wp-interactive` per element — one namespace per interactive tree |
