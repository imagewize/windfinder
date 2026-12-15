// Example --calls file for scripts/real-browser-driver.mjs: read a social media feed
// in the user's logged-in Chrome via the Real Browser MCP extension. Works for any
// platform that renders posts as <article> or role="article" elements; adapt FEED_URL
// and the selectors to the platform (Mastodon: article.status, LinkedIn: main article,
// Facebook: role="article" divs, ...).
//
// Read-only: this navigates, waits, scrolls and extracts text + permalinks. Posting,
// liking, replying, following and connecting stay manual actions by the human in
// their own browser — the driver never submits forms or clicks engagement buttons.
//
// Usage:
//   node scripts/real-browser-driver.mjs --calls scripts/examples/social-feed.example.mjs
//
// Extractors must run through browser_run_action: it returns values in every runtime,
// while browser_evaluate is fire-only in some.

const FEED_URL = 'https://mastodon.social/home'; // timeline / notifications / a profile URL

const EXTRACT_FEED = `({ name: 'extractFeed', execute: function(p) {
  const items = [...document.querySelectorAll('article, [role="article"]')].slice(0, 20).map(el => ({
    text: el.innerText.replace(/\\s+/g, ' ').trim().slice(0, 300),
    links: [...el.querySelectorAll('a[href^="http"]')]
      .map(a => a.href.split('?')[0])
      .filter(h => /\\/(@|posts?|status|updates?)\\//.test(h))
      .slice(0, 3)
  }));
  return { content: [{ type: 'text', text: JSON.stringify({ url: location.href, n: items.length, items }) }] };
} })`;

export const calls = [
  { tool: 'browser_navigate', args: { url: FEED_URL } },
  { tool: 'browser_wait', args: { delay: 6000 } },
  { tool: 'browser_scroll', args: { direction: 'down', amount: 2500 } },
  { tool: 'browser_wait', args: { delay: 2500 } },
  { tool: 'browser_scroll', args: { direction: 'down', amount: 2500 } },
  { tool: 'browser_wait', args: { delay: 2500 } },
  { tool: 'browser_run_action', args: { code: EXTRACT_FEED } },
];
