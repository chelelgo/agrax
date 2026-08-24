import { useState } from "react";
import { Mic, Sparkles, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

function classify(text: string): { module: string; entity?: string } {
  const t = text.toLowerCase();
  if (/(cow|bull|goat|sheep|cattle|mastitis|vaccin|ai |insemin|quarantin)/.test(t))
    return { module: "Livestock", entity: t.match(/(cow|goat|sheep|bull)\s*\d+/i)?.[0] };
  if (/(egg|broiler|layer|chick|poultry|hen)/.test(t)) return { module: "Poultry" };
  if (/(hive|bee|honey|queen|apiary|wax)/.test(t)) return { module: "Apiculture" };
  if (/(maize|beans|wheat|tomato|kale|harvest|plot|field|seed)/.test(t)) return { module: "Crops" };
  return { module: "General Log" };
}

export function VoiceLogger() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);

  const handleSubmit = () => {
    if (!text.trim()) return;
    const { module, entity } = classify(text);
    toast.success(`Logged to ${module}`, {
      description: entity ? `Linked to ${entity.toUpperCase()} · "${text.slice(0, 60)}${text.length > 60 ? "…" : ""}"` : text.slice(0, 80),
    });
    setText("");
    setOpen(false);
  };

  const fakeListen = () => {
    setListening(true);
    setTimeout(() => {
      setText("Cow 104 treated for Mastitis, second dose tomorrow morning.");
      setListening(false);
    }, 1400);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          aria-label="Quick log"
          className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/25 ring-4 ring-primary/10 transition hover:scale-105 active:scale-95 md:bottom-7 md:right-7"
        >
          <Sparkles className="h-6 w-6" />
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" /> AI Field Logger
          </DialogTitle>
          <DialogDescription>
            Speak or type a note. We'll route it to the right module automatically.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='e.g. "Hive 7 — queen sighted, added one super, no pests"'
          rows={4}
        />
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={fakeListen}
            disabled={listening}
            className="gap-2"
          >
            <Mic className={`h-4 w-4 ${listening ? "animate-pulse text-destructive" : ""}`} />
            {listening ? "Listening…" : "Voice"}
          </Button>
          <Button onClick={handleSubmit} className="gap-2">
            <Send className="h-4 w-4" /> Log entry
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
