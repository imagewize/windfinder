---
name: linkedin-comment-queue
description: "Work the LinkedIn soft-funnel by hand — find the next post to comment on, draft a comment, decide whether to follow or connect, check who liked or reacted to a post. Manual only: reads LinkedIn and drafts text, never posts, likes, follows, or connects automatically."
user-invocable: true
license: MIT
metadata:
  version: "1.3.0"
  source: "imagewize/windfinder (original, authored 2026-11-05)"
---

# LinkedIn Comment Queue

Manual LinkedIn soft-funnel workflow: find targets, draft comments, decide on follow/connect.

## When to use

- "Who should I comment on?", "next post to comment"
- "Connect request", "should I connect?"
- "Someone liked my post", "LinkedIn targets", "warm signal"
- "Weekly LinkedIn review"

## Important: manual only

This skill helps you READ LinkedIn and DRAFT text. It never posts, likes, follows, or connects automatically. You do the actions yourself in the browser.

## Finding posts and post links (real browser, both runtimes)

Works through the user's logged-in Chrome via the Real Browser MCP. The runtime decides what is possible:

**Search and read (works in Claude Code and Vibe):** navigate to the LinkedIn content search with a past-week or past-24h filter, then read the page as text — it carries author, headline, age and the post's first lines per result.

- Use owner-voice phrases the target would write about their own business ("my shop", "our online store", the local-language equivalents) — platform keywords ("woocommerce") return developer pitches, not owners.
- English owner-voice phrases do **not** transfer to English-speaking markets ("my online shop", "our online shop", "my boutique" return vendors, hiring posts and craft-marketplace noise; tested Dec 9, 2026). For UK (or other English-market) targets, use People search with the location facet in the URL (`&geoUrn=["101165590"]` for the United Kingdom) plus owner-title keywords ("shop owner") — then platform-check each shop site before adding a row.
- Search-terms note: short beats long; keep 1-3 words per phrase, OR-join variants.
- Search text does not include profile URLs or comment counts.

**Profile URLs:** search the web for the person's name + company and extract the `linkedin.com/in/...` slug, then verify by opening the profile and checking the headline — common names return several candidate slugs, and some look-alike profiles exist for the same name. Faster when a people search already shows them: extract the `/in/` hrefs from the search page with `browser_run_action` (it returns values in both runtimes).

**Post permalinks:**

- Extract the `a[href*="/feed/update/"]` hrefs from the author's `/in/<handle>/recent-activity/all/` page, then match each link to a post by decoding its activity id into a timestamp and comparing it with the age shown in the post text — do not match by order; when they disagree, drop the link and fall back to the author's activity URL plus the post's first line and age (the user clicks the post by hand).
- In **Claude Code**, `browser_evaluate` returns values, so it can run the extraction directly.
- In **Vibe (Mistral)**, `browser_evaluate` is fire-only (returns success with no value) and clicks on search/activity pages time out — use `browser_run_action` instead: it runs a JavaScript action object in the page context via CDP and returns the action's result directly. Pattern:

  ```js
  ({ name: 'extract', execute: function(p) {
    const links = [...new Set([...document.querySelectorAll('a[href*="/feed/update/"]')]
      .map(a => a.href.split('?')[0]))].slice(0, 6);
    return { content: [{ type: 'text', text: JSON.stringify(links) }] };
  } })
  ```

  Tested Dec 9, 2026 in Vibe: resolved a people-search page's profile slugs and extracted two of three activity-page permalinks this way; the third page exposed only links older than the target post — the timestamp check catches that, and the handoff fallback still applies.

**Reading your own posts' analytics (impressions vs unique viewers, comments):**

- In `/in/<handle>/recent-activity/all/`, every post card carries a "View analytics" link to `/analytics/post-summary/urn:li:activity:<id>/`. Harvest those hrefs with `browser_run_action` — `[...document.querySelectorAll('main a[href*="post-summary"]')]`, dedupe, keep order — each one is that post's own analytics page.
- The post-summary page shows **impressions** and **members reached** (unique viewers), plus profile views, comments, reposts, followers. Impressions count repeat views of the same member; **members reached is the unique-looks number** — record both (example read Dec 16, 2026: a post at 18h showed 68 impressions / 10 members reached).
- The feed line "N impressions" matches the analytics impressions, but the post page sidebar "Post impressions" can count differently — trust the post-summary page for per-post numbers.
- Own posts often expose **no** `/feed/update/` anchor in the activity feed (the timestamp renders as a span without href). Build the post page from the post-summary urn instead: `/feed/update/urn:li:activity:<id>/`, scroll, read the "Most relevant" comment thread.
- Reposts: the repost wrapper has its own activity urn with its own post-summary numbers, while `/feed/update/urn:li:share:<id>/` opens the *original* post's page with the original's totals — keep the two separate when recording.
- In Vibe the `browser_run_action` result is wrapped: parse `result.content[0].text`, not a top-level `content`.
- Batch the whole read into one driver run (or one program): wait on selectors (`browser_wait({ selector, state: "attached" })`), not fixed `delay`s. Many small calls with fixed waits make the Chrome extension flap disconnect/reconnect.

**Lane check before listing anyone:** skip people who sell to the same buyers (freelancers, agencies, associations) unless they run a team and could send overflow work. Check the target's site platform when the offer only fits one platform (a quick HTTP request reveals WooCommerce, Shopify or WordPress markers).

## Workflow

### 1. Find the next post to comment on
- Go to your target's recent posts (last 7 days)
- Prioritize posts with engagement (likes/comments) — they're active
- Look for posts where a thoughtful comment adds value, not just "Great post!"

### 2. Draft a comment
- Reference something specific from the post
- Add a perspective, question, or experience
- Keep it 2–4 sentences
- No CTA, no pitch — comment to add value, not sell

### 3. Decide: follow or connect?
- Follow: low commitment, stays in their feed — default action
- Connect: only if you have a reason (shared connection, event, ongoing conversation)
- Check their profile: role, company, recent activity — is there a reason to connect?

### 4. Check engagement on your posts
- Per post, open its post-summary analytics (see above) and record impressions **and members reached**, comments, reposts, profile views — impressions alone overstate reach
- Who liked/reacted/commented? Review their profiles
- Anyone worth a comment on their content? A connection?
- Note warm signals: someone who engaged twice is warmer than a one-time liker

## Comment quality bar

- Specific over generic: "The part about X resonated because..." not "Great insights!"
- Adds to the conversation, doesn't just agree
- 2–4 sentences max
- No links in first comment (LinkedIn suppresses them)
