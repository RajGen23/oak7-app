// Bundled OAK7 avatar art.
// `pose_*` are the illustrated female Pilates poses used on the onboarding
// question screens. The 3D bitmoji art stays on the journey/plan result cards.
export const POSE_STRETCH = require("../../assets/images/avatars/pose_stretch.png");
export const POSE_PLANK = require("../../assets/images/avatars/pose_plank.png");
export const POSE_DUMBBELLS = require("../../assets/images/avatars/pose_dumbbells.png");
export const POSE_BALL = require("../../assets/images/avatars/pose_ball.png");
export const POSE_PLANK_BLOCKS = require("../../assets/images/avatars/pose_plank_blocks.png");
export const POSE_BRIDGE = require("../../assets/images/avatars/pose_bridge.png");
export const POSE_CELEBRATE = require("../../assets/images/avatars/pose_celebrate.png");
export const POSE_SIDEBEND = require("../../assets/images/avatars/pose_sidebend.png");
export const POSE_BOTTLE = require("../../assets/images/avatars/pose_bottle.png");
export const POSE_BOAT = require("../../assets/images/avatars/pose_boat.png");
export const POSE_PRONE_BALL = require("../../assets/images/avatars/pose_prone_ball.png");

// Photoreal OAK7 model renders kept on a few specific steps by request.
export const MODEL_MAT = require("../../assets/images/avatars/model_mat.png");
export const MODEL_TREE = require("../../assets/images/avatars/model_tree.png");
export const MODEL_HIPS = require("../../assets/images/avatars/model_hips.png");

// Sleep step art (gender specific).
export const SLEEP_FEMALE = require("../../assets/images/avatars/sleep_female.png");
export const SLEEP_MALE = require("../../assets/images/avatars/sleep_male.png");

// Barriers step art (gender specific).
export const BARRIER_FEMALE = require("../../assets/images/avatars/barrier_female.png");
export const BARRIER_MALE = require("../../assets/images/avatars/barrier_male.png");

// Welcome offer screen art (gender specific).
// Female variant updated to the "welcome to our community" group illustration.
export const OFFER_FEMALE = require("../../assets/images/avatars/offer_female_community.png");
export const OFFER_MALE = require("../../assets/images/avatars/offer_male.png");

// Male illustrated poses for the onboarding question screens.
export const MALE_PLANK = require("../../assets/images/avatars/male_plank.png");
export const MALE_BRIDGE_PRESS = require("../../assets/images/avatars/male_bridge_press.png");
export const MALE_LUNGE = require("../../assets/images/avatars/male_lunge.png");
export const MALE_SQUAT = require("../../assets/images/avatars/male_squat.png");
export const MALE_REST = require("../../assets/images/avatars/male_rest.png");
export const MALE_LEG_STRETCH = require("../../assets/images/avatars/male_leg_stretch.png");
// Standing male avatar used on the "Your snapshot" step (male counterpart of AVATAR_STAND).
export const MALE_STAND = require("../../assets/images/avatars/male_stand.png");

// Male art for the hydration / height / target-weight / schedule / equipment steps
// (steps 9, 10, 12, 13, 14) — replaces the earlier reused poses.
export const MALE_BOTTLE = require("../../assets/images/avatars/male_bottle.png");
export const MALE_RING_SEATED = require("../../assets/images/avatars/male_ring_seated.png");
export const MALE_RING_REACH = require("../../assets/images/avatars/male_ring_reach.png");
export const MALE_RING_BRIDGE = require("../../assets/images/avatars/male_ring_bridge.png");
export const MALE_ANKLE_WEIGHTS = require("../../assets/images/avatars/male_ankle_weights.png");

// Male 3D avatar art for the result screens (estimated journey roadmap,
// consistency card and closing quote) — the male counterpart of AVATAR_PROGRESS.
export const MALE_PROGRESS = [
  require("../../assets/images/avatars/male_progress_1.png"),
  require("../../assets/images/avatars/male_progress_2.png"),
  require("../../assets/images/avatars/male_progress_3.png"),
  require("../../assets/images/avatars/male_progress_4.png"),
  require("../../assets/images/avatars/male_progress_5.png"),
  require("../../assets/images/avatars/male_progress_6.png"),
];

export const AVATAR_STAND = require("../../assets/images/avatars/summary_stand.png");
export const AVATAR_OK = require("../../assets/images/avatars/ok_wink.png");
export const AVATAR_HEART = require("../../assets/images/avatars/heart_hands.png");
export const AVATAR_PROGRESS = [
  require("../../assets/images/avatars/progress_1.png"),
  require("../../assets/images/avatars/progress_2.png"),
  require("../../assets/images/avatars/progress_3.png"),
  require("../../assets/images/avatars/progress_4.png"),
  require("../../assets/images/avatars/progress_5.png"),
  require("../../assets/images/avatars/progress_6.png"),
];

// Step key (backend onboarding art key) -> bundled art.
export const ONBOARDING_ART: Record<string, any> = {
  name: POSE_STRETCH,
  goals: POSE_BRIDGE,
  bodyShape: POSE_BALL,
  bodyGoal: POSE_DUMBBELLS,
  experience: MODEL_MAT,
  experienceDuration: POSE_PLANK_BLOCKS,
  frequency: POSE_BRIDGE,
  level: POSE_PLANK,
  activity: POSE_SIDEBEND,
  sleep: SLEEP_FEMALE,
  barriers: BARRIER_FEMALE,
  water: POSE_BOTTLE,
  height: POSE_PRONE_BALL,
  targetWeight: MODEL_TREE,
  schedule: MODEL_HIPS,
  equipment: POSE_BOAT,
  welcomeOffer: OFFER_FEMALE,
};

// Male counterparts for the same step keys.
export const ONBOARDING_ART_MALE: Record<string, any> = {
  name: MALE_LEG_STRETCH,
  goals: MALE_BRIDGE_PRESS,
  bodyShape: MALE_REST,
  bodyGoal: MALE_SQUAT,
  experience: MALE_PLANK,
  experienceDuration: MALE_LUNGE,
  frequency: MALE_BRIDGE_PRESS,
  level: MALE_PLANK,
  activity: MALE_LUNGE,
  sleep: SLEEP_MALE,
  barriers: BARRIER_MALE,
  water: MALE_BOTTLE,
  height: MALE_RING_SEATED,
  targetWeight: MALE_RING_REACH,
  schedule: MALE_RING_BRIDGE,
  equipment: MALE_ANKLE_WEIGHTS,
  welcomeOffer: OFFER_MALE,
};

export function onboardingArt(key: string | undefined, gender?: string) {
  if (!key) return undefined;
  if (gender === "male" && ONBOARDING_ART_MALE[key]) return ONBOARDING_ART_MALE[key];
  return ONBOARDING_ART[key];
}
