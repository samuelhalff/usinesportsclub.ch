export function Arrow({
  direction = "forward",
  size = 18,
  className = "",
}: {
  direction?: "forward" | "back" | "external";
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={("linkArrow " + className).trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d={
          direction === "external"
            ? "M5 19 19 5M6 5h13v13"
            : direction === "back"
              ? "M21 12H4m7-7-7 7 7 7"
              : "M3 12h17m-7-7 7 7-7 7"
        }
      />
    </svg>
  );
}
