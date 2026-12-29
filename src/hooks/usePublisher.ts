import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppContext, usePlayerCards } from "@/AppContext";
import type { Published, PublishState } from "@/PublisherContext";
import useInterval from "@/hooks/useInterval";
import { countClose, dealCards, MAX_NAME, playersIn } from "@/utils/cards";
import { later } from "@/utils/timeout";
import type { Decision, Report } from "@/utils/reports";
import { session, takeControl } from "@/utils/session";
import {
  MAX_LOBBY,
  MAX_PRIZE,
  MAX_TITLE,
  MAX_WINNERS,
  type Snapshot,
} from "@/utils/snapshot";

const RESEND = 1000;
const NOTHING_SENT = { cards: "", version: "" };

const post = (url: string, body: string, signal: AbortSignal) =>
  fetch(url, {
    method: "POST",
    headers: { "X-Session": session },
    body,
    signal,
  });

/**
 * Sends the public part of the game to the server on every change, and again
 * every second, to pause soon after a BINGO!, to keep control and in case the server was restarted. The
 * answers bring the players who joined and the BINGO! reports from phones.
 * Without control it is silent, so it never takes the players' screens by itself.
 */
export default function usePublisher(): Published {
  const {
    title,
    theme,
    bingoCard,
    calledBalls,
    shaking,
    live,
    joinOpen,
    celebrating,
    effects,
    round,
    cardMode,
    cardsEach,
    prize,
    suspense,
    sound,
  } = useAppContext();
  const { playerCards, setPlayerCards } = usePlayerCards();
  const [state, setState] = useState<PublishState>("ok");
  const [links, setLinks] = useState<Published["links"]>({});
  const [reports, setReports] = useState<Report[]>([]);
  const [opened, setOpened] = useState<number[]>([]);
  const hadControl = useRef(false);
  const silent = useRef(false);
  const sending = useRef(false);
  const waiting = useRef(false);
  const onServer = useRef(NOTHING_SENT);

  const close = useMemo(
    () =>
      live && suspense && cardMode === "app"
        ? countClose(playerCards, bingoCard, calledBalls)
        : null,
    [live, suspense, cardMode, playerCards, bingoCard, calledBalls],
  );
  const lobby = useMemo(() => {
    if (live || cardMode !== "app") return null;
    const players = playersIn(playerCards).reverse();
    return {
      count: players.length,
      names: players
        .map(({ name }) => name.trim().slice(0, MAX_NAME))
        .filter(Boolean)
        .slice(0, MAX_LOBBY),
    };
  }, [live, cardMode, playerCards]);
  const claims = useMemo(
    () =>
      reports
        .flatMap(({ id, status }) => {
          const card = playerCards.find((other) => other.id === id);
          return card && status === "waiting"
            ? [{ id, name: card.name.trim() }]
            : [];
        })
        .slice(0, MAX_WINNERS),
    [reports, playerCards],
  );
  const snapshot = useMemo(
    () =>
      JSON.stringify({
        started: live,
        title: title.slice(0, MAX_TITLE),
        theme,
        pattern: bingoCard,
        calledBalls: live ? calledBalls : [],
        shaking: live && shaking,
        celebrating: live ? celebrating : null,
        claims: live ? claims : [],
        effects,
        music: {
          playing: sound.music ? sound.musicVolume : 0,
          celebrating: sound.celebration ? sound.celebrationVolume : 0,
        },
        round,
        joinable: cardMode === "app",
        joinOpen:
          cardMode === "app" && (!live || (joinOpen && !calledBalls.length)),
        lobby,
        prize: prize.trim().slice(0, MAX_PRIZE),
        close,
      } satisfies Snapshot),
    [
      title,
      theme,
      bingoCard,
      calledBalls,
      shaking,
      live,
      joinOpen,
      celebrating,
      claims,
      effects,
      sound,
      round,
      cardMode,
      lobby,
      prize,
      close,
    ],
  );
  const cards = useMemo(
    () => JSON.stringify(cardMode === "app" ? playerCards : []),
    [cardMode, playerCards],
  );
  const latest = useRef({ snapshot, cards, cardsEach });

  // One request at a time, so an old snapshot never arrives after a new one.
  const send = useCallback(async () => {
    if (silent.current) return;
    if (sending.current) {
      waiting.current = true;
      return;
    }
    sending.current = true;
    do {
      waiting.current = false;
      const abort = new AbortController();
      const cancel = later(() => abort.abort(), 3000);
      try {
        const { snapshot, cards } = latest.current;
        const response = await post("api/snapshot", snapshot, abort.signal);
        if (response.status === 409) {
          silent.current = true;
          onServer.current = NOTHING_SENT;
          setLinks({});
          setReports([]);
          setState(hadControl.current ? "lost" : "refused");
        } else if (!response.ok) {
          setState("unreachable");
        } else {
          hadControl.current = true;
          setState("ok");
          const answer = await response.json();
          setReports((last) =>
            JSON.stringify(last) === JSON.stringify(answer.reports)
              ? last
              : answer.reports,
          );
          setOpened((last) =>
            String(last) === String(answer.opened) ? last : answer.opened,
          );
          if (answer.joined.length) {
            setPlayerCards((cards) =>
              dealCards(cards, answer.joined, latest.current.cardsEach),
            );
          }
          const { version } = onServer.current;
          if (cards !== onServer.current.cards || answer.cards !== version) {
            const sent = await post("api/cards", cards, abort.signal);
            const made = await sent.json();
            onServer.current = { cards, version: made.version };
            setLinks(made.links);
          }
        }
      } catch {
        setState("unreachable");
      }
      cancel();
    } while (waiting.current && !silent.current);
    sending.current = false;
  }, [setPlayerCards]);

  useEffect(() => {
    latest.current = { snapshot, cards, cardsEach };
    void send();
  }, [snapshot, cards, cardsEach, send]);
  useInterval(send, RESEND, true);

  const takeOver = useCallback(async () => {
    const taken = await takeControl();
    if (taken) {
      silent.current = false;
      await send();
    }
    return taken;
  }, [send]);

  /** Accepts or rejects a report. False when the server did not answer. */
  const decide = useCallback(
    async (decision: Decision) => {
      const decided = await post(
        "api/reports",
        JSON.stringify(decision),
        AbortSignal.timeout(3000),
      ).then(
        (response) => response.ok,
        () => false,
      );
      await send();
      return decided;
    },
    [send],
  );

  return useMemo(
    () => ({ state, takeOver, links, opened, close, reports, decide }),
    [state, takeOver, links, opened, close, reports, decide],
  );
}
