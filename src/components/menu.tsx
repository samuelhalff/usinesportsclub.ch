"use client";
import { Arrow } from "@/components/ui/arrow";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { t } from "@/lib/locale";
import type { NavSection, NavEntry } from "@/lib/navigation";
import {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuTrigger,
  NavigationMenuContent,
} from "@/components/ui/navigation-menu";
import {
  Accordion,
  AccordionItem,
  AccordionContent,
  AccordionTrigger,
} from "@/components/ui/accordion";

type Props = { sections: NavSection[]; slug: string };
function active(s: NavSection, slug: string) {
  return (
    slug === s.id ||
    slug.startsWith(s.id + "/") ||
    s.links.some((l) => l.id === slug && !l.href.includes("#"))
  );
}
function current(l: NavEntry, slug: string) {
  return l.id === slug && !l.href.includes("#") ? "page" : undefined;
}
export function DesktopMenu({ sections, slug }: Props) {
  const [open, setOpen] = useState("");
  useEffect(() => {
    const mq = matchMedia("(max-width:1080px)");
    const reset = () => setOpen("");
    mq.addEventListener("change", reset);
    return () => mq.removeEventListener("change", reset);
  }, []);
  return (
    <NavigationMenu
      aria-label={t("Navigation principale", "Main navigation")}
      className="desktopMenu"
      value={open}
      onValueChange={setOpen}
      delayDuration={130}
    >
      <NavigationMenuList className="menuList">
        {sections.map((s) => (
          <NavigationMenuItem key={s.id} value={s.id}>
            {s.links.length ? (
              <>
                <NavigationMenuTrigger
                  data-current={active(s, slug) || undefined}
                >
                  {s.label}
                </NavigationMenuTrigger>
                <NavigationMenuContent className="navPanel">
                  <div className="navSurface">
                    <img
                      width={300}
                      height={244}
                      src={"/photos/" + s.photo + "-480.webp"}
                      alt=""
                    />
                    <div>
                      {s.links.map((l) => (
                        <NavigationMenuLink
                          key={l.href}
                          href={l.href}
                          aria-current={current(l, slug)}
                          onClick={() => setOpen("")}
                        >
                          {l.label}
                          <Arrow />
                        </NavigationMenuLink>
                      ))}
                    </div>
                  </div>
                </NavigationMenuContent>
              </>
            ) : (
              <NavigationMenuLink
                className="navSchedule"
                href={s.href}
                aria-current={current(s, slug)}
              >
                {s.label}
              </NavigationMenuLink>
            )}
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  );
}
export function Menu({
  sections,
  slug,
  practical,
  children,
}: Props & { practical: NavEntry[]; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!visible || !ref.current) return;
    const detail = ref.current;
    const header = detail.closest("header")!;
    const summary = detail.querySelector("summary")!;
    // The logo, visit CTA and preferences stay available above the scrolling panel.
    const background: HTMLElement[] = [];
    for (
      let el: HTMLElement = header;
      el.parentElement && el !== document.body;
      el = el.parentElement
    ) {
      for (const sibling of el.parentElement.children) {
        if (
          sibling !== el &&
          sibling instanceof HTMLElement &&
          !sibling.inert &&
          sibling.tagName !== "SCRIPT"
        ) {
          sibling.inert = true;
          background.push(sibling);
        }
      }
    }
    function onKey(e: KeyboardEvent) {
      if (
        !detail.open ||
        e.defaultPrevented ||
        (e.target instanceof Element &&
          e.target.closest('[data-slot="select-content"]')) ||
        document.querySelector('[data-slot="select-content"]')
      )
        return;
      if (e.key === "Escape") {
        e.preventDefault();
        detail.open = false;
        summary.focus();
        return;
      }
      if (e.key !== "Tab") return;
      const controls = Array.from(
        header.querySelectorAll<HTMLElement>("a,summary,select,button"),
      ).filter((el) => el.getClientRects().length && el.tabIndex >= 0);
      const first = controls[0],
        last = controls.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      }
      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      background.forEach((el) => (el.inert = false));
    };
  }, [visible]);
  const [expanded, setExpanded] = useState("");
  useEffect(() => {
    const mq = matchMedia("(min-width:1081px)");
    function reset() {
      if (ref.current) ref.current.open = false;
    }
    mq.addEventListener("change", reset);
    window.addEventListener("pageshow", reset);
    return () => {
      mq.removeEventListener("change", reset);
      window.removeEventListener("pageshow", reset);
    };
  }, []);
  return (
    <details
      ref={ref}
      className="mobileMenu"
      onToggle={(e) => {
        setVisible(e.currentTarget.open);
        if (!e.currentTarget.open) setExpanded("");
        else e.currentTarget.querySelector("nav")?.scrollTo(0, 0);
      }}
    >
      <summary
        aria-label={
          visible
            ? t("Fermer le menu", "Close menu")
            : t("Ouvrir le menu", "Open menu")
        }
      >
        <svg
          aria-hidden="true"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <path className="menuBars" d="M3 6h18M3 12h18M3 18h18" />
          <path className="menuClose" d="M5 5l14 14M19 5L5 19" />
        </svg>
      </summary>
      <nav
        aria-label={t("Navigation mobile", "Mobile navigation")}
        onClick={(e) => {
          if ((e.target as Element).closest("a") && ref.current)
            ref.current.open = false;
        }}
      >
        <Accordion
          type="single"
          collapsible
          value={expanded}
          onValueChange={setExpanded}
        >
          {sections.map((s) =>
            s.links.length ? (
              <AccordionItem value={s.id} key={s.id}>
                <AccordionTrigger data-current={active(s, slug) || undefined}>
                  {s.label}
                </AccordionTrigger>
                <AccordionContent>
                  {s.links.map((l) => (
                    <a
                      key={l.href}
                      href={l.href}
                      aria-current={current(l, slug)}
                    >
                      {l.label}
                    </a>
                  ))}
                </AccordionContent>
              </AccordionItem>
            ) : (
              <a
                className="navSchedule"
                key={s.id}
                href={s.href}
                aria-current={current(s, slug)}
              >
                {s.label}
                <Arrow />
              </a>
            ),
          )}
        </Accordion>
        <div className="mobileUtility">
          {practical.map((l) => (
            <a key={l.href} href={l.href} aria-current={current(l, slug)}>
              {l.label}
            </a>
          ))}
        </div>
        {children}
      </nav>
    </details>
  );
}
