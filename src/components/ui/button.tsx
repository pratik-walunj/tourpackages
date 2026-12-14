import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

// Navy text on orange: white on #F97316 is only 2.8:1 and fails WCAG AA.
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-control font-bold whitespace-nowrap transition-colors disabled:opacity-60 disabled:pointer-events-none [&_svg]:size-[1.1em] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-orange text-navy hover:bg-[#fb8a3c]",
        navy: "bg-navy text-white hover:bg-navy-soft",
        teal: "bg-teal text-white hover:bg-teal-dark",
        outline: "border border-navy/30 bg-white text-navy hover:border-navy hover:bg-canvas",
        light: "border border-white/60 text-white hover:bg-white/15",
        ghost: "text-navy hover:bg-navy/5",
        danger: "border border-[#b42318] text-[#b42318] bg-white hover:bg-[#fef3f2]",
      },
      size: { sm: "min-h-10 px-3.5 text-sm", md: "min-h-11 px-5 text-[0.9375rem]", lg: "min-h-13 px-6 text-base", icon: "size-11" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type Props = React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean };
export function Button({ className, variant, size, asChild, type, ...props }: Props) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp type={asChild ? undefined : (type ?? "button")} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
