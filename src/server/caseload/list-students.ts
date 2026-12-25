import { STAGE_LABELS } from "@/lib/labels";
import type { ListStudents } from "@/lib/requests";
import type { CaseloadEntry } from "./caseload";

/**
 * Searches, filters, sorts and pages the caseload. Takes it in review order,
 * which is what the "attention" sort keeps.
 */
export function listStudents(
  caseload: CaseloadEntry[],
  { search, stage, sort, page, pageSize }: ListStudents,
) {
  const wanted = plain(search.trim());
  // A stage we don't know is ignored rather than matching nobody.
  const byStage = Object.hasOwn(STAGE_LABELS, stage);
  const matches = caseload.filter(
    (student) =>
      [student.name, student.officialName].some(
        (name) => name && plain(name).includes(wanted),
      ) &&
      (!byStage || student.stage === stage),
  );

  if (sort === "name") {
    matches.sort((a, b) => a.name.localeCompare(b.name));
  }
  if (sort === "quiet") {
    // No session yet sorts as the oldest possible day.
    matches.sort((a, b) =>
      (a.lastSessionDay ?? "").localeCompare(b.lastSessionDay ?? ""),
    );
  }

  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  const shown = Math.min(page, pageCount);
  return {
    students: matches.slice((shown - 1) * pageSize, shown * pageSize),
    total: matches.length,
    page: shown,
    pageCount,
  };
}

/** Lower case, no accents and one kind of apostrophe: "zoe" finds "Zoë". */
function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[‘’ʼ]/g, "'")
    .toLowerCase();
}
