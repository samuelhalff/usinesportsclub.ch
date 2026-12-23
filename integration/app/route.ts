// Ne pas inclure les inscriptions, noms complets ou champs Odoo dans le contrat public.
import { connection } from "next/server";
import { dayKey } from "@/lib/format";
import { cacheLife, cacheTag } from "next/cache";
import { addDays, zurichToUtc } from "@/lib/session-rules";
import { listSessions, PLANNING_TAG } from "@/lib/sessions";
import { packCreditFor } from "@/lib/credit-rules";
import { includedKindFor } from "@/lib/included-rules";
import names from "./public-first-names.json";
import activities from "./public-activities.json";

// Same query and invalidation tag as the member calendar. Keep the read time with the rows.
async function snapshot(day: string) {
  "use cache";
  cacheLife({ stale: 15, revalidate: 20, expire: 60 });
  cacheTag(PLANNING_TAG);
  const updated = new Date().toISOString();
  const slots = await listSessions({
    from: zurichToUtc(day),
    to: zurichToUtc(addDays(day, 7)),
  });
  return { updated, slots };
}

export async function GET() {
  await connection();
  if (process.env.PUBLIC_GROUP_TIMETABLE === "0") {
    return new Response(null, { status: 404 });
  }
  try {
    const now = new Date();
    const first = dayKey(now);
    const { updated, slots } = await snapshot(first);
    const sessions = slots.flatMap(({ activity, start, end, coach }) => {
      if (
        start <= now ||
        !(end > start && end.getTime() - start.getTime() <= 10800000) ||
        packCreditFor(activity) ||
        includedKindFor(activity)
      )
        return [];
      const name = activity.replace(/ (30|45|60|90) min$/, "");
      if (/[\r\n]/.test(activity) || !Object.hasOwn(activities, name))
        return [];
      const first = coach.trim().split(" ")[0];
      return [
        {
          name: activity,
          instructor: names.includes(first) ? first : null,
          slug: activities[name as keyof typeof activities],
          start: start.toISOString(),
          end: end.toISOString(),
        },
      ];
    });
    return Response.json(
      { updated, sessions },
      {
        headers: {
          "Cache-Control": "public, max-age=0, s-maxage=15, must-revalidate",
          "X-Robots-Tag": "noindex",
        },
      },
    );
  } catch {
    return new Response(null, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
