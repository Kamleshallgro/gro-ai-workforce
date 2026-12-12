import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-gold text-[#0b1712] hover:bg-[#e0bf4f]",
        secondary: "bg-elevated text-foreground border border-border-strong hover:bg-card-hover",
        outline: "border border-border-strong bg-transparent text-foreground hover:bg-elevated",
        ghost: "text-muted hover:bg-elevated hover:text-foreground",
        link: "text-gold underline-offset-4 hover:underline",
        danger: "bg-danger/90 text-white hover:bg-danger",
        success: "bg-emerald text-[#0b1712] hover:bg-[#3dd474]",
      },
      size: {
        default: "h-10 px-4 md:h-9",
        sm: "h-9 px-3 text-xs md:h-8",
        lg: "h-11 px-6",
        icon: "size-10 md:size-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
});
Button.displayName = "Button";
