import { useCallback, useEffect, useState } from "react";
import { get } from "@/src/api";
import { CharacterArt, characterImage } from "@/src/constants/characterSlots";

/** Returns `img(slot)` resolving the admin-chosen (or default) picture for the given gender. */
export function useCharacterArt(gender?: string | null) {
  const [art, setArt] = useState<CharacterArt>({});
  useEffect(() => {
    get("/character-art")
      .then((r: { art: CharacterArt }) => setArt(r.art || {}))
      .catch(() => {});
  }, []);
  return useCallback((slot: string) => characterImage(slot, gender, art), [art, gender]);
}
