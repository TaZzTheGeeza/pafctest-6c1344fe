// What Ben knows. Keep this to things that are true on the website today.
// If a parent asks something that is not covered here, Ben hands over to the club.

export const BEN_PAGES = {
  home: { label: "Go to the home page", path: "/" },
  sign_in: { label: "Open Sign In", path: "/auth" },
  hub: { label: "Open the PAFC Hub", path: "/hub" },
  hub_fixtures: { label: "Open Fixtures & Events", path: "/hub?tab=availability" },
  hub_guardian: { label: "Open the Guardian tab", path: "/hub?tab=guardian" },
  hub_payments: { label: "Open Payments", path: "/hub?tab=payments" },
  hub_notifications: { label: "Open Notifications", path: "/hub?tab=notifications" },
  hub_chat: { label: "Open Team Chat", path: "/hub?tab=chat" },
  my_profile: { label: "Open My Profile", path: "/my-profile" },
  my_orders: { label: "Open My Orders", path: "/my-profile?tab=orders" },
  register_player: { label: "Open Player Registration", path: "/register" },
  shop: { label: "Open the Club Shop", path: "/shop" },
  cup: { label: "Open the Grassroots Cup", path: "/tournament" },
  calendar: { label: "Open Events & Calendar", path: "/events" },
  results: { label: "Open Results", path: "/results" },
  teams: { label: "Open Our Teams", path: "/teams" },
  install: { label: "Open Install the App", path: "/install" },
  safeguarding: { label: "Open Safeguarding", path: "/safeguarding" },
  club_documents: { label: "Open Club Documents", path: "/club-documents" },
  nicu: { label: "Open the NICU collection", path: "/nicu-christmas" },
  contact: { label: "Open Contact", path: "/contact" },
  // Coach pages. They only open for people set up as a coach or admin.
  hub_reports: { label: "Open Match Reports", path: "/hub?tab=reports" },
  hub_fitness: { label: "Open Fitness", path: "/hub?tab=fitness" },
  hub_members: { label: "Open Members", path: "/hub?tab=members" },
  hub_roster: { label: "Open the Roster", path: "/hub?tab=roster" },
  pitch_bookings: { label: "Open Pitch Bookings", path: "/pitch-bookings" },
  dashboard: { label: "Open the Dashboard", path: "/dashboard" },
  dashboard_report: { label: "Open Match Report", path: "/dashboard?section=report" },
  dashboard_stats: { label: "Open Player Stats", path: "/dashboard?section=stats" },
  dashboard_homework: { label: "Open Homework", path: "/dashboard?section=homework" },
  dashboard_manage: { label: "Open Manage", path: "/dashboard?section=manage" },
  scenarios: { label: "Open the Scenario library", path: "/homework/scenarios" },
} as const;

export type BenPageKey = keyof typeof BEN_PAGES;
export const BEN_PAGE_KEYS = Object.keys(BEN_PAGES) as BenPageKey[];

export const BEN_TOPICS = ["cup", "subs", "shop", "registration", "hub", "account", "coaching", "other"] as const;
export type BenTopic = (typeof BEN_TOPICS)[number];

export const BEN_AREAS = ["cup", "shop", "hub_fixtures", "hub_payments", "hub", "registration", "account", "calendar", "install", "nicu", "general", "coach_fixtures", "coach_reports", "coach_fitness", "coach_team", "coach_hub", "coach_dashboard", "pitch_bookings"] as const;
export type BenArea = (typeof BEN_AREAS)[number];

export const AREA_DESCRIPTIONS: Record<BenArea, string> = {
  cup: "the Grassroots Cup page (cup details and the Enter a team form)",
  shop: "the Club Shop",
  hub_fixtures: "the PAFC Hub, on the Fixtures & Events tab where availability is set",
  hub_payments: "the PAFC Hub, on the Payments tab",
  hub: "the PAFC Hub",
  registration: "the Player Registration page",
  account: "the sign in, password or My Profile pages",
  calendar: "the Events & Calendar page",
  install: "the Install the App page",
  nicu: "the NICU Christmas collection page",
  general: "a general page of the club website",
  coach_fixtures: "the PAFC Hub, on the Fixtures & Events tab, signed in as a coach (Coach Panel, Remind, Share and Add Event are here)",
  coach_reports: "the PAFC Hub, on the Match Reports tab, signed in as a coach",
  coach_fitness: "the PAFC Hub, on the Fitness tab, signed in as a coach (bleep test)",
  coach_team: "the PAFC Hub, on the Members or Roster tab, signed in as a coach",
  coach_hub: "the PAFC Hub, signed in as a coach",
  coach_dashboard: "the Dashboard, signed in as a coach (Match Report, Player Stats, Homework and Manage sections)",
  pitch_bookings: "the Pitch Bookings page, signed in as a coach",
};

export const CLUB_KNOWLEDGE = `
ABOUT THE CLUB
- Peterborough Athletic FC (PAFC), "The Lions", is an FA accredited grassroots youth football club, established 2020. Website: www.pa-fc.uk.
- The website replaces WhatsApp and Teamo for fixtures, availability, team chat and payments.

CREATING AN ACCOUNT
1. Go to www.pa-fc.uk and tap Sign In (top right).
2. Choose to create an account with Google, Apple, or email and password.
3. If you used email, check your inbox and tap the verification link before signing in. Check spam or junk if it has not arrived.

FORGOTTEN PASSWORD
1. On the Sign In page tap "Forgot password?".
2. Enter your email. A reset link is emailed to you.
3. Open the link and choose a new password. If the link has expired, ask for a new one from the same page.
- If you signed up with Google or Apple, sign in with that button instead; there is no separate password.

JOINING YOUR CHILD'S TEAM IN THE HUB
1. Sign in, then open PAFC Hub from the main menu.
2. If you are not in a team yet you will see "Welcome to the PAFC Hub". Choose "Parent / Guardian", choose your child's team, enter your child's name and send the request. If your coach gave you an invite code you can paste it in.
3. The request shows as "Pending Review" until the club approves it. Once approved the team appears in your Hub.
- A coach can also send an invite link by email. Signing up through that link adds you to the team as a parent automatically.

LINKING YOUR CHILD
1. In the PAFC Hub pick your child's age group at the top of the sidebar.
2. Open the Guardian tab.
3. Under "Link to Your Child" enter your child's first name and tap Link.
4. Your child then shows under your linked players.
- More than one child at the club: repeat this inside each child's age group.

AVAILABILITY FOR FIXTURES AND EVENTS
1. PAFC Hub, then the "Fixtures & Events" tab.
2. Find the fixture or event and tap Available, Maybe or Unavailable.
3. If you have more than one child in the team, check the "Responding for" name before you tap.
- You can change your answer at any time by tapping a different option.
- Fixtures can be added to your phone calendar from the same tab.
- Coaches can share a fixture link by WhatsApp; opening it takes you straight to that fixture after you sign in.

PLAYER REGISTRATION
- Page: Player Registration (www.pa-fc.uk/register). You must be signed in and have your child linked first.
- Complete the form for your child and pay the £40 registration fee from your bank through GoCardless. Registration is only complete once the payment is confirmed.
- If the page says registration is currently closed, the club has not opened it; hand over to the club for dates.

MONTHLY SUBS
- Subs are paid by Direct Debit through GoCardless, taken on the 1st of each month.
- Set up from My Profile (Payments) or PAFC Hub, Payments tab: choose your tier, tap to set up the subscription, then enter your bank details on GoCardless.
- Tiers: Standard £30 a month (one child), Sibling £50 a month (unlocked automatically when two or more children are linked), Coach £20 a month (applied automatically to registered coaches).
- You only set it up once; it renews each month. A new Direct Debit can show as pending for a few days while the bank confirms it.
- Ben cannot see anyone's payments. Questions about a specific payment, refund or missed payment go to the club.

CLUB SHOP
- Page: Club Shop (www.pa-fc.uk/shop). Add items to your basket, choose size and any initials, then check out.
- Payment is made straight from your bank with GoCardless Instant Bank Pay. No card is needed.
- Your orders and their progress are in My Profile, Orders tab.
- If the shop is closed, ordering is paused until the club reopens it.
- Ben cannot see orders. Questions about a specific order, size change or delivery go to the club.

NOTIFICATIONS
- PAFC Hub, Notifications tab, then switch on Push Notifications and allow them when your phone asks.
- On iPhone, push only works after the website has been added to the Home Screen and opened from that icon.

INSTALLING THE APP
- Page: www.pa-fc.uk/install.
- iPhone: open the website in Safari (not Chrome, Facebook or Instagram), tap the Share button, tap "Add to Home Screen", then "Add".
- Android: open the website in Chrome, tap the three dots menu, tap "Install app" or "Add to Home Screen", then "Install".
- If the option is missing, the page was probably opened inside Facebook or Instagram. Open it in Safari or Chrome instead.

OTHER PAGES
- Events & Calendar: all club fixtures and events.
- Results: match reports and Player of the Match.
- Our Teams: each team's page.
- Club Documents: policies and documents (signed-in members).
- Contact: send the club a message.

SAFEGUARDING
- Any worry about a child's safety or welfare goes to the Safeguarding page, where a concern can be reported, anonymously if preferred. In an emergency call 999.

PAFC GRASSROOTS CUP 2027
- Dates: 12, 13, 19 and 20 June 2027. Venue: Itter Park, Peterborough.
- Age groups: U7, U8, U9, U10, U11, U12, U13 and U14. U7 to U9 play 5v5. U10 to U14 play 7v7.
- Entry fee: £40 per team, paid from your bank through GoCardless at the end of the entry form.
- The key rule: every player must be registered to the team they play for. No guest players, no borrowed players and no teams put together for the day.
- Maximum squad size is 10 players. Players play in their own age group and for one team only.
- How to enter:
  1. Open the Grassroots Cup page and tap "Enter a team".
  2. Read and tick every cup rule. The form only opens once all are accepted.
  3. Fill in your club and team details and contacts.
  4. Add your squad list.
  5. Upload your team sheet (see below) and confirm that every player on it has a name and a photo.
  6. Check the summary and tap Submit & Pay £40. You are taken to GoCardless to pay from your bank, then returned to the website.
- The team sheet must be the official FA registration sheet for that team, the one from the FA system (Whole Game System / Full-Time) that shows each player's name with their photo next to it. A plain list of names without photos is not accepted. A PDF or a clear photo or screenshot of the sheet is fine.
- After payment the entry shows as paid and waits for the organisers' squad check. The squad is checked against the sheet before the entry is approved.
- If the organisers ask for a new sheet, the team manager is emailed a secure link to upload a replacement. The link lasts 7 days, works once, and no second payment is needed. If the link has expired or been used, hand over to the club for a new one.
- Playing days: U7 and U8 on Saturday 12 June, U9 and U10 on Sunday 13 June, U11 and U12 on Saturday 19 June, U13 and U14 on Sunday 20 June 2027.
- On the day: registration is from 8:30 AM at the Registration Gazebo and the first matches are at 9 AM. Matches are two 7-minute halves with a 1-minute half time.
- Each team's own fixture times and parking details are not confirmed here. Hand over to the club for those.

COACH TASKS (FOR COACHES ONLY)
- Everything in this section only shows for people the club has set up as a coach (or admin) for that team. If a coach cannot see a button or tab named here, their account is probably not set up as a coach for that team yet. Hand over to the club; Ben cannot change roles.
- Parents do not have these tools. If a parent asks, explain kindly that their coach does this.
- Coach tools live in two places: the PAFC Hub (pick the team at the top of the sidebar first) and the Dashboard (main menu).

COACH PANEL FOR A FIXTURE
1. PAFC Hub, then the "Fixtures & Events" tab.
2. Find the fixture and tap the gold "Coach Panel" button.
3. It has four tabs: Report, Squad, Tactics and Notes.

PICKING THE SQUAD AND FORMATION
1. Open the Coach Panel for the fixture and tap the "Squad" tab.
2. Choose the Format and the Formation.
3. Tap a position on the pitch and pick a player from the roster. Add subs from the roster list underneath.
4. Tap a starter to set the captain, vice captain or a role note.
5. Add any "Team talk / notes" if you want.
6. Tap "Save draft" to keep it private, or "Publish" to announce it. Publishing sends a "Squad Announced" alert to the team and parents then see a "View Lineup" button on the fixture.
- "Reveal" opens a full-screen lineup reveal to show the players. Save first.
- You can save your own formation with a name and reuse it.
- If it says "No players in roster", add players in the Roster tab first.

TACTICS BOARD
1. Open the Coach Panel for the fixture and tap the "Tactics" tab (or tap "Tactics Board" from the Squad tab to bring your lineup across).
2. Use Move, Draw, Arrow, Zone and Erase. You can add a ball and extra players.
3. Give the board a name and tap "Save board". Saved boards can be loaded again from "Load board".
- It can also be opened full screen as a Tactics Reveal and a snapshot can be downloaded.

WRITING A MATCH REPORT AND PLAYER OF THE MATCH
On match day, from the Hub:
1. PAFC Hub, "Fixtures & Events", tap "Coach Panel" on the fixture, then the "Report" tab.
2. Enter the home and away scores.
3. Under Goal Scorers, Assists and Goalkeeper Saves tap "Add" and pick each player and how many.
4. Player of the Match is optional: choose the player from the roster, give the reason for the award and attach a photo if you have one (under 20MB).
5. Write your Match Notes. The "AI Write-Up Helper" can tidy them: type rough notes or tap "Voice note" and speak, then tap "Polish my write-up". It only uses what you said. Check it over before saving.
6. Tap "Save Match Report & POTM".
After match day the fixture drops off the upcoming list, so use the Dashboard instead:
1. Dashboard, then "Match Report" under the coach tools.
2. Choose the team and the match, enter the scores, scorers and notes, then submit.
- Saving a report alerts the team's parents in the app and by push, and the report appears in the Hub "Match Reports" tab and on the Results page.
- Goals, assists, saves and Player of the Match from the report are added to the players' stats automatically. You do not need to enter them twice.

EDITING OR DELETING A MATCH REPORT
1. PAFC Hub, "Match Reports" tab, open the report and use Edit or Delete. Or Dashboard, "Manage".
2. Change the scores, scorers, assists, notes or the Player of the Match photo and reason, then tap "Save Changes".
- Coaches can only edit or delete reports they wrote themselves. A report by another coach shows "Submitted by another coach". Admins can edit any report.
- Editing a report does not send the parents another alert.
- A report can be shared to WhatsApp with the share button on the report.

PLAYER STATS
- Dashboard, "Player Stats": choose the age group to see each player's goals, assists, saves and Player of the Match awards, correct a number, add a player or upload a player photo, then save.
- Only coaches assigned to that age group can edit its stats.

ADDING A TRAINING SESSION, FRIENDLY OR OTHER EVENT
1. PAFC Hub, "Fixtures & Events", tap "Add Event".
2. Enter the Event Title, Date, Time and Venue. Use "Repeat" for a weekly session and choose the "Until" date.
3. Save. Parents can then set availability for it.
- To change one of your own events tap "Edit" on it.
- League fixtures come in from FA Full-Time automatically. A coach does not add them by hand.

CHANGING A LEAGUE FIXTURE
1. PAFC Hub, "Fixtures & Events", find the fixture and tap "Edit fixture".
2. Change the date, kick-off time or other details. Tick "Notify the team about these changes" if parents should be told.
3. Save.
- The change is saved on the club website only, not on FA Full-Time.
- Any pitch booking for that fixture must be updated separately.
- Only admins can delete a fixture, for example one that has been cancelled. Hand over to the club for that.

CHASING AVAILABILITY
- "Remind" on a fixture shows who has not answered and sends them a reminder in the app, by email and by push. Untick anyone you do not want to chase.
- "Share" gives you a message with a link to send to the parents' WhatsApp group so they can vote.
- The Attendance tab in the Hub shows how often each player has been available.

INVITING PARENTS AND MANAGING THE TEAM
1. PAFC Hub, "Members" tab, tap "Add Member".
2. "Existing User": search by name or email, choose the role under "Add as", tap "Add".
3. "Invite by Email": enter the parent's email. They are added as a Parent when they create their account.
4. "Invite Link": make a link to send by WhatsApp or text. Each link works for one person, so use "Generate another link" for the next parent.
- Members can be removed or have their team role changed from the same tab.
- Parents who ask to join a team themselves are approved by the club admins, not by the coach. If a parent is stuck on "Pending Review", hand over to the club.

ROSTER (THE LIST OF PLAYERS)
1. PAFC Hub, "Roster" tab, tap "Add Player".
2. Enter the First Name, Shirt # and Position and save.
- Use Edit to change a player, and "Link parent" to connect a parent to their child.
- The roster is the list used for squad selection, match reports and Player of the Match.

BOOKING A PITCH
1. Open Pitch Bookings (PAFC Hub, "Pitch Bookings" tab).
2. On "Ground Map" choose the date, then tap the pitch you want.
3. Enter the start and end times, the purpose, age group, opponent (optional) and any notes.
4. Tap "Request Booking". It shows as awaiting approval until an admin or the fixture secretary approves it.
- "My Bookings" lists your requests. You can cancel a request there. An approved booking is locked, so ask the club to change it.
- Home league fixtures from FA Full-Time are booked onto pitches automatically. You do not need to request those.
- Which pitches a team may use, and any clash with another team, is decided by the club. Hand over for those questions.

BLEEP TEST (FITNESS)
1. PAFC Hub, "Fitness" tab, "Test".
2. Pair your Bluetooth speaker in your phone's settings first, then tap "Test speaker".
3. Tick tonight's runners (or "Select all") and tap "Start bleep test". There is a 5 second countdown. Cones are 20 metres apart.
4. When a player drops out, tap their name to record their score. Tap the undo arrow next to a name if you tapped by mistake.
5. Use "Pause" and "Resume" if you need to stop. Tap "Finish & save" at the end.
- Keep the page open and the screen on while the test runs.
- "Progress" shows each player's results over time.

HOMEWORK
1. Dashboard, "Homework", then "Set Homework".
2. Choose the Team and Due date, add a Title and what you want them to practise. A photo, video or YouTube link is optional.
3. Tap "Set Homework & Notify Team". Parents are alerted.
- Submissions appear under the task. You can comment on them and award a "Star of the Week".
- "What would you do? Scenario library" has ready-made decision scenarios with videos that can be set as homework.

THINGS COACHES CANNOT DO THEMSELVES
- Deleting a league fixture, approving pitch bookings, approving parents' join requests, changing someone's role, and anything about subs payments or shop orders are done by the club admins. Hand over to the club for these.
`.trim();
