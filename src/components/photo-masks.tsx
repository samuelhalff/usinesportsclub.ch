// Coordonnées normalisées pour conserver la courbe aux différents formats.
const contours = {
  ribbon:
    "M.115 0 H.95 Q1 0 .996 .05 L.934 .95 Q.93 1 .88 1 H.05 Q0 1 .004 .95 L.066 .05 Q.07 0 .115 0Z",
  wideRibbon:
    "M.077 0 H.967 Q1 0 .997 .05 L.956 .95 Q.953 1 .92 1 H.033 Q0 1 .003 .95 L.044 .05 Q.047 0 .077 0Z",
  slope:
    "M0 .11 Q0 .058 .04 .056 L.96 .002 Q1 0 1 .05 V.89 Q1 .942 .96 .944 L.04 .998 Q0 1 0 .95Z",
  leftCut:
    "M.12 0 H.96 Q1 0 1 .044 V.956 Q1 1 .96 1 H.04 Q0 1 .004 .956 L.076 .044 Q.08 0 .12 0Z",
  rightCut:
    "M.04 0 H.96 Q1 0 .996 .044 L.924 .956 Q.92 1 .88 1 H.04 Q0 1 0 .956 V.044 Q0 0 .04 0Z",
};
export function PhotoMasks() {
  return (
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      style={{ position: "absolute", pointerEvents: "none" }}
    >
      <defs>
        {Object.entries(contours).map(([id, d]) => (
          <clipPath key={id} id={id} clipPathUnits="objectBoundingBox">
            <path d={d} />
          </clipPath>
        ))}
      </defs>
    </svg>
  );
}
