import { clubArea } from "../lib/facility.ts";
import editorial from "../editorial/catalog.json" with { type: "json" };
export const english: Record<string, [title: string, description: string]> = {
  ...Object.fromEntries(
    editorial.map(({ slug, en }) => [
      slug,
      [en[0] + " | L’Usine Geneva", en[1]] as [string, string],
    ]),
  ),
  "": [
    "L’Usine Sports Club Geneva | Gym, personal training and spa",
    "Train in a former private bank on Rue Bovy-Lysberg in Geneva. Discover Pilates, yoga, indoor cycling, private boxing sessions and the spa at L’Usine.",
  ],
  abonnements: [
    "Gym memberships and options | L’Usine Geneva",
    "Compare access hours and membership lengths for Full Peak and Off Peak at L’Usine in Geneva, then ask reception for prices and optional extras.",
  ],
  "le-club": [
    "Inside L’Usine | A four-storey gym in central Geneva",
    `Explore ${clubArea("en")} across four floors at L’Usine in Geneva, from the weights room and indoor cycling studio to the sauna and steam room.`,
  ],
  cours: [
    "Fitness classes in Geneva | L’Usine",
    "Explore eight disciplines at L’Usine in Geneva, from group yoga and indoor cycling to private boxing and Reformer Pilates sessions by appointment.",
  ],
  "cours/cycling": [
    "Indoor cycling classes in Geneva | Bike at L’Usine",
    "Get ready for your first indoor cycling class at L’Usine in Geneva. Learn how to set up your bike and check the timetable for upcoming Bike sessions.",
  ],
  "cours/pilates": [
    "Mat Pilates classes in Geneva | L’Usine",
    "Find mat Pilates classes at L’Usine in Geneva, explore Pilates Dynamique and Pilates Burn, and see how to book private sessions in the Reformer studio.",
  ],
  "cours/reformer": [
    "Private Reformer Pilates in Geneva | L’Usine",
    "Book Reformer Pilates with Ruth at L’Usine in Geneva. Choose a private session for one or two people, with instruction in French or English.",
  ],
  "cours/yoga": [
    "Yoga and stretching classes in Geneva | L’Usine",
    "Compare Gentle Yoga, Vinyasa Yoga and stretching classes at L’Usine in Geneva. Find a style that suits you and check the group timetable.",
  ],
  "cours/force": [
    "Strength training classes in Geneva | L’Usine",
    "Choose a strength class at L’Usine in Geneva using weights, resistance bands or your own body weight. Compare the exercises and find class times.",
  ],
  "cours/danse": [
    "Dance classes in Geneva | Ballet and Modern Jazz at L’Usine",
    "Try ballet-inspired Swan Lake or Modern Jazz with Daniele at L’Usine in Geneva. Both classes welcome beginners to the club’s parquet dance studio.",
  ],
  "cours/cardio": [
    "Group cardio classes in Geneva | L’Usine",
    "Build endurance at L’Usine in Geneva. Compare treadmill running, circuit training and martial arts-inspired cardio, then find your next group class.",
  ],
  "cours/boxe": [
    "Boxing coaching in Geneva | L’Usine",
    "Prepare for your first private boxing session at L’Usine in Geneva. Work on footwork, balance and guard with a coach or ask about group classes.",
  ],
  coaching: [
    "Personal training in Geneva | L’Usine",
    "Explore personal training at L’Usine in Geneva, from an InBody assessment and one-to-one coaching to small group circuits and race preparation.",
  ],
  "coaching/individuel": [
    "One-to-one personal training in Geneva | L’Usine",
    "Plan your first one-to-one session with a personal trainer at L’Usine in Geneva. Discuss your goals, take an InBody scan and choose a session or pack.",
  ],
  "coaching/bilan": [
    "InBody body composition assessment in Geneva | L’Usine",
    "Prepare for an InBody assessment with a coach at L’Usine in Geneva. See where to find your muscle mass, body fat and hydration results in the app.",
  ],
  "coaching/running": [
    "Road and trail running coaching in Geneva | L’Usine",
    "Train for a road or trail race with a running coach at L’Usine in Geneva. Bring your race date, distance and course profile to plan your sessions.",
  ],
  "coaching/petit-groupe": [
    "Small group personal training in Geneva | L’Usine",
    "Prepare for a small group circuit at L’Usine in Geneva. Learn how your coach adjusts weights and repetitions at each station for every participant.",
  ],
  equipe: [
    "Meet our coaches and instructors | L’Usine Geneva",
    "Find English-speaking personal trainers near Cirque in Geneva. Choose your coach at L’Usine by language and speciality, from strength training to Pilates.",
  ],
  "bien-etre": [
    "Sauna, hammam and spa treatments in Geneva | L’Usine",
    "Check sauna and hammam opening hours at L’Usine in Geneva, find out how to book a single spa visit and explore Kobido and cupping treatments.",
  ],
  "bien-etre/kobido": [
    "Kobido Japanese facial massage in Geneva | L’Usine",
    "Compare 60- and 90-minute Kobido Japanese facial massages at L’Usine in Geneva, or ask reception about a series of four or eight treatments.",
  ],
  "bien-etre/cupping": [
    "Cupping massage in Geneva | L’Usine",
    "Plan a cupping massage with Gaël or Adrien at L’Usine in Geneva. Find out how the session starts and how to arrange a time with reception.",
  ],
  visite: [
    "Request a visit to L’Usine Sports Club in Geneva",
    "Plan a visit to L’Usine in Geneva. Suggest a time to reception and choose which areas you’d like to see, from the fitness studios to the spa.",
  ],
  planning: [
    "Group fitness class timetable | L’Usine Geneva",
    "Browse classes at L’Usine in Geneva by day and discipline. Check start times, then book in the L’Usine app or sign in to the members’ area online.",
  ],
  contact: [
    "Directions and opening hours | L’Usine Geneva",
    "Check opening hours, call reception or find your way to L’Usine on Rue Bovy-Lysberg in Geneva from the nearby Cirque and Théâtre stops.",
  ],
  application: [
    "L’Usine Geneva app | Class timetable and bookings",
    "Download L’Usine Sports Club on iPhone or Android to manage class bookings and track workouts in Geneva, or book online through the members’ area.",
  ],
  faq: [
    "Frequently asked questions | L’Usine Geneva",
    "Planning your first visit to L’Usine in Geneva? Get answers about trial classes, membership options, towels, spa access and booking without the app.",
  ],
  entreprises: [
    "Corporate fitness and team building in Geneva | L’Usine",
    "Organise a half-day fitness event with L’Usine coaches in Geneva for up to 20 colleagues at the club or 50 at your workplace. Ask for a quote.",
  ],
  location: [
    "Studio and event space hire in Geneva | L’Usine",
    "Hire a 90 m² studio at L’Usine in Geneva for workshops and receptions. The room has parquet flooring, mirrors and space for up to 100 standing guests.",
  ],
};
