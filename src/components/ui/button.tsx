import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

export const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-semibold transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60";

export const buttonVariants = {
  primary: "bg-teal-700 text-white hover:bg-teal-800 shadow-sm",
  secondary:
    "bg-white text-slate-900 ring-1 ring-slate-300 hover:bg-slate-50",
  danger: "bg-rose-600 text-white hover:bg-rose-700",
  ghost: "text-slate-700 hover:bg-slate-100",
  subtle: "bg-teal-50 text-teal-800 hover:bg-teal-100",
} as const;

export const buttonSizes = {
  sm: "h-9 px-3",
  md: "h-10 px-4",
  lg: "h-11 px-5",
} as const;

export function buttonClass(
  variant: keyof typeof buttonVariants = "primary",
  size: keyof typeof buttonSizes = "md",
  className?: string,
) {
  return cn(buttonBase, buttonVariants[variant], buttonSizes[size], className);
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof buttonVariants;
  size?: keyof typeof buttonSizes;
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass(variant, size, className)}
      {...props}
    />
  );
}
