export const feedLifetimeMs = 120_000;
// Shared by Next and the read-only schedule service.
export const classTitle = (s) => s.name.replace(/ (30|45|60|90) min$/, "");
export function classEvent(s, origin, course, club) {
  const id = origin + "/#club";
  return {
    "@type": "Event",
    "@id":
      origin + course.path + "#" + encodeURIComponent(s.name + "-" + s.start),
    name: classTitle(s),
    description: course.description,
    image: course.image,
    startDate: s.start,
    endDate: s.end,
    url: origin + course.url,
    location: {
      "@id": id,
      "@type": "HealthClub",
      name: club.name,
      address: club.address,
    },
    organizer: { "@id": id },
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    ...(s.instructor
      ? { performer: { "@type": "Person", name: s.instructor } }
      : {}),
  };
}

// Member app course-browse-rules.ts accepts a Geneva calendar day, not a session id.
export const memberBooking = "https://app.usinesportsclub.ch/compte/reserver";
const localDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Zurich",
});
export function bookingDay(start) {
  return memberBooking + "?jour=" + localDay.format(new Date(start));
}
export const sessionId = (s) => [s.slug, Date.parse(s.start), s.name].join("-");
const bookingDates = ["fr-CH", "en-GB"].map(
  (locale) =>
    new Intl.DateTimeFormat(locale, {
      timeZone: "Europe/Zurich",
      day: "numeric",
      month: "short",
    }),
);
export function bookingLabel(start, en) {
  return (
    (en ? "Member area · " : "Espace membre · ") +
    bookingDates[Number(en)].format(new Date(start))
  );
}
