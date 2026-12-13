import { useCallback, useEffect, useState } from "react";
import { get } from "@/src/api";
import { AppPhotos, appPhoto } from "@/src/constants/appPhotos";

let cache: AppPhotos | null = null;

/** Returns `photo(key)` resolving the admin-chosen (or bundled) studio photo. */
export function useAppPhotos() {
  const [photos, setPhotos] = useState<AppPhotos>(cache || {});
  useEffect(() => {
    get("/app-photos")
      .then((r: { photos: AppPhotos }) => {
        cache = r.photos || {};
        setPhotos(cache);
      })
      .catch(() => {});
  }, []);
  const photo = useCallback((key: string) => appPhoto(key, photos), [photos]);
  return { photo, photos };
}
