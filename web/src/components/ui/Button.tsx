import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const button = cva(
  "inline-flex items-center justify-center gap-1.5 rounded-sm text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60",
  {
    variants: {
      variant: {
        primary: "border border-transparent bg-accent font-semibold text-white enabled:hover:bg-accent-hover",
        secondary: "border border-control bg-surface text-ink enabled:hover:border-accent enabled:hover:bg-rsm-blue-soft",
        ghost: "text-ink-soft enabled:hover:bg-rsm-blue-soft enabled:hover:text-ink",
      },
      size: { sm: "min-h-8 px-2.5 py-1 text-[13px]", md: "min-h-9 px-3 py-1.5" },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof button>;

export function Button({ className, variant, size, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={cn(button({ variant, size }), className)} {...props} />;
}
