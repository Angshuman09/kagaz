"use client";

import type { LucideIcon } from "lucide-react";

export function ToolbarButton({
  icon: Icon,
  label,
  active = false,
  disabled = false,
  shortcut,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  disabled?: boolean;
  shortcut?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={shortcut ? `${label} (${shortcut})` : label}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-[8px] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30 disabled:pointer-events-none disabled:opacity-35 cursor-pointer ${
        active
          ? "bg-[var(--brand-soft)] text-[var(--ink)]"
          : "text-[var(--ink-muted)] hover:bg-[var(--bg)] hover:text-[var(--ink)]"
      }`}
    >
      <Icon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
    </button>
  );
}

export function ToolbarDivider() {
  return (
    <span
      aria-hidden="true"
      className="mx-1 h-5 w-px shrink-0 bg-[var(--hairline)]"
    />
  );
}
