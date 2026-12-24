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
    url: origin + course.planning + "?day=" + localDay.format(new Date(s.start)) + "#" + sessionAnchor(s),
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
export const sessionAnchor = s => "session-" + sessionId(s).normalize("NFD").replace(/[^a-zA-Z0-9-]+/g, "-");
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

// App contract: course-browse-rules.ts, parseState and momentOf. The date
// view has no slot ID. In the 14:00–16:59 interval no moment filter matches.
const genevaHour = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Zurich",
});
export function bookingSelection({ start, end }) {
  const h = Number(genevaHour.format(new Date(start)));
  const moment = h < 12 ? "matin" : h < 14 ? "midi" : h >= 17 ? "soir" : "";
  const minutes = Math.round((Date.parse(end) - Date.parse(start)) / 60000);
  const link = new URL(bookingDay(start));
  if (moment) link.searchParams.set("moment", moment);
  if (minutes > 0 && minutes <= 600)
    link.searchParams.set("duree", String(minutes));
  return link.href;
}
