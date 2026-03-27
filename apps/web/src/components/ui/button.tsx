import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-xl text-sm font-bold ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-br from-[#1e3a8a] to-[#3b82f6] text-white shadow-[0_4px_14px_rgba(59,130,246,0.35)] hover:opacity-90",
        destructive:
          "bg-gradient-to-br from-[#7f1d1d] to-[#ef4444] text-white shadow-[0_4px_14px_rgba(220,38,38,0.3)] hover:opacity-90",
        success:
          "bg-gradient-to-br from-[#064e3b] to-[#10b981] text-white shadow-[0_4px_14px_rgba(16,185,129,0.3)] hover:opacity-90",
        warning:
          "bg-gradient-to-br from-[#92400e] to-[#fbbf24] text-white shadow-[0_4px_14px_rgba(217,119,6,0.3)] hover:opacity-90",
        outline:
          "border-[1.5px] border-border bg-white text-foreground hover:bg-slate-50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-12 px-5 py-2",
        sm: "h-9 rounded-xl px-3",
        lg: "h-12 rounded-xl px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
