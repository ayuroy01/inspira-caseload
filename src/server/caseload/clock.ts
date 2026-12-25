import { COUNSELOR_TIME_ZONE } from "@/lib/config";
import { todayIn } from "@/lib/dates";

export const counselorToday = () => todayIn(COUNSELOR_TIME_ZONE);
