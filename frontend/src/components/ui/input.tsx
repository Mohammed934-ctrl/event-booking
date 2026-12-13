import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn("h-12 w-full rounded-xl border border-forest/15 bg-white px-4 text-sm text-ink outline-none placeholder:text-ink/40 focus:border-terracotta focus:ring-2 focus:ring-terracotta/15", className)} {...props} />
));
Input.displayName = "Input";
