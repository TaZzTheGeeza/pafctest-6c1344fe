import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { ArrowRight, Check, Loader2, RotateCcw, Send, UserRound, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import benLion from "@/assets/ask-ben-lion.png";
import { BenMessage, benContextForLocation, isBenHiddenOn, loadBenChat, saveBenChat, turnsForServer } from "@/lib/askBen";

/** Any page can open Ben with: window.dispatchEvent(new Event("ask-ben:open")) */
export const ASK_BEN_OPEN_EVENT = "ask-ben:open";

type HandoverState = "closed" | "form" | "sending" | "sent";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AskBen() {
  const { pathname, search } = useLocation();
  const { user, isCoach, isAdmin } = useAuth();
  const coach = isCoach || isAdmin;
  const context = useMemo(() => benContextForLocation(pathname, search, coach), [pathname, search, coach]);

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<BenMessage[]>(() => loadBenChat());
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const [handover, setHandover] = useState<HandoverState>("closed");
  const [form, setForm] = useState({ name: "", email: "", phone: "", question: "" });
  const [formError, setFormError] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const chatRequest = useRef(0);
  const handoverRequest = useRef(0);

  useEffect(() => { saveBenChat(messages); }, [messages]);

  useEffect(() => {
    const openBen = () => setOpen(true);
    window.addEventListener(ASK_BEN_OPEN_EVENT, openBen);
    return () => window.removeEventListener(ASK_BEN_OPEN_EVENT, openBen);
  }, []);

  useEffect(() => {
    if (!open) return;
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [open, messages, thinking, handover]);

  useEffect(() => {
    if (open && handover === "closed" && !thinking) inputRef.current?.focus();
  }, [open, handover, thinking]);

  if (isBenHiddenOn(pathname)) return null;

  async function ask(text: string) {
    const question = text.trim();
    if (!question || thinking) return;
    const request = ++chatRequest.current;
    const next: BenMessage[] = [...messages, { role: "user", content: question }];
    setMessages(next);
    setDraft("");
    setThinking(true);
    const { data, error } = await supabase.functions.invoke("ask-ben", {
      body: { action: "chat", area: context.area, messages: turnsForServer(next) },
    });
    if (request !== chatRequest.current) return;
    setThinking(false);
    if (error || !data?.reply) {
      setMessages([...next, {
        role: "assistant",
        content: "Sorry, I couldn't get an answer just now. You can try again, or pass your question to the club.",
        handover: true,
      }]);
      return;
    }
    setMessages([...next, { role: "assistant", content: data.reply, link: data.link, handover: data.handover, topic: data.topic }]);
  }

  function startHandover() {
    const lastQuestion = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
    setForm((current) => ({
      name: current.name || (user?.user_metadata?.full_name as string) || "",
      email: current.email || user?.email || "",
      phone: current.phone,
      question: current.question || lastQuestion,
    }));
    setFormError("");
    setHandover("form");
  }

  async function sendHandover(event: FormEvent) {
    event.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim();
    const question = form.question.trim();
    if (name.length < 2) return setFormError("Please add your name.");
    if (!EMAIL_PATTERN.test(email)) return setFormError("Please add an email address we can reply to.");
    if (question.length < 5) return setFormError("Please tell us what you need help with.");
    const request = ++handoverRequest.current;
    setFormError("");
    setHandover("sending");
    const topic = [...messages].reverse().find((m) => m.role === "assistant" && m.topic)?.topic ?? (context.area === "cup" ? "cup" : coach && context.area !== "general" && /^(coach_|pitch_)/.test(context.area) ? "coaching" : "other");
    const { data, error } = await supabase.functions.invoke("ask-ben", {
      body: {
        action: "handover",
        name,
        email,
        phone: form.phone.trim() || null,
        question,
        page: `${pathname}${search}`.slice(0, 200),
        topic,
        transcript: turnsForServer(messages),
      },
    });
    if (request !== handoverRequest.current) return;
    if (error || !data?.success) {
      setFormError("That didn't send. Please check your connection and try again.");
      setHandover("form");
      return;
    }
    setHandover("sent");
  }

  function startAgain() {
    chatRequest.current++;
    handoverRequest.current++;
    setThinking(false);
    setDraft("");
    setFormError("");
    setMessages([]);
    setHandover("closed");
    setForm((current) => ({ ...current, question: "" }));
  }

  // On a phone the Hub team chat has its send button in the bottom corner, so Ben sits above it there.
  const overChatBox = pathname.startsWith("/hub") && (new URLSearchParams(search).get("tab") ?? "chat") === "chat";

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Ask Ben for help"
        className={`fixed right-4 z-40 ${overChatBox ? "bottom-24 sm:bottom-4" : "bottom-4"} flex items-center gap-2 rounded-full border border-primary/60 bg-card py-1 pl-1 pr-1 shadow-lg shadow-black/50 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:pr-4`}
      >
        <img src={benLion} alt="" width={48} height={48} className="h-12 w-12 rounded-full" />
        <span className="hidden font-display text-sm uppercase tracking-wider text-foreground sm:inline">Ask Ben</span>
      </button>
    );
  }

  return (
    <section
      role="dialog"
      aria-label="Ask Ben"
      className="fixed inset-x-2 bottom-2 top-20 z-40 flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl shadow-black/60 sm:inset-auto sm:bottom-4 sm:right-4 sm:h-[600px] sm:max-h-[calc(100vh-6rem)] sm:w-[380px]"
    >
      <header className="flex items-center gap-3 border-b border-border px-4 py-3">
        <img src={benLion} alt="Ben the lion" width={40} height={40} className="h-10 w-10 rounded-full" />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-base uppercase tracking-wider text-foreground">Ask Ben</h2>
          <p className="truncate text-xs text-muted-foreground">PAFC website helper</p>
        </div>
        {messages.length > 0 && (
          <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label="Start a new chat" onClick={startAgain}>
            <RotateCcw className="h-4 w-4" />
          </Button>
        )}
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label="Close Ask Ben" onClick={() => setOpen(false)}>
          <X className="h-4 w-4" />
        </Button>
      </header>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite">
        <div className="text-sm leading-relaxed text-foreground">
          <p>Hi, I'm Ben. Ask me about {context.about} and I'll talk you through it.</p>
        </div>

        {messages.length === 0 && (
          <div className="flex flex-col items-start gap-2">
            {context.suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => ask(suggestion)}
                className="rounded-full border border-primary/50 px-3 py-1.5 text-left text-sm text-foreground transition-colors hover:bg-primary/15"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        {messages.map((message, index) =>
          message.role === "user" ? (
            <div key={index} className="flex justify-end">
              <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground">{message.content}</p>
            </div>
          ) : (
            <div key={index} className="space-y-2">
              <div className="ask-ben-answer text-sm leading-relaxed text-foreground">
                <ReactMarkdown
                  components={{
                    a: ({ children }) => <span>{children}</span>,
                    p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                    ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-5">{children}</ol>,
                    ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-5">{children}</ul>,
                  }}
                >
                  {message.content}
                </ReactMarkdown>
              </div>
              <div className="flex flex-wrap gap-2">
                {message.link?.path?.startsWith("/") && (
                  <Button asChild size="sm" variant="outline" className="h-8">
                    <Link to={message.link.path} onClick={() => window.innerWidth < 640 && setOpen(false)}>
                      {message.link.label} <ArrowRight className="ml-1 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                )}
                {message.handover && handover === "closed" && (
                  <Button type="button" size="sm" className="h-8" onClick={startHandover}>
                    <UserRound className="mr-1 h-3.5 w-3.5" /> Pass this to the club
                  </Button>
                )}
              </div>
            </div>
          ),
        )}

        {thinking && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Ben is thinking...
          </p>
        )}

        {(handover === "form" || handover === "sending") && (
          <form onSubmit={sendHandover} className="space-y-3 rounded-lg border border-border bg-background/60 p-3">
            <p className="text-sm text-foreground">Tell us how to reach you and someone from the club will get back to you. They'll see this chat, so you won't need to explain it again.</p>
            <div className="space-y-1">
              <Label htmlFor="ask-ben-name">Your name</Label>
              <Input id="ask-ben-name" value={form.name} maxLength={100} autoComplete="name" onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ask-ben-email">Email</Label>
              <Input id="ask-ben-email" type="email" value={form.email} maxLength={255} autoComplete="email" onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ask-ben-phone">Phone (optional)</Label>
              <Input id="ask-ben-phone" type="tel" value={form.phone} maxLength={30} autoComplete="tel" onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ask-ben-question">What do you need help with?</Label>
              <Textarea id="ask-ben-question" rows={3} value={form.question} maxLength={1500} onChange={(e) => setForm({ ...form, question: e.target.value })} />
            </div>
            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={handover === "sending"}>
                {handover === "sending" ? <><Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> Sending...</> : "Send to the club"}
              </Button>
              <Button type="button" size="sm" variant="ghost" disabled={handover === "sending"} onClick={() => setHandover("closed")}>Cancel</Button>
            </div>
          </form>
        )}

        {handover === "sent" && (
          <div className="flex items-start gap-2 rounded-lg border border-primary/40 bg-primary/10 p-3 text-sm text-foreground">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p>Sent to the club. Someone will get back to you by email{form.phone.trim() ? " or phone" : ""} as soon as they can.</p>
          </div>
        )}
      </div>

      <footer className="border-t border-border p-3">
        <form
          onSubmit={(event) => { event.preventDefault(); ask(draft); }}
          className="flex items-end gap-2"
        >
          <Textarea
            ref={inputRef}
            value={draft}
            rows={1}
            maxLength={1000}
            placeholder="Type your question..."
            aria-label="Your question for Ben"
            className="max-h-28 min-h-[40px] flex-1 resize-none"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(draft); }
            }}
          />
          <Button type="submit" size="icon" className="h-10 w-10 shrink-0" aria-label="Send question" disabled={thinking || !draft.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
        {handover === "closed" && (
          <button type="button" onClick={startHandover} className="mt-2 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">
            Rather speak to a person? Pass it to the club
          </button>
        )}
      </footer>
    </section>
  );
}
