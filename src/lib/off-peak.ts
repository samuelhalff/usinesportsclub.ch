// Plages par défaut de l’application. Seule l’application décide des droits individuels.
export const windows = [
  ["06:30", "12:00"],
  ["14:00", "17:30"],
  ["20:30", "22:30"],
];
// Calendrier de usine-club-app, apps/web/src/lib/access-rules.ts
function isGenevaHoliday(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  const md = `${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  if (["01-01", "08-01", "12-25", "12-31"].includes(md)) return true;
  // Easter Sunday (anonymous Gregorian algorithm), then Good Friday, Easter Monday, Ascension, Whit Monday.
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100,
    dd = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - dd - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    mm = Math.floor((a + 11 * h + 22 * l) / 451);
  const easter = Date.UTC(
    y,
    Math.floor((h + l - 7 * mm + 114) / 31) - 1,
    ((h + l - 7 * mm + 114) % 31) + 1,
  );
  const t = Date.UTC(y, m - 1, d);
  if ([-2, 1, 39, 50].some((offset) => t === easter + offset * 86_400_000))
    return true;
  // Jeûne genevois: the Thursday after the first Sunday of September.
  const firstSunday = 1 + ((7 - new Date(Date.UTC(y, 8, 1)).getUTCDay()) % 7);
  return m === 9 && d === firstSunday + 4;
}

export function withinTypicalHours(day: string, from: string, to: string) {
  const weekday = new Date(day + "T12:00Z").getUTCDay();
  return (
    weekday === 0 ||
    weekday === 6 ||
    isGenevaHoliday(day) ||
    windows.some(([start, end]) => from >= start && to <= end)
  );
}
