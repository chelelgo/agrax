import { createFileRoute, useNavigate, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import agraxLogo from "@/assets/agrax-logo.jpg.asset.json";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({ meta: [{ title: "Sign in · Agrax" }] }),
  component: AuthPage,
});

const MODULE_OPTIONS = [
  { id: "livestock", label: "Livestock" },
  { id: "crops", label: "Crops & Acres" },
  { id: "orchard", label: "Orchard & Nursery" },
  { id: "poultry", label: "Poultry Lifecycle" },
  { id: "apiary", label: "Apiary Ecosystem" },
  { id: "feed", label: "Feed Inventory" },
  { id: "assets", label: "Farm Assets" },
  { id: "harvests", label: "Harvests" },
  { id: "business", label: "Business (Sales, Finance, P&L)" },
  { id: "team", label: "Team (Workers, Attendance, Payroll)" },
  { id: "intelligence", label: "Intelligence (AI + Scan)" },
  { id: "marketplace", label: "Agrax Marketplace" },
];

function AuthPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const [tab, setTab] = useState<"signin" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [farmName, setFarmName] = useState("");
  const [teamSize, setTeamSize] = useState("1");
  const [selectedModules, setSelectedModules] = useState<string[]>(["livestock", "crops"]);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: "/dashboard" });
      else setChecking(false);
    });
  }, [navigate]);

  function toggleModule(id: string) {
    setSelectedModules((s) => s.includes(id) ? s.filter((m) => m !== id) : [...s, id]);
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Welcome back to Agrax");
    router.invalidate();
    navigate({ to: "/dashboard" });
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    if (!farmName.trim()) return toast.error("Please enter your farm name");
    if (selectedModules.length === 0) return toast.error("Pick at least one module to enable");
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: fullName,
          farm_name: farmName,
          team_size: teamSize,
          modules: selectedModules,
        },
      },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Farm created — check your inbox to confirm your email.");
    setTab("signin");
  }

  async function handleGoogle() {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setLoading(false);
      toast.error(result.error.message || "Google sign-in failed");
      return;
    }
    if (result.redirected) return; // browser will redirect
    router.invalidate();
    navigate({ to: "/dashboard" });
  }

  async function handleForgot() {
    if (!email) return toast.error("Enter your email above first");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) return toast.error(error.message);
    toast.success("Password reset link sent to your inbox");
  }

  if (checking) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="grid min-h-screen bg-background md:grid-cols-2">
      {/* Left panel — brand */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[color:var(--navy,#0B2D4E)] p-10 text-white md:flex">
        <div className="flex items-center gap-3">
          <img src={agraxLogo.url} alt="Agrax" className="h-10 w-auto rounded bg-white/5 p-1" />
          <div className="text-sm font-semibold tracking-wide">AGRAX</div>
        </div>
        <div className="max-w-md">
          <h1 className="text-4xl font-semibold leading-tight">Farm smarter with your data.</h1>
          <p className="mt-4 text-white/70 text-sm leading-relaxed">
            Livestock, crops, harvests, sales and Agri-Finance — one platform for every acre and every animal.
          </p>
        </div>
        <div className="text-[11px] uppercase tracking-widest text-white/40">
          © {new Date().getFullYear()} Agrax · Multi-tenant Agritech ERP
        </div>
        <div className="pointer-events-none absolute -right-32 -bottom-32 h-96 w-96 rounded-full bg-[color:var(--forest,#2E9B3F)]/25 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 top-1/2 h-72 w-72 rounded-full bg-[color:var(--gold,#C8861A)]/15 blur-3xl" />
      </div>

      {/* Right panel — auth form */}
      <div className="flex items-center justify-center p-6 md:p-10">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex items-center gap-2 md:hidden">
            <img src={agraxLogo.url} alt="Agrax" className="h-8 w-auto" />
            <span className="text-base font-semibold">Agrax</span>
          </div>

          <h2 className="text-2xl font-semibold">Welcome to Agrax</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in to continue to your farm dashboard.
          </p>

          <Button
            variant="outline"
            className="mt-6 w-full gap-2"
            disabled={loading}
            onClick={handleGoogle}
          >
            <GoogleIcon />
            Continue with Google
          </Button>

          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-widest text-muted-foreground/60">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>

          <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signup">Register your farm</TabsTrigger>
              <TabsTrigger value="signin">Sign in</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form className="mt-4 space-y-3" onSubmit={handleSignIn}>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@farm.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <button
                      type="button"
                      onClick={handleForgot}
                      className="text-[11px] text-primary hover:underline"
                    >
                      Forgot?
                    </button>
                  </div>
                  <Input
                    id="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign in"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form className="mt-4 space-y-4" onSubmit={handleSignUp}>
                <div className="rounded-md border border-border/60 bg-muted/30 p-3 text-[11px] text-muted-foreground">
                  30 days free · $3/month after · Cancel anytime
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="farm">Farm name</Label>
                  <Input
                    id="farm"
                    type="text"
                    required
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    placeholder="e.g. Sunrise Dairy Farm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="team">Number of users on your farm</Label>
                  <select
                    id="team"
                    value={teamSize}
                    onChange={(e) => setTeamSize(e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="1">Just me</option>
                    <option value="2-5">2 – 5 people</option>
                    <option value="6-10">6 – 10 people</option>
                    <option value="11-25">11 – 25 people</option>
                    <option value="25+">More than 25</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label>Modules you want to use</Label>
                  <p className="text-[11px] text-muted-foreground">Pick everything that applies. You can enable more later.</p>
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {MODULE_OPTIONS.map((m) => {
                      const on = selectedModules.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => toggleModule(m.id)}
                          className={`rounded-md border px-2.5 py-1.5 text-left text-[12px] transition ${
                            on
                              ? "border-primary bg-primary/10 text-primary font-medium"
                              : "border-input bg-background text-foreground hover:bg-muted"
                          }`}
                        >
                          {on ? "✓ " : ""}{m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="name">Your full name</Label>
                  <Input
                    id="name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jane Farmer"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email2">Email</Label>
                  <Input
                    id="email2"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@farm.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password2">Create a password</Label>
                  <Input
                    id="password2"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                  />
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create my farm"}
                </Button>
                <p className="text-[11px] text-muted-foreground">
                  We'll set up your farm workspace and enable the modules you picked.
                </p>
              </form>
            </TabsContent>
          </Tabs>

          <p className="mt-6 text-[11px] text-muted-foreground">
            By continuing you agree to Agrax's Terms & Privacy Policy.
          </p>
          <p className="mt-4 text-[11px] text-muted-foreground">
            <Link to="/" className="hover:underline">← Back to home</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.4-1.6 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 6.5 2.2 2.2 6.6 2.2 12s4.3 9.8 9.8 9.8c5.6 0 9.4-3.9 9.4-9.5 0-.6-.1-1.1-.2-1.7H12z"/>
    </svg>
  );
}
