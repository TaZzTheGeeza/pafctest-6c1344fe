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
} as const;

export type BenPageKey = keyof typeof BEN_PAGES;
export const BEN_PAGE_KEYS = Object.keys(BEN_PAGES) as BenPageKey[];

export const BEN_TOPICS = ["cup", "subs", "shop", "registration", "hub", "account", "other"] as const;
export type BenTopic = (typeof BEN_TOPICS)[number];

export const BEN_AREAS = ["cup", "shop", "hub_fixtures", "hub_payments", "hub", "registration", "account", "calendar", "install", "nicu", "general"] as const;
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
4. Your coach approves the link. Your child then shows under your linked players.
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
`.trim();
