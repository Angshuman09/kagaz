import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function WorkspaceState({
  title,
  description,
  actionLabel,
  onAction,
  role = "status",
  children,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  role?: "status" | "alert";
  children?: ReactNode;
}) {
  return (
    <div
      role={role}
      className="flex h-full min-h-[20rem] flex-1 items-center justify-center bg-[var(--bg)] px-6 py-12 text-center"
    >
      <div className="max-w-sm">
        <h1 className="font-serif text-xl font-medium text-[var(--ink)]">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">
          {description}
        </p>
        {actionLabel && onAction && (
          <Button
            type="button"
            variant="outline"
            className="mt-5 min-h-[44px] px-5 text-sm"
            onClick={onAction}
          >
            {actionLabel}
          </Button>
        )}
        {children}
      </div>
    </div>
  );
}
