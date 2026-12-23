import { Arrow } from "@/components/ui/arrow";
import { Disclosure } from "@/components/ui/disclosure";
import { readFileSync } from "node:fs";
import { club, path, indexable } from "@/lib/club";
import { locale, t, en } from "@/lib/locale";
import { get, type Page } from "@/lib/pages";
import catalog from "@/editorial/catalog.json";
import { CTA, Photo } from "./sections";
import { PartnerFocus } from "./partner-focus";

const stories = catalog
  .filter((s) => s.slug.startsWith("journal/"))
  .map((s) => get(s.slug));
const read = (file: string) =>
  readFileSync("src/editorial/" + locale + "/" + file, "utf8");
function Copy({ html }: { html: string }) {
  // Only versioned, pre-sanitised HTML from the club archive. No runtime CMS input.
  const text = html
    .replaceAll("{{spaWeek}}", club.spaWeek.join("–"))
    .replaceAll("{{saturday}}", club.hours[1].slice(1, 3).join("–"))
    .replaceAll("{{sunday}}", club.hours[2].slice(1, 3).join("–"))
    .replaceAll("{{weekdayHours}}", club.hours[0].slice(1, 3).join("–"))
    .replace(/href="@([a-z0-9/-]*)"/g, (_, id) => 'href="' + path(id) + '"')
    .replaceAll(
      '<div class="tableScroll">',
      '<div class="tableScroll" tabindex="0" role="region" aria-label="' +
        t("Tableau à défilement horizontal", "Horizontally scrollable table") +
        '">',
    );
  return <div className="reading" dangerouslySetInnerHTML={{ __html: text }} />;
}
function StoryLink({ item, lead = false }: { item: Page; lead?: boolean }) {
  return (
    <a className={lead ? "coverStory" : "storyLink"} href={path(item.slug)}>
      <div className="storyImage">
        <Photo id={item.pic} hero={lead} />
      </div>
      <div className="storyCaption">
        <small>{item.detail}</small>
        <h2>{item.name}</h2>
        {lead ? (
          <span>
            {t("Lire l’article", "Read the story")}{" "}
            <Arrow className="storyArrow" size={22} />
          </span>
        ) : (
          <Arrow className="storyArrow" size={22} />
        )}
      </div>
    </a>
  );
}
function Journal() {
  return (
    <div className="journalPage">
      <div className="journalTitle">
        <h1>Journal</h1>
        <span>{t("Les lectures de L’Usine", "Stories from L’Usine")}</span>
      </div>
      <StoryLink item={stories[0]} lead />
      <div className="spread">
        {stories.slice(1, 5).map((item) => (
          <StoryLink key={item.slug} item={item} />
        ))}
      </div>
      <div className="storyIndex">
        {stories.slice(5).map((item) => (
          <StoryLink key={item.slug} item={item} />
        ))}
      </div>
    </div>
  );
}
function Partners({ p }: { p: Page }) {
  const list: { id: string; name: string; html: string }[] = JSON.parse(
    read("partners.json"),
  );
  return (
    <div className="journalPage">
      <div className="partnerIntro">
        <div>
          <small>{t("Avantages membres", "Member benefits")}</small>
          <h1>{p.name}</h1>
          <p>
            {t(
              "Une soirée au théâtre, une table en ville ou une escapade près du lac. Retrouvez les offres réservées aux membres de L’Usine et les contacts pour en profiter.",
              "A night at the theatre, a table in town or a lakeside getaway. Explore offers for L’Usine members and find out who to contact.",
            )}
          </p>
        </div>
        <div className="storyImage">
          <Photo id="accueil" hero />
        </div>
      </div>
      <PartnerFocus />
      <div className="partnerDirectory">
        {list.map(({ id, name, html }) => (
          <Disclosure key={id} id={id} label={name}>
            <Copy html={html} />
          </Disclosure>
        ))}
      </div>
      <CTA
        href={path("contact") + "?sujet=partenaires#message"}
        label={t("Contacter la réception", "Contact reception")}
      />
    </div>
  );
}
export function Editorial({ p }: { p: Page }) {
  if (p.slug === "journal") return <Journal />;
  if (p.slug === "partenaires") return <Partners p={p} />;
  const article = stories.findIndex((x) => x.slug === p.slug);
  if (article === -1)
    return (
      <div className="documentPage">
        <h1>{p.name}</h1>
        {en && (
          <p className="translation">
            English translation for information.{" "}
            <a href={path(p.slug, "fr")}>Read the original French text</a>.
          </p>
        )}
        {p.slug === "mentions-legales" && !indexable && (
          <p className="translation">
            {t(
              "Vous consultez une maquette hébergée sur notre serveur Immich et accessible via Cloudflare. Les mentions ci-dessous décrivent le site actuel usinesportsclub.ch, hébergé par Infomaniak. Les formulaires de démonstration de la maquette ne transmettent aucune demande.",
              "This preview runs on our Immich server and is served through Cloudflare. The notice below describes the current usinesportsclub.ch website hosted by Infomaniak. Preview forms do not submit enquiries.",
            )}
          </p>
        )}
        <Copy html={read(p.slug + ".html")} />
      </div>
    );
  const next = stories[(article + 1) % stories.length];
  const related = get(p.related[0]);
  return (
    <article className={["journal-boxe","journal-choisir-un-coach","journal-premier-coaching","journal-preparation","journal-running"].includes(p.pic)?"storyPage squareStory":"storyPage"}>
      <a className="crumb" href={path("journal")}>
        <Arrow direction="back" size={16} /> Journal
      </a>
      <div className="storyTitle">
        <small>{p.detail}</small>
        <h1>{p.name}</h1>
        {p.revised && <p className="storyCredit">
          {t("La rédaction de L’Usine · ", "L’Usine editorial team · ")}
          {p.published && <>
            {t("Publication originale le ", "Originally published ")}
            <time dateTime={p.published}>{new Intl.DateTimeFormat(en ? "en-GB" : "fr-CH", {
              dateStyle: "long", timeZone: "Europe/Zurich"
            }).format(new Date(p.published))}</time>
            <br />
          </>}
          {t("Mis à jour le ", "Updated ")}
          <time dateTime={p.revised}>
            {new Intl.DateTimeFormat(en ? "en-GB" : "fr-CH", {
              dateStyle: "long",
              timeZone: "Europe/Zurich",
            }).format(new Date(p.revised))}
          </time>
        </p>}
      </div>
      <div className="storyImage">
        <Photo id={p.pic} hero />
      </div>
      <Copy html={read(p.slug.split("/")[1] + ".html")} />
      <div className="readOn">
        <CTA href={path(related.slug)} label={related.name} />
        <a href={path("journal")}>{t("Tous les articles", "All stories")}</a>
      </div>
      <div className="storyIndex">
        <StoryLink item={next} />
      </div>
    </article>
  );
}
