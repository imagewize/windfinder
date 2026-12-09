---
name: linkedin-comment-queue
description: "Work the LinkedIn soft-funnel by hand — find the next post to comment on, draft a comment, decide whether to follow or connect, check who liked or reacted to a post. Manual only: reads LinkedIn and drafts text, never posts, likes, follows, or connects automatically."
user-invocable: true
license: MIT
metadata:
  version: "1.1.0"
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
- Search-terms note: short beats long; keep 1-3 words per phrase, OR-join variants.
- Search text does not include profile URLs or comment counts.

**Profile URLs:** search the web for the person's name + company and extract the `linkedin.com/in/...` slug, then verify by opening the profile and checking the headline — common names return several candidate slugs, and some look-alike profiles exist for the same name.

**Post permalinks:**

- In **Claude Code**, `browser_evaluate` returns values: open the author's `/in/<handle>/recent-activity/all/` page and read the `a[href*="/feed/update/"]` hrefs. Match each link to a post by decoding its activity id into a timestamp and comparing it with the age shown in the post text — do not match by order; drop the link when they disagree.
- In **Vibe (Mistral)**, `browser_evaluate` is fire-only (returns success with no value), clicks on search and activity pages time out, and the accessibility snapshot does not expose feed links. Fall back: web-search the exact post first line + author (only works for indexed, older posts), or hand the user the author's activity URL (`https://www.linkedin.com/in/<handle>/recent-activity/all/`) plus the post's first line and age, and they click the post by hand.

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
- Who liked/reacted? Review their profiles
- Anyone worth a comment on their content? A connection?
- Note warm signals: someone who engaged twice is warmer than a one-time liker

## Comment quality bar

- Specific over generic: "The part about X resonated because..." not "Great insights!"
- Adds to the conversation, doesn't just agree
- 2–4 sentences max
- No links in first comment (LinkedIn suppresses them)
