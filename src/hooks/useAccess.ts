import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { get } from "@/src/api";

export type AccessStatus = {
  access: boolean;
  reason: string;
  until?: string | null;
  trial_days_left?: number;
  tier?: string;
};

/**
 * Resolves whether the current member may play workout videos.
 * `locked` is true only once we know access is denied (never while loading),
 * so thumbnails never flash a lock badge before the status arrives.
 */
export function useAccess() {
  const [access, setAccess] = useState<AccessStatus | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      get("/access-status")
        .then((a) => {
          if (alive) setAccess(a);
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, [])
  );

  return { access, locked: access ? !access.access : false };
}
