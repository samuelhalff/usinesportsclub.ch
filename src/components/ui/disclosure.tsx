import type { ReactNode } from "react";
// Keep content in the initial HTML and support fragment links without hydration.
export function Disclosure({
  id,
  className,
  label,
  children,
}: {
  id?: string;
  className?: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <details id={id} className={className} data-slot="disclosure">
      <summary>
        {label}
        <svg
          className="disclosureIcon"
          aria-hidden="true"
          width="34"
          height="34"
          viewBox="0 0 34 34"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <path d="M10.5 17h13" />
          <path className="vertical" d="M17 10.5v13" />
        </svg>
      </summary>
      {children}
    </details>
  );
}
