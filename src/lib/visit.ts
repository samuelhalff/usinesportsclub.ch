// Work on calendar dates in Geneva. UTC arithmetic avoids adding 24 hours over DST.
export function visitWeeks(now: Date, closed: string[], locale: string) {
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Zurich",
  }).format(now);
  const tomorrow = new Date(today + "T12:00:00Z");
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const monday = new Date(today + "T12:00:00Z");
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const fmt = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return [0, 1].map((w) => {
    const first = new Date(monday);
    first.setUTCDate(first.getUTCDate() + 7 * w);
    const numbers: number[] = [];
    const dates: string[] = [];
    let tomorrowIndex = -1;
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(first);
      date.setUTCDate(first.getUTCDate() + i);
      numbers.push(date.getUTCDate());
      dates.push(fmt.format(date));
      const key = date.toISOString().slice(0, 10);
      if (date.getTime() === tomorrow.getTime() && !closed.includes(key))
        tomorrowIndex = i;
      return key > today && !closed.includes(key);
    });
    return { label: fmt.format(first), days, numbers, dates, tomorrowIndex };
  });
}
