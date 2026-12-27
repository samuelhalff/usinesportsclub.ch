import closures from "./closures.json" with { type: "json" };
export { closures };
// The app's listClosures returns Geneva calendar dates with an inclusive end.
export const closedDays = closures.flatMap(({ from, to }) => {
  const date = new Date(from + "T12:00:00Z");
  const result: string[] = [];
  if (
    from > to ||
    date.toISOString().slice(0, 10) !== from ||
    new Date(to + "T12:00:00Z").toISOString().slice(0, 10) !== to
  )
    throw Error("Invalid club closure");
  for (let day = from; day <= to; day = date.toISOString().slice(0, 10)) {
    result.push(day);
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return result;
});

export function genevaDate(date = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" }).format(date);
}

type Closure = { from: string; to: string };

/** Calendar-day horizon in Geneva; date arithmetic is independent of DST. */
export function upcomingClosures(today: string, full = false, ranges: Closure[] = closures): Closure[] {
  const end = new Date(today + "T12:00:00Z");
  end.setUTCDate(end.getUTCDate() + 60);
  const horizon = end.toISOString().slice(0, 10);
  return ranges.filter(({ from, to }) => to >= today && (full || from <= horizon));
}
