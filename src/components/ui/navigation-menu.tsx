"use client";
// Adapted from shadcn/ui NavigationMenu (new-york-v4, MIT). Site CSS replaces the utility classes.
import * as Menu from "@radix-ui/react-navigation-menu";
import type { ComponentProps } from "react";

export function Chevron() {
  return (
    <svg
      aria-hidden="true"
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <path d="m3 6 5 5 5-5" />
    </svg>
  );
}
export function NavigationMenu(props: ComponentProps<typeof Menu.Root>) {
  return <Menu.Root data-slot="navigation-menu" {...props} />;
}
export const NavigationMenuList = Menu.List;
export const NavigationMenuItem = Menu.Item;
export const NavigationMenuLink = Menu.Link;
export function NavigationMenuTrigger({
  children,
  ...props
}: ComponentProps<typeof Menu.Trigger>) {
  return (
    <Menu.Trigger data-slot="navigation-menu-trigger" {...props}>
      {children}
      <Chevron />
    </Menu.Trigger>
  );
}
export function NavigationMenuContent(
  props: ComponentProps<typeof Menu.Content>,
) {
  return <Menu.Content data-slot="navigation-menu-content" {...props} />;
}
