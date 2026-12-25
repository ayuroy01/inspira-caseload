import { listOf, shortDate } from "@/lib/words";

type Answer = { finished: { id: string; title: string }[] };

/** "Essay saved. Also ticked off: Personal statement, second draft." */
export const andTickedOff = (words: string) => (data: unknown) => {
  const { finished } = data as Answer;
  return finished.length > 0
    ? `${words} Also ticked off: ${listOf(finished.map(({ title }) => title))}.`
    : words;
};

/** The same tasks by id, so undo can put them back on the list. */
export const tickedOff = (data: unknown): string[] =>
  (data as Answer).finished.map(({ id }) => id);

export const andNextDue = (words: string, day: string | null, today: string) =>
  day ? `${words} Next version due ${shortDate(day, today)}.` : words;
