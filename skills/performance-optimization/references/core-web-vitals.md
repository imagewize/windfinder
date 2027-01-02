# Core Web Vitals diagnosis

Read this when LCP, INP or CLS is the metric to fix. Adapted from `addyosmani/web-quality-skills`
`skills/core-web-vitals` (MIT); the WordPress section is written for this repository.

## Contents

- [Reading the numbers](#reading-the-numbers)
- [LCP](#lcp)
- [INP](#inp)
- [CLS](#cls)
- [WordPress](#wordpress)

## Reading the numbers

- A Core Web Vital is judged at the 75th percentile of real visits.
- Use field data (CrUX, Search Console, your own RUM) to choose what to fix, and a lab trace to find
  the cause. A single lab value and a field p75 are different samples: do not compare them.
- CrUX may have no data for a page. If you use the origin's figures instead, say so.
- With only source code, name likely causes. Do not state that a metric fails without a measurement.
- After a fix, report the lab result. Field data needs new visits, so claim no field improvement yet.

## LCP

Split LCP into its parts before choosing a fix:

| Part that dominates | Typical cause | Fix |
|---|---|---|
| Time to first byte | No page cache, redirects, slow server work | Cache, remove redirects, profile the server |
| Delay before the LCP resource loads | The browser finds it late: a CSS background, an image added by JavaScript, `loading="lazy"` | Put an `<img>` in the HTML with `fetchpriority="high"` and no lazy loading |
| Resource load time | File too large | Resize, compress, modern format, `srcset` and `sizes` |
| Delay before render | Render-blocking CSS or JavaScript, web font, client-side rendering | Trim or defer what blocks, `font-display`, render on the server |

Add `<link rel="preload">` only when the trace still shows late discovery. An unneeded preload
competes for bandwidth with the things that matter.

Find the LCP element of the current page load (browser console):

```javascript
new PerformanceObserver((list) => {
  const last = list.getEntries().at(-1);
  console.log(last.element, last.startTime, last.url);
}).observe({ type: 'largest-contentful-paint', buffered: true });
```

## INP

Find which phase dominates the slow interaction before touching the event handler:

| Phase | What to look for | Fix |
|---|---|---|
| Input delay | Long tasks already running when the user acts, often third-party scripts | Less startup work, split long tasks, delay third parties |
| Processing time | The handlers themselves | Remove work, yield, move CPU work to a Web Worker |
| Presentation delay | Style, layout and paint before the next frame | Smaller DOM updates, no forced synchronous layout |

Show feedback first (a pressed or loading state), yield with `scheduler.yield()` where the browser
has it (else `setTimeout`), then do the heavy work. Confirm in the trace that the frame paints in
between.

## CLS

The element that moved is often the victim: look for what was inserted or resized above it.

- `<iframe>`, ads and embeds: reserve the space with `width` and `height`, `aspect-ratio` or a
  realistic `min-height`. A placeholder that collapses shifts the page too.
- Banners, consent notices and form messages: overlay them, or render them into a container that
  already has its size. Do not prepend them above visible content.
- Shifts can happen after load: test scrolling and interaction, on a phone width too.

List the shifting nodes (browser console):

```javascript
new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    if (!entry.hadRecentInput) {
      console.log(entry.value, entry.sources?.map((source) => source.node));
    }
  }
}).observe({ type: 'layout-shift', buffered: true });
```

## WordPress

Core already does part of this. Check the rendered HTML before adding anything. Checked against
WordPress 7.1.

- **Image priority.** Core adds `fetchpriority="high"` and `loading="lazy"` itself to images it
  renders, based on their size and position. If the LCP image has the wrong attributes, find out why
  (no `width` and `height`, hand-written markup, an image above it taking the priority) before
  forcing them.
- **Cover block.** With a fixed or repeated background, the image is a CSS background, not an
  `<img>`: the browser finds it late and it gets no priority. For a hero, turn both options off.
- **Navigation.** Core has speculative loading since 6.8: by default a conservative prefetch, off
  for logged-in users and without pretty permalinks. Do not add a second
  `<script type="speculationrules">`. Change it with the `wp_speculation_rules_configuration`
  filter, and exclude URLs with side effects through `wp_speculation_rules_href_exclude_paths`.
  It speeds up the next page, not the current page's LCP.
