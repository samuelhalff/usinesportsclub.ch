import { Arrow } from "@/components/ui/arrow";
import { Disclosure } from "@/components/ui/disclosure";
import { readFileSync } from "node:fs";
import { PrivacyNotice } from "./privacy";
import { club, path } from "@/lib/club";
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
function Copy({ html, article }: { html: string; article?: string }) {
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
  let paragraph = 0;
  const marked = article ? text.replace(/<p>([^<]{4,480})<\/p>/gu, (_, value) =>
    '<p data-edit="article/' + article + '/' + (++paragraph) + '">' + value + '</p>') : text;
  return <div className="reading" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: marked }} />;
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
        <a className="line" href={path("agenda")}>{t("Agenda du club", "Club events")}</a>
      </div>
      <p className="journalLead">{get("journal").intro}</p>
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
          <a className="crumb" href={path()}><Arrow direction="back" size={16} /> {t("Accueil", "Home")}</a>
          <h1>{p.name}</h1>
          <p data-edit="intro/partenaires" suppressHydrationWarning>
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
        {p.slug === "mentions-legales" ? <PrivacyNotice /> : <Copy html={read(p.slug + ".html")} />}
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
          {t("L’Usine Sports Club, Genève · ", "L’Usine Sports Club, Geneva · ")}
          {p.published && <>
            {t("Publication originale le ", "Originally published ")}
            <time dateTime={p.published}>{new Intl.DateTimeFormat(en ? "en-GB" : "fr-CH", {
              dateStyle: "long", timeZone: "Europe/Zurich"
            }).format(new Date(p.published))}</time>
            <br />
          </>}
          {t("Mis à jour le ", "Updated ")}
          <time dateTime={p.revised} data-revised={p.slug} suppressHydrationWarning>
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
      <Copy article={p.slug.split("/")[1]} html={read(p.slug.split("/")[1] + ".html")} />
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
