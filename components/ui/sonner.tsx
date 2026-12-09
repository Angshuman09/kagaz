"use client"

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "light" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-[var(--brand)]" strokeWidth={1.5} />,
        info: <InfoIcon className="size-4 text-[var(--ink-muted)]" strokeWidth={1.5} />,
        warning: <TriangleAlertIcon className="size-4 text-[var(--ink-muted)]" strokeWidth={1.5} />,
        error: <OctagonXIcon className="size-4 text-destructive" strokeWidth={1.5} />,
        loading: <Loader2Icon className="size-4 animate-spin text-[var(--brand)]" strokeWidth={1.5} />,
      }}
      style={
        {
          "--normal-bg": "var(--surface)",
          "--normal-text": "var(--ink)",
          "--normal-border": "var(--hairline)",
          "--border-radius": "12px",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
