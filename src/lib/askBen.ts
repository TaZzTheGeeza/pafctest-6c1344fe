// Page-aware help for Ask Ben: which part of the site someone is on and the
// questions offered there. The area keys match supabase/functions/ask-ben/knowledge.ts.

export type BenArea =
  | "cup" | "shop" | "hub_fixtures" | "hub_payments" | "hub" | "registration"
  | "account" | "calendar" | "install" | "nicu" | "general";

export interface BenPageContext {
  area: BenArea;
  /** Finishes the sentence "Ask me about ..." */
  about: string;
  suggestions: string[];
}

const CONTEXTS: Record<BenArea, Omit<BenPageContext, "area">> = {
  cup: {
    about: "the Grassroots Cup",
    suggestions: ["How do I enter a team?", "What is the team sheet?", "How do I pay the entry fee?", "Which age groups can enter?"],
  },
  shop: {
    about: "the club shop",
    suggestions: ["How do I order kit?", "How do I pay?", "Where can I see my order?"],
  },
  hub_fixtures: {
    about: "fixtures and availability",
    suggestions: ["How do I set my child's availability?", "Can I change my answer?", "How do I add a fixture to my calendar?"],
  },
  hub_payments: {
    about: "subs and payments",
    suggestions: ["How do I set up monthly subs?", "How much are subs?", "When is the payment taken?"],
  },
  hub: {
    about: "the PAFC Hub",
    suggestions: ["How do I join my child's team?", "How do I link my child?", "How do I set availability?", "How do I turn on notifications?"],
  },
  registration: {
    about: "player registration",
    suggestions: ["How do I register my child?", "It says no linked children found", "How do I pay the registration fee?"],
  },
  account: {
    about: "your account",
    suggestions: ["How do I create an account?", "I've forgotten my password", "I didn't get the verification email"],
  },
  calendar: {
    about: "fixtures and events",
    suggestions: ["How do I set my child's availability?", "How do I join my child's team?"],
  },
  install: {
    about: "installing the app",
    suggestions: ["How do I install it on iPhone?", "How do I install it on Android?", "I can't see Add to Home Screen"],
  },
  nicu: {
    about: "the club website",
    suggestions: ["How do I create an account?", "How do I join my child's team?"],
  },
  general: {
    about: "the club website",
    suggestions: ["How do I create an account?", "How do I join my child's team?", "How do I enter the Grassroots Cup?", "How do I install the app?"],
  },
};

export function benAreaForLocation(pathname: string, search = ""): BenArea {
  const path = pathname.toLowerCase();
  if (path.startsWith("/tournament")) return "cup";
  if (path.startsWith("/shop")) return "shop";
  if (path.startsWith("/hub")) {
    const tab = new URLSearchParams(search).get("tab");
    if (tab === "availability") return "hub_fixtures";
    if (tab === "payments") return "hub_payments";
    return "hub";
  }
  if (path.startsWith("/register")) return "registration";
  if (path.startsWith("/auth") || path.startsWith("/reset-password") || path.startsWith("/my-profile")) return "account";
  if (path.startsWith("/events")) return "calendar";
  if (path.startsWith("/install")) return "install";
  if (path.startsWith("/nicu-christmas")) return "nicu";
  return "general";
}

export function benContextForLocation(pathname: string, search = ""): BenPageContext {
  const area = benAreaForLocation(pathname, search);
  return { area, ...CONTEXTS[area] };
}

/** Full-screen presentation pages where a floating helper would get in the way. */
export function isBenHiddenOn(pathname: string): boolean {
  return /^\/(lineup-reveal|tactics-reveal)\//.test(pathname);
}

export interface BenLink { label: string; path: string }

export interface BenMessage {
  role: "user" | "assistant";
  content: string;
  link?: BenLink | null;
  handover?: boolean;
  topic?: string;
}

const STORAGE_KEY = "pafc_ask_ben_chat_v1";
const MAX_SENT_TURNS = 20;

/** The chat follows a visitor from page to page and clears when they close the website. */
export function loadBenChat(): BenMessage[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((m) => m && typeof m.content === "string" && (m.role === "user" || m.role === "assistant")) : [];
  } catch {
    return [];
  }
}

export function saveBenChat(messages: BenMessage[]) {
  try {
    if (messages.length) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private browsing can block storage; the chat still works for this page.
  }
}

/** Only role and text go to the server, newest turns first to be kept, each within the server's length limit. */
export function turnsForServer(messages: BenMessage[]) {
  return messages.slice(-MAX_SENT_TURNS).map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
}
