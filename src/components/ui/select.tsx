"use client";
// Adapted from shadcn/ui Select (new-york-v4, MIT).
import * as S from "@radix-ui/react-select";
import type { ReactNode } from "react";
import { Chevron } from "./navigation-menu";
type Option = {
  value: string;
  label: string;
  disabled?: boolean;
  group?: string;
  selectedLabel?: string;
};
type Props = {
  label: string;
  options: Option[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
  icon?: ReactNode;
};
// Radix reserves the empty value for a placeholder. Prefix all keys so “All”
// remains selectable without a sentinel that can collide with an instructor.
export function Select({
  label,
  options,
  value,
  onValueChange,
  className = "",
  disabled,
  icon,
}: Props) {
  const current = options.find((o) => o.value === value);
  const groups = new Map<string, Option[]>();
  for (const option of options) {
    const key = option.group ?? "";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(option);
  }
  return (
    <S.Root
      disabled={disabled}
      value={"v" + value}
      onValueChange={(v) => onValueChange(v.slice(1))}
    >
      <S.Trigger
        data-slot="select-trigger"
        className={className}
        data-value={value}
        aria-label={
          current
            ? label + " · " + (current.selectedLabel ?? current.label)
            : label
        }
        title={label}
      >
        {icon ?? (
          <>
            <S.Value>
              {current?.selectedLabel ?? current?.label ?? label}
            </S.Value>
            <S.Icon asChild>
              <Chevron />
            </S.Icon>
          </>
        )}
      </S.Trigger>
      <S.Portal>
        <S.Content
          data-slot="select-content"
          data-icon={icon ? true : undefined}
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          align={icon ? "end" : "start"}
          aria-label={label}
        >
          <S.ScrollUpButton>
            <Chevron />
          </S.ScrollUpButton>
          <S.Viewport>
            {Array.from(groups, ([key, items]) => (
              <S.Group key={key}>
                {key && <S.Label data-slot="select-label">{key}</S.Label>}
                {items.map((o) => (
                  <S.Item
                    key={o.value}
                    value={"v" + o.value}
                    data-value={o.value}
                    data-slot="select-item"
                    disabled={o.disabled}
                    textValue={o.label}
                  >
                    <S.ItemText>{o.label}</S.ItemText>
                    <S.ItemIndicator>
                      <svg
                        width="17"
                        height="17"
                        viewBox="0 0 20 20"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="m4 10 4 4 8-9"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </S.ItemIndicator>
                  </S.Item>
                ))}
              </S.Group>
            ))}
          </S.Viewport>
          <S.ScrollDownButton>
            <Chevron />
          </S.ScrollDownButton>
        </S.Content>
      </S.Portal>
    </S.Root>
  );
}
