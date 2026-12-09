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
      className="flex h-full min-h-[20rem] flex-1 items-center justify-center px-6 py-12 text-center"
    >
      <div className="max-w-sm">
        <h1 className="text-base font-semibold text-slate-800">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
        {actionLabel && onAction && (
          <Button
            type="button"
            variant="outline"
            className="mt-4 h-9 rounded-lg px-4 text-sm"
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
