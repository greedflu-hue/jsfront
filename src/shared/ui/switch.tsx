"use client"

import { Switch as SwitchPrimitive } from "@base-ui/react/switch"

import { cn } from "@/shared/lib/utils"

function Switch({ className, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        // --input (the shadcn-standard unchecked fill) sits at the same
        // near-white lightness as this theme's card/background, so
        // data-[unchecked]:bg-input alone rendered as an invisible track —
        // just the thumb floating with nothing behind it. A visible
        // border plus a darker muted-foreground tint fixes that.
        "peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-border shadow-xs transition-colors outline-none data-[checked]:border-primary data-[checked]:bg-primary data-[unchecked]:bg-muted-foreground/25 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-4 rounded-full bg-background shadow-sm ring-0 transition-transform data-[checked]:translate-x-4 data-[unchecked]:translate-x-0.5"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
