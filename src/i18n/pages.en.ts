import { clubArea } from "../lib/facility.ts";
import editorial from "../editorial/catalog.json" with { type: "json" };
import { pages as originals, type Page } from "../lib/pages.ts";

export type { Page };

type Copy = [name: string, intro: string, detail?: string];

// The French catalogue owns routes, images, categories and related links.
const copy: Record<string, Copy> = {
  agenda: ["Club events", "Find upcoming workshops, outings and get-togethers at L’Usine in Geneva. For regular group classes, see the timetable."],
  ...Object.fromEntries(editorial.map(({ slug, en }) => [slug, en as Copy])),
  abonnements: [
    "Memberships",
    "Compare access hours and membership lengths for Full Peak and Off Peak.",
  ],
  "le-club": [
    "The club",
    `A short walk from Geneva’s Grand Théâtre, L’Usine spans ${clubArea("en")} across four floors. You’ll find a weights room, an indoor cycling studio and a spa with a sauna and steam room.`,
    "In 2008, architects turned a former private bank into a gym, keeping the stonework, beams and original balustrades. This was where L’Usine opened its first club outside France.",
  ],
  cours: ["Classes", "Group classes at L’Usine in Geneva."],
  "cours/cycling": [
    "Cycling",
    "We keep the lights low in the cycling studio. Your coach sets the pace and you adjust the resistance on your bike.",
    "Our spin class is called Bike on the timetable. You can choose your bike when you book in the members’ area.",
  ],
  "cours/yoga": [
    "Yoga & stretch",
    "In yoga, your breathing sets the pace as you move between standing poses and floor exercises. In Stretch, you spend longer in each position.",
    "Look for Stretch on the timetable if you’d like to work on mobility one area at a time.",
  ],
  "cours/force": [
    "Strength training",
    "Build strength with dumbbells, resistance bands and bodyweight exercises.",
    "Look for U Sculpt on the timetable. At your first class, tell your coach how you usually train so you can choose a starting weight together.",
  ],
  "cours/boxe": [
    "Boxing",
    "In a private session, your coach watches your footwork and shows you how to bring your hands back up after each punch.",
    "Prefer to train with others? Group boxing classes welcome beginners whenever they’re on the timetable. Ask at reception for help choosing your first pair of gloves.",
  ],
  "cours/danse": [
    "Dance",
    "Both classes take place on the studio’s parquet floor. Swan Lake draws on classical ballet. In Modern Jazz, you learn to pick out the accents in the music as you dance.",
    "Both classes welcome beginners. To help you decide, ask the club which routine each group is working on this week.",
  ],
  "cours/cardio": [
    "Cardio training",
    "The group changes pace throughout the class. Short bursts of footwork alternate with longer sequences to build stamina.",
    "Prefer to pedal? In cycling classes, you follow the beat on a stationary bike.",
  ],
  "cours/pilates": [
    "Mat Pilates",
    "Match your breath to each movement on the mat. Your coach guides the alignment of your pelvis, upper body and shoulders.",
    "Look for Pilates Dynamique and Pilates Burn on the timetable. Sessions on the Reformer take place in a dedicated studio and are booked separately.",
  ],
  "cours/reformer": [
    "Reformer Pilates",
    "On the Reformer, a spring can help bring the carriage back or make it harder to push away. Ruth adjusts the resistance with you as you move through each exercise.",
    "Private sessions for one or two cost extra. Reception will confirm the price and available times before you book.",
  ],
  planning: [
    "Timetable",
    "Check class times here. To book, open “Cours” in the L’Usine app or sign in to the members’ area online.",
    "Thinking of joining? Call us for help choosing your first class.",
  ],
  coaching: [
    "Personal training",
    "Your first one-to-one session starts with a conversation and an InBody assessment. Bring your training plan if you have one. Your coach will help you decide which exercises to keep and where to fit them into your week.",
    "Prefer to train together? In a small group, everyone follows the same circuit with weights adjusted for each person. For a quote, tell reception how many of you are coming and when you’d like to train.",
  ],
  "coaching/individuel": [
    "One-to-one training",
    "Your first session starts with a conversation and an InBody scan. You and your coach talk through your routine and how much time you have to train.",
    "Tell reception your goal, availability and preferred language. You can book a single session or a pack. Training for a race? Bring the date and course profile. If you’re getting back into exercise, think about where training could fit into your week.",
  ],
  "coaching/petit-groupe": [
    "Small group training",
    "Everyone follows the same circuit. At each station, your coach can adjust the weight or the number of repetitions for each person.",
    "Coached sessions move at a brisk pace. When booking your first circuit, tell reception how many people are coming and whether you already train together. You can also use the space independently at certain times.",
  ],
  "coaching/running": [
    "Running",
    "Preparing for a race? A coach can build a training plan around your race date and distance.",
    "For a trail race, bring Maxime the course profile and details of your recent runs. Elevation gain matters as much as distance when choosing exercises.",
  ],
  "coaching/bilan": [
    "InBody assessment",
    "An InBody scan measures your muscle mass, body fat and hydration. You’ll find the results in your profile in the app.",
    "The scan is part of your first session with a personal trainer. Bring a rough outline of your week and tell your coach what you’d like to try. Together you can work out when to fit in a strength session or a rest day.",
  ],
  equipe: [
    "Our coaches",
    "Maxime helps runners prepare for trail races. If you’re here for Reformer Pilates, you’ll meet Ruth in the studio.",
    "Gaël and Sébastien also offer personal training in English. Sessions take place at the club, a short walk from the Cirque tram stop.",
  ],
  "bien-etre": [
    "Wellness",
    "You can come in just for the sauna and steam room. Stop by reception for a single visit and pick up a bath towel there.",
    "The spa is open from 07:30 to 22:00 on weekdays. At weekends we open at 09:00 and close at 20:00 on Saturday and 18:00 on Sunday.",
  ],
  "bien-etre/kobido": [
    "Kobido",
    "A Japanese facial massage that alternates light strokes with brisk, rhythmic movements.",
    "The classic treatment lasts an hour. The 90-minute session includes a double cleanse with yuzu oil and lotus seeds, followed by a rest with a warm towel. You can also book a series of four treatments (Kagayaki) or eight (Shūchū). Tell reception which option you’d like.",
  ],
  "bien-etre/cupping": [
    "Cupping",
    "Gaël and Adrien offer cupping massage at L’Usine. Each session starts with a discussion about the areas you’d like to focus on.",
    "The cups create suction against the skin. Let reception know whether you’d like to see Gaël or Adrien. Before you begin, ask your practitioner to talk you through the massage and any precautions to take.",
  ],
  "bien-etre/spa": [
    "Sauna and steam room in Geneva",
    "The spa at L’Usine sits under the vaulted ceilings of a former bank on Rue Bovy-Lysberg, a short walk from the Grand Théâtre. It has a sauna and a steam room, open to members and to visitors without a membership.",
    "On weekdays the sauna and steam room open at 07:30 and close at 22:00. On Saturday they are open from 09:00 to 20:00, and on Sunday from 09:00 to 18:00. Check public holiday hours with reception before you come.",
  ],
  visite: [
    "Visit the club",
    "Choose the part of the day when you’d like to train. Reception will get in touch to arrange a time for your visit.",
  ],
  essai: ["Try a class in Geneva", "Pick a class and date or ask reception for a recommendation. The team will confirm the price and availability before you decide."],
  contact: [
    "Getting here & opening hours",
    "Get off at Cirque or Théâtre in Geneva. The club entrance is on Rue Bovy-Lysberg.",
    "Visiting on a public holiday? Give reception a call to check opening hours.",
  ],
  application: [
    "The app",
    "Check the timetable, manage bookings and track your workouts with L’Usine Sports Club on iPhone and Android.",
    "See available places, cancel a booking or join the waiting list. For personal training, check your coach’s availability and your remaining credits. To book a group class, open “Cours”, choose a day and a class, then tap “S’inscrire”. On a computer, book through the members’ area.",
  ],
  faq: [
    "Frequently asked questions",
    "What to know before your first session at L’Usine.",
  ],
  entreprises: [
    "Corporate events",
    "We can host up to 20 people at the club for a half-day of sport. If we come to your workplace, we can coach up to 50.",
    "For a quote, send us your preferred date, group size and how much time you have. Let us know if anyone is new to exercise and whether you’d like to stay for a meal afterwards.",
  ],
  location: [
    "Venue hire",
    "Our 90 m² studio on Rue Bovy-Lysberg holds up to 100 standing guests. Parquet flooring, mirrors and adjustable lighting suit everything from workshops to receptions.",
    "Wednesday, Saturday and Sunday afternoons. Tell us your date, guest count and layout so we can confirm seating capacity.",
  ],
};

export const pages: Page[] = originals.map((page) => {
  if (!copy[page.slug]) throw Error("Missing English page: " + page.slug);
  const [name, intro, detail = ""] = copy[page.slug];
  return { ...page, name, intro, detail };
});
export const courses = pages.filter((page) => page.category);
export const bySlug = new Map(pages.map((page) => [page.slug, page]));
export function get(slug: string) {
  const page = bySlug.get(slug);
  if (!page) throw Error("Unknown page: " + slug);
  return page;
}
