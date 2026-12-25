import { endpoint, notFound } from "@/server/api";

/** Any address the API doesn't have, answered like every other problem. */
const unknown = endpoint<{ path: string[] }>(() =>
  Promise.reject(notFound("address")),
);

export {
  unknown as DELETE,
  unknown as GET,
  unknown as PATCH,
  unknown as POST,
  unknown as PUT,
};
