import { fireEvent, render, screen, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AskBen } from "./AskBen";

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: null, isCoach: false, isAdmin: false }) }));

describe("Ask Ben new chat", () => {
  beforeEach(() => {
    sessionStorage.clear();
    invoke.mockReset();
    Element.prototype.scrollTo = vi.fn();
  });

  it("ignores a pending old answer and lets the new chat ask immediately", async () => {
    let resolveOld: (value: unknown) => void;
    invoke.mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; }));
    invoke.mockResolvedValueOnce({ data: { reply: "Answer for the new chat" }, error: null });
    render(<MemoryRouter><AskBen /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Ask Ben for help" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Your question for Ben" }), { target: { value: "Old question" } });
    fireEvent.click(screen.getByRole("button", { name: "Send question" }));
    expect(screen.getByText("Ben is thinking...")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Start a new chat" }));
    expect(screen.queryByText("Ben is thinking...")).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Your question for Ben" }), { target: { value: "New question" } });
    fireEvent.click(screen.getByRole("button", { name: "Send question" }));
    await screen.findByText("Answer for the new chat");
    await act(async () => { resolveOld({ data: { reply: "Old answer" }, error: null }); });
    expect(screen.queryByText("Old question")).not.toBeInTheDocument();
    expect(screen.queryByText("Old answer")).not.toBeInTheDocument();
    expect(screen.getByText("Answer for the new chat")).toBeInTheDocument();
    await waitFor(() => expect(sessionStorage.getItem("pafc_ask_ben_chat_v1")).not.toContain("Old question"));
  });

  it("does not bring back the sent confirmation after resetting a pending hand-over", async () => {
    let resolveHandover: (value: unknown) => void;
    invoke.mockResolvedValueOnce({ data: { reply: "Please ask the club", handover: true }, error: null });
    invoke.mockImplementationOnce(() => new Promise((resolve) => { resolveHandover = resolve; }));
    render(<MemoryRouter><AskBen /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Ask Ben for help" }));
    fireEvent.click(screen.getByRole("button", { name: "How do I create an account?" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Pass this to the club$/ }));
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Test Parent" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "parent@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send to the club" }));
    expect(screen.getByRole("button", { name: "Sending..." })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Start a new chat" }));
    await act(async () => { resolveHandover({ data: { success: true }, error: null }); });
    expect(screen.queryByText(/Sent to the club\./)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "How do I create an account?" })).toBeInTheDocument();
  });
});