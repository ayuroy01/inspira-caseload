/** A stretch of text that both drafts share, or that only one of them has. */
export type Change = { kind: "same" | "added" | "removed"; text: string };

/** Longer texts than this would keep a phone busy for too long. */
const MAX_WORDS = 2500;

/** With less than this in common, it's a new text and not a changed one. */
const MIN_SHARED = 0.2;

/** This few words in common, between two changes, don't stand on their own. */
const MAX_ISLAND = 3;

/**
 * What changed between two drafts, word by word. Null when they have too
 * little in common for that to be useful.
 *
 * Finds the longest run of words both drafts have in the same order. Whatever
 * isn't in it was removed from the old draft or added to the new one.
 */
export function changesBetween(before: string, after: string): Change[] | null {
  const old = wordsOf(before);
  const now = wordsOf(after);
  const longest = Math.max(old.length, now.length);
  const shortest = Math.min(old.length, now.length);
  if (longest > MAX_WORDS) return null;

  // Kept in one piece, or a word like "I" in a cut opening could be taken for
  // the first word of what follows.
  let ending = 0;
  while (ending < shortest && isSame(old.at(-1 - ending), now.at(-1 - ending)))
    ending++;
  const sameEnding = now.splice(now.length - ending).join("");
  old.splice(old.length - ending);

  // shared[i][j]: how many words the texts share from old[i] and now[j] on.
  const shared = Array.from(
    { length: old.length + 1 },
    () => new Uint16Array(now.length + 1),
  );
  const sharedFrom = (i: number, j: number) => shared[i]?.[j] ?? 0;
  for (let i = old.length - 1; i >= 0; i--) {
    const row = shared[i];
    for (let j = now.length - 1; row && j >= 0; j--) {
      row[j] = isSame(old[i], now[j])
        ? sharedFrom(i + 1, j + 1) + 1
        : Math.max(sharedFrom(i + 1, j), sharedFrom(i, j + 1));
    }
  }
  if (sharedFrom(0, 0) + ending < MIN_SHARED * shortest) return null;

  const changes: Change[] = [];
  const add = (kind: Change["kind"], text: string) => {
    if (text) changes.push({ kind, text });
  };
  let removed: string[] = [];
  let added: string[] = [];
  // Words in both that come after a change. A few of them between two changes
  // are part of one rewritten sentence, and easier to read that way.
  let kept: { old: string; now: string }[] = [];
  const finish = () => {
    // A word that both sides end with wasn't changed after all.
    while (removed.length && isSame(removed.at(-1), added.at(-1))) {
      kept.unshift({ old: removed.pop() ?? "", now: added.pop() ?? "" });
    }
    // The last word of a draft has no space after it.
    const isGlued = /\S$/.test(changes.at(-1)?.text ?? "");
    const cut = (isGlued && removed.length ? " " : "") + removed.join("");
    // Its line breaks would split the new sentence that takes its place.
    add("removed", added.length ? cut.replace(/\s*$/, cut && " ") : cut);
    add("added", added.join(""));
    add("same", kept.map(({ now }) => now).join(""));
    [removed, added, kept] = [[], [], []];
  };
  const change = () => {
    const hasChange = removed.length > 0 || added.length > 0;
    if (kept.length > MAX_ISLAND || !hasChange) return finish();
    for (const word of kept) {
      removed.push(word.old);
      added.push(word.now);
    }
    kept = [];
  };
  let i = 0;
  let j = 0;
  while (i < old.length || j < now.length) {
    const [oldWord = "", nowWord = ""] = [old[i], now[j]];
    if (oldWord && isSame(oldWord, nowWord)) {
      kept.push({ old: oldWord, now: nowWord });
      i++;
      j++;
      continue;
    }
    change();
    const isRemoved =
      !nowWord || (oldWord && sharedFrom(i + 1, j) >= sharedFrom(i, j + 1));
    if (isRemoved) {
      removed.push(oldWord);
      i++;
    } else {
      added.push(nowWord);
      j++;
    }
  }
  finish();
  add("same", sameEnding);
  return changes;
}

/** Each word with the space after it, so the text can be put back together. */
const wordsOf = (text: string): string[] => text.match(/\S+\s*/g) ?? [];

const isSame = (a = "", b = "") => a.trimEnd() === b.trimEnd();
