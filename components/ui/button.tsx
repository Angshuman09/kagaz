import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-sm font-medium transition-all duration-200 ease-out cursor-pointer disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30 aria-invalid:ring-destructive/20 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)] hover:-translate-y-px",
        destructive:
          "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/25",
        outline:
          "border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--bg)] hover:border-[#D5D2CA]",
        secondary:
          "bg-transparent border border-[var(--hairline)] text-[var(--ink)] hover:bg-[var(--brand-soft)]",
        ghost:
          "text-[var(--ink)] hover:bg-[var(--brand-soft)]",
        link: "text-[var(--ink)] underline decoration-[var(--brand)] underline-offset-4 hover:text-[var(--brand)]",
      },
      size: {
        default: "h-10 px-[22px] py-2.5 has-[>svg]:px-4",
        sm: "h-9 rounded-[10px] gap-1.5 px-3.5 has-[>svg]:px-3",
        lg: "h-11 rounded-[10px] px-6 has-[>svg]:px-5",
        icon: "size-10",
        "icon-sm": "size-9",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
