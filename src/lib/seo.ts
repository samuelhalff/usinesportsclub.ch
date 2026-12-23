import {articleLinks} from "@/lib/article-links";
import { areaM2, clubArea } from "@/lib/facility";
import { en, t, locale } from "./locale";
import { english } from "@/i18n/seo.en";
import type { Metadata } from "next";
import { club, address, indexable, path, tel } from "./club";
import { get, type Page } from "./pages";
import { qualifications, faq, coaches } from "./guide";
const names: Record<string, string> = {
  "cours/force": "Cours de renforcement musculaire à Genève | L’Usine",
  "cours/cycling": "Cours de cycling à Genève | Bike à L’Usine",
  "cours/danse": "Cours de danse à Genève | L’Usine",
  "cours/cardio": "Cours de cardio à Genève | L’Usine",
  "cours/yoga": "Cours de yoga et stretching à Genève | L’Usine",
  "cours/pilates": "Cours de Pilates sur tapis à Genève | L’Usine",
  "cours/boxe": "Coaching boxe à Genève | L’Usine",
  "coaching/petit-groupe": "Coaching en petit groupe à Genève | L’Usine",
  "coaching/running": "Coaching course à pied et trail à Genève | L’Usine",
  abonnements: "Abonnements fitness à Genève | L’Usine",
  application: "Application L’Usine Genève | Planning et réservations",
  visite: "Demander une visite de L’Usine à Genève | Contact",
  "le-club": "Salle de sport à Genève | Les espaces de L’Usine",
  contact: "Accès et horaires | L’Usine Genève",
  faq: "Questions fréquentes | L’Usine Genève",
  coaching: "Coaching sportif à Genève | L’Usine",
  planning: "Planning des cours collectifs | L’Usine Genève",
  "bien-etre": "Sauna, hammam et soins à Genève | L’Usine",
  cours: "Cours collectifs à Genève | L’Usine",
  location: "Location de salle à Genève | L’Usine",
  entreprises: "Team building sportif à Genève | L’Usine",
  equipe: "Coachs sportifs et professeurs | L’Usine Genève",
};
const descriptions: Record<string, string> = {
  abonnements:
    "Comparez les formules Full Peak et Off Peak selon vos horaires et la durée souhaitée, puis demandez un tarif à la réception de L’Usine à Genève.",
  "le-club":
    `L’Usine à Genève, ${clubArea("fr")} sur quatre étages rue Bovy-Lysberg. Découvrez le plateau de musculation, le studio de cycling, le sauna et le hammam.`,
  cours:
    "Découvrez huit disciplines à L’Usine à Genève, des cours collectifs de yoga et de cycling aux séances de boxe et de Pilates Reformer sur rendez-vous.",
  "cours/cycling":
    "Pour votre première séance de cycling à L’Usine à Genève, découvrez comment régler votre vélo et consultez les prochains cours de Bike en musique.",
  "cours/pilates":
    "À L’Usine à Genève, consultez les horaires des cours collectifs de Pilates sur tapis et découvrez les séances privées du studio Reformer.",
  "cours/reformer":
    "Au studio Pilates Reformer de L’Usine à Genève, préparez une séance sur machine avec Ruth, en solo ou en duo, en français ou en anglais.",
  "cours/yoga":
    "Découvrez les différences entre le yoga et le stretching et consultez les horaires des prochains cours collectifs à L’Usine à Genève.",
  "cours/force":
    "Choisissez un cours de renforcement musculaire à L’Usine à Genève, avec haltères, élastiques ou au poids du corps, et consultez le planning.",
  "cours/danse":
    "Du ballet de Swan Lake au Modern Jazz, découvrez les cours de danse sur parquet de L’Usine à Genève et les séances accessibles aux débutants.",
  "cours/cardio":
    "Pour travailler votre endurance en groupe, comparez les formats de cardio proposés à L’Usine à Genève et trouvez votre prochain cours collectif.",
  "cours/boxe":
    "Préparez votre première séance de boxe individuelle à L’Usine à Genève pour apprendre les gestes de base et travailler vos appuis avec un coach.",
  coaching:
    "Du bilan InBody à la préparation d’une course, choisissez un accompagnement individuel ou en petit groupe avec un coach de L’Usine à Genève.",
  "coaching/individuel":
    "Préparez votre premier bilan avec un coach sportif de L’Usine à Genève et choisissez un accompagnement individuel à la séance ou en pack.",
  "coaching/bilan":
    "Préparez votre bilan InBody avec un coach de L’Usine à Genève et retrouvez les mesures de votre composition corporelle dans votre espace personnel.",
  "coaching/running":
    "Pour préparer une course à pied ou un trail, découvrez comment organiser votre entraînement avec un coach de L’Usine à Genève et contacter le club.",
  "coaching/petit-groupe":
    "Préparez votre première séance de coaching en petit groupe à L’Usine à Genève et découvrez comment le coach adapte le circuit à chacun.",
  equipe:
    "Trouvez un coach de L’Usine à Genève selon la langue et la spécialité recherchées, du Pilates Reformer à la préparation d’un trail.",
  "bien-etre":
    "Consultez les horaires du sauna et du hammam de L’Usine à Genève, les conditions d’entrée ponctuelle et les soins proposés au spa du club.",
  "bien-etre/kobido":
    "Pour un massage japonais du visage Kobido à L’Usine à Genève, comparez les soins de 60 et 90 minutes et les cures de quatre ou huit séances.",
  "bien-etre/cupping":
    "Gaël et Adrien associent ventouses et massage lors des séances de cupping à L’Usine à Genève, à organiser directement avec la réception.",
  visite:
    "Pour visiter L’Usine à Genève, proposez un créneau à la réception et précisez les espaces qui vous intéressent, des studios de cours au spa.",
  planning:
    "Consultez les cours de L’Usine à Genève par jour et par discipline, puis réservez votre séance dans l’application ou dans votre espace membre web.",
  contact:
    "Retrouvez les horaires de L’Usine à Genève, le numéro de la réception et les accès au club rue Bovy-Lysberg depuis les arrêts Cirque et Théâtre.",
  application:
    "Téléchargez l’application de L’Usine à Genève sur iPhone ou Android ou accédez à votre espace membre depuis un navigateur pour réserver un cours.",
  faq: "Préparez votre première visite à L’Usine à Genève avec les réponses du club sur la réservation des cours, les abonnements et l’accès au spa.",
  entreprises:
    "Organisez une séance de sport pour votre équipe à Genève avec les coachs de L’Usine, jusqu’à 20 personnes au club ou 50 dans vos locaux.",
  location:
    "Pour vos réceptions et ateliers à Genève, L’Usine propose une salle de 90 m² avec parquet, miroirs et jeux de lumière au cœur du club.",
};
const photo = (p?: Page) =>
  club.origin + "/photos/" + (p?.pic || "boxe") + "-1280.webp";
export function meta(p?: Page): Metadata {
  const shareOrigin = indexable ? club.origin : "https://usine.ark-fid.ch";
  const shareImage = shareOrigin + "/share/" + (p?.pic || "boxe") + ".jpg";
  const frenchTitle = p
    ? (names[p.slug] ?? p.name + " | L’Usine Genève")
    : "L’Usine Sports Club Genève | Fitness, coaching et spa";
  const frenchDescription = p
    ? (descriptions[p.slug] ?? p.intro)
    : "À Genève, rue Bovy-Lysberg, L’Usine réunit cours de Pilates, yoga et cycling, coaching individuel de boxe et spa dans une ancienne banque.";
  const [title, description] = en
    ? english[p?.slug ?? ""]
    : [frenchTitle, frenchDescription];
  return {
    title,
    itunes:
      p && ["planning", "application"].includes(p.slug)
        ? { appId: "6818196144" }
        : undefined,
    description,
    icons: { icon: "/icon.svg" },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImage],
    },
    robots: indexable
      ? { index: true, follow: true, "max-image-preview": "large" }
      : { index: false, follow: false },
    alternates: indexable
      ? {
          canonical: club.origin + path(p?.slug),
          languages: {
            "fr-CH": club.origin + path(p?.slug, "fr"),
            "en-CH": club.origin + path(p?.slug, "en"),
            "x-default": club.origin + path(p?.slug, "fr"),
          },
        }
      : undefined,
    openGraph: {
      url: shareOrigin + path(p?.slug),
      siteName: club.name,
      images: [
        {
          url: shareImage,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      title,
      description,
      locale: locale + "_CH",
      alternateLocale: t("en_CH", "fr_CH"),
      ...(p?.slug.startsWith("journal/")
        ? {
            type: "article" as const,
            publishedTime: p.published,
            modifiedTime: p.revised,
            section: p.detail,
          }
        : { type: "website" as const }),
    },
  };
}
export function schema(p?: Page) {
  const url = club.origin + path(p?.slug);
  const specialOpeningHoursSpecification = club.closed.map((day) => ({
    "@type": "OpeningHoursSpecification",
    validFrom: day,
    validThrough: day,
    opens: "00:00",
    closes: "00:00",
  }));
  const entity = {
    "@id": club.origin + "/#club",
    "@type": "HealthClub",
    alternateName: t(
      "L’Usine Sports Club Genève",
      "L’Usine Sports Club Geneva",
    ),
    name: club.name,
    description: t(
      "Club de sport à Genève, rue Bovy-Lysberg. Cours collectifs, coaching, Pilates Reformer et spa.",
      "Fitness club on Rue Bovy-Lysberg in Geneva with group classes, personal training, Reformer Pilates and a spa.",
    ),
    hasMap:
      "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent(club.street + ", " + club.city),
    areaServed: { "@type": "City", name: t("Genève", "Geneva") },
    foundingDate: "2008",
    numberOfFloors: 4,
    additionalProperty: {
      "@type": "PropertyValue",
      name: t("Surface totale du club", "Total club floor area"),
      value: areaM2,
      unitCode: "MTK",
      unitText: "m²",
    },
    logo: club.origin + "/nom.svg",
    amenityFeature: [
      "Sauna",
      "Hammam",
      t("Studio de cycling", "Indoor cycling studio"),
      t("Plateau de musculation", "Weights room"),
      t("Pilates Reformer", "Reformer Pilates"),
      "Bar",
    ].map((name) => ({
      "@type": "LocationFeatureSpecification",
      name,
      value: true,
    })),
    containsPlace: {
      "@type": "DaySpa",
      "@id": club.origin + "/#spa",
      name: t("Spa de L’Usine", "L’Usine Spa"),
      address,
      telephone: tel.slice(4),
      specialOpeningHoursSpecification,
      url: club.origin + path("bien-etre"),
      openingHoursSpecification: club.hours.map(([, a, b, days], i) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: days.split(" "),
        opens: i ? a : club.spaWeek[0],
        closes: i ? b : club.spaWeek[1],
      })),
    },
    specialOpeningHoursSpecification,
    geo: { "@type": "GeoCoordinates", latitude: 46.20163, longitude: 6.14077 },
    sameAs: [
      club.insta,
      "https://www.facebook.com/clubdesportgeneve/",
      "https://ch.linkedin.com/company/usine-sports-club",
    ],
    image: club.origin + "/photos/accueil-1280.webp",
    url: club.origin + path(),
    telephone: tel.slice(4),
    email: club.email,
    address,
    openingHoursSpecification: club.hours.map(([, opens, closes, days]) => ({
      "@type": "OpeningHoursSpecification",
      opens,
      closes,
      dayOfWeek: days.split(" "),
    })),
  };
  const parent = p?.slug.includes("/") ? get(p.slug.split("/")[0]) : undefined;
  const crumbs = [
    { name: t("Accueil", "Home"), slug: "" },
    ...(parent ? [parent] : []),
    ...(p ? [p] : []),
  ];
  const trail = {
    "@type": "BreadcrumbList",
    "@id": url + "#fil",
    itemListElement: crumbs.map(({ name, slug }, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: club.origin + path(slug),
    })),
  };
  const entityId = { "@id": entity["@id"] };
  const article = p?.slug.startsWith("journal/");
  const service =
    p &&
    !article &&
    (p.category ||
      p.slug.includes("/") ||
      [
        "abonnements",
        "coaching",
        "bien-etre",
        "location",
        "entreprises",
      ].includes(p.slug))
      ? {
          "@type": "Service",
          "@id": url + "#service",
          name: p.name,
          description: p.intro + " " + p.detail,
          serviceType: p.name,
          provider: entityId,
          areaServed: t("Genève", "Geneva"),
          url,
        }
      : null;
  return {
    "@context": "https://schema.org",
    "@graph": [
      entity,
      {
        "@type": "WebSite",
        "@id": club.origin + "/#site",
        name: club.name,
        url: club.origin + path(),
        inLanguage: locale + "-CH",
        publisher: entityId,
      },
      ...(p?.slug === "equipe"
        ? coaches.map(([pic, name, role, langs, link]) => ({
            "@type": "Person",
            "@id": club.origin + path("equipe", "fr") + "#" + pic,
            name,
            description: role,
            worksFor: entityId,
            image: club.origin + "/photos/coach-" + pic + "-480.webp",
            knowsLanguage: langs.split(", "),
            knowsAbout: get(link).name,
            ...(qualifications[pic]
              ? {
                  hasCredential: {
                    "@type": "EducationalOccupationalCredential",
                    name: qualifications[pic],
                  },
                }
              : {}),
            url: club.origin + path("equipe") + "#" + pic,
            jobTitle: ["elodie", "daniele", "petra"].includes(pic)
              ? t("Professeur de cours collectifs", "Group fitness instructor")
              : pic === "gael"
                ? t("Responsable des coachs", "Head coach")
                : "Coach",
          }))
        : []),
      ...(p ? [trail] : []),
      ...(service ? [service] : []),
      ...(p && article
        ? [
            {
              "@type": "BlogPosting",
              "@id": url + "#article",
              headline: p.name,
              articleSection: p.detail,
              citation: articleLinks(p.slug, locale),
              author: entityId,
              datePublished: p.published,
              dateModified: p.revised,
              about: {
                "@type": "WebPage",
                "@id": club.origin + path(p.related[0]) + "#page",
                url: club.origin + path(p.related[0]),
                name: get(p.related[0]).name,
              },
              description: p.intro,
              mainEntityOfPage: { "@id": url + "#page" },
              publisher: entityId,
              inLanguage: locale + "-CH",
              image: photo(p),
              url,
            },
          ]
        : []),
      {
        "@type":
          p?.slug === "faq"
            ? "FAQPage"
            : p?.slug === "contact"
              ? "ContactPage"
              : p &&
                  [
                    "cours",
                    "equipe",
                    "coaching",
                    "journal",
                    "partenaires",
                  ].includes(p.slug)
                ? "CollectionPage"
                : "WebPage",
        "@id": url + "#page",
        image: photo(p),
        ...(p ? { breadcrumb: { "@id": url + "#fil" } } : {}),
        ...(p?.slug === "faq"
          ? {
              mainEntity: faq.map(([name, text]) => ({
                "@type": "Question",
                name,
                acceptedAnswer: { "@type": "Answer", text },
              })),
            }
          : article
            ? { mainEntity: { "@id": url + "#article" } }
            : service
              ? { mainEntity: { "@id": service["@id"] } }
              : {}),
        url,
        name: meta(p).title,
        inLanguage: locale + "-CH",
        description: meta(p).description,
        isPartOf: { "@id": club.origin + "/#site" },
        about: { "@id": entity["@id"] },
      },
    ],
  };
}
