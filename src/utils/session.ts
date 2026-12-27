const KEY = "win-go-session";

const create = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

const load = () => {
  try {
    const id = sessionStorage.getItem(KEY) ?? create();
    sessionStorage.setItem(KEY, id);
    return id;
  } catch {
    return create();
  }
};

/** Tells this window from others. It survives a refresh, but not closing. */
export const session = load();

/** Makes the server listen to this window. False when it did not answer. */
export const takeControl = () =>
  fetch("api/take-over", {
    method: "POST",
    headers: { "X-Session": session },
  }).then(
    (response) => response.ok,
    () => false,
  );
