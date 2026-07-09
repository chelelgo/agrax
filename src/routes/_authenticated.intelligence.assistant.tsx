import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Sparkles, User2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/intelligence/assistant")({
  head: () => ({ meta: [{ title: "Agrax AI Assistant" }] }),
  component: AssistantPage,
});

type Msg = { role: "user" | "ai"; text: string };

const seed: Msg[] = [
  { role: "ai", text: "Hi — I'm your Agrax AI Assistant. Ask me about your herds, crops, finances or forecasts." },
];

const canned = [
  "Your Hass Avocado Block A2 is projected to yield 4.8t next month — 12% above last cycle.",
  "Feed inventory on layer mash will run out in 9 days at current consumption. Reorder 500kg to be safe.",
  "Cow #104 is due for its next mastitis check tomorrow. I've added it to the task list.",
];

function AssistantPage() {
  const [messages, setMessages] = useState<Msg[]>(seed);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = () => {
    const t = input.trim();
    if (!t) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text: t }]);
    setTimeout(() => {
      const reply = canned[Math.floor(Math.random() * canned.length)];
      setMessages((m) => [...m, { role: "ai", text: reply }]);
    }, 700);
  };

  return (
    <AppShell>
      <PageHeader title="Agrax AI Assistant" subtitle="Chat with your farm's intelligence layer." />
      <div className="mt-6 flex h-[calc(100vh-16rem)] flex-col overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex-1 space-y-6 overflow-y-auto px-4 py-6 md:px-8">
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === "user" ? "justify-end" : ""}`}>
              {m.role === "ai" && (
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                  <Sparkles className="h-4 w-4" />
                </div>
              )}
              <div
                className={
                  m.role === "user"
                    ? "max-w-[75%] rounded-2xl bg-primary px-4 py-2.5 text-sm text-primary-foreground"
                    : "max-w-[75%] text-sm text-foreground"
                }
              >
                {m.text}
              </div>
              {m.role === "user" && (
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
                  <User2 className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}
          <div ref={endRef} />
        </div>
        <div className="border-t border-border bg-background/50 p-3">
          <div className="flex items-end gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
              }}
              placeholder="Ask about yields, herds, cash flow…"
              className="min-h-[52px] max-h-40 resize-none"
            />
            <Button onClick={send} size="icon" className="h-11 w-11 shrink-0">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
