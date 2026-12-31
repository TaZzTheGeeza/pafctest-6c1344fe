# Roadmap

- [x] Add full FA fixture editing with persistent local overrides and preserved availability; verified two edits and reloads on mobile, desktop and unrelated-team rejection; removed temporary test data.

- [x] Correct five SEO findings: headings/labels, page metadata, club/product/article schemas, llms.txt and sitemap; verified ten public pages, 21 products and 36 sitemap URLs; article checked with intercepted sample because no published articles exist
- [ ] Complete route-specific social previews; blocked on approval to upgrade to server-rendered pages, since social crawlers only read this app's static homepage metadata

- [x] Fix disappearing U14 availability caused by the 1,000-row API cap; verified all 1,021 U14 Black responses load, save/reload works on mobile, U8 still loads and temporary response was removed

- [x] Add a clearly festive Christmas entrance and homepage greeting with artwork kept away from buttons; verified entrance, homepage and donation link on mobile, tablet and desktop

- [x] Fix parents' Hub availability responses not appearing or updating, including legacy team links, shared-parent responses and confirmation; verified two parents and reload persistence with temporary data removed
- [ ] Verify match-report stats warning against live triggers; fix only if confirmed
- [x] Tighten six selected homework, role and homework-file access findings; verified live restrictions and selected findings are no longer active

- [x] Add Hub Fitness: 20m bleep test, registered squad dropout recording and private weekly progress; verified timed scoring, undo, recovery, saved history and mobile improvement with temporary tests removed. Physical Bluetooth playback and a separate family account remain unverified.

- [x] Add public paid NICU contributions and anonymous giving; verified public response privacy, unpaid/unrelated exclusions, totals and desktop/mobile display using temporary records (no real payment made)

- [x] Build NICU Christmas donation page, wishlist, fundraising items and GoCardless payment flow; verified live checkout handoff and mobile layout (no real payment made)

- [x] Add admin-only fixture deletion that survives FA refreshes and verify the removal flow

- [x] Add four more attacking/defending scenarios with twelve answer-specific videos and verify playback

- [x] Add What Would You Do scenario library, attacking/defending questions and answer outcome videos
- [x] Connect scenarios to team homework and verify first-answer submission and replay

- [x] Check fresh FA fixtures for every team and update all team fixture caches, excluding Jack Hunt training

- [x] Replace subtle seasonal icons with immersive artwork, animation and site-wide seasonal styling

- [x] Add admin Halloween and Christmas switches with site-wide seasonal styling

- [x] Homework feature (Option 3): DB schema + proof uploads, parent homework page (Homework proof portal design), coach creation/feedback/Star of the Week, Hub tab + My Family card, triple notifications

- [x] Manually entered Shopify orders #1012-#1016 from screenshots into Orders section
- [x] Copied all 22 product images off Shopify CDN into club storage (club-photos/shop)
- [x] Parents can see their own club shop orders in My Profile → My Orders
- [ ] Decide what to do about Tournament Photo add-to-cart (still uses old Shopify cart in TournamentPhotoGallery)
- [ ] Ben to place a real GoCardless Instant Bank Pay test order end-to-end
- [x] League tables back in Hub for U12+ (background FA refresh, cached)
- [ ] Kit request feature: schema, parent page, admin dashboard section, seed initial kits, notifications
- [x] Create short coach Homework feature video with real screenshots and scene-matched AI voiceover
- [x] Create parent practical-homework showcase video with real screens, training footage, and scene-matched narration
- [x] Revise parent homework video to screenshots only with complete, uncut narration

## Grassroots Cup launch check
- [x] Update Cup name and confirmed June 2027 dates; keep the previous age-group format.
- [x] Test rules acceptance, private squad evidence upload, saved five-player squad and intercepted £40 payment handoff on mobile.
- [x] Prepare a fresh tournament at £40 without deleting the 89 previous entries; public access remains off.
- [x] Verify admin evidence access, approval and notes persistence; signed-out access blocked and test entry/file removed.
- [ ] Verify a real £40 GoCardless paid entry and return confirmation; waits on Ben authorising and completing a bank payment.
- [x] Set the tournament fee to £40; display reads that saved fee, and existing checkout reads the same fee.

- [x] Add Grassroots Cup manager emails and secure FA team-sheet replacement uploads; verified admin messaging with a simulated send, photo confirmation, live PDF upload, single-use links and mobile states without sending a real manager email.
- [x] Full test of manager emails and team-sheet replacement (31 Dec 2026): three real emails sent to Ben after re-subscribing his address, opted-out managers handled without changing the squad check, expired/used/superseded links refused, phone upload, admin view and new-entry photo confirmation all verified; test team removed.

- [x] Alert organisers after replacement team sheets are saved; recipient/link tests passed and organiser squad-check link verified. Live replacement-triggered email/push delivery awaits the next upload.

## Ask Ben
- [x] Stress-test coach and parent help: 25 live questions, signed-in role-simulated Hub/Dashboard suggestions, mobile layout and intercepted hand-overs; fix late replies resurrecting a reset chat and retain regression tests. Separate real parent/coach accounts and physical push delivery remain unverified.
- [x] Site-wide Ask Ben helper with page-aware questions, parent how-tos and Grassroots Cup help; real answers checked on desktop and phone.
- [x] Live hand-over test: saved to Messages with the chat, 3 in-app alerts and 3 emails recorded as sent; push delivery to phones not confirmed.
- [ ] Later ideas: route hand-overs by topic, a "teach Ben" page, unanswered-questions list, Dashboard on/off switch.
