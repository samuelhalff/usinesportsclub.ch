import { genevaDate } from "@/lib/calendar";
import { LiveExceptions } from "./exceptions-live";

// The exported HTML and first hydration render use the same calendar date.
// The client then refreshes it, so a long-lived static build stays accurate.
export function Exceptions({
  full = false,
  showHorizon = true,
}: { full?: boolean; showHorizon?: boolean }) {
  return <LiveExceptions initialDate={genevaDate()} full={full} showHorizon={showHorizon} />;
}
