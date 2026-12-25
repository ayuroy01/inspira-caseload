import "server-only";
import { cache } from "react";
import { isUnstorable } from "@/server/api";
import { getDb } from "@/server/db";
import { counselorToday } from "./clock";
import { getStudentDetail } from "./student-detail";

/** Loaded once per request, for both the title and the page. */
export const loadStudent = cache(async (id: string) =>
  isUnstorable(id) ? null : getStudentDetail(getDb(), id, counselorToday()),
);
