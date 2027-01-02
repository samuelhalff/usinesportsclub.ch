import { Arrow } from "@/components/ui/arrow";
import { Disclosure } from "@/components/ui/disclosure";
import { Editorial } from "./editorial";
import { Film } from "./film";
import { t } from "@/lib/locale";
import { MembershipPlans } from "./membership-plans";
import { Planning, Trial } from "./planning";
import { club, path, tel } from "@/lib/club";
import { courses, type Page, get } from "@/lib/pages";
import {
  AppLinks,
  ArtPhoto,
  CTA,
  Nav,
  Photo,
  ActionRow,
  TrialInvite,
  Cards,
  Foot,
  Spa,
  Hours,
  Exceptions,
} from "./sections";
import { Filters, TeamFilter } from "./filters";
import { qualifications, tipId, faq, coaches, tips } from "@/lib/guide";
import { Request } from "./request";
const actionLabels: Record<string, string> = {
  "coaching/individuel": t("Fixer une séance", "Arrange a session"),
  "coaching/bilan": t("Demander un bilan InBody", "Ask about InBody"),
  "coaching/running": t("Parler de ma course", "Discuss my race"),
  "coaching/petit-groupe": t("Demander les créneaux", "Ask about times"),
  "bien-etre": t("Demander une entrée spa", "Request a spa pass"),
  "bien-etre/spa": t("Demander une entrée spa", "Request a spa pass"),
  "bien-etre/kobido": t("Demander un soin", "Request a treatment"),
  "bien-etre/cupping": t("Demander un soin", "Request a treatment"),
  entreprises: t("Demander un devis", "Request a quote"),
  location: t("Vérifier les dates", "Check availability"),
  equipe: t("Demander un coach", "Ask about coaches"),
  faq: t("Poser ma question", "Ask a question"),
};
const faqLabels: Record<string, string> = {
  visite: t("Préparer ma visite", "Plan my visit"),
  "cours/reformer": t(
    "Choisir une séance de Reformer",
    "Choose a Reformer session",
  ),
  abonnements: t("Les formules et options", "Memberships and options"),
  planning: t("Consulter le planning", "View timetable"),
  equipe: t("Trouver un coach", "Find a coach"),
  contact: t("Accès et horaires", "Directions and opening hours"),
};
function Extra({ slug }: { slug: string }) {
  switch (slug) {
    case "coaching":
    case "bien-etre": {
      const blocks = slug === "coaching" ? [
        {
          title: t("Réserver une séance individuelle", "Book personal training"),
          body: t(
            "La première séance comprend un entretien et un bilan InBody. Les séances suivantes peuvent se prendre à l’unité ou en pack. Indiquez votre objectif, vos horaires et la langue souhaitée à la réception.",
            "The first session includes a consultation and an InBody assessment. Further sessions are available individually or in packs. Tell reception your goal, availability and preferred language.",
          ),
          href: path("coaching/individuel"),
          link: t("Voir le déroulement", "See how it works"),
        },
        {
          title: t("Choisir son coach", "Choose your coach"),
          body: t(
            "Préparation d’une course, reprise du sport, renforcement ou Pilates : consultez les spécialités, formations et langues des coachs. Pour une séance en petit groupe, précisez aussi le nombre de participants.",
            "Race preparation, returning to exercise, strength training or Pilates: explore each coach’s specialties, qualifications and languages. For small-group training, also specify the number of participants.",
          ),
          href: path("equipe"),
          link: t("L’équipe et ses spécialités", "Meet the coaching team"),
        },
        {
          title: t("Tarif et abonnement", "Prices and membership"),
          body: t(
            "Le coaching individuel et le Reformer sont en supplément des abonnements Full Peak et Off Peak. La réception peut vous préciser le prix selon le format, le nombre de séances et les créneaux.",
            "Personal training and Reformer Pilates cost extra with Full Peak and Off Peak memberships. Reception can confirm the price for your format, number of sessions and availability.",
          ),
          href: path("contact") + "?sujet=coaching#message",
          link: t("Demander les tarifs", "Ask about prices"),
        },
      ] : [
        {
          title: t("Le sauna et le hammam", "The sauna and steam room"),
          body: t(
            "En semaine, le sauna et le hammam n’ont pas les mêmes horaires que la salle. Vérifiez-les avant de venir, ainsi que les conditions d’une entrée sans abonnement.",
            "On weekdays the sauna and steam room keep different hours from the gym. Check them before you come, along with how to visit without a membership.",
          ),
          href: path("bien-etre/spa"),
          link: t("Sauna et hammam en détail", "Sauna and steam room details"),
        },
        {
          title: t("Spa inclus pour les membres", "Spa access for members"),
          body: t(
            "Full Peak et Off Peak comprennent le sauna, le hammam et les linges, dans les plages d’accès de votre formule. Les soins se règlent séparément.",
            "Full Peak and Off Peak include sauna, steam room and towels within your membership’s access hours. Treatments are charged separately.",
          ),
          href: path("abonnements"),
          link: t("Comparer les formules", "Compare memberships"),
        },
        {
          title: t("Réserver un soin", "Arrange a treatment"),
          body: t(
            "Le club propose notamment le Kobido et le cupping. Pour chacun, consultez la présentation du soin ci-dessous et demandez à la réception le tarif et les disponibilités. Vérifiez aussi les horaires des jours fériés.",
            "Treatments include Kobido and cupping. See the treatment details below and ask reception for prices and availability. Check public-holiday opening hours before visiting.",
          ),
          href: "#soins",
          link: t("Choisir un soin", "Choose a treatment"),
        },
      ];
      return (
        <section className="tips" aria-label={slug === "coaching" ? t("Préparer une séance", "Plan a session") : t("Préparer votre visite au spa", "Plan your spa visit")}>
          {blocks.map(({ title, body, href, link }) => (
            <div key={title}>
              <h2>{title}</h2>
              <p>{body}</p>
              <a href={href} className="line">{link}</a>
            </div>
          ))}
        </section>
      );
    }
    case "bien-etre/spa":
      return (
        <section className="tips" aria-label={t("Préparer votre venue au sauna et au hammam", "Plan your sauna and steam room visit")}>
          {[
            {
              title: t("Chaleur sèche ou vapeur", "Dry heat or steam"),
              body: t(
                "Dans le sauna, on s’installe sur un banc en bois et la chaleur est plus intense sur le banc du haut. Au hammam, la vapeur se dépose sur la peau.",
                "In the sauna you sit on a wooden bench, and the heat is stronger on the upper one. In the steam room, also called a hammam, moisture settles on your skin.",
              ),
              href: path("journal/sauna-hammam"),
              link: get("journal/sauna-hammam").name,
            },
            {
              title: t("Venir sans abonnement", "Visiting without a membership"),
              body: t(
                "Pour une entrée ponctuelle, contactez la réception avant de venir et demandez-lui le tarif.",
                "For a single visit, contact reception before you come and ask about the price.",
              ),
              href: path("contact") + "?sujet=" + encodeURIComponent(slug) + "#message",
              link: t("Demander le tarif d’une entrée", "Ask about the price of a visit"),
            },
            {
              title: t("Avec un abonnement", "With a membership"),
              body: t(
                "Les formules Full Peak et Off Peak comprennent le sauna, le hammam et les linges, pendant les heures d’accès de votre abonnement. Les soins se règlent séparément.",
                "Full Peak and Off Peak memberships include the sauna, the steam room and towels during your access hours. Treatments are charged separately.",
              ),
              href: path("abonnements"),
              link: t("Comparer les formules", "Compare memberships"),
            },
            {
              title: t("Douche et serviette", "Shower and towel"),
              body: t(
                "La douche est obligatoire avant d’entrer dans le sauna ou le hammam, de même que le port d’une serviette. Les gommages, l’application d’huiles, le rasage et l’épilation y sont interdits. Vous trouverez des draps de bain à l’entrée du club.",
                "You must shower before using the sauna or the steam room, and wearing a towel is required. Scrubs, applying oils, shaving and hair removal are not allowed. Bath towels are available at the club entrance.",
              ),
              href: path("conditions-generales"),
              link: get("conditions-generales").name,
            },
            {
              title: t("Adresse et accès", "Address and directions"),
              body:
                club.street.replace("3–5", "3\u2060–\u20605") + ", " + club.city + ". " +
                t(
                  "Prenez le tram 15 jusqu’à Cirque ou le bus 3 jusqu’à Bovy-Lysberg. L’arrêt Théâtre est aussi tout proche.",
                  "Take tram 15 to Cirque or bus 3 to Bovy-Lysberg. The Théâtre stop is also nearby.",
                ),
              href: path("contact"),
              link: t("Accès et horaires", "Directions and opening hours"),
            },
          ].map(({ title, body, href, link }) => (
            <div key={title}>
              <h2>{title}</h2>
              <p>{body}</p>
              <a href={href} className="line">{link}</a>
            </div>
          ))}
        </section>
      );
    case "entreprises":
    case "location":
      return (
        <section className="tips">
          {(slug === "entreprises"
            ? [
                [
                  t("Au club", "At the club"),
                  t(
                    "Commencez par une activité encadrée. Les coachs adaptent les exercices au niveau du groupe. Gardez du temps pour la douche ou un passage au sauna.",
                    "Start with a coached session tailored to your group’s fitness level. Allow time for a shower or a visit to the sauna.",
                  ),
                ],
                [
                  t("Après le sport", "After training"),
                  t(
                    "Pour le repas, nous pouvons prévoir un traiteur dans notre salle de 90 m². Vous pouvez aussi déjeuner dans le quartier.",
                    "Bring the team together in our 90 m² room, arrange catering or head out for a meal nearby.",
                  ),
                ],
                [
                  t("Dans vos locaux", "At your workplace"),
                  t(
                    "Pour un groupe de plus de vingt personnes, décrivez la salle dont vous disposez et le matériel sur place. Nos coachs se déplacent pour des groupes de 50 personnes au maximum.",
                    "For groups of more than 20, tell us about your space and equipment. Our team can run sessions for up to 50 people at your workplace.",
                  ),
                ],
              ]
            : [
                [
                  t("Sur place", "Facilities"),
                  t(
                    "Fauteuils et penderies sont disponibles. La salle est équipée du Wi-Fi, du chauffage et de la climatisation.",
                    "The room has armchairs, hanging space, Wi-Fi, heating and air conditioning.",
                  ),
                ],
                [
                  t("Pour un atelier", "Workshops"),
                  t(
                    "Le parquet et les miroirs se prêtent à la danse. Une barre de pole dance, un sac de frappe et du matériel sportif sont proposés en option.",
                    "The wooden floor and mirrors are ideal for dance workshops. A dance pole, punching bag and sports equipment are available on request.",
                  ),
                ],
                [
                  t("Pour une réception", "Receptions"),
                  t(
                    "Nous pouvons adapter l’éclairage en cours de soirée. Si vous avez besoin d’une sono ou d’un traiteur, dites-le-nous au moment du devis.",
                    "We can adjust the lighting throughout your event. Let us know if you’d like a sound system or catering included in your quote.",
                  ),
                ],
              ]
          ).map(([label, body]) => (
            <div key={label}>
              <h2>{label}</h2>
              <p>{body}</p>
            </div>
          ))}
        </section>
      );
    case "faq":
      return (
        <>
          {faq.map(([q, a, link],i) => (
            <Disclosure key={q} label={q}>
              <p data-edit={"faq/"+i} suppressHydrationWarning>{a}</p>
              {link === "member" ? (
                <a className="line" href={club.book}>
                  {t("Espace membre", "Member area")}
                </a>
              ) : (
                link && (
                  <a
                    href={
                      path(link) + (link === "cours/reformer" ? "#demande" : "")
                    }
                    className="line"
                  >
                    {faqLabels[link] ?? get(link).name}
                  </a>
                )
              )}
            </Disclosure>
          ))}
        </>
      );
    case "visite":
    case "contact":
      return (
        <>
          <section className="practical">
            <div>
              <small>{t("Adresse", "Address")}</small>
              <h2>{t("Venir au club", "Find the club")}</h2>
              <p>
                {club.street.replace("3–5", "3\u2060–\u20605")}, {club.city}
                <br />
                {t(
                  "Tram 15 jusqu’à Cirque ou bus 3 jusqu’à Bovy-Lysberg. L’arrêt Théâtre est également tout proche.",
                  "Take tram 15 to Cirque or bus 3 to Bovy-Lysberg. The Théâtre stop is also nearby.",
                )}
              </p>
              <a
                className="line"
                href={
                  "https://www.google.com/maps/search/?api=1&query=" +
                  encodeURIComponent(club.street + ", " + club.city)
                }
              >
                {t("Itinéraire", "Get directions")}
              </a>
            </div>
            <div>
              <small>{t("Horaires habituels", "Opening hours")}</small>
              <Hours />
              <Exceptions full={slug === "contact"} />
              <a href={tel}>
                {slug !== "contact" && t("Jours fériés · ", "Public holidays · ")}{club.phone}
              </a>
            </div>
          </section>
          {slug === "contact" && <Trial />}
        </>
      );
    case "equipe":
      return (
        <TeamFilter people={coaches}>
          {coaches.map(([pic, name, role, langs, link]) => (
            <article key={pic} id={pic}>
              <Photo id={"coach-" + pic} alt={name} />
              <div className="bio">
                <h2>{name}</h2>
                <p data-edit={"coach/"+pic} suppressHydrationWarning>{role}</p>
                {qualifications[pic] && <p data-edit={"formation/"+pic} suppressHydrationWarning>{qualifications[pic]}</p>}
                <p>{langs}</p>
                <a href={path(link)} className="line">
                  {get(link).name}
                </a>
              </div>
            </article>
          ))}
        </TeamFilter>
      );
  }
}
export function Interior({ p }: { p: Page }) {
  const { slug, name } = p;
  if (
    [
      "journal",
      "partenaires",
      "mentions-legales",
      "conditions-generales",
    ].includes(slug.split("/")[0])
  )
    return (
      <>
        <Nav slug={slug} />
        <main id="decouvrir" data-page={slug}>
          <Editorial p={p} />
        </main>
        <Foot p={p} />
      </>
    );
  const spa = slug === "bien-etre",
    list = slug === "cours",
    parent = slug.includes("/") ? get(slug.split("/")[0]) : null;
  if (slug === "essai") return (
    <>
      <Nav slug={slug} />
      <main id="decouvrir" data-page={slug} className="trialPage">
        <a className="crumb" href={path("planning")}><Arrow direction="back" size={16} /> {t("Planning des cours", "Class timetable")}</a>
        <h1>{name}</h1>
        <p className="courseLead" data-edit="intro/essai" suppressHydrationWarning>{p.intro}</p>
        <Trial dedicated />
        <section className="trialDetails">
          <h2>{t("Avant de venir", "Before you visit")}</h2>
          <p>{t("Pour le Pilates sur machine, les séances se font seul ou à deux, sur rendez-vous.", "Reformer Pilates is available by appointment, one-to-one or in pairs.")}{" "}<a className="line" href={path("cours/reformer")}>{t("Le studio Reformer", "Reformer studio")}</a></p>
          <a className="line" href={path("contact")}>{club.street}, {club.city}</a>
        </section>
      </main>
      <Foot p={p} />
    </>
  );
  if (slug === "agenda") return (
    <>
      <Nav slug={slug} />
      <main id="decouvrir" data-page="agenda" className="clubAgenda">
        <div className="partnerIntro">
          <div>
            <a className="crumb" href={path()}><Arrow direction="back" size={16} /> {t("Accueil", "Home")}</a>
            <h1>{name}</h1>
            <p data-edit="intro/agenda" suppressHydrationWarning>{p.intro}</p>
            <a className="line" href={path("planning")}>{t("Planning des cours", "Class timetable")}</a>
          </div>
          <div className="storyImage"><Photo id="groupe" hero /></div>
        </div>
        <section aria-label={t("Prochains événements", "Upcoming events")} data-agenda="" suppressHydrationWarning dangerouslySetInnerHTML={{__html:t("<p>Aucune nouvelle date pour le moment. Pour proposer une sortie ou un atelier, écrivez à la réception.</p>", "<p>There are no upcoming dates at the moment. To suggest an outing or a workshop, contact reception.</p>")}} />
        <CTA href={path("contact")+"#message"} label={t("Contacter la réception","Contact reception")} />
        <Planning short />
      </main>
      <Foot p={p}/>
    </>
  );
  if (slug === "planning")
    return (
      <>
        <Nav slug={slug} />
        <main id="decouvrir" data-page={slug}>
          <div className="weekHeader">
            <h1>{t("Planning", "Timetable")}</h1>
            <a className="line agendaLink" href={path("agenda")}>
              {t("Agenda du club", "Club events")}
            </a>
            <div className="booking" id="reserver">
              <AppLinks compact />
            </div>
          </div>
          <div className="weekView">
            <Planning />
            <section
              className="reserveRail"
              aria-label={t("Réservations", "Bookings")}
            >
              <div className="download">
                <small>{t("L’Usine · Genève", "L’Usine · Geneva")}</small>
                <h2>{t("Réserver un cours", "Book a class")}</h2>
                <p>
                  {t(
                    "Dans l’app L’Usine, ouvrez « Cours » pour voir les places disponibles et vous inscrire.",
                    "In the L’Usine app, open “Cours” (Classes), choose a date and tap “S’inscrire” (Book).",
                  )}
                </p>
                <div className="qrPair">
                  {[
                    [club.app, "app", "iPhone"],
                    [club.android, "android", "Android"],
                  ].map(([url, key, name]) => (
                    <a href={url} key={key}>
                      <img
                        width="116"
                        height="116"
                        src={"/" + key + "-qr.svg"}
                        alt=""
                      />
                      {name}
                    </a>
                  ))}
                </div>
                <p>
                  {t(
                    "Sur ordinateur, ouvrez l’espace membre.",
                    "On a computer, use the member area.",
                  )}
                </p>
              </div>
              <a className="railStory" href={path("cours")}>
                <Photo id="cycling" />
                <span>{t("Voir les cours", "See classes")}</span>
              </a>
            </section>
          </div>
          <AppLinks compact storesOnly />
          <ActionRow
            title={t("Votre premier cours ?", "Your first class?")}
            slug="essai"
            text={t("Demander un essai", "Request a trial")}
            showPhone
          />
        </main>
        <Foot p={p} />
      </>
    );
  const reformer = slug === "cours/reformer",
    visit = slug === "visite";
  const app = slug === "application";
  const photoIntro = ["coaching", "equipe", "entreprises"].includes(slug);
  const ask =
    path("contact") +
    (slug === "contact" ? "" : "?sujet=" + encodeURIComponent(slug)) +
    "#message";
  return (
    <>
      {spa ? <Spa /> : <Nav slug={slug} />}
      <main id="decouvrir" data-page={slug}>
        {slug === "abonnements" ? (
          <Memberships />
        ) : slug === "le-club" ? (
          <ClubTour p={p} />
        ) : list ? (
          <>
            <ActionRow
              heading="h1"
              title={t("Les cours", "Classes")}
              slug="planning"
              text={t("Voir le planning", "View timetable")}
            />
            <p className="courseLead" data-edit="intro/cours" suppressHydrationWarning>
              {t(
                "Sur le planning, « Bike » désigne le cycling. Pour le Pilates, vous avez le choix entre un cours collectif sur tapis et une séance sur Reformer, seul ou à deux.",
                "Look for “Bike” on the timetable for indoor cycling. For Pilates, join a mat class or book a Reformer session on your own or with a friend.",
              )}
            </p>
            <TrialInvite />
            <h2 className="visuallyHidden">
              {t("Disciplines", "Class types")}
            </h2>
            <Filters categories={courses.map((c) => c.category!)}>
              <Cards items={courses} aboveFold />
            </Filters>
            <ActionRow
              title={t("Envie d’essayer un cours ?", "Want to try a class?")}
              slug="essai"
              text={t("Demander un essai", "Request a trial")}
              showPhone
            />
          </>
        ) : (
          <>
            <section
              className={"intro " + (spa ? "wide" : visit ? "visitPage" : photoIntro ? "photoIntro" : "")}
              id="spa"
            >
              <div>
                {spa ? (
                  <h2>{t("Le spa", "The spa")}</h2>
                ) : (
                  <>
                    <a className="crumb" href={path(parent?.slug)}>
                      <Arrow direction="back" size={16} />{" "}
                      {parent?.name ?? t("Accueil", "Home")}
                    </a>
                    <h1>{name}</h1>
                  </>
                )}
                <p data-edit={"intro/"+p.slug} suppressHydrationWarning>{p.intro}</p>
                {app && <AppLinks />}
                {app && p.detail ? (
                  <Disclosure className="appHelp" label={t("Comment réserver un cours ?", "How do I book a class?")}>
                    <p data-edit={"detail/"+p.slug} suppressHydrationWarning>{p.detail}</p>
                  </Disclosure>
                ) : p.detail && <p data-edit={"detail/"+p.slug} suppressHydrationWarning>{p.detail}</p>}

                {visit || reformer ? (
                  <div className="concierge" id="rendez-vous">
                    <Request
                      kind={reformer ? "reformer" : "visit"}
                      initialClosures={visit ? <Exceptions /> : undefined}
                    />
                  </div>
                ) : (
                  <div className="actions">
                    {app ? (
                      <a className="line" href={club.appPrivacy}>
                        {t("Confidentialité de l’app", "App privacy policy")}
                        <Arrow direction="external" size={16} />
                      </a>
                    ) : slug === "cours/boxe" ? (
                      <CTA
                        href={ask}
                        label={t(
                          "Demander une séance de boxe",
                          "Request a boxing session",
                        )}
                      />
                    ) : p.category ? (
                      <CTA
                        href={path("planning") + "?discipline=" + p.pic}
                        label={t("Voir le planning", "View timetable")}
                      />
                    ) : (
                      <CTA
                        href={slug === "coaching" ? path("coaching/individuel") : ask}
                        label={
                          slug === "coaching"
                            ? t("Coaching individuel", "Personal training")
                            : (actionLabels[slug] ??
                              t("Écrire à la réception", "Contact reception"))
                        }
                      />
                    )}
                    <a
                      href={slug === "coaching"
                        ? path("coaching/petit-groupe")
                        : p.category && slug !== "cours/boxe" ? ask : tel}
                      className="line"
                    >
                      {slug === "coaching"
                        ? t("En petit groupe", "Small group training")
                        : p.category && slug !== "cours/boxe"
                          ? t("Poser une question", "Ask a question")
                          : club.phone}
                    </a>
                  </div>
                )}
              </div>
              {app ? (
                <figure className="phonePreview">
                  <img
                    width="1206"
                    height="2622"
                    src="/cours-app.webp"
                    alt={t(
                      "Dans l’application, choisissez la date puis S’inscrire à côté du cours.",
                      "In the app, choose a date and tap the sign-up button next to your class.",
                    )}
                  />
                  <figcaption>
                    {t("Exemple dans l’app ·", "App preview ·")}{" "}
                    <a href={path("planning")}>
                      {t(
                        "Voir les horaires actuels",
                        "See the current timetable",
                      )}
                    </a>
                  </figcaption>
                </figure>
              ) : reformer ? (
                <figure className="duet">
                  <Photo
                    id="reformer"
                    hero
                    priority={false}
                    alt={t(
                      "Studio de Pilates Reformer",
                      "Reformer Pilates studio",
                    )}
                  />
                  <a href={path("equipe") + "#ruth"}>
                    <Photo id="coach-ruth" alt="" />
                    <span>
                      {t("Avec Ruth", "With Ruth")}
                      <small>
                        {t("Français et anglais", "French and English")}
                      </small>
                    </span>
                  </a>
                </figure>
              ) : slug === "location" ? (
                <div className="cutPhoto eventFilm">
                  <Photo id={p.pic} hero />
                  <Film film="event" />
                </div>
              ) : (
                !spa && <ArtPhoto id={p.pic} hero />
              )}
            </section>
            {p.category && !reformer ? (
              <>
                <Planning slug={p.pic} short>
                  <section className="courseBooking">
                    <h2>
                      {t("Réserver un cours collectif", "Book a group class")}
                    </h2>
                    <AppLinks />
                  </section>
                </Planning>
              </>
            ) : null}
            {tips[p.pic] && p.category && (
              <section className="tips">
                {tips[p.pic].map(([heading, text]) => (
                  <div key={heading} id={tipId(heading)}>
                    <h2>
                      {heading === "Boxe"
                        ? t("La garde et les appuis", "Stance and footwork")
                        : heading}
                    </h2>
                    <p>{text}</p>
                  </div>
                ))}
              </section>
            )}
            {reformer && (
              <div className="panelLinks">
                <a className="line" href={ask}>{t("Poser une question sur le Reformer", "Ask about Reformer Pilates")}</a>
                <a className="line" href={path("journal/reformer")}>{t("Reformer et course à pied", "Reformer Pilates and running")}</a>
              </div>
            )}
            <div className="extra">
              <Extra slug={slug} />
            </div>
            <h2 className="more" id={spa ? "soins" : undefined}>
              {spa
                ? t("Les soins", "Treatments")
                : slug === "coaching"
                  ? t("Les séances et l’équipe", "Sessions and coaches")
                  : visit
                    ? t("Avant votre visite", "Before your visit")
                    : reformer
                      ? t(
                          "Pilates au sol et coaching",
                          "Mat Pilates and training",
                        )
                      : t("Au club", "At the club")}
            </h2>
            <Cards
              items={p.related.map(get)}
              arrows={slug === "coaching" || slug === "entreprises"}
            />
          </>
        )}
      </main>
      <Foot p={p} />
      {p.category && !reformer && (
        <div
          className="quick"
          aria-label={t("Accès rapides", "Quick links")}
          role="navigation"
        >
          {slug === "cours/boxe" ? (
            <a href={tel}>{t("Appeler", "Call")}</a>
          ) : (
            <a href={path("planning") + "?discipline=" + p.pic}>
              {t("Planning", "Timetable")}
            </a>
          )}
          <a href={path("visite")}>{t("Visite", "Visit")}</a>
          <a href={ask}>Question</a>
        </div>
      )}
    </>
  );
}

function ClubTour({ p }: { p: Page }) {
  return (
    <>
      <section className="clubCover">
        <Photo
          id="club"
          hero
          alt={t(
            "L’espace cardio le long du mur en pierre apparente",
            "Cardio equipment alongside the exposed stone wall",
          )}
        />
        <Film />
        <div>
          <small>
            {t("Genève", "Geneva")} · {club.street}
          </small>
          <h1>{t("Le club", "The club")}</h1>
          <div className="panelLinks">
            <CTA
              label={t("Demander une visite", "Request a tour")}
              href={path("visite")}
            />
          </div>
        </div>
      </section>
      <p className="clubLead" data-edit={"intro/"+p.slug} suppressHydrationWarning>{p.intro}</p>
      <div className="clubStory">
        <h2>
          {t("Une ancienne banque", "A former bank")}
          <br />
          {t("rue Bovy-Lysberg.", "on Rue Bovy-Lysberg.")}
        </h2>
        <p data-edit={"detail/"+p.slug} suppressHydrationWarning>{p.detail}</p>
      </div>
      <section className="tour" id="espaces">
        {[
          [
            "plateau",
            t("Sur le plateau", "The gym floor"),
            t(
              "Sur le plateau de musculation, vous suivez votre programme à votre rythme. Si vous souhaitez une séance avec un coach, il suffit de la demander à la réception.",
              "You can follow your own routine in the weights room. If you’d like to work with a personal trainer, just ask at reception.",
            ),
            "coaching",
            t("Choisir un coach", "Choose a coach"),
          ],
          [
            "parquet",
            t("Les studios", "The studios"),
            t(
              "On danse sur le parquet, face aux miroirs. Dans le studio de cycling, le coach baisse les lumières et donne le tempo.",
              "The dance studio has a wooden floor and a wall of mirrors. In the cycling studio, the lights are low and your coach sets the pace.",
            ),
            "cours",
            t("Voir les cours", "See classes"),
          ],
          [
            "hammam",
            t("Sous les voûtes", "Under the arches"),
            t(
              "Après la séance, passez de la chaleur sèche du sauna à la vapeur du hammam. Les horaires du spa diffèrent de ceux de la salle en semaine.",
              "After training, move from the dry heat of the sauna to the steam of the hammam. On weekdays the spa and gym have different opening hours.",
            ),
            "bien-etre",
            t("Les horaires du spa", "Spa hours"),
          ],
          [
            "accueil",
            t("Au comptoir", "At the bar"),
            t(
              "Après le cours, on s’attarde parfois au comptoir pour discuter autour d’un jus frais. Le bar se trouve juste à côté de la réception et sert aussi des salades.",
              "After class, you can stay for a chat over a fresh juice at the bar next to reception. The bar also serves salads.",
            ),
            "contact",
            t("Venir au club", "Find the club"),
          ],
        ].map(([photo, name, text, link, label]) => (
          <article key={photo}>
            <ArtPhoto id={photo} alt={name} />
            <div>
              <h2>{name}</h2>
              <p>{text}</p>
              <a className="line" href={path(link)}>
                {label}
              </a>
            </div>
          </article>
        ))}
      </section>
      <a className="line serviceLink" href={path("abonnements") + "#services"}>
        {t(
          "Casiers, pressing et option Flex",
          "Lockers, laundry and the Flex option",
        )}
      </a>
      <ActionRow
        title={t("Faire le tour avec nous", "Tour the club with us")}
        slug="visite"
        text={t("Planifier ma visite", "Plan my visit")}
      />
    </>
  );
}

function Memberships() {
  return (
    <>
      <section className="plans">
        <a className="crumb" href={path()}><Arrow direction="back" size={16} /> {t("Accueil", "Home")}</a>
        <h1>{t("Abonnements", "Memberships")}</h1>
        <p>
          {t(
            "Full Peak vous laisse choisir votre heure. Off Peak s’adresse à ceux qui viennent en dehors des heures de pointe.",
            "Full Peak gives you access throughout opening hours. Choose Off Peak if you prefer to train at quieter times.",
          )}
        </p>
        <MembershipPlans />
        <div className="planBenefits" id="avantages">
          <h2>{t("Avec les deux formules", "With either membership")}</h2>
          <ul>
            <li>
              <strong>{t("Cours collectifs", "Group classes")}</strong>
              {t(
                "Réservez dans l’app selon vos horaires d’accès et les places disponibles.",
                "Book in the app within your access hours, subject to availability.",
              )}
            </li>
            <li>
              <strong>{t("Sauna et hammam", "Sauna and steam room")}</strong>
              {t(
                "L’accès au spa est inclus. Les soins se règlent séparément.",
                "Spa access is included. Treatments are charged separately.",
              )}{" "}
              <a href={path("bien-etre")}>
                {t("Horaires du spa", "Spa hours")}
              </a>
            </li>
            <li>
              <strong>{t("Linges", "Towels")}</strong>
              {t(
                "Un petit linge pour la séance et un grand pour la douche.",
                "A small towel for your workout and a large one for the shower.",
              )}
            </li>
          </ul>
        </div>
      </section>
      <section className="clubServices" id="services">
        <h2>{t("Les services du club", "Club services")}</h2>
        <div className="tips">
          <div>
            <h3>{t("Casier et pressing", "Lockers and laundry")}</h3>
            <p>
              {t(
                "Vous pouvez louer un casier à l’année. Avec le service de pressing, laissez votre tenue à la réception et retrouvez-la propre dans votre casier sous deux jours ouvrés.",
                "You can rent a locker for the year. With the laundry service, leave your kit at reception and find it clean in your locker within two working days.",
              )}
            </p>
          </div>
          <div>
            <h3>{t("Option Flex", "Flex option")}</h3>
            <p>
              {t(
                "Vous partez plusieurs semaines ? L’option Flex permet de suspendre votre abonnement de trois semaines à six mois. Vérifiez les conditions et le tarif à la réception avant votre départ.",
                "Going away for a few weeks? The Flex option lets you pause your membership for three weeks to six months. Check the terms and fee with reception before you leave.",
              )}
            </p>
          </div>
          <div>
            <h3>{t("Le bar", "The lounge")}</h3>
            <p>
              {t(
                "Après le cours, retrouvez-vous autour d’un jus de fruits ou d’une salade. Vous pouvez aussi vous installer au calme pour travailler entre deux rendez-vous.",
                "Meet a friend for a juice or a salad after class, or settle in with your laptop between appointments.",
              )}
            </p>
          </div>
        </div>
      </section>
      <section className="rateEnquiry">
        <div>
          <h2>{t("Frais et modalités de paiement", "Fees and payment options")}</h2>
          <p>
            {t(
              "Choisissez une formule et une durée. La réception vous confirmera le montant à régler et les possibilités de paiement.",
              "Choose a membership and duration. Reception will confirm the amount due and the payment options.",
            )}
          </p>
          <p>
            {t(
              "Vous souhaitez aussi un casier à l’année, un coach ou des séances sur Reformer ? La réception peut chiffrer ces options séparément.",
              "Interested in an annual locker rental, personal training or Reformer sessions? Reception can price these separately.",
            )}
          </p>
          <a className="line" href={path("planning")}>
            {t("Vérifier les horaires de mes cours", "Check class times")}
          </a>
        </div>
        <Request kind="rates" />
      </section>
      <section className="compare">
        <h2>{t("Selon vos habitudes", "Other ways to train and unwind")}</h2>
        {[
          [
            "Coaching",
            t("En tête-à-tête avec un coach", "One-to-one coaching"),
            t(
              "À la séance, en pack ou au mois. Le premier entretien permet de faire le point sur vos objectifs avec un bilan InBody.",
              "Choose a single session, a pack or a monthly plan. At your first meeting you’ll discuss your goals and have an InBody assessment.",
            ),
            "coaching",
            t("Les séances et l’équipe", "Sessions and coaches"),
          ],
          [
            "Reformer",
            t("En solo ou en duo", "Solo or in pairs"),
            t(
              "Le lundi, le mardi et le jeudi sur rendez-vous avec Ruth. Le Pilates sur tapis figure au planning collectif.",
              "By appointment with Ruth on Mondays, Tuesdays and Thursdays. Mat Pilates is on the group timetable.",
            ),
            "cours/reformer",
            t("Le studio", "The studio"),
          ],
          [
            "Spa",
            t("Une entrée ponctuelle", "Single visit"),
            t(
              "Vous pouvez venir uniquement pour le sauna et le hammam. Prenez un drap de bain à la réception.",
              "You can visit just for the sauna and hammam. Pick up a bath towel at reception.",
            ),
            "bien-etre",
            t("Les horaires", "Opening hours"),
          ],
        ].map(([title, aim, text, link, label]) => (
          <article key={title}>
            <h3>{title}</h3>
            <div>
              <strong>{aim}</strong>
              <p>{text}</p>
            </div>
            <a className="line" href={path(link)}>
              {label}
            </a>
          </article>
        ))}
      </section>
    </>
  );
}
