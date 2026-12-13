import { mediaUri } from "@/src/constants/characterSlots";

export type AppPhotos = Record<string, string>;
export type AppPhotoSlot = {
  key: string;
  screen: string;
  hint: string;
  /** Preview shape in the admin panel (width / height). */
  aspect: number;
  fallback: any;
  /** Stored as the female "homeGoal" character picture rather than an app photo. */
  characterSlot?: string;
};

/** Every studio photo in the app with its bundled default. */
export const APP_PHOTO_SLOTS: AppPhotoSlot[] = [
  { key: "beginner", screen: "Programs · Beginner banner", hint: "Wide photo (about 1.7 : 1). Keep her on the right — the title sits on the left.", aspect: 1.7, fallback: require("../../assets/images/studio/beginner-banner.jpg") },
  { key: "intermediate", screen: "Programs · Intermediate banner", hint: "Wide photo (about 1.7 : 1). Keep her on the right — the title sits on the left.", aspect: 1.7, fallback: require("../../assets/images/studio/intermediate-banner.jpg") },
  { key: "advanced", screen: "Programs · Advanced banner", hint: "Wide photo (about 1.7 : 1). Keep her on the right — the title sits on the left.", aspect: 1.7, fallback: require("../../assets/images/studio/advanced-banner.jpg") },
  { key: "quick", screen: "Programs · Quick Training banner", hint: "Wide photo (about 1.7 : 1). Keep her on the right — the title sits on the left.", aspect: 1.7, fallback: require("../../assets/images/studio/quick-banner.jpg") },
  { key: "morning", screen: "Programs · Morning Flow banner", hint: "Wide photo (about 1.7 : 1). Keep her on the right — the title sits on the left.", aspect: 1.7, fallback: require("../../assets/images/studio/morning-banner.jpg") },
  { key: "privateBanner", screen: "Home · 1-to-1 banner", hint: "Wide photo (about 1.7 : 1). The text sits on the left.", aspect: 1.7, fallback: require("../../assets/images/studio/private-banner.jpg") },
  { key: "privateHero", screen: "1-to-1 page · Top photo", hint: "Landscape photo (about 1.35 : 1).", aspect: 1.35, fallback: require("../../assets/images/studio/private-hero.jpg") },
  { key: "about", screen: "About Donika · Photo", hint: "Landscape photo (about 1.45 : 1). The top of the photo is kept.", aspect: 1.46, fallback: require("../../assets/images/studio/donika-hero.jpg") },
  { key: "homeGoal", screen: "Home · Weekly goal card", hint: "Wide photo (about 1.65 : 1). The goal text sits top-right, so leave space there.", aspect: 1.65, fallback: require("../../assets/images/studio/weekly-goal.jpg"), characterSlot: "homeGoal" },
];

const SLOT_MAP = Object.fromEntries(APP_PHOTO_SLOTS.map((s) => [s.key, s]));

/** Admin-uploaded photo for this slot, else the bundled default. */
export function appPhoto(key: string, photos: AppPhotos) {
  const custom = photos[key];
  if (custom) return { uri: mediaUri(custom) };
  return SLOT_MAP[key]?.fallback;
}
