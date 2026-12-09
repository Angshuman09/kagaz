import { cn } from "@/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("bg-[#ECEAE4] animate-pulse rounded-[10px]", className)}
      {...props}
    />
  )
}

export { Skeleton }
