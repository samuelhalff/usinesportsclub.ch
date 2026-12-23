"use client";
// Adapted from shadcn/ui Accordion (new-york-v4, MIT).
import * as A from "@radix-ui/react-accordion";
import type { ComponentProps } from "react";
import { Chevron } from "./navigation-menu";
export const Accordion = A.Root;
export const AccordionItem = A.Item;
export function AccordionTrigger({
  children,
  ...props
}: ComponentProps<typeof A.Trigger>) {
  return (
    <A.Header asChild>
      <div>
        <A.Trigger data-slot="accordion-trigger" {...props}>
          {children}
          <Chevron />
        </A.Trigger>
      </div>
    </A.Header>
  );
}
export function AccordionContent({
  children,
  ...props
}: ComponentProps<typeof A.Content>) {
  return (
    <A.Content data-slot="accordion-content" {...props}>
      <div>{children}</div>
    </A.Content>
  );
}
