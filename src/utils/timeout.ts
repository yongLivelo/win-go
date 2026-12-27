// Browsers slow down page timers to once a minute when the window is behind
// another one, such as the TV window. Timers in a worker keep their speed.
const source =
  "onmessage = ({ data: [id, delay] }) => setTimeout(() => postMessage(id), delay)";
const worker = new Worker(URL.createObjectURL(new Blob([source])));
const waiting = new Map<number, () => void>();
let lastId = 0;

worker.onmessage = ({ data: id }: MessageEvent<number>) => {
  const callBack = waiting.get(id);
  waiting.delete(id);
  callBack?.();
};

/** Like setTimeout, but on time in the background. Returns its cancel. */
export const later = (callBack: () => void, delay: number) => {
  const id = ++lastId;
  waiting.set(id, callBack);
  worker.postMessage([id, delay]);
  return () => {
    waiting.delete(id);
  };
};

export const timeout = (delay: number) =>
  new Promise<void>((resolve) => {
    later(resolve, delay);
  });
