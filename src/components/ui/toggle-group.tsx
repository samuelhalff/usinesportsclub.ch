"use client";
// Adapted from shadcn/ui Toggle Group (MIT).
import * as T from "@radix-ui/react-toggle-group";
import type { ReactNode } from "react";
export function ToggleGroup({
  value,
  onValueChange,
  label,
  className,
  children,
}: {
  value: string;
  onValueChange: (v: string) => void;
  label: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <T.Root
      type="single"
      role="radiogroup"
      data-slot="toggle-group"
      value={value}
      onValueChange={(v) => {
        if (v) onValueChange(v);
      }}
      aria-label={label}
      className={className}
    >
      {children}
    </T.Root>
  );
}
export const ToggleGroupItem = T.Item;
