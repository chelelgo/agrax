import type { ReactNode } from "react";
import { AlertTriangle, Inbox, Loader2 } from "lucide-react";

/**
 * Renders the loading / error / empty states around live API data so every
 * page treats them the same way. Pass `isEmpty` when an empty result should
 * show guidance rather than a bare chart with no bars.
 */
export function AsyncState({
  isLoading,
  error,
  isEmpty,
  emptyMessage = "No data recorded yet.",
  emptyHint,
  children,
  className = "",
}: {
  isLoading?: boolean;
  error?: unknown;
  isEmpty?: boolean;
  emptyMessage?: string;
  emptyHint?: string;
  children: ReactNode;
  className?: string;
}) {
  if (isLoading) {
    return (
      <div
        className={`flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground ${className}`}
      >
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading…
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm ${className}`}
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
        <div>
          <div className="font-medium text-destructive">Couldn’t load this data</div>
          <div className="text-xs text-muted-foreground">
            {error instanceof Error ? error.message : "Please try again."}
          </div>
        </div>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1.5 py-10 text-center ${className}`}
      >
        <Inbox className="h-5 w-5 text-muted-foreground/60" />
        <div className="text-sm text-muted-foreground">{emptyMessage}</div>
        {emptyHint && <div className="text-xs text-muted-foreground/70">{emptyHint}</div>}
      </div>
    );
  }

  return <>{children}</>;
}
