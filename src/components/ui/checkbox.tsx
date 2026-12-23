"use client";
// Adapted from shadcn/ui Checkbox (MIT).
import * as C from "@radix-ui/react-checkbox";
export function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <C.Root
      data-slot="checkbox"
      aria-label={label}
      checked={checked}
      onCheckedChange={(value) => onChange(value === true)}
    >
      <C.Indicator>
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 20 20">
          <path
            d="m4 10 4 4 8-9"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </C.Indicator>
    </C.Root>
  );
}
