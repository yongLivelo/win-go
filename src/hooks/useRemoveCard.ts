import { useCallback } from "react";
import { usePlayerCards } from "@/AppContext";
import { formatCardNumber, type PlayerCard } from "@/utils/cards";

/** Asks first, then removes the player with all their cards, or deletes the card. */
export default function useRemoveCard() {
  const { setPlayerCards } = usePlayerCards();

  return useCallback(
    ({ id, name, token }: PlayerCard) => {
      const question = token
        ? `Remove ${name}? Their phone loses every card.`
        : `Delete card ${formatCardNumber(id)}${name && ` (${name})`}? The app can no longer check a printed copy, so throw it away. A new card can get the same number.`;
      if (confirm(question)) {
        setPlayerCards((cards) =>
          cards.filter((card) =>
            token ? card.token !== token : card.id !== id,
          ),
        );
      }
    },
    [setPlayerCards],
  );
}
