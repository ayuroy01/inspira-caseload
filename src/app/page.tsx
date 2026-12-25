import { WeekReview } from "@/components/week/week-review";
import { getCaseload } from "@/server/caseload/caseload";
import { counselorToday } from "@/server/caseload/clock";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

export default async function ThisWeekPage() {
  const today = counselorToday();
  return (
    <WeekReview caseload={await getCaseload(getDb(), today)} today={today} />
  );
}
