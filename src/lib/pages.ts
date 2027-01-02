import { clubArea } from "./facility.ts";
import editorial from "../editorial/catalog.json" with { type: "json" };
export type Page = {
  slug: string;
  name: string;
  pic: string;
  intro: string;
  detail: string;
  related: string[];
  category?: string;
  published?: string;
  revised?: string;
};
function page(
  slug: string,
  name: string,
  pic: string,
  intro: string,
  detail: string,
  related: string[],
): Page {
  return { slug, name, pic, intro, detail, related };
}
function course(
  id: string,
  name: string,
  category: string,
  intro: string,
  detail: string,
  other: string,
): Page {
  return {
    ...page("cours/" + id, name, id, intro, detail, [
      "cours/" + other,
      "coaching",
      "visite",
    ]),
    category,
  };
}
export const courses = [
  course(
    "cycling",
    "Cycling",
    "Cardio",
    "Dans la pénombre du studio, le coach donne le tempo. Vous réglez vous-même la résistance du vélo.",
    "Vous cherchez le cours de spinning ? Dans le planning, il s’appelle « Bike ». Vous choisissez votre vélo en réservant dans l’espace membre.",
    "cardio",
  ),
  course(
    "yoga",
    "Yoga & Stretch",
    "Mobilité",
    "Au sol ou debout, les postures s’enchaînent au rythme du souffle. Les séances de stretching laissent davantage de temps aux étirements.",
    "Sur le planning, les cours de Stretch vous permettent de travailler la mobilité d’une zone du corps à la fois.",
    "pilates",
  ),
  course(
    "force",
    "Renforcement",
    "Force",
    "Selon le cours, vous travaillez avec des haltères, des élastiques ou simplement au poids du corps.",
    "Pour commencer, cherchez U Sculpt dans le planning. Le coach vous aidera à choisir les premières charges en fonction de vos habitudes.",
    "reformer",
  ),
  course(
    "boxe",
    "Boxe",
    "Cardio",
    "En cours particulier, votre coach corrige vos appuis et vous montre comment revenir en garde après chaque coup.",
    "Quand un cours de boxe figure au planning collectif, vous pouvez le rejoindre même si vous débutez. La réception peut vous aider à choisir vos premiers gants.",
    "force",
  ),
  course(
    "danse",
    "Danse",
    "Danse",
    "Sur le parquet du studio, Swan Lake reprend les pas du ballet. En Modern Jazz, on joue avec les accents de la musique.",
    "Vous pouvez débuter dans les deux cours. Si vous hésitez, demandez à la réception quelle chorégraphie chaque groupe travaille en ce moment.",
    "yoga",
  ),
  course(
    "cardio",
    "Cardio training",
    "Cardio",
    "On change de pas et d’allure au fil du cours. Les efforts courts alternent avec des enchaînements plus longs pour travailler l’endurance.",
    "Si vous aimez suivre la musique à vélo, regardez aussi les cours de cycling.",
    "cycling",
  ),
  course(
    "pilates",
    "Pilates au sol",
    "Mobilité",
    "Sur un tapis, on coordonne la respiration et le mouvement. Le coach guide le placement du bassin, du buste et des épaules.",
    "Retrouvez notamment Pilates Dynamique et Pilates Burn au planning. Les séances sur machine se déroulent dans le studio Reformer et se réservent séparément.",
    "reformer",
  ),
  course(
    "reformer",
    "Pilates Reformer",
    "Force",
    "Sur le chariot du Reformer, un ressort peut vous aider à revenir ou rendre la poussée plus exigeante. Ruth règle la résistance avec vous au fil des exercices.",
    "Les séances en solo ou en duo sont en supplément. La réception vous indique le prix et les créneaux avant toute réservation.",
    "pilates",
  ),
];
export const pages: Page[] = [
  page("essai", "Essayer un cours à Genève", "cycling", "Choisissez un cours et une date ou demandez conseil à la réception. L’équipe vous indique le prix et les places disponibles avant que vous décidiez.", "", ["cours", "planning", "visite"]),
  page("agenda", "Agenda du club", "groupe", "Retrouvez ici les dates des ateliers, des sorties et des rencontres de L’Usine à Genève. Pour les cours réguliers, consultez le planning.", "", ["planning","contact"]),
  ...editorial.map(({ slug, fr, pic, related, published, revised }) => ({
    ...page(slug, fr[0], pic, fr[1], fr[2], related ? [related] : []), published, revised
  })),
  page(
    "abonnements",
    "Abonnements",
    "lumiere",
    "Comparez les horaires et les durées de Full Peak et Off Peak.",
    "",
    ["visite", "planning", "faq"],
  ),
  page(
    "le-club",
    "Le club",
    "plateau",
    `À deux pas du Grand Théâtre de Genève, L’Usine occupe ${clubArea("fr")} sur quatre étages. Le club réunit un plateau de musculation, un studio de cycling et un spa avec sauna et hammam.`,
    "En 2008, L’Usine a ouvert ici son premier club hors de France. Les architectes ont conservé la pierre, les poutres et les balustrades de l’ancienne banque privée.",
    ["cours", "coaching", "bien-etre", "equipe", "entreprises", "location"],
  ),
  page(
    "cours",
    "Cours",
    "cours",
    "Les cours collectifs de L’Usine à Genève.",
    "",
    ["planning"],
  ),
  ...courses,
  page(
    "planning",
    "Planning",
    "cycling",
    "Consultez les horaires ici. Pour réserver, ouvrez Cours dans l’application L’Usine ou utilisez l’espace membre web.",
    "Pas encore membre ? Appelez-nous pour choisir votre premier cours.",
    ["application", "cours", "contact"],
  ),
  page(
    "coaching",
    "Coaching",
    "coach",
    "En coaching individuel, le premier rendez-vous commence par un entretien et un bilan InBody. Apportez votre programme si vous en avez un. Le coach regarde avec vous quels exercices garder et comment les répartir dans la semaine.",
    "Vous préférez venir à plusieurs ? En petit groupe, chacun suit le même circuit avec des charges adaptées. Pour connaître le tarif, précisez à la réception combien vous serez et à quel moment vous aimeriez venir.",
    [
      "coaching/individuel",
      "coaching/petit-groupe",
      "coaching/running",
      "coaching/bilan",
      "equipe",
      "entreprises",
    ],
  ),
  page(
    "coaching/individuel",
    "Coaching individuel",
    "plateau",
    "Le premier rendez-vous commence par un entretien et une mesure InBody. Vous faites le point avec votre coach sur vos habitudes et le temps que vous avez pour vous entraîner.",
    "Indiquez à la réception votre objectif, vos horaires et la langue souhaitée. Les séances peuvent se prendre à l’unité ou en pack. Vous préparez une course ? Apportez la date et le profil du parcours. Si vous reprenez le sport, partez plutôt de votre emploi du temps et des moments que vous pouvez libérer chaque semaine.",
    ["equipe", "coaching/bilan", "coaching/petit-groupe"],
  ),
  page(
    "coaching/petit-groupe",
    "Petit groupe",
    "equipe",
    "Vous faites le même circuit à plusieurs. À chaque atelier, le coach peut changer la charge ou le nombre de répétitions pour chacun.",
    "Sur les créneaux encadrés, le rythme est soutenu. Pour un premier circuit, précisez à la réception combien vous êtes et si vous vous entraînez déjà ensemble. L’espace est aussi en libre accès à certaines heures.",
    ["coaching/individuel", "cours/force", "entreprises"],
  ),
  page(
    "coaching/running",
    "Running",
    "running",
    "Quelle distance allez-vous courir et à quelle date ? Votre coach part de ces deux repères pour préparer votre programme.",
    "Pour préparer un trail avec Maxime, apportez le profil du parcours et le détail de vos dernières sorties. Le dénivelé compte autant que la distance pour choisir les exercices.",
    ["coaching/individuel", "cours/force"],
  ),
  page(
    "coaching/bilan",
    "Bilan InBody",
    "bilan",
    "Le bilan InBody mesure notamment votre masse musculaire, votre masse grasse et votre hydratation. Retrouvez ces repères dans votre espace personnel sur l’app.",
    "Le bilan fait partie de la première séance de coaching individuel. Venez avec un aperçu de votre semaine et une idée de ce que vous aimeriez essayer au club. Avec le coach, vous verrez où placer une séance de renforcement ou un jour de repos.",
    ["application", "coaching/individuel"],
  ),
  page(
    "equipe",
    "Les coachs",
    "equipe",
    "Maxime prépare les coureurs pour le trail. Pour le Pilates sur Reformer, c’est Ruth que vous retrouverez au studio.",
    "Gaël et Sébastien donnent aussi des cours particuliers en anglais. Les séances ont lieu au club, à deux pas de l’arrêt Cirque.",
    ["coaching", "cours"],
  ),
  page(
    "bien-etre",
    "Bien-être",
    "sauna",
    "Vous pouvez venir à L’Usine juste pour le sauna et le hammam. Pour une entrée ponctuelle, passez à la réception. Vous y trouverez aussi les draps de bain.",
    "En semaine, le spa est ouvert de 07:30 à 22:00. Le week-end, il ouvre à 09:00 et ferme à 20:00 le samedi et à 18:00 le dimanche.",
    ["bien-etre/kobido", "bien-etre/cupping"],
  ),
  page(
    "bien-etre/kobido",
    "Kobido",
    "kobido",
    "Un massage japonais du visage qui alterne des gestes légers et des mouvements plus rythmés.",
    "Le soin classique dure une heure. Pour prendre un peu plus de temps, la séance de 90 minutes comprend un double démaquillage à l’huile de yuzu et aux graines de lotus, puis un moment de repos avec une serviette chaude. Deux cures existent aussi, Kagayaki en quatre séances et Shūchū en huit. Indiquez la durée ou la cure souhaitée à la réception.",
    ["bien-etre", "visite"],
  ),
  page(
    "bien-etre/cupping",
    "Cupping",
    "cupping",
    "À L’Usine, Gaël et Adrien pratiquent le massage par ventouses. La séance commence par le choix des zones à travailler.",
    "Les ventouses créent une aspiration au contact de la peau. Pour préparer votre venue, indiquez à la réception si vous souhaitez voir Gaël ou Adrien. Avant la séance, échangez directement avec lui sur le déroulement du massage et les précautions à prendre.",
    ["bien-etre", "contact"],
  ),
  page(
    "bien-etre/spa",
    "Sauna et hammam à Genève",
    "hammam",
    "Le spa de L’Usine se trouve sous les voûtes d’une ancienne banque, rue Bovy-Lysberg, à deux pas du Grand Théâtre. Il réunit un sauna et un hammam, ouverts aux membres comme aux visiteurs sans abonnement.",
    "En semaine, le sauna et le hammam ouvrent à 07:30 et ferment à 22:00. Le samedi, ils sont ouverts de 09:00 à 20:00 et le dimanche de 09:00 à 18:00. Pour un jour férié, vérifiez les horaires auprès de la réception.",
    ["bien-etre/kobido", "bien-etre/cupping", "abonnements"],
  ),
  page(
    "visite",
    "Visiter le club",
    "comptoir",
    "Choisissez le moment où vous aimeriez vous entraîner pour voir le club à cette heure-là. La réception vous proposera un horaire précis.",
    "",
    ["le-club", "faq"],
  ),
  page(
    "contact",
    "Accès et horaires",
    "comptoir",
    "À Genève, descendez à Cirque ou à Théâtre. L’entrée du club donne sur la rue Bovy-Lysberg.",
    "Vous venez un jour férié ? Appelez la réception pour vérifier les horaires.",
    ["visite", "faq"],
  ),
  page(
    "application",
    "L’application",
    "club",
    "Sur iPhone et Android, retrouvez le planning, vos réservations et le suivi de vos entraînements dans L’Usine Sports Club.",
    "Consultez les places disponibles, annulez une réservation ou rejoignez la liste d’attente. Pour vos séances individuelles, retrouvez les créneaux du coach et vos crédits. Pour vous inscrire à un cours collectif, ouvrez « Cours », choisissez le jour puis la séance et touchez « S’inscrire ». Sur ordinateur, vous pouvez aussi réserver depuis votre espace membre.",
    ["planning", "contact"],
  ),
  page(
    "faq",
    "Questions fréquentes",
    "studio",
    "Les réponses utiles avant une première séance à L’Usine.",
    "",
    ["contact", "visite"],
  ),
  page(
    "entreprises",
    "Entreprises",
    "cours",
    "Pour une demi-journée de sport à Genève, nous accueillons jusqu’à 20 personnes au club. Dans vos locaux, nos coachs peuvent encadrer jusqu’à 50 personnes.",
    "Pour préparer votre devis, indiquez la date envisagée, le nombre de participants et le temps dont vous disposez. Précisez si le groupe compte des débutants et si vous souhaitez prolonger la séance par un repas.",
    ["location", "coaching/petit-groupe"],
  ),
  page(
    "location",
    "Location d’espaces",
    "parquet",
    "Rue Bovy-Lysberg, la salle de 90 m² accueille jusqu’à 100 personnes debout. Parquet, miroirs et jeux de lumière permettent de passer d’un atelier à une réception.",
    "Mercredi, samedi et dimanche après-midi. Précisez la date, le nombre de personnes et la disposition souhaitée pour connaître la capacité assise.",
    ["entreprises", "contact"],
  ),
];
export const bySlug = new Map(pages.map((p) => [p.slug, p]));
export function get(slug: string) {
  const p = bySlug.get(slug);
  if (!p) throw Error("Page absente " + slug);
  return p;
}
