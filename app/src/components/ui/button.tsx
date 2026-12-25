import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/**
 * Every variant but `ghost` is the app's own button: `ds-botao`, whose one recipe is botao-ceu.css. `ghost` stays bare,
 * because the day picker builds its days and arrows from it.
 */
const TIPO = {
  default: "primario",
  destructive: "perigo",
  outline: "secundario",
  secondary: "secundario",
  link: "fantasma",
  ghost: undefined,
} as const

const buttonVariants = cva("", {
  variants: {
    variant: {
      default: "ds-botao",
      destructive: "ds-botao",
      outline: "ds-botao",
      secondary: "ds-botao",
      link: "ds-botao",
      ghost:
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
    },
    size: { default: "", sm: "", lg: "", icon: "", "icon-sm": "", "icon-lg": "" },
  },
  compoundVariants: [
    { variant: "ghost", size: "default", className: "h-9 px-4 py-2 has-[>svg]:px-3" },
    { variant: "ghost", size: "sm", className: "h-8 gap-1.5 px-3 has-[>svg]:px-2.5" },
    { variant: "ghost", size: "lg", className: "h-10 px-6 has-[>svg]:px-4" },
    { variant: "ghost", size: "icon", className: "size-9" },
    { variant: "ghost", size: "icon-sm", className: "size-8" },
    { variant: "ghost", size: "icon-lg", className: "size-10" },
  ],
  defaultVariants: {
    variant: "default",
    size: "default",
  },
})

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
  const tipo = TIPO[variant ?? "default"]

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-tipo={tipo}
      data-curto={(tipo && size === "sm") || undefined}
      data-icone={(tipo && size?.startsWith("icon")) || undefined}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
