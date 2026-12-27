import { useEffect, useState } from "react";

function useLocalStorage<T>(
  key: string,
  initial: T,
  isValid: (value: unknown) => boolean,
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null");
      return isValid(saved) ? saved : initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage blocked or full: the game still works, it just isn't saved.
    }
  }, [key, value]);

  return [value, setValue] as const;
}

export default useLocalStorage;
