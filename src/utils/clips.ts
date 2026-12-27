import shakeUrl from "@/assets/bingo-shake.mp3";
import { renderBall } from "@/utils/renderBall";

const urls = import.meta.glob<string>("../assets/calls/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});

const clipUrl = (name: string) => urls[`../assets/calls/${name}.mp3`];

export const callUrl = (number: number) =>
  clipUrl(`${renderBall(number)}-${number}`);
export const bingoUrl = clipUrl("bingo");
export const allUrls = [shakeUrl, ...Object.values(urls)];
export { shakeUrl };
