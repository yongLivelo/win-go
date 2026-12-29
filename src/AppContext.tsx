import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  Dispatch,
  ReactNode,
  SetStateAction,
} from "react";
import useLocalStorage from "@/hooks/useLocalStorage";
import { BoardContext } from "@/BoardContext";
import { themes } from "@/themes";
import { isPlayerCards, type PlayerCard } from "@/utils/cards";
import { readHistory, type FinishedGame } from "@/utils/history";
import { lettersIn, type Pattern } from "@/utils/letters";
import { defaultEffects, isEffects, type EffectId } from "@/utils/effects";
import { setInGame, tracks } from "@/utils/music";
import { emptyPattern } from "@/utils/patterns";
import {
  MIN_PAUSE,
  defaultSound,
  fillSound,
  isCardMode,
  isCardsEach,
  isPause,
  isSound,
  type CardMode,
  type SoundSettings,
} from "@/utils/settings";
import { isBallList, isPattern, isRound, type Winner } from "@/utils/snapshot";
import { setSound as applySound } from "@/utils/sound";

interface AppContextProps {
  calledBalls: number[];
  setCalledBalls: (balls: number[]) => void;
  /** While the balls shake, before the next one comes out. */
  shaking: boolean;
  setShaking: (shaking: boolean) => void;
  bingoCard: Pattern;
  setBingoCard: (card: Pattern) => void;
  enabledLetters: string[];
  title: string;
  setTitle: (title: string) => void;
  theme: string;
  setTheme: (theme: string) => void;
  /** Event date as YYYY-MM-DD, or "" for today. */
  date: string;
  setDate: (date: string) => void;
  pause: number;
  setPause: Dispatch<SetStateAction<number>>;
  sound: SoundSettings;
  setSound: Dispatch<SetStateAction<SoundSettings>>;
  cardMode: CardMode;
  setCardMode: (mode: CardMode) => void;
  /** How many cards each player who joins gets. */
  cardsEach: number;
  setCardsEach: (count: number) => void;
  /** What the next game is played for, or "". */
  prize: string;
  setPrize: (prize: string) => void;
  /** Whether everybody sees how many players are close to BINGO!. */
  suspense: boolean;
  setSuspense: (shown: boolean) => void;
  publicAddress: string;
  setPublicAddress: (address: string) => void;
  history: FinishedGame[];
  setHistory: Dispatch<SetStateAction<FinishedGame[]>>;
  /** True from Start the game until the organizer sets up a new one. */
  live: boolean;
  setLive: (live: boolean) => void;
  /** Whether players can join a started game until its first ball. */
  joinOpen: boolean;
  setJoinOpen: (open: boolean) => void;
  /** The winners on the BINGO! screen, or null when it is closed. */
  celebrating: Winner[] | null;
  setCelebrating: (winners: Winner[] | null) => void;
  /** The numbers of the cards already celebrated in this game. */
  celebrated: number[];
  setCelebrated: Dispatch<SetStateAction<number[]>>;
  effects: EffectId[];
  setEffects: (effects: EffectId[]) => void;
  /** Changes with every new game. */
  round: number;
  setRound: Dispatch<SetStateAction<number>>;
}

interface PlayerCardsContextProps {
  playerCards: PlayerCard[];
  setPlayerCards: Dispatch<SetStateAction<PlayerCard[]>>;
  playerCardsSaved: boolean;
}

const isString = (value: unknown) => typeof value === "string";
const isBoolean = (value: unknown) => typeof value === "boolean";
const isTheme = (value: unknown) => themes.some(({ id }) => id === value);

const PLAYER_CARDS_KEY = "bingo-player-cards";

const AppContext = createContext<AppContextProps | undefined>(undefined);

const PlayerCardsContext = createContext<PlayerCardsContextProps | undefined>(
  undefined,
);

// Separate from AppContext, so typing a player name does not re-render the game.
const PlayerCardsProvider = ({ children }: { children: ReactNode }) => {
  const [playerCards, setPlayerCards] = useLocalStorage<PlayerCard[]>(
    PLAYER_CARDS_KEY,
    [],
    isPlayerCards,
  );
  const [playerCardsSaved, setPlayerCardsSaved] = useState(true);

  // Runs after useLocalStorage's own effect, which ignores failed writes.
  useEffect(() => {
    try {
      setPlayerCardsSaved(
        localStorage.getItem(PLAYER_CARDS_KEY) === JSON.stringify(playerCards),
      );
    } catch {
      setPlayerCardsSaved(false);
    }
  }, [playerCards]);

  return (
    <PlayerCardsContext.Provider
      value={{ playerCards, setPlayerCards, playerCardsSaved }}
    >
      {children}
    </PlayerCardsContext.Provider>
  );
};

const AppProvider = ({ children }: { children: ReactNode }) => {
  const [calledBalls, setCalledBalls] = useLocalStorage<number[]>(
    "bingo-called-balls",
    [],
    isBallList,
  );
  const [shaking, setShaking] = useState(false);
  const [bingoCard, setBingoCard] = useLocalStorage<Pattern>(
    "bingo-card",
    emptyPattern,
    isPattern,
  );
  const [title, setTitle] = useLocalStorage(
    "bingo-title",
    "New Year Bingo",
    isString,
  );
  const [theme, setTheme] = useLocalStorage(
    "bingo-theme",
    themes[0].id,
    isTheme,
  );

  const [date, setDate] = useLocalStorage("bingo-date", "", isString);
  const [pause, setPause] = useLocalStorage("bingo-pause", MIN_PAUSE, isPause);
  const [savedSound, setSound] = useLocalStorage(
    "bingo-sound",
    defaultSound,
    isSound,
  );
  const sound = useMemo(() => fillSound(savedSound), [savedSound]);
  const [cardMode, setCardMode] = useLocalStorage<CardMode>(
    "bingo-card-mode",
    "app",
    isCardMode,
  );
  const [cardsEach, setCardsEach] = useLocalStorage(
    "bingo-cards-each",
    1,
    isCardsEach,
  );
  const [prize, setPrize] = useLocalStorage("bingo-prize", "", isString);
  const [suspense, setSuspense] = useLocalStorage(
    "bingo-suspense",
    true,
    isBoolean,
  );
  const [publicAddress, setPublicAddress] = useLocalStorage(
    "bingo-public-address",
    "",
    isString,
  );
  const [savedHistory, setHistory] = useLocalStorage<FinishedGame[]>(
    "bingo-history",
    [],
    Array.isArray,
  );
  const history = useMemo(() => readHistory(savedHistory), [savedHistory]);
  const [live, setLive] = useLocalStorage("bingo-live", false, isBoolean);
  const [joinOpen, setJoinOpen] = useLocalStorage(
    "bingo-join-open",
    true,
    isBoolean,
  );
  const [celebrating, setCelebrating] = useState<Winner[] | null>(null);
  const [celebrated, setCelebrated] = useLocalStorage<number[]>(
    "bingo-celebrated",
    [],
    Array.isArray,
  );
  const [effects, setEffects] = useLocalStorage<EffectId[]>(
    "bingo-effects",
    defaultEffects,
    isEffects,
  );
  const [round, setRound] = useLocalStorage("bingo-round", Date.now(), isRound);

  const enabledLetters = useMemo(() => lettersIn(bingoCard), [bingoCard]);
  const board = useMemo(
    () => ({ calledBalls, shaking, bingoCard, enabledLetters }),
    [calledBalls, shaking, bingoCard, enabledLetters],
  );

  useEffect(() => {
    applySound(sound);
    tracks.music.set(sound.music, sound.musicVolume);
    tracks.celebration.set(sound.celebration, sound.celebrationVolume);
  }, [sound]);

  useEffect(() => {
    for (const track of Object.values(tracks)) {
      track
        .load()
        .catch((error) => console.warn("Could not load music", error));
    }
  }, []);

  useEffect(() => setInGame(live), [live]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <AppContext.Provider
      value={{
        calledBalls,
        setCalledBalls,
        shaking,
        setShaking,
        bingoCard,
        setBingoCard,
        enabledLetters,
        title,
        setTitle,
        theme,
        setTheme,
        date,
        setDate,
        pause,
        setPause,
        sound,
        setSound,
        cardMode,
        setCardMode,
        cardsEach,
        setCardsEach,
        prize,
        setPrize,
        suspense,
        setSuspense,
        publicAddress,
        setPublicAddress,
        history,
        setHistory,
        live,
        setLive,
        joinOpen,
        setJoinOpen,
        celebrating,
        setCelebrating,
        celebrated,
        setCelebrated,
        effects,
        setEffects,
        round,
        setRound,
      }}
    >
      <BoardContext.Provider value={board}>
        <PlayerCardsProvider>{children}</PlayerCardsProvider>
      </BoardContext.Provider>
    </AppContext.Provider>
  );
};

const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within an AppProvider");
  }
  return context;
};
const usePlayerCards = () => {
  const context = useContext(PlayerCardsContext);
  if (!context) {
    throw new Error("usePlayerCards must be used within an AppProvider");
  }
  return context;
};
export { useAppContext, usePlayerCards, AppProvider, AppContext };
