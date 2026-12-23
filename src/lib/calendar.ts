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
