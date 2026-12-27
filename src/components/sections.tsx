import photoSets from "@/generated/photos.json";
import { Measurement } from "./measurement";
import { production } from "@/lib/measurement";
import { clubArea } from "@/lib/facility";
import { Arrow } from "@/components/ui/arrow";
import { Button } from "@/components/ui/button";
import { Film } from "./film";
import { Exceptions } from "./exceptions";
export { Exceptions };
import { t, en, categoryName } from "@/lib/locale";
import { Language } from "./language";
import { Theme } from "./theme";
import { navigation, practical, legal } from "@/lib/navigation";
import { DesktopMenu, Menu } from "./menu";
import { Planning } from "./planning";
import { club, internationalPhone, path, tel, write } from "@/lib/club";
import { get, courses, type Page } from "@/lib/pages";
import { schema } from "@/lib/seo";
export function Photo({
  id,
  alt = "",
  hero = false,
  priority = hero,
}: {
  id: string;
  alt?: string;
  hero?: boolean;
  priority?: boolean;
}) {
  return (
    <img
      className="photo"
      src={"/photos/" + id + "-1280.webp"}
      srcSet={photoSets[id as keyof typeof photoSets]}
      sizes={
        hero && id === "boxe"
          ? "max(100vw, 100vh)"
          : hero
            ? "(max-width:700px) 92vw, 72vw"
            : "(max-width:700px) 90vw, 32vw"
      }
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}
export function ArtPhoto({
  id,
  alt = "",
  hero = false,
}: {
  id: string;
  alt?: string;
  hero?: boolean;
}) {
  return (
    <div className="cutPhoto">
      <Photo id={id} alt={alt} hero={hero} />
    </div>
  );
}
export function TrialInvite() {
  return (
    <div className="trialInvite">
      <CTA href={path("essai")} label={t("Demander un essai", "Request a trial")} arrow />
      <p>{t("La réception confirme le tarif et les places disponibles.", "Reception confirms fees and availability.")}</p>
    </div>
  );
}

export function CTA({
  href,
  label,
  arrow = false,
}: {
  href: string;
  label: string;
  arrow?: boolean;
}) {
  return (
    <Button asChild>
      <a href={href}>
        {label}
        {arrow && <Arrow size={16} />}
      </a>
    </Button>
  );
}
export function Nav({ slug = "" }: { slug?: string }) {
  return (
    <header>
      <a href={path()} aria-label={t("Accueil L’Usine", "L’Usine home")}>
        <img width="52" height="52" src="/u.svg" alt="" />
      </a>
      <DesktopMenu sections={navigation} slug={slug} />
      <aside>
        <a className="app" href={practical[0].href}>
          {t("L’app", "The app")}
        </a>
        <Language slug={slug} />
        <Theme />
        <CTA
          arrow={slug !== "visite"}
          label={
            slug === "visite"
              ? t("Appeler le club", "Call the club")
              : t("Visiter le club", "Request a tour")
          }
          href={slug === "visite" ? tel : path("visite")}
        />
        <Menu sections={navigation} slug={slug} practical={practical}>
          <a className="menuCall" href={tel}>
            {t("Réception ·", "Reception ·")} {club.phone}
            <span>
              {club.street}
              {t(", Genève", ", Geneva")}
            </span>
          </a>
        </Menu>
      </aside>
    </header>
  );
}
const courseCaptions: Record<string, string> = {
  "cours/reformer": t("Sur rendez-vous", "By appointment"),
  "cours/boxe": t("Coaching sur rendez-vous", "By appointment"),
  "cours/danse": "Swan Lake · Modern Jazz",
  "cours/cardio": "U Run · Bootcamp",
  "cours/force": "U Sculpt · U Strength",
};
export function Cards({
  items,
  arrows = false,
  aboveFold = false,
}: {
  items: Page[];
  arrows?: boolean;
  aboveFold?: boolean;
}) {
  return (
    <div className="cards">
      {items.map((p, index) => (
        <a
          data-page={p.slug}
          data-cat={p.category}
          key={p.slug}
          href={path(p.slug)}
        >
          <Photo
            priority={aboveFold && index === 0}
            id={
              p.slug === "cours/force"
                ? "cours"
                : p.slug === "equipe"
                  ? "coach-gael"
                  : p.slug === "visite"
                    ? "lumiere"
                    : p.slug === "coaching"
                      ? "groupe"
                      : p.slug === "faq"
                        ? "bilan"
                        : p.pic === "boxe"
                          ? "boxe-studio"
                          : p.pic
            }
          />
          <div>
            {p.category && (
              <small>
                {courseCaptions[p.slug] ?? categoryName(p.category)}
              </small>
            )}
            <h3>{p.name}</h3>
          </div>
          {arrows && <Arrow size={24} />}
        </a>
      ))}
    </div>
  );
}
export function ActionRow({
  title,
  slug,
  text,
  heading: Heading = "h2",
  showPhone = false,
  fragment,
}: {
  title: string;
  slug: string;
  text: string;
  heading?: "h1" | "h2";
  showPhone?: boolean;
  fragment?: string;
}) {
  return (
    <div className="row actionRow">
      <Heading>{title}</Heading>
      <CTA href={path(slug) + (fragment ? "#" + fragment : "")} label={text} />
      {showPhone && (
        <a className="line" href={tel}>
          {t("Appeler le", "Call")} {club.phone}
        </a>
      )}
    </div>
  );
}
export function Hours() {
  return (
    <>
      <dl>
        {club.hours.map(([label, start, end]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {start} – {end}
            </dd>
          </div>
        ))}
      </dl>
      {/* The Node renderer inserts escaped plain text here before hydration. */}
      <span data-special="" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "" }} />
    </>
  );
}
export function Foot({ p }: { p?: Page }) {
  return (
    <>
      {!(["mentions-legales","conditions-generales"].includes(p?.slug??"")) && <div data-club-blocks={p?.slug||"accueil"} suppressHydrationWarning dangerouslySetInnerHTML={{__html:""}}/>}
      <footer>
        <div>
          <a href={path()}>
            <img src="/nom.svg" alt="L’Usine" width="165" height="32" />
          </a>
          <p>
            {club.street}
            <br />
            {club.city}
          </p>
          <a href={tel}>{internationalPhone}</a>
          <a href={write("Contact")}>{club.email}</a>
          <a href={path("mentions-legales")}>{t("Exploitant : EXIAL SA (CHE-113.949.718)", "Operator: EXIAL SA (CHE-113.949.718)")}</a>
        </div>
        <div>
          <b>{t("Horaires habituels", "Opening hours")}</b>
          <Hours />
          {p && !["visite", "contact"].includes(p.slug) && <Exceptions />}
          <a href={path("contact")}>
            {t("Accès et horaires", "Getting here & hours")}
          </a>
        </div>
        <nav className="footNav" aria-label={t("Plan du site", "Site map")}>
          {navigation.map((group) => (
            <div key={group.id}>
              <a className="footTitle" href={group.href}>
                {group.label}
              </a>
              {group.links
                .filter((l) => l.href !== group.href)
                .map((l) => (
                  <a key={l.href} href={l.href}>
                    {l.label}
                  </a>
                ))}
              {!group.links.length && (
                <>
                  <a href={path("visite")}>{get("visite").name}</a>
                  {practical
                    .filter((l) => l.id !== "contact")
                    .map((l) => (
                      <a key={l.href} href={l.href}>
                        {l.label}
                      </a>
                    ))}
                </>
              )}
            </div>
          ))}
        </nav>
        <div className="footLegal">
          <a href={club.insta}>Instagram</a>
          {production && <Measurement />}
          {legal.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </div>
      </footer>
      <script
        type="application/ld+json" suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema(p)).replaceAll("<", "\\u003c"),
        }}
      />
    </>
  );
}
export function AppLinks({
  compact = false,
  storesOnly = false,
}: {
  compact?: boolean;
  storesOnly?: boolean;
}) {
  const stores = (
    <>
      <a
        className={compact ? "line appleStore" : "cta appleStore"}
        href={club.app}
        aria-label={t(
          "Télécharger sur l’App Store",
          "Download on the App Store",
        )}
      >
        App Store
      </a>
      <a
        className={compact ? "line playStore" : "playStore"}
        href={club.android}
        aria-label={t("Télécharger sur Google Play", "Get it on Google Play")}
      >
        Google Play
      </a>
    </>
  );
  if (storesOnly) return <div className="mobileStores">{stores}</div>;
  return compact ? (
    <div className="appLinks">
      <a className="cta memberAccess" href={club.book}>
        {t("Espace membre", "Member area")}
      </a>
      <a className="cta guestAccess" href={path("essai")}>
        {t("Essayer un cours", "Try a class")}
      </a>
      {stores}
    </div>
  ) : (
    <div className="storeLinks">
      {stores}
      <a className="line" href={club.book}>
        {t("Espace membre", "Member area")}
      </a>
    </div>
  );
}
function HomePanel({ k }: { k: "le-club" | "coaching" | "bien-etre" }) {
  const p = get(k);
  return (
    <section className="panel">
      <ArtPhoto
        id={k === "coaching" ? "groupe" : k === "le-club" ? "comptoir" : p.pic}
      />
      <div>
        <h2>{p.name}</h2>
        <p data-edit={k==="le-club"?"accueil/club":"intro/"+k} suppressHydrationWarning>
          {k === "le-club"
            ? t(
                `Rue Bovy-Lysberg, une ancienne banque abrite les ${clubArea("fr")} de L’Usine. La salle de sport, les studios et le spa se partagent quatre étages. Ici, on tient à ce que chacun ait de la place et puisse s’entraîner tranquillement.`,
                `Our gym in Geneva was once a bank. The gym floor, studios and spa share ${clubArea("en")} over four floors on Rue Bovy-Lysberg. We like to give you room to train at your own pace.`,
              )
            : p.intro}
        </p>
        <div className="panelLinks">
          <CTA
            href={path(k)}
            label={
              {
                "le-club": t("Voir les espaces", "Tour the club"),
                coaching: t("Voir les séances", "Training options"),
                "bien-etre": t("Horaires du spa", "Spa opening hours"),
              }[k] ?? p.name
            }
          />
        </div>
      </div>
    </section>
  );
}
export function Home() {
  return (
    <>
      <div className="hero homeCover">
        <Photo id="boxe" hero />
        <Film />
        <div className="light" />
        <Nav />
        <div className="brand" role="region" aria-labelledby="cover-title">
          <small>{t("Genève", "Geneva")}</small>
          <h1 id="cover-title">
            <img src="/nom.svg" alt="" />
            <span className="visuallyHidden">{t("L’Usine, club de sport à Genève", "L’Usine, sports club in Geneva")}</span>
          </h1>
          <p>
            {t(
              "Un club de sport à taille humaine,",
              "A boutique gym,",
            )}
            <br />
            {t(
              "à deux pas du Grand Théâtre.",
              "steps from the Grand Théâtre.",
            )}
          </p>
        </div>
        <div className="bottom" role="navigation" aria-label={t("Découvrir le club", "Explore the club")}>
          <a
            className="explore"
            href="#decouvrir"
            aria-label={t("Explorer le club", "Explore the club")}
          >
            <svg
              aria-hidden="true"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M12 2v19m-7-7 7 7 7-7" />
            </svg>
          </a>
          <a className="coverSchedule" href={path("planning")}>
            {t("Voir le planning", "View timetable")}
          </a>
        </div>
      </div>
      <main id="decouvrir">
        <div className="today">
          <div>
            <b>{t("Au club", "At the club")}</b>
            <Exceptions showHorizon={false} />
          </div>
          <Hours />
          <a className="line" href={path("planning")}>
            {t("Planning des cours", "Class timetable")}
          </a>
        </div>
        <div data-next-event="" suppressHydrationWarning dangerouslySetInnerHTML={{__html:""}} />
        <Planning short />
        <TrialInvite />
        <HomePanel k="le-club" />
        <section
          className="appBand"
          aria-label={t("Application mobile", "Mobile app")}
        >
          <div>
            <small>{t("Télécharger l’app", "Get the app")}</small>
            <h2>{t("Réservez vos cours", "Book your classes")}</h2>
          </div>
          <AppLinks />
        </section>
        <ActionRow
          title={t("Les cours", "Classes")}
          slug="cours"
          text={t("Tous les cours", "All classes")}
        />
        <Cards items={courses.slice(0, 3)} />
        <HomePanel k="coaching" />
        <HomePanel k="bien-etre" />
        <ActionRow
          title={t("On vous fait visiter ?", "Would you like a tour?")}
          slug="visite"
          text={t("Demander une visite", "Request a tour")}
        />
      </main>
      <Foot />
    </>
  );
}
export function Spa() {
  return (
    <>
      <div className="hero spa">
        <Photo id="sauna" hero />
        <div className="light" />
        <Nav slug="bien-etre" />
        <div className="brand" role="region" aria-labelledby="cover-title">
          <small>{t("Bien-être · Genève", "Wellness · Geneva")}</small>
          <h1 id="cover-title">
            {t("Sauna et", "Sauna and")}
            <br />
            hammam
          </h1>
          <p className="spaTimes">
            {t("Lun–ven", "Mon–Fri")} {club.spaWeek.join("–")}
            <br />
            {t(
              "Sam 09:00–20:00 · Dim 09:00–18:00",
              "Sat 09:00–20:00 · Sun 09:00–18:00",
            )}
          </p>
          <a href="#spa" className="line">
            {t("Voir le spa et les soins", "Spa and treatments")}
          </a>
        </div>
      </div>
      <div className="duo" role="region" aria-label={t("Les espaces du spa", "Spa facilities")}>
        {[
          ["hammam", "Hammam"],
          ["douches", t("Douches", "Showers")],
        ].map(([pic, name]) => (
          <div key={pic}>
            <Photo id={pic} />
            <h2>{name}</h2>
          </div>
        ))}
      </div>
    </>
  );
}
