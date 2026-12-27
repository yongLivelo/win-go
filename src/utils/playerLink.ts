import { session } from "./session.ts";

export type EventInfo = { code: string; playerPort: number; lan: string[] };

const getJson = async (response: Response) => {
  if (!response.ok) throw new Error(`Server answered ${response.status}`);
  return response.json();
};

export const loadEvent = (): Promise<EventInfo> =>
  fetch("api/event").then(getJson);

export const renewLink = (): Promise<EventInfo> =>
  fetch("api/new-link", {
    method: "POST",
    headers: { "X-Session": session },
  }).then(getJson);

export const detectAddress = (): Promise<string | null> =>
  fetch("api/public-address")
    .then(getJson)
    .then(({ address }) => address);

/** The address without path or final slash, or null when it is not one. */
export const cleanAddress = (text: string) => {
  const typed = text.trim();
  const full = /^https?:\/\//i.test(typed) ? typed : `https://${typed}`;
  if (!typed || !URL.canParse(full)) return null;
  const { origin, hostname } = new URL(full);
  return hostname.includes(".") ? origin : null;
};
