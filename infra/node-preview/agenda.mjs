// All dates are instants. Group and display them in the club's local time.
const zone = "Europe/Zurich";
const local = (locale, options) =>
  new Intl.DateTimeFormat(locale, { timeZone: zone, ...options });
const utc = (x) =>
  new Date(x)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
function calendar(id, e, title, body) {
  const escape = (s) => s.replace(/[\\,;]/g, (c) => "\\" + c);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//L Usine Geneve//Agenda//FR",
    "BEGIN:VEVENT",
    "UID:" + id + "@usinesportsclub.ch",
    "DTSTAMP:" + utc(e.modified),
    "DTSTART:" + utc(e.debut),
    "DTEND:" + utc(e.fin),
    "SUMMARY:" + escape(title),
    "LOCATION:" + escape(e.lieu),
    "DESCRIPTION:" + escape(body),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return (
    "data:text/calendar;charset=utf-8," +
    encodeURIComponent(
      lines
        .map((line) => {
          let count = 0,
            out = "";
          for (const c of line) {
            const n = Buffer.byteLength(c);
            if (count + n > 75) {
              out += "\r\n ";
              count = 1;
            }
            out += c;
            count += n;
          }
          return out;
        })
        .join("\r\n") + "\r\n",
    )
  );
}
export function renderAgenda(text, changes, lang, now, html) {
  const en = lang === "en",
    locale = en ? "en-GB" : "fr-CH";
  const agenda = en ? "/en/events/" : "/fr/agenda/";
  const title = "titre_" + lang;
  const blocks = Object.entries(changes).filter(([key]) =>
    key.startsWith("bloc/"),
  );
  if (blocks.length)
    text = text.replace(
      /(<div data-club-blocks="([^"]+)">)<\/div>/,
      (_, open, page) => {
        const content = blocks
          .filter(([key]) => key.slice(5, key.lastIndexOf("/")) === page)
          .map(
            ([, v]) =>
              "<article><h2>" +
              html(v[title]) +
              "</h2><p>" +
              html(v[lang]) +
              "</p></article>",
          )
          .join("");
        return open + content + "</div>";
      },
    );
  if (!text.includes("data-agenda=") && !text.includes("data-next-event="))
    return text;
  const events = Object.entries(changes)
    .filter(([k, e]) => k.startsWith("evenement/") && Date.parse(e.fin) > now)
    .sort(([, a], [, b]) => Date.parse(a.debut) - Date.parse(b.debut));
  if (!events.length) return text;
  const date = local(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const clock = local(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const month = local(locale, { month: "long", year: "numeric" });
  const restricted = en ? "Members only" : "Réservé aux membres";
  const [key, first] = events[0];
  if (text.includes("data-next-event="))
    return text.replace(
      '<div data-next-event=""></div>',
      () =>
        '<div data-next-event=""><a href="' +
        agenda +
        "#" +
        key.slice(10) +
        '"><span>' +
        date.format(Date.parse(first.debut)) +
        "</span><strong>" +
        html(first[title]) +
        (first.participation === "membres" ? " · " + restricted : "") +
        "</strong><span>" +
        (en ? "Club events" : "Agenda du club") +
        " →</span></a></div>",
    );
  let last = "",
    output = "";
  const items = [];
  for (const [k, e] of events) {
    const id = k.slice(10),
      start = Date.parse(e.debut),
      end = Date.parse(e.fin);
    const m = month.format(start);
    if (m !== last) {
      output += "<h2>" + m + "</h2>";
      last = m;
    }
    const summary = e[title];
    const description =
      (e.participation === "membres" ? restricted + ". " : "") + e[lang];
    output +=
      '<article id="' +
      id +
      '"><div><time datetime="' +
      e.debut +
      '">' +
      date.format(start) +
      "</time><span>" +
      clock.format(start) +
      " – " +
      (date.format(start) === date.format(end)
        ? ""
        : date.format(end) + " · ") +
      clock.format(end) +
      "</span></div><div><h3>" +
      html(summary) +
      "</h3>" +
      (e.participation === "membres"
        ? "<p><strong>" + restricted + "</strong></p>"
        : "") +
      "<p>" +
      html(e[lang]) +
      "</p><p>" +
      html(e.lieu) +
      '</p><a class="line" download="' +
      id +
      '.ics" href="' +
      calendar(id, e, summary, description) +
      '">' +
      (en ? "Add to calendar" : "Ajouter à mon calendrier") +
      "</a></div></article>";
    items.push({
      "@type": "Event",
      name: summary,
      description,
      startDate: e.debut,
      endDate: e.fin,
      url: "https://www.usinesportsclub.ch" + agenda + "#" + id,
      location: { "@type": "Place", name: e.lieu },
      organizer: { "@id": "https://www.usinesportsclub.ch/#club" },
    });
  }
  return text
    .replace(
      /(<section [^>]*data-agenda="">).*?<\/section>/s,
      (_, open) => open + output + "</section>",
    )
    .replace(
      /(<script type="application\/ld\+json">)([^<]+)(<\/script>)/,
      (_, open, s, end) => {
        const schema = JSON.parse(s);
        schema["@graph"].push(...items);
        return open + JSON.stringify(schema).replaceAll("<", "\\u003c") + end;
      },
    );
}
