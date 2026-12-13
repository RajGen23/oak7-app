import * as A from "@/src/constants/avatars";

const GOAL_IMG = require("../../assets/images/studio/weekly-goal.jpg");

export type Gender = "female" | "male";
export type CharacterArt = Record<string, Partial<Record<Gender, string>>>;
export type CharacterSlot = { key: string; screen: string; female: any; male: any };

/** Every character picture in the app, with its bundled female and male default. */
export const CHARACTER_SLOTS: CharacterSlot[] = [
  { key: "name", screen: "Onboarding · Your name", female: A.ONBOARDING_ART.name, male: A.ONBOARDING_ART_MALE.name },
  { key: "goals", screen: "Onboarding · Your goals", female: A.ONBOARDING_ART.goals, male: A.ONBOARDING_ART_MALE.goals },
  { key: "bodyShape", screen: "Onboarding · Body shape", female: A.ONBOARDING_ART.bodyShape, male: A.ONBOARDING_ART_MALE.bodyShape },
  { key: "bodyGoal", screen: "Onboarding · Body goal", female: A.ONBOARDING_ART.bodyGoal, male: A.ONBOARDING_ART_MALE.bodyGoal },
  { key: "experience", screen: "Onboarding · Pilates experience", female: A.ONBOARDING_ART.experience, male: A.ONBOARDING_ART_MALE.experience },
  { key: "experienceDuration", screen: "Onboarding · Experience duration", female: A.ONBOARDING_ART.experienceDuration, male: A.ONBOARDING_ART_MALE.experienceDuration },
  { key: "frequency", screen: "Onboarding · Practice frequency", female: A.ONBOARDING_ART.frequency, male: A.ONBOARDING_ART_MALE.frequency },
  { key: "level", screen: "Onboarding · Current level", female: A.ONBOARDING_ART.level, male: A.ONBOARDING_ART_MALE.level },
  { key: "activity", screen: "Onboarding · Daily activity", female: A.ONBOARDING_ART.activity, male: A.ONBOARDING_ART_MALE.activity },
  { key: "sleep", screen: "Onboarding · Sleep", female: A.ONBOARDING_ART.sleep, male: A.ONBOARDING_ART_MALE.sleep },
  { key: "barriers", screen: "Onboarding · Barriers", female: A.ONBOARDING_ART.barriers, male: A.ONBOARDING_ART_MALE.barriers },
  { key: "water", screen: "Onboarding · Water intake", female: A.ONBOARDING_ART.water, male: A.ONBOARDING_ART_MALE.water },
  { key: "height", screen: "Onboarding · Height", female: A.ONBOARDING_ART.height, male: A.ONBOARDING_ART_MALE.height },
  { key: "snapshot", screen: "Onboarding · Your snapshot", female: A.AVATAR_STAND, male: A.MALE_STAND },
  { key: "targetWeight", screen: "Onboarding · Target weight", female: A.ONBOARDING_ART.targetWeight, male: A.ONBOARDING_ART_MALE.targetWeight },
  { key: "schedule", screen: "Onboarding · Schedule", female: A.ONBOARDING_ART.schedule, male: A.ONBOARDING_ART_MALE.schedule },
  { key: "equipment", screen: "Onboarding · Equipment", female: A.ONBOARDING_ART.equipment, male: A.ONBOARDING_ART_MALE.equipment },
  ...A.AVATAR_PROGRESS.map((f, i) => ({
    key: `journey${i + 1}`,
    screen: `Estimated journey · Milestone ${i + 1}`,
    female: f,
    male: A.MALE_PROGRESS[i],
  })),
  { key: "consistency", screen: "Results · Consistency card", female: A.AVATAR_HEART, male: A.MALE_PROGRESS[5] },
  { key: "quote", screen: "Results · Closing quote", female: A.AVATAR_OK, male: A.MALE_PROGRESS[2] },
  { key: "welcomeOffer", screen: "Welcome offer", female: A.OFFER_FEMALE, male: A.OFFER_MALE },
  { key: "homeGoal", screen: "Home · Weekly goal card", female: GOAL_IMG, male: A.MALE_STAND },
];

const SLOT_MAP = Object.fromEntries(CHARACTER_SLOTS.map((s) => [s.key, s]));

/** Uploaded media is served by the backend under /api/media/...; make it absolute for native. */
export function mediaUri(url: string) {
  return url.startsWith("/") ? `${process.env.EXPO_PUBLIC_BACKEND_URL}${url}` : url;
}

/** Admin-uploaded picture for this slot + gender, else the bundled default. */
export function characterImage(slot: string, gender: string | null | undefined, art: CharacterArt) {
  const g: Gender = gender === "male" ? "male" : "female";
  const custom = art[slot]?.[g];
  if (custom) return { uri: mediaUri(custom) };
  return SLOT_MAP[slot]?.[g];
}
