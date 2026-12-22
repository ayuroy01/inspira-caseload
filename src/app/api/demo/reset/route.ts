import { endpoint } from "@/server/api";
import { counselorToday } from "@/server/caseload/clock";
import { getDb } from "@/server/db";
import { resetDemoData } from "@/server/demo/reset";

/**
 * Open to anyone on purpose: the demo has no login and no real data. Also runs
 * every night (see vercel.json), so edits go and dates stay current.
 */
export const POST = endpoint(() => resetDemoData(getDb(), counselorToday()));
