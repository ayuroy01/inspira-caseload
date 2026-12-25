import type { Activity } from "@/lib/requests";

/** Only what gets saved. An activity on the page knows more than that. */
export const activityBody = (activity: Activity): Activity => ({
  kind: activity.kind,
  title: activity.title,
  dates: activity.dates,
  organization: activity.organization,
  contact: activity.contact,
  hours: activity.hours,
  hoursToCome: activity.hoursToCome,
  description: activity.description,
  isMostMeaningful: activity.isMostMeaningful,
  meaning: activity.meaning,
  feedback: activity.feedback,
  receivedOn: activity.receivedOn,
  nextDue: activity.nextDue,
});

/** The type stays open, so nobody saves the wrong one by not looking. */
export const NEW_ACTIVITY: Omit<Activity, "kind"> & { kind: null } = {
  kind: null,
  title: "",
  dates: "",
  organization: "",
  contact: "",
  hours: null,
  hoursToCome: null,
  description: "",
  isMostMeaningful: false,
  meaning: "",
  feedback: "",
  receivedOn: null,
  nextDue: null,
};
