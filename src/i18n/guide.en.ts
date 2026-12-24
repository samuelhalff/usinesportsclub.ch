import { coaches as roster, tips as sections } from "../lib/guide.ts";

import { tipId as canonicalId } from "../lib/guide.ts";

export const faq = [
  [
    "Can I try a class before joining?",
    "Select “Trial” on the timetable to request a place or call 022 319 60 30. Reception will confirm whether you can try that class and how much it costs.",
    "planning",
  ],
  [
    "What does an L’Usine membership include?",
    "Full Peak and Off Peak include group classes by reservation, the sauna, the steam room and towels. Both are available for 1, 3, 6 or 12 months. Full Peak also offers a weekly option or no minimum term. Ask reception for prices, including extras such as personal training, Reformer sessions and locker rental.",
    "abonnements",
  ],
  [
    "How can I visit the club?",
    "Call 022 319 60 30 or suggest a time on the Visit page. Reception will confirm your appointment.",
    "visite",
  ],
  [
    "How do I book without installing the app?",
    "Open the members’ area in a browser on your phone or computer. Sign in, choose the day and select your class. Reception can also talk you through it over the phone.",
    "member",
  ],
  [
    "Do I book Reformer and mat Pilates the same way?",
    "You’ll find mat Pilates on the group timetable. For a Reformer session for one or two people, call reception on 022 319 60 30 for Ruth’s availability and prices.",
    "cours/reformer",
  ],
  [
    "Can I come just for the spa?",
    "Yes, you can buy a single spa entry. The spa opens from 07:30 to 22:00 on weekdays, 09:00 to 20:00 on Saturdays and 09:00 to 18:00 on Sundays. Check public holiday hours before you visit.",
  ],
  [
    "Do I need to bring a towel?",
    "Pick up a gym towel and a bath towel for the shower or spa at the club entrance.",
  ],
  [
    "Where do I leave my towel after training?",
    "Please return it to reception on your way out. There are no laundry baskets in the changing rooms.",
  ],
  [
    "How much does it cost to join?",
    "The membership terms specify a CHF 99 joining fee on top of your first membership payment. Members can check prices in the app’s shop. To compare Full Peak and Off Peak, tell reception when you usually train. Call 022 319 60 30 or request a quote on the Memberships page.",
    "abonnements",
  ],
  [
    "Can we organise a session for our company?",
    "Yes. Our team can come to your workplace or welcome you to the club on Rue Bovy-Lysberg. At the club, you can follow your session with a spa visit or a meal.",
  ],
  [
    "Where can I try Reformer Pilates in Geneva?",
    "L’Usine’s studio is at 3–5 Rue Bovy-Lysberg, near the Cirque tram stop. Book a private Reformer session for one or two people by appointment. For group mat Pilates, check the timetable.",
    "cours/reformer",
  ],
  [
    "Can I pause my membership while I’m away?",
    "With the Flex option, you can pause your membership for three weeks to six months. Check the terms of your membership with reception before you leave.",
    "abonnements",
  ],
  [
    "Can I train with an English-speaking coach near Cirque?",
    "Yes. Choose English and your preferred activity on the team page. Gaël and Sébastien both offer personal training in English at L’Usine, near the Cirque tram stop in Geneva.",
    "equipe",
  ],
  [
    "How do I get to L’Usine by public transport?",
    "Take tram 15 to Cirque or bus 3 to Bovy-Lysberg. The entrance is at 3–5 Rue Bovy-Lysberg in Geneva, a short walk from the Grand Théâtre.",
    "contact",
  ],
  [
    "When is the gym quietest?",
    "It depends on the day and which classes are on. Tell reception when you’re free and the team can suggest a quieter time. If you’re comparing gyms in Geneva, come by when you’d normally work out to see how busy it gets.",
    "visite",
  ],
  [
    "Can I work out without a personal trainer?",
    "Yes. You can follow your own programme in the weights room at L’Usine. Personal training is optional and you book it when you want it.",
    "le-club",
  ],
];

export const qualifications: Record<string, string> = {
  maxime: "FISAF Fitness Instructor and Personal Trainer",
  coline: "Fitness Trainer, Personal Trainer and Pilates Instructor",
  ruth: "French state diploma in fitness instruction (Brevet d’État)",
  gael: "STAPS degree in sports coaching",
  adrien: "STAPS degree and BPJEPS in fitness and strength training",
  leonie: "BPJEPS in strength training, weightlifting and group exercise",
  petra: "Yoga Suisse YCH and Yoga UEY diplomas",
  sergio: "CFC APAPAS",
  sebastien: "STAPS degree and French fitness instructor qualification",
  mateo: "CFC APAPAS",
  elodie: "200-hour yoga teacher training, prenatal and postnatal yoga",
};

const profiles: Record<string, [role: string, languages: string]> = {
  ruth: [
    "Private Reformer Pilates sessions for one or two people.",
    "French, English",
  ],
  gael: [
    "Head coach, specialising in sports conditioning and posture.",
    "French, English",
  ],
  adrien: [
    "From bike to mat, Adrien teaches Bike, U Sculpt and U Crunch.",
    "French, English",
  ],
  petra: [
    "Gentle Yoga, Yin and Nidra. Petra trained with Yoga Suisse.",
    "French, English, Italian, German, Czech, Russian",
  ],
  maxime: [
    "Road and trail running. You’ll also find Maxime teaching Bike and U Run.",
    "French, English, Italian",
  ],
  leonie: [
    "Léonie teaches Body Combat and cross-training, as well as classes in the Bike studio.",
    "French",
  ],
  coline: [
    "Personal trainer, Pilates teacher and ski instructor.",
    "French, English, Italian",
  ],
  daniele: [
    "Daniele trained at Geneva Dance Center. He teaches Swan Lake and Modern Jazz as well as U Sculpt, U Crunch and U Stretch.",
    "French, Italian",
  ],
  sebastien: [
    "Sébastien focuses on core strength and building muscle in one-to-one sessions.",
    "French, English",
  ],
  mateo: ["Matéo teaches Bike, TRX and cross-training.", "French, English"],
  elodie: [
    "Élodie teaches Vinyasa and Yin yoga as well as De Gasquet Pilates.",
    "French, English, Spanish",
  ],
  sergio: [
    "Sergio coaches TRX and indoor cycling. He also teaches Pilates Dynamique, U Strength and Conditioning.",
    "French, English, Spanish",
  ],
};

export const coaches = roster.map(([id, name, , , link]) => [
  id,
  name,
  ...profiles[id],
  link,
]);

// The timetable matches class titles verbatim. Only editorial headings change.
const headings: Record<string, string> = {
  "Sur le vélo": "On the bike",
  "Dans le studio": "In the studio",
  "Pour commencer": "Getting started",
  "Avec Daniele": "With Daniele",
  "Au sac": "On the punchbag",
  "En individuel": "One-to-one",
  "Sur machine": "On the Reformer",
  "Seul ou en duo": "Solo or with a partner",
  "Une première séance": "Your first session",
};

// Fragment IDs must survive switching languages, even when editorial headings change.
const originalHeading = new Map(
  Object.entries(headings).map(([fr, en]) => [en, fr]),
);
export const tipId = (label: string) =>
  canonicalId(originalHeading.get(label) ?? label);

const notes: Record<string, Record<string, string>> = {
  cycling: {
    "Sur le vélo":
      "Adjust the resistance by hand. Two riders can follow the same beat at different intensities.",
    Bike: "Bring water and arrive a few minutes early to set up your bike.",
    "Dans le studio":
      "Ride to music in low light on virtual routes by Spivi. Adrien and Maxime are among our Bike coaches.",
  },
  force: {
    "U Sculpt":
      "Work your whole body with resistance bands and light dumbbells.",
    "Body Pump":
      "Perform sets with a barbell in time to the music. Choose your weight for each exercise.",
    "U Crunch": "A class dedicated to your abs, taught by Adrien and Daniele.",
    Booty:
      "This class focuses on the glutes. For a session that also works the arms and back with resistance bands, try U Sculpt.",
    "Cross Training":
      "Work several muscle groups with a mix of exercises. Wear shoes that feel stable as you shift your weight.",
    "U Fit RX":
      "Train in a small group using TRX suspension straps and your own body weight for resistance.",
    "U Fit RX EVO":
      "Alternate TRX exercises with movements off the straps. The group is larger than in U Fit RX.",
    "U Strength":
      "Build strength with bars, weights and bands. Your coach helps you choose a weight and refine your technique.",
  },
  cardio: {
    "Body Combat":
      "String together punches and kicks to the beat. No martial arts experience needed.",
    "U Run":
      "Vary your pace on the treadmill to work on your stride. Maxime also coaches runners outdoors.",
    Conditioning:
      "Move from station to station in a small group, alternating strength exercises with bursts of cardio.",
    Bootcamp:
      "A high-intensity circuit mixing cardio and strength work. Train on your own, in pairs or as a team.",
    "Monday Detox":
      "Start the week with alternating blocks of cardio and strength training. If you’d prefer a run, look for U Run.",
    "Sunday Detox":
      "A Sunday mix of cardio and strength work. Bring indoor trainers and a water bottle.",
    "U Rox":
      "Combine strength and endurance. Set a steady pace for the first exercises so you have energy for the rest.",
    "U Rox & Run":
      "This version of U Rox adds running. Bring trainers you’re comfortable running in.",
  },
  yoga: {
    "Gentle Yoga":
      "A gentle introduction to Hatha Yoga, suitable for beginners.",
    "Stretch Barre":
      "Daniele draws on dance movements to work on mobility at the barre.",
    "Pour commencer":
      "Wear clothes you can move in. If you’re deciding between Yin and Nidra, Petra can explain how they differ.",
    "Abdos Stretch":
      "Combine abdominal work with stretching. Wear comfortable clothes so you can move easily between exercises.",
    "Athletic Flow":
      "An athletic session with flowing transitions. If you’re returning to exercise, ask your coach for variations.",
    "Body Balance":
      "Work on balance, flexibility and strength. Wear clothes that let your shoulders and hips move freely.",
    "Hatha Yoga":
      "Take time to settle into each pose and breathe. For a gentler introduction, try Gentle Yoga.",
    "Sunrise Yoga":
      "An early morning practice. Check the start time on the timetable and allow a few minutes to settle in.",
    "U Stretch":
      "A session dedicated to stretching and mobility. Wear clothes that allow a full range of movement.",
    "Vinyasa Yoga":
      "Your breath sets the pace as you move between poses. Let the teacher know before class if you’re new to yoga.",
  },
  danse: {
    "Swan Lake":
      "An introduction to the lines and arm movements of classical ballet.",
    "Modern Jazz":
      "Change direction, catch an accent in the music and repeat the sequence together.",
    "Avec Daniele":
      "Daniele teaches in French and Italian. Wear clothes that let your legs move freely.",
  },
  boxe: {
    Boxe: "Start with your guard and footwork. Your coach shows you how to stay balanced as you punch.",
    "Au sac":
      "Practise combinations on the bag and find your range before returning to guard.",
    "En individuel":
      "Tell your coach which moves you’d like to practise so you can work through a combination at your own pace.",
    "Fight Club":
      "Work on accuracy with a coach using a skipping rope, punchbag and focus pads. This group class welcomes beginners. Book ahead when a date is announced.",
  },
  pilates: {
    "Pilates Flow":
      "On the mat, flow from one movement to the next with your breath.",
    "Pilates De Gasquet":
      "Focus on pelvic alignment and coordinate abdominal work with your breathing.",
    "Sur machine":
      "Try the spring-loaded carriage of the Reformer in a private session for one or two people, by appointment.",
    "Pilates Burn":
      "A physically demanding Pilates session. Keep your focus on alignment as your muscles tire.",
    "Pilates Dynamique":
      "A brisk, rhythmic Pilates practice. Sergio is one of the coaches who teach this class.",
  },
  reformer: {
    "Seul ou en duo":
      "Come with a partner or book a one-to-one session. Tell us which you’d prefer when you enquire.",
    "Dans le studio":
      "Press your foot against the bar to push the carriage away. Slow the return to resist the pull of the springs.",
    "Une première séance":
      "Ruth teaches in French and English. Let her know if you’re new to the Reformer and wear close-fitting clothes that stretch.",
  },
};

export const tips: Record<string, string[][]> = Object.fromEntries(
  Object.entries(sections).map(([slug, entries]) => [
    slug,
    entries.map(([name]) => {
      const note = notes[slug]?.[name];
      if (!note)
        throw Error("Missing English class note: " + slug + "/" + name);
      return [headings[name] ?? name, note];
    }),
  ]),
);

export const formats: Record<string, string> = {
  "Sunday Detox": "Cardio and strength training",
  "U Sculpt": "Resistance band training",
  "U Crunch": "Abdominal exercises",
  "U Stretch": "Mobility and stretching",
  "Swan Lake": "Classical ballet",
  Bike: "Indoor cycling",
  "Body Pump": "Barbell training",
  "Body Combat": "Martial arts-inspired cardio",
  "U Run": "Treadmill running",
  "U Rox": "Strength and endurance",
  "U Fit RX": "TRX suspension training",
  "U Fit RX EVO": "TRX and strength training",
  Bootcamp: "High-intensity circuits",
  "Monday Detox": "Cardio and strength training",
  "Gentle Yoga": "Gentle Hatha Yoga",
  "Stretch Barre": "Stretching at the barre",
  "Modern Jazz": "Jazz dance",
  Booty: "Glute training",
  Conditioning: "Circuit training",
  "Pilates De Gasquet": "Posture and breathing",
  "U Strength": "Strength training",
};
