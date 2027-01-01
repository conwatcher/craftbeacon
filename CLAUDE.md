# CraftBeacon — Project Context

CraftBeacon (thecraftbeacon.com) is a live, revenue-generating AI writing coaching platform for fiction and narrative nonfiction authors. Live since June 15, 2026. Sole operator: Patrick.

## Non-negotiable brand rule

**CraftBeacon never generates content.** No prose, no dialogue, no manuscript-ready text of any kind. It coaches through reflective questioning only — asking questions, diagnosing what isn't working and why, offering frameworks, and redirecting authors back to their own creativity. This is the core product identity. Protect it in any system-prompt change, marketing copy, or feature work. If a change would let the platform write *for* the author, it's wrong.

**One deliberate exception (July 18, 2026):** book metadata keywords — Amazon/KDP search keywords, category strings, SEO search terms — are provided directly in the Marketing Lane. They are analytical discovery data, not authored prose. The exception is fenced in the prompt itself: it does not extend to titles, blurbs, descriptions, ad copy, or any reader-facing writing, and expanding keywords into copy triggers the redirect protocol.

**Utility category (decided Nov 2, 2026):** free, browser-only utilities that are deterministic encoders or calculators (QR & Barcode Maker, Print Setup Guide) sit outside the no-generating rule. They never write or suggest anything for the author's book, and calculators compute only from values the author enters. The category stays narrow; the rule gets no exceptions list.

**Free tools come with The Beacon Brief (Patrick, Dec 31, 2026):** the Manuscript Health Report, the QR & Barcode Maker and the Print Setup Guide each ask for a newsletter sign-up. The utilities do it through `assets/brief-gate.js`, which posts only an email address to `craftbeacon-tools` (`/join`); nothing typed into a tool is ever sent. Four rules hold: leaving is easier than joining, leaving never closes a tool, nobody who left is added back, and in the EU, the UK and nearby the sign-up is optional (`cbSignupOptional` in `assets/consent.js`). `leave.html` is the page behind the leave link in the report email; it is `noindex` and stays out of the sitemap. A new free tool uses the same script.

### Relay prompt architecture (since July 18, 2026)

The `craftbeacon-relay-v2` `SYSTEM_PROMPT` uses a **two-mode structure** to fix over-coaching: **Answer Mode** (informational requests — marketing strategy, production specs, publishing/craft questions — lead with the answer, state assumptions instead of interrogating, question only after the answer) and **Coaching Mode** (creative/structural manuscript work — diagnostic sequence applies, with clarifying questions only when the diagnosis depends on them and confirmation folded into the diagnosis reply). Turn rules: max one question per reply, every reply contains a deliverable. Answer Mode is the default in the Marketing and Production lanes. Local source of truth for the deployed Worker: `C:\Projects\Craft Beacon Files\System\craftbeacon-relay-v2.js` (matches production).

CraftBeacon is kept brand-separate from Patrick's book universe (Red Foundations Publishing). No Red Foundations references in site footers or copy — this was removed deliberately.

Customer testimonials go on the site only with the customer's written approval, quoted as approved (trims allowed only where they said so).

## Stack

- **Front end:** GitHub Pages, 23 static HTML pages at the top level, including `about.html` (the `sketchkey/guides/` folder is separate, see below). Repo `conwatcher/craftbeacon` (public).
- **Relay layer:** Cloudflare Workers (nine live) — `craftbeacon-relay-v2` (main API relay), `craftbeacon-report-request` (report requests), `craftbeacon-tools` (Author Tools), `craftbeacon-counselor` (Publishing Guidance Counselor), `craftbeacon-summarizer` (daily session summaries), `craftbeacon-member-name`, `craftbeacon-signup-bridge`, `craftbeacon-stripe-webhook` (listens for Stripe subscription events and keeps the Supabase `members` table in sync with what each member pays for), `monkeys-paw` (a personal experiment, not part of the product: a toy mini-AI that plays "Monkey's Paw" with deliberately literal answers; only Patrick has used it).
- **AI:** Anthropic API — Haiku for free tier, Sonnet for paid.
- **Auth/membership:** Supabase Auth (magic-link sign-in via `login.html`) + Stripe Payment Links; membership tier lives in the Supabase `members` table. Outseta was retired Sep 22, 2026: sign-in and member data are Supabase, payments are Stripe Payment Links, transactional email is Resend.
- **Database:** Supabase, project `craftbeacon-sessions`.
- **Email:** MailerLite (newsletter "The Beacon Brief"), Resend (transactional alerts).
- **Analytics:** Google Analytics `G-FRZ967M5K9`, Meta Pixel `1659330215146600`.

Tiers: Free (Haiku, up to 30 messages a day; the relay enforces the cap, `DAILY_LIMIT_FREE = 30`), Writing Lane, Marketing Lane, Production Lane, Premium (Sonnet, all lanes). Premium alone includes use of all Author Tools, within daily or weekly caps; no other lane includes tool use. Paid-lane member memory is live.

## Sketchkey guides (Freelance side)

`sketchkey/guides/` holds client setup guides (GitHub, VentraIP and MailerLite so far, more planned) for Patrick's Freelance Web Building business, Sketchkey. They are hosted from this repo on purpose. Each page carries `noindex, nofollow`, and they are not listed in `sitemap.xml` or `llms.txt`. They are not CraftBeacon product pages: keep them out of the sitemap and nav, and leave them alone unless the task is about the guides.

## Deploy rules — read before shipping

**Always deploy with a fresh `git push`.** The Re-run button on GitHub's built-in Pages workflow queues forever and cannot be cancelled. Never use it.

If deploys repeatedly fail with the generic error and githubstatus.com is green, the fix is the unpublish/republish environment reset in Settings → Pages.

Verify green in the Actions tab before live-testing.

**Cloudflare Workers:** `ctx.waitUntil()` is required for any background work — logging, memory updates, email sends. Workers terminate the instant the response returns and will kill un-awaited background tasks. Cloudflare has built-in rollback; deploy by editing in place.

**Supabase:** tables created via migration do NOT automatically get the `service_role` grants the Supabase UI adds silently. Apply grants explicitly in the migration and verify immediately with `information_schema.role_table_grants`. Skipping this causes silent 502s.

## Do not touch without checking first

**`newsletter.html` conversion machinery.** Three script blocks near the bottom were built and verified July 12, 2026 (commit `4ac759d`) to fix an ~85% bounce rate:

1. The floating-subscribe `IntersectionObserver` (hides the button when the signup section scrolls into view).
2. The MailerLite `MutationObserver` that watches for the success state and fires the Meta Pixel `Lead` + GA4 `newsletter_signup` events **exactly once, on genuine submission**.
3. The ad-blocker fallback timeout that reveals a hosted-form link if the embed fails to render.

Do not modify, reorder, or "clean up" these. The Lead event must fire only on real form submission — never on page load or button click. Use custom events for CTA clicks.

**Content Security Policy:** every page carries a CSP meta tag, scoped per-page. Allow a provider only on pages that actually load it — never apply broad permissions site-wide. `dashboard.html` deliberately has NO Google Analytics and NO Meta Pixel (removed on privacy grounds) and its CSP is tightened to match. Don't add them back.

**Escaping:** user-facing text passes through `escapeHtml()` inside `renderText()`. Keep it.

## Page-level design principles

- **Single-purpose landing pages** (newsletter, signup/pricing, ad landing pages): strip the global nav links. Keep the logo linking home as the one escape hatch, and keep Sign in / Start free — those are conversion actions, not distractions.
- **Content and SEO pages** (`journey.html`, `guide.html`, `resources.html`): keep full nav. These exist to build trust and rank organically; we *want* readers wandering deeper into the site.
- The rule: strip nav only where the page has a single transactional ask.
- **About** (`about.html`) is footer-only by design. The main nav is for CraftBeacon's tools and operations; Privacy, Terms, Cookie settings and About live in the footer.

## Machine layout

Drive layout and folder locations are kept in the global file, `C:\Users\conwa\.claude\CLAUDE.md`. Read that, not a path list here. This repo is `C:\Dev\CraftBeacon`.

**Local tooling note:** the local static server used for palette verification is `.claude/static-server.js`, launched through `.claude/launch.json` (both gitignored).

## Working with Patrick on this repo

- **Read the actual files before writing changes.** The local repo is the source of truth; confirm against `raw.githubusercontent.com/conwatcher/craftbeacon/main/[filename]` only when the local copy might be behind the live site.
- Patrick usually hands over a `HANDOFF.md`. Process the whole file straight through, commit locally with descriptive messages, and do not push. Patrick reviews all the diffs together, then pushes himself.
- Stop and notify Patrick only for a real blocker: something ambiguous, or anything that can't proceed without his decision. He is reachable on his phone. Routine choices covered by the handoff are not blockers.
- Do not change anything outside the handoff's scope without saying so in the final summary (for example, extra files touched or a shared stylesheet changed).
- Test command: `node --test "_tests/*.test.mjs"` (plain `node --test _tests/` fails on Node 24).
- For significant relay changes, use the parallel-Worker pattern: deploy a new Worker first, update the dashboard `RELAY` constant, keep the original as instant rollback.
- For new Workers, mirror first. Read the actual payload before writing logic against assumed field names.

## Authorship-distinction flag

Session summaries and the Author Decision Record must explicitly state that records reflect **coaching activity**, are not transcripts, and make no claim about manuscript authorship. This flag is deliberate architecture. Preserve it in all record-related work.
