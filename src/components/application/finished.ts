import type { ApiRequest } from "@/lib/send";
import { listOf } from "@/lib/words";

type Answer = { finished: { id: string; title: string }[] };

/** "Essay saved. Also ticked off: Personal statement, second draft." */
export const andTickedOff = (words: string) => (data: unknown) => {
  const { finished } = data as Answer;
  return finished.length > 0
    ? `${words} Also ticked off: ${listOf(finished.map(({ title }) => title))}.`
    : words;
};

/** Puts those tasks back on the list, for undo. */
export const reopenTasks = (data: unknown): ApiRequest[] =>
  (data as Answer).finished.map(({ id }) => ({
    method: "PATCH",
    path: `/api/tasks/${id}`,
    body: { isDone: false },
  }));
