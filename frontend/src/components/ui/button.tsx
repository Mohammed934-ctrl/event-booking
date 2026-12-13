import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

const styles = cva("inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50", {
  variants: {
    variant: {
      primary: "bg-forest text-cream hover:bg-forest/90",
      accent: "bg-terracotta text-white hover:bg-terracotta/90",
      outline: "border border-forest/20 bg-transparent text-forest hover:bg-forest/5",
      ghost: "text-forest hover:bg-forest/5",
    },
    size: { md: "", sm: "min-h-9 px-4 py-2 text-xs", icon: "size-10 p-0" },
  },
  defaultVariants: { variant: "primary", size: "md" },
});

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof styles> {}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, ...props }, ref) => (
  <button ref={ref} className={cn(styles({ variant, size }), className)} {...props} />
));
Button.displayName = "Button";
