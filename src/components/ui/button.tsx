// Adapted from shadcn/ui Button (MIT), using the club's CTA and text variants.
import { Slot } from "@radix-ui/react-slot";
import type { ComponentProps } from "react";
export function Button({
  asChild = false,
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & {
  asChild?: boolean;
  variant?: "primary" | "text" | "plain";
}) {
  const Tag = asChild ? Slot : "button";
  const style = { primary: "cta", text: "line", plain: "" }[variant];
  return (
    <Tag
      data-slot="button"
      data-variant={variant}
      className={[style, className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}
