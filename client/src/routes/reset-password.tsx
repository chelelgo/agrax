import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import agraxLogo from "@/assets/agrax-logo.jpg.asset.json";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({ meta: [{ title: "Reset password · Agrax" }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) return toast.error("Passwords do not match");
    if (password.length < 8) return toast.error("Use at least 8 characters");
    setLoading(true);
    toast.error("Password reset not yet implemented");
    setLoading(false);
  }

  return (
    <div className="grid min-h-screen place-items-center bg-background p-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2">
          <img src={agraxLogo.url} alt="Agrax" className="h-8 w-auto" />
          <span className="text-base font-semibold">Agrax</span>
        </div>
        <h1 className="text-2xl font-semibold">Set a new password</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose a strong password to secure your farm account.
        </p>

        <div className="mt-6 space-y-3 text-sm text-muted-foreground">
          <p>Password reset functionality is not yet available in the new backend.</p>
          <p>Please contact support or try signing in with your existing password.</p>
        </div>

        <div className="mt-6">
          <Link to="/auth" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}