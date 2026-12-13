import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";
import { post } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/context/ToastContext";
import { useOb } from "@/src/i18n/onboarding";
import { persistThemeForGender } from "@/src/utils/applyTheme";
import { colors, radius, font, themedStyles } from "@/src/theme";
import StepShell from "@/src/components/onboarding/StepShell";
import { Chip, Option } from "@/src/components/onboarding/Option";
import BmiScale from "@/src/components/onboarding/BmiScale";
import WeightChart from "@/src/components/onboarding/WeightChart";
import { COUNTRIES } from "@/src/utils/money";
import Oak7Text from "@/src/components/Oak7Text";
import { useCharacterArt } from "@/src/hooks/useCharacterArt";

const JOURNEY_SLOTS = 6;

// Step key -> onboarding art key (bundled illustration lookup)
const ART_KEY: Record<string, string> = {
  about: "name",
  goals: "goals",
  shape: "bodyShape",
  bodyGoal: "bodyGoal",
  experience: "experience",
  duration: "experienceDuration",
  frequency: "frequency",
  level: "level",
  activity: "activity",
  sleep: "sleep",
  barriers: "barriers",
  water: "water",
  measure: "height",
  target: "targetWeight",
  schedule: "schedule",
  equipment: "equipment",
};

type Plan = {
  bmi: number;
  bmi_category: string;
  level: string;
  focus_areas: string[];
  days_per_week: number;
  session_minutes: number;
  starting_weight: number;
  goal_weight: number;
  total_to_lose: number;
  weeks_min: number;
  weeks_max: number;
  milestones: { week: number; weight: number }[];
  water_goal_l: number;
  water_goal_reached: boolean;
  sleep_goal: string;
  equipment: string[];
  has_equipment: boolean;
  program_name: string;
};

const GOALS = [
  "lose_weight", "tone_body", "build_strength", "flexibility", "confidence", "healthy_routine",
  "more_energy", "stay_fit", "sleep_better", "daily_routine", "eat_healthier", "reduce_stress", "posture",
];
const SHAPES = ["slim", "average", "curvy", "plus"];
const BODY_GOALS = ["lean", "toned", "curvy"];
const DURATIONS = ["lt1m", "1_3m", "3_6m", "6_12m", "gt1y"];
const FREQS = ["occasional", "1_2", "3_4", "5plus"];
const LEVELS = ["beginner", "intermediate", "advanced"];
const ACTIVITY = [
  { v: "sitting", e: "🪑" }, { v: "home", e: "🏠" }, { v: "light", e: "🚶" },
  { v: "active", e: "🏃" }, { v: "very", e: "💪" }, { v: "job", e: "🛠️" },
];
const SLEEP = ["lt5", "5_6", "6_7", "7_8", "gt8"];
const BARRIERS = [
  "long_hours", "no_time", "motivation", "tired", "sleep", "eating",
  "dont_know", "too_hard", "no_equipment", "consistency",
];
const WATER = ["lt_0_5", "0_5_1", "1_1_5", "1_5_2", "2_3", "gt_3"];
const DEADLINES = ["1m", "2m", "3m", "6m", "none"];
const EQUIPMENT = ["mat", "ring", "bands", "dumbbells", "ball", "blocks", "none"];
const DAYS = [2, 3, 4, 5, 6];
const SESSIONS = [10, 20, 30, 45, 60];

type Answers = {
  first_name: string;
  gender: string;
  country: string;
  birthday: string;
  goals: string[];
  body_shape: string;
  body_goal: string;
  has_experience: boolean | null;
  experience_duration: string;
  practice_frequency: string;
  self_level: string;
  activity_level: string;
  sleep_hours: string;
  barriers: string[];
  water_intake: string;
  height_cm: string;
  weight_kg: string;
  target_weight_kg: string;
  deadline: string;
  days_per_week: number;
  session_minutes: number;
  equipment: string[];
};

const EMPTY: Answers = {
  first_name: "", gender: "", country: "", birthday: "", goals: [], body_shape: "", body_goal: "",
  has_experience: null, experience_duration: "", practice_frequency: "", self_level: "",
  activity_level: "", sleep_hours: "", barriers: [], water_intake: "",
  height_cm: "", weight_kg: "", target_weight_kg: "", deadline: "",
  days_per_week: 3, session_minutes: 20, equipment: [],
};

export default function Onboarding() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const ob = useOb();
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [a, setA] = useState<Answers>({ ...EMPTY, first_name: user?.name?.split(" ")[0] ?? "" });
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [offer, setOffer] = useState<{ code: string; percent: number } | null>(null);
  const [dob, setDob] = useState({ d: "", m: "", y: "" });

  // Character art follows the member's gender; the studio can replace any of it in Admin → Character art.
  const img = useCharacterArt(a.gender);

  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => setA((p) => ({ ...p, [k]: v }));
  const toggle = (k: "goals" | "barriers", v: string) =>
    setA((p) => ({ ...p, [k]: p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v] }));

  const toggleEquipment = (v: string) =>
    setA((p) => {
      if (v === "none") return { ...p, equipment: p.equipment.includes("none") ? [] : ["none"] };
      const next = p.equipment.filter((x) => x !== "none");
      return { ...p, equipment: next.includes(v) ? next.filter((x) => x !== v) : [...next, v] };
    });

  const steps = useMemo(() => {
    const base = ["about", "goals", "shape", "bodyGoal", "experience"];
    if (a.has_experience) base.push("duration", "frequency", "level");
    base.push("activity", "sleep", "barriers", "water", "measure", "bmi", "target", "schedule", "equipment");
    return base;
  }, [a.has_experience]);

  const key = index < steps.length ? steps[index] : ["journey", "plan", "offer"][index - steps.length];

  const heightNum = parseFloat(a.height_cm) || 0;
  const weightNum = parseFloat(a.weight_kg) || 0;
  const localBmi = heightNum > 0 && weightNum > 0 ? weightNum / Math.pow(heightNum / 100, 2) : 0;

  const bmiCat = (v: number) =>
    v < 18.5 ? "underweight" : v < 25 ? "healthy" : v < 30 ? "overweight" : "obese";

  const submit = async () => {
    setSaving(true);
    try {
      const birthday = dob.y && dob.m && dob.d ? `${dob.y}-${dob.m.padStart(2, "0")}-${dob.d.padStart(2, "0")}` : "";
      const res = await post("/onboarding", {
        first_name: a.first_name.trim(),
        gender: a.gender || null,
        country: a.country || null,
        birthday: birthday || null,
        goals: a.goals,
        body_shape: a.body_shape || null,
        body_goal: a.body_goal || null,
        has_experience: a.has_experience,
        experience_duration: a.experience_duration || null,
        practice_frequency: a.practice_frequency || null,
        self_level: a.self_level || null,
        activity_level: a.activity_level || null,
        sleep_hours: a.sleep_hours || null,
        barriers: a.barriers,
        water_intake: a.water_intake || null,
        height_cm: heightNum,
        weight_kg: weightNum,
        target_weight_kg: parseFloat(a.target_weight_kg) || null,
        deadline: a.deadline || null,
        days_per_week: a.days_per_week,
        session_minutes: a.session_minutes,
        equipment: a.equipment,
      });
      setPlan(res.plan);
      setOffer(res.welcome_offer);
      persistThemeForGender(a.gender);
      await refreshUser();
      setIndex(steps.length);
    } catch (e: any) {
      showToast(e?.message || "Could not save your answers");
    }
    setSaving(false);
  };

  const next = () => {
    if (key === "equipment") return submit();
    setIndex((i) => i + 1);
  };
  const back = () => setIndex((i) => Math.max(0, i - 1));

  const finishFlow = () => {
    router.replace("/before-you-begin?onboarding=1");
  };

  const copyCode = async () => {
    if (!offer) return;
    await Clipboard.setStringAsync(offer.code);
    showToast(ob("codeCopied"));
  };

  const total = steps.length;
  const shell = (props: Partial<React.ComponentProps<typeof StepShell>> & { children: React.ReactNode }) => (
    <StepShell
      stepIndex={index}
      total={total}
      onBack={index > 0 ? back : undefined}
      primaryLabel={ob("continue")}
      onPrimary={next}
      testID={`ob-step-${key}`}
      artSource={ART_KEY[key] ? img(ART_KEY[key]) : undefined}
      {...props}
      title={props.title ?? ""}
    >
      {props.children}
    </StepShell>
  );

  if (saving) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
        <Text style={styles.buildingText}>Building your plan…</Text>
      </View>
    );
  }

  // ---------- Question steps ----------
  if (key === "about") {
    return shell({
      title: ob("aboutTitle"),
      subtitle: ob("aboutSub"),
      artIcon: "user",
      primaryDisabled: a.first_name.trim().length < 2 || !a.country,
      children: (
        <View>
          <Text style={styles.qLabel}>{ob("firstName")}</Text>
          <TextInput
            style={styles.input}
            value={a.first_name}
            onChangeText={(v) => set("first_name", v)}
            placeholder={ob("firstNamePh")}
            placeholderTextColor={colors.muted}
            testID="ob-first-name"
          />
          <Text style={[styles.qLabel, { marginTop: 22 }]}>{ob("identify")}</Text>
          <View style={styles.chipRow}>
            {["female", "male", "prefer_not"].map((g) => (
              <Chip
                key={g}
                label={ob(g === "female" ? "female" : g === "male" ? "male" : "preferNot")}
                selected={a.gender === g}
                onPress={() => {
                  set("gender", g);
                  // Palette swaps immediately so the member sees their theme straight away
                  persistThemeForGender(g);
                }}
                testID={`ob-gender-${g}`}
              />
            ))}
          </View>
          <Text style={[styles.qLabel, { marginTop: 22 }]}>Where do you live?</Text>
          <View style={styles.chipRow}>
            {COUNTRIES.map((c) => (
              <Chip
                key={c.code}
                label={`${c.flag} ${c.label}`}
                selected={a.country === c.code}
                onPress={() => set("country", c.code)}
                testID={`ob-country-${c.code}`}
              />
            ))}
          </View>
          <Text style={styles.helperNote}>We use this for prices and delivery options.</Text>
          <Text style={[styles.qLabel, { marginTop: 22 }]}>{ob("birthday")}</Text>
          <View style={styles.dobRow}>
            <TextInput
              style={[styles.input, styles.dobInput]}
              value={dob.d}
              onChangeText={(v) => setDob((p) => ({ ...p, d: v.replace(/\D/g, "").slice(0, 2) }))}
              placeholder="DD"
              keyboardType="number-pad"
              placeholderTextColor={colors.muted}
              testID="ob-dob-d"
            />
            <TextInput
              style={[styles.input, styles.dobInput]}
              value={dob.m}
              onChangeText={(v) => setDob((p) => ({ ...p, m: v.replace(/\D/g, "").slice(0, 2) }))}
              placeholder="MM"
              keyboardType="number-pad"
              placeholderTextColor={colors.muted}
              testID="ob-dob-m"
            />
            <TextInput
              style={[styles.input, styles.dobInput, { flexGrow: 1.5 }]}
              value={dob.y}
              onChangeText={(v) => setDob((p) => ({ ...p, y: v.replace(/\D/g, "").slice(0, 4) }))}
              placeholder="YYYY"
              keyboardType="number-pad"
              placeholderTextColor={colors.muted}
              testID="ob-dob-y"
            />
          </View>
        </View>
      ),
    });
  }

  if (key === "goals") {
    return shell({
      title: ob("goalsTitle"),
      subtitle: `${ob("goalsSub")} ${ob("chooseAll")}`,
      artIcon: "target",
      primaryDisabled: a.goals.length === 0,
      children: GOALS.map((g) => (
        <Option
          key={g}
          multi
          label={ob(`g_${g}`)}
          selected={a.goals.includes(g)}
          onPress={() => toggle("goals", g)}
          testID={`ob-goal-${g}`}
        />
      )),
    });
  }

  if (key === "shape") {
    return shell({
      title: ob("shapeTitle"),
      subtitle: `${ob("shapeSub")}\n${ob("noRightAnswer")}`,
      artIcon: "user",
      primaryDisabled: !a.body_shape,
      children: SHAPES.map((s) => (
        <Option
          key={s}
          label={ob(`s_${s}`)}
          selected={a.body_shape === s}
          onPress={() => set("body_shape", s)}
          testID={`ob-shape-${s}`}
        />
      )),
    });
  }

  if (key === "bodyGoal") {
    return shell({
      title: ob("bodyGoalTitle"),
      subtitle: ob("bodyGoalSub"),
      artIcon: "award",
      primaryDisabled: !a.body_goal,
      children: BODY_GOALS.map((g) => (
        <Option
          key={g}
          label={ob(`bg_${g}`)}
          selected={a.body_goal === g}
          onPress={() => set("body_goal", g)}
          testID={`ob-bodygoal-${g}`}
        />
      )),
    });
  }

  if (key === "experience") {
    return shell({
      title: ob("expTitle"),
      subtitle: ob("expSub"),
      artIcon: "activity",
      primaryDisabled: a.has_experience === null,
      children: (
        <View>
          <Option label={ob("yes")} selected={a.has_experience === true} onPress={() => set("has_experience", true)} testID="ob-exp-yes" />
          <Option label={ob("no")} selected={a.has_experience === false} onPress={() => set("has_experience", false)} testID="ob-exp-no" />
          {a.has_experience === false && (
            <View style={styles.noteCard}>
              <Text style={styles.noteText}>{ob("expNoNote")}</Text>
            </View>
          )}
        </View>
      ),
    });
  }

  if (key === "duration") {
    return shell({
      title: ob("durTitle"),
      artIcon: "clock",
      primaryDisabled: !a.experience_duration,
      children: DURATIONS.map((d) => (
        <Option key={d} label={ob(`d_${d}`)} selected={a.experience_duration === d} onPress={() => set("experience_duration", d)} testID={`ob-dur-${d}`} />
      )),
    });
  }

  if (key === "frequency") {
    return shell({
      title: ob("freqTitle"),
      artIcon: "repeat",
      primaryDisabled: !a.practice_frequency,
      children: FREQS.map((f) => (
        <Option key={f} label={ob(`f_${f}`)} selected={a.practice_frequency === f} onPress={() => set("practice_frequency", f)} testID={`ob-freq-${f}`} />
      )),
    });
  }

  if (key === "level") {
    return shell({
      title: ob("levelTitle"),
      artIcon: "bar-chart",
      primaryDisabled: !a.self_level,
      children: LEVELS.map((l) => (
        <Option key={l} label={ob(`l_${l}`)} selected={a.self_level === l} onPress={() => set("self_level", l)} testID={`ob-level-${l}`} />
      )),
    });
  }

  if (key === "activity") {
    return shell({
      title: ob("activityTitle"),
      subtitle: ob("activitySub"),
      artIcon: "trending-up",
      primaryDisabled: !a.activity_level,
      children: ACTIVITY.map((x) => (
        <Option key={x.v} emoji={x.e} label={ob(`a_${x.v}`)} selected={a.activity_level === x.v} onPress={() => set("activity_level", x.v)} testID={`ob-activity-${x.v}`} />
      )),
    });
  }

  if (key === "sleep") {
    return shell({
      title: ob("sleepTitle"),
      subtitle: ob("sleepSub"),
      artIcon: "moon",
      primaryDisabled: !a.sleep_hours,
      children: SLEEP.map((s) => (
        <Option key={s} label={ob(`sl_${s}`)} selected={a.sleep_hours === s} onPress={() => set("sleep_hours", s)} testID={`ob-sleep-${s}`} />
      )),
    });
  }

  if (key === "barriers") {
    return shell({
      title: ob("barriersTitle"),
      subtitle: `${ob("barriersSub")} ${ob("chooseAll")}`,
      artIcon: "alert-circle",
      primaryDisabled: a.barriers.length === 0,
      children: BARRIERS.map((b) => (
        <Option key={b} multi label={ob(`b_${b}`)} selected={a.barriers.includes(b)} onPress={() => toggle("barriers", b)} testID={`ob-barrier-${b}`} />
      )),
    });
  }

  if (key === "water") {
    return shell({
      title: ob("waterTitle"),
      subtitle: ob("waterSub"),
      artIcon: "droplet",
      primaryDisabled: !a.water_intake,
      children: WATER.map((w) => (
        <Option key={w} label={ob(`w_${w}`)} selected={a.water_intake === w} onPress={() => set("water_intake", w)} testID={`ob-water-${w}`} />
      )),
    });
  }

  if (key === "measure") {
    return shell({
      title: ob("measureTitle"),
      subtitle: ob("measureSub"),
      artIcon: "maximize-2",
      primaryDisabled: heightNum < 100 || heightNum > 230 || weightNum < 30 || weightNum > 250,
      children: (
        <View>
          <Text style={styles.qLabel}>{ob("height")}</Text>
          <View style={styles.measureRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={a.height_cm}
              onChangeText={(v) => set("height_cm", v.replace(/[^0-9.]/g, ""))}
              placeholder="165"
              keyboardType="decimal-pad"
              placeholderTextColor={colors.muted}
              testID="ob-height"
            />
            <Text style={styles.unit}>cm</Text>
          </View>
          <Text style={[styles.qLabel, { marginTop: 22 }]}>{ob("currentWeightLabel")}</Text>
          <View style={styles.measureRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={a.weight_kg}
              onChangeText={(v) => set("weight_kg", v.replace(/[^0-9.]/g, ""))}
              placeholder="65"
              keyboardType="decimal-pad"
              placeholderTextColor={colors.muted}
              testID="ob-weight"
            />
            <Text style={styles.unit}>kg</Text>
          </View>
        </View>
      ),
    });
  }

  if (key === "bmi") {
    const cat = bmiCat(localBmi);
    const CAT_COLOR: Record<string, string> = {
      underweight: "#5FA3B4",
      healthy: "#6EA35F",
      overweight: "#D2963F",
      obese: "#C4665A",
    };
    const MSG: Record<string, [string, string]> = {
      underweight: ["msgUnderTitle", "msgUnderBody"],
      healthy: ["msgHealthyTitle", "msgHealthyBody"],
      overweight: ["msgOverTitle", "msgOverBody"],
      obese: ["msgHigherTitle", "msgHigherBody"],
    };
    const LEVEL: Record<string, string> = {
      sitting: "lvLow",
      home: "lvLow",
      light: "lvLight",
      active: "lvModerate",
      very: "lvHigh",
      job: "lvHigh",
    };
    const snapshot = [
      { icon: "home" as const, label: ob("lifestyle"), value: a.activity_level ? ob(`a_${a.activity_level}`) : "—" },
      { icon: "activity" as const, label: ob("activityLevel"), value: ob(LEVEL[a.activity_level] ?? "lvModerate") },
      { icon: "user" as const, label: ob("bodyType"), value: a.body_shape ? ob(`s_${a.body_shape}`) : "—" },
      { icon: "moon" as const, label: ob("sleepLabel"), value: a.sleep_hours ? ob(`sl_${a.sleep_hours}`) : "—" },
      { icon: "droplet" as const, label: ob("waterIntake"), value: a.water_intake ? ob(`w_${a.water_intake}`) : "—" },
    ];
    return shell({
      hideArt: true,
      title: `${ob("summaryTitle")} ${ob("summaryTitleAccent")}`,
      subtitle: ob("summarySub"),
      children: (
        <View>
          <View style={styles.bmiCard} testID="ob-bmi-card">
            <View style={styles.bmiTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.bmiLabel}>{ob("yourBmi")}</Text>
                <Text style={styles.bmiSubLabel}>{ob("bodyMassIndex")}</Text>
              </View>
              <View style={styles.bmiBadge}>
                <Text style={styles.bmiValue} testID="ob-bmi-value">
                  {localBmi.toFixed(1)}
                </Text>
                <Text style={styles.bmiCat}>{ob(cat)}</Text>
              </View>
            </View>
            <View style={{ marginTop: 14 }}>
              <BmiScale bmi={localBmi} />
            </View>
            <View style={styles.legendRow}>
              {(["underweight", "healthy", "overweight", "obese"] as const).map((c) => (
                <Text
                  key={c}
                  style={[styles.legend, { color: CAT_COLOR[c] }, cat === c && { fontWeight: "700" }]}
                >
                  {ob(c)}
                </Text>
              ))}
            </View>
            <View style={styles.msgBox}>
              <View style={styles.msgIcon}>
                <Feather name="feather" size={15} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.msgTitle}>{ob(MSG[cat][0])}</Text>
                <Text style={styles.msgBody}>{ob(MSG[cat][1])}</Text>
              </View>
            </View>
          </View>

          <View style={styles.snapCard}>
            <Text style={styles.snapKicker}>{ob("yourSnapshot")}</Text>
            <View style={styles.snapBody}>
              <View style={{ flex: 1 }}>
                {snapshot.map((s, i) => (
                  <View key={s.label} style={[styles.snapRow, i < snapshot.length - 1 && styles.snapRowBorder]}>
                    <View style={styles.snapIcon}>
                      <Feather name={s.icon} size={14} color={colors.taupe} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.snapLabel}>{s.label}</Text>
                      <Text style={styles.snapValue}>{s.value}</Text>
                    </View>
                  </View>
                ))}
              </View>
              <View style={styles.snapAvatarWrap}>
                <View style={styles.snapAvatarHalo} />
                <Image
                  source={img("snapshot")}
                  style={styles.snapAvatar}
                  contentFit="contain"
                />
              </View>
            </View>
          </View>

          <View style={styles.cheerCard}>
            <View style={styles.cheerIcon}>
              <Feather name="heart" size={16} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cheerTitle}>{ob("doingAmazing")}</Text>
              <Text style={styles.cheerBody}>{ob("doingAmazingBody")}</Text>
            </View>
          </View>

          <View style={styles.noteCard}>
            <Feather name="info" size={13} color={colors.taupe} />
            <Text style={styles.noteText}>{ob("bmiNote")}</Text>
          </View>
        </View>
      ),
    });
  }
  if (key === "target") {
    return shell({
      title: ob("targetTitle"),
      subtitle: ob("targetSub"),
      artIcon: "flag",
      primaryDisabled: !(parseFloat(a.target_weight_kg) > 25) || !a.deadline,
      children: (
        <View>
          <Text style={styles.qLabel}>{ob("goalWeight")}</Text>
          <View style={styles.measureRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={a.target_weight_kg}
              onChangeText={(v) => set("target_weight_kg", v.replace(/[^0-9.]/g, ""))}
              placeholder={weightNum ? String(Math.round(weightNum - 5)) : "60"}
              keyboardType="decimal-pad"
              placeholderTextColor={colors.muted}
              testID="ob-target-weight"
            />
            <Text style={styles.unit}>kg</Text>
          </View>
          <Text style={[styles.qLabel, { marginTop: 22 }]}>{ob("deadlineQ")}</Text>
          <View style={{ marginTop: 10 }}>
            {DEADLINES.map((d) => (
              <Option key={d} label={ob(`dl_${d}`)} selected={a.deadline === d} onPress={() => set("deadline", d)} testID={`ob-deadline-${d}`} />
            ))}
          </View>
        </View>
      ),
    });
  }

  if (key === "schedule") {
    return shell({
      title: ob("scheduleTitle"),
      artIcon: "calendar",
      children: (
        <View>
          <Text style={styles.qLabel}>{ob("daysQ")}</Text>
          <View style={styles.chipRow}>
            {DAYS.map((d) => (
              <Chip
                key={d}
                label={`${d}${d === 6 ? "+" : ""} ${ob("daysUnit")}`}
                selected={a.days_per_week === d}
                onPress={() => set("days_per_week", d)}
                testID={`ob-days-${d}`}
              />
            ))}
          </View>
          <Text style={[styles.qLabel, { marginTop: 24 }]}>{ob("sessionQ")}</Text>
          <View style={styles.chipRow}>
            {SESSIONS.map((s) => (
              <Chip
                key={s}
                label={`${s} ${ob("minutes")}`}
                selected={a.session_minutes === s}
                onPress={() => set("session_minutes", s)}
                testID={`ob-session-${s}`}
              />
            ))}
          </View>
        </View>
      ),
    });
  }

  if (key === "equipment") {
    return shell({
      title: ob("equipTitle"),
      subtitle: ob("equipSub"),
      artIcon: "circle",
      primaryDisabled: a.equipment.length === 0,
      children: EQUIPMENT.map((e) => (
        <Option key={e} multi label={ob(`e_${e}`)} selected={a.equipment.includes(e)} onPress={() => toggleEquipment(e)} testID={`ob-equip-${e}`} />
      )),
    });
  }

  // ---------- Result screens ----------
  if (!plan) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  if (key === "journey") {
    const caps = ["cap1", "cap2", "cap3", "cap4", "cap5", "cap6"];
    return (
      <View style={styles.container} testID="ob-journey-screen">
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: insets.top + 12, paddingBottom: 130 }}
        >
          <View style={styles.resultHeader}>
            <Pressable onPress={back} style={styles.roundBtn} hitSlop={10} testID="ob-journey-back">
              <Feather name="arrow-left" size={18} color={colors.text} />
            </Pressable>
          </View>
          <Text style={styles.resultTitle}>{ob("journeyTitle")}</Text>
          <Text style={styles.resultSub}>{ob("journeySub")}</Text>

          <View style={styles.statRow}>
            {[
              { l: ob("startingWeight"), v: `${plan.starting_weight}` },
              { l: ob("goalWeight"), v: `${plan.goal_weight}` },
              { l: ob("totalToLose"), v: `${plan.total_to_lose}` },
            ].map((s, i) => (
              <View key={s.l} style={[styles.statCell, i < 2 && styles.statDivider]}>
                <Text style={styles.statLabel}>{s.l}</Text>
                <Text style={styles.statValue}>
                  {s.v}
                  <Text style={styles.statUnit}> kg</Text>
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.roadmapHead}>
            <Feather name="feather" size={16} color={colors.rose} />
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitleTight}>{ob("progressRoadmap")}</Text>
              <Text style={styles.sectionSub}>{ob("roadmapSub")}</Text>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 6 }}>
            {plan.milestones.map((m, i) => {
              const isFirst = i === 0;
              const isLast = i === plan.milestones.length - 1;
              return (
                <View key={m.week} style={styles.mileCard} testID={`ob-milestone-${m.week}`}>
                  <Text style={[styles.mileWeek, (isFirst || isLast) && { color: colors.primary }]}>
                    {isFirst ? ob("today") : `${ob("week")} ${m.week}${isLast ? "+" : ""}`}
                  </Text>
                  <Text style={styles.mileWeight}>
                    {m.weight}
                    <Text style={styles.mileUnit}> kg</Text>
                  </Text>
                  <Image source={img(`journey${Math.min(i, JOURNEY_SLOTS - 1) + 1}`)} style={styles.mileAvatar} contentFit="contain" />
                  <Text style={styles.mileCaption}>{ob(caps[Math.min(i, caps.length - 1)])}</Text>
                </View>
              );
            })}
          </ScrollView>

          <View style={styles.timeline}>
            <View style={styles.timelineLine} />
            {plan.milestones.map((m, i) => {
              const isLast = i === plan.milestones.length - 1;
              return (
                <View key={m.week} style={[styles.timelineDot, isLast && styles.timelineDotGoal]}>
                  {isLast && <Feather name="star" size={9} color={colors.onPrimary} />}
                </View>
              );
            })}
          </View>

          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>{ob("estWeightProgress")}</Text>
            <WeightChart
              points={plan.milestones}
              labels={[ob("estProgressLegend"), ob("healthyRangeLegend"), ob("today"), ob("week")]}
            />
          </View>

          <View style={styles.journeyCard}>
            <View style={styles.journeyIcon}>
              <Feather name="calendar" size={16} color={colors.taupe} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.journeyWeeks}>
                {plan.weeks_min} – {plan.weeks_max} {ob("week").toLowerCase()}s
              </Text>
              <Text style={styles.journeyMeta}>{ob("weeksToGoal")}</Text>
              <Text style={styles.journeyNote}>{ob("journeyNote")}</Text>
              <Text style={styles.journeyNote}>{ob("journeyNote2")}</Text>
            </View>
          </View>

          <View style={styles.consistentCard}>
            <View style={{ flex: 1 }}>
              <View style={styles.consistentHead}>
                <View style={styles.cheerIcon}>
                  <Feather name="heart" size={16} color={colors.primary} />
                </View>
                <Text style={styles.consistentTitle}>{ob("consistentTitle")}</Text>
              </View>
              <Text style={styles.consistentBody}>{ob("consistentBody")}</Text>
            </View>
            <Image source={img("consistency")} style={styles.consistentAvatar} contentFit="contain" />
          </View>
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          <Pressable style={styles.darkBtn} onPress={() => setIndex((i) => i + 1)} testID="ob-journey-continue">
            <Text style={styles.darkBtnText}>{ob("continueToPlan")}</Text>
            <Feather name="arrow-right" size={15} color="#FFF" />
          </Pressable>
        </View>
      </View>
    );
  }

  if (key === "plan") {
    const days = ["M", "T", "W", "T", "F", "S", "S"].slice(0, plan.days_per_week);
    const ringPct = 0.72;
    const R = 30;
    const C = 2 * Math.PI * R;
    const rows = [
      {
        icon: "activity" as const,
        label: ob("workoutDays"),
        value: `${plan.days_per_week} ${ob("daysUnit")} ${ob("perWeek")}`,
        right: (
          <View style={{ alignItems: "flex-end" }}>
            <View style={styles.dayRow}>
              {days.map((d, i) => (
                <View key={`${d}${i}`} style={styles.dayPill}>
                  <Text style={styles.dayText}>{d}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.weekendText}>{ob("weekendRest")}</Text>
          </View>
        ),
      },
      {
        icon: "clock" as const,
        label: ob("sessionLength"),
        value: `${plan.session_minutes} ${ob("minutes")}`,
        right: <Text style={styles.rowBadge}>{plan.session_minutes} MIN</Text>,
      },
      {
        icon: "bar-chart" as const,
        label: ob("startingLevel"),
        value: ob(`l_${plan.level}`),
        right: <Text style={styles.rowBadge}>4 {ob("week").toUpperCase()}S</Text>,
      },
      {
        icon: "target" as const,
        label: ob("focusAreas"),
        value: plan.focus_areas.join(" • "),
      },
      {
        icon: "moon" as const,
        label: ob("sleepGoal"),
        value: plan.sleep_goal,
        right: <Text style={styles.rowBadge}>{plan.sleep_goal}</Text>,
      },
      {
        icon: "coffee" as const,
        label: ob("nutritionLabel"),
        value: ob("nutritionValue"),
      },
    ];
    return (
      <View style={styles.container} testID="ob-plan-screen">
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: insets.top + 12, paddingBottom: 130 }}
        >
          <View style={styles.resultHeader}>
            <Pressable onPress={() => setIndex((i) => i - 1)} style={styles.roundBtn} hitSlop={10} testID="ob-plan-back">
              <Feather name="arrow-left" size={18} color={colors.text} />
            </Pressable>
          </View>
          <Oak7Text style={styles.resultTitle}>{ob("planTitleA")}</Oak7Text>
          <Text style={styles.resultTitleAccent}>✦ {ob("planTitleB")} ✦</Text>
          <Text style={styles.resultSub}>{ob("planSub")}</Text>

          <View style={styles.goalCard}>
            <View style={styles.goalLeft}>
              <Text style={styles.goalKicker}>{ob("yourGoal")}</Text>
              <Text style={styles.goalHead}>
                {a.goals.slice(0, 2).map((g) => ob(`g_${g}`)).join(" & ") || ob("g_tone_body")}
              </Text>
              <Text style={styles.goalSub}>{ob("goalSubline")}</Text>
            </View>
            <View style={styles.goalMid}>
              <Text style={styles.goalMidLabel}>{ob("startingWeightU")}</Text>
              <Text style={styles.goalMidValue}>
                {plan.starting_weight}
                <Text style={styles.statUnit}> kg</Text>
              </Text>
              <Text style={[styles.goalMidLabel, { marginTop: 10 }]}>{ob("goalWeightU")}</Text>
              <Text style={styles.goalMidValue}>
                {plan.goal_weight}
                <Text style={styles.statUnit}> kg</Text>
              </Text>
            </View>
            <View style={styles.goalRing}>
              <Text style={styles.goalMidLabel}>{ob("totalToLoseU")}</Text>
              <View style={styles.ringWrap}>
                <Svg width={74} height={74}>
                  <Circle cx={37} cy={37} r={R} stroke={colors.beige} strokeWidth={6} fill="none" />
                  <Circle
                    cx={37}
                    cy={37}
                    r={R}
                    stroke={colors.primary}
                    strokeWidth={6}
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={`${C * ringPct} ${C}`}
                    transform="rotate(-90 37 37)"
                  />
                </Svg>
                <View style={styles.ringInner}>
                  <Text style={styles.ringValue}>{plan.total_to_lose} kg</Text>
                  <Text style={styles.ringLabel}>{ob("toGo")}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.planCard}>
            <View style={styles.planHead}>
              <Feather name="feather" size={15} color={colors.rose} />
              <Text style={styles.planKicker}>{ob("yourPlan")}</Text>
            </View>
            {rows.map((r, i) => (
              <View key={r.label} style={[styles.planRow, i < rows.length - 1 && styles.planRowBorder]}>
                <View style={styles.planIcon}>
                  <Feather name={r.icon} size={15} color={colors.taupe} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.planLabel}>{r.label}</Text>
                  <Text style={styles.planValue}>{r.value}</Text>
                </View>
                {r.right ?? null}
              </View>
            ))}

            <View style={styles.hydrationBlock}>
              <View style={styles.planRowNoBorder}>
                <View style={styles.planIcon}>
                  <Feather name="droplet" size={15} color={colors.taupe} />
                </View>
                <Text style={styles.planLabel}>{ob("hydrationGoal")}</Text>
              </View>
              <View style={styles.hydrationRow}>
                <View style={[styles.hydrationBox, !plan.water_goal_reached && styles.hydrationBoxActive]}>
                  <Text style={styles.hydrationIf}>{ob("hydrationIfLess")}</Text>
                  <Text style={styles.hydrationValue}>{ob("hydrationGoalLine")}</Text>
                </View>
                <Text style={styles.orWord}>{ob("orWord")}</Text>
                <View style={[styles.hydrationBox, plan.water_goal_reached && styles.hydrationBoxActive]}>
                  <Text style={styles.hydrationIf}>{ob("hydrationIfMore")}</Text>
                  <Text style={styles.hydrationSmall}>{ob("goalAchieved")}</Text>
                  <View style={styles.hydrationCheckRow}>
                    <Text style={styles.hydrationValue}>{ob("hydrationAchieved")}</Text>
                    <Feather name="check" size={13} color={colors.success} />
                  </View>
                </View>
              </View>
              <View style={styles.hydrationNote}>
                <Feather name="info" size={12} color={colors.taupe} />
                <Text style={styles.hydrationNoteText}>{ob("hydrationNote")}</Text>
              </View>
            </View>
          </View>

          <View style={styles.quoteCard}>
            <Image source={img("quote")} style={styles.quoteAvatar} contentFit="contain" />
            <Text style={styles.quoteMark}>“</Text>
            <Text style={styles.quoteText}>{ob("planQuote")}</Text>
          </View>

          <View style={styles.journeyStrip}>
            <View style={styles.journeyStripHead}>
              <View style={styles.journeyIcon}>
                <Feather name="trending-up" size={15} color={colors.taupe} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.journeyStripKicker}>{ob("yourEstJourneyU")}</Text>
                <Text style={styles.sectionSub}>{ob("basedOnData")}</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.journeyStripWeeks}>
                  {plan.weeks_min} – {plan.weeks_max}
                </Text>
                <Text style={styles.sectionSub}>{ob("week").toLowerCase()}s</Text>
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 18, marginTop: 14 }}>
              {plan.milestones.map((m, i) => {
                const isLast = i === plan.milestones.length - 1;
                return (
                  <View key={m.week} style={{ alignItems: "center", minWidth: 52 }}>
                    <View style={[styles.stripDot, isLast && styles.timelineDotGoal]} />
                    <Text style={styles.stripWeek}>
                      {i === 0 ? ob("today") : `${ob("week")} ${m.week}${isLast ? "+" : ""}`}
                    </Text>
                    <Text style={styles.stripWeight}>{m.weight} kg</Text>
                    {isLast && <Text style={styles.stripGoal}>{ob("goalLabel")}</Text>}
                  </View>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.secretCard}>
            <View style={styles.secretIcon}>
              <Feather name="feather" size={17} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cheerTitle}>{ob("consistencySecret")}</Text>
              <Text style={styles.cheerBody}>{ob("consistencyBody")}</Text>
            </View>
          </View>
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          <Pressable style={styles.darkBtn} onPress={() => setIndex((i) => i + 1)} testID="ob-plan-continue">
            <Oak7Text style={styles.darkBtnText}>{ob("letsStart")}</Oak7Text>
            <Feather name="arrow-right" size={15} color="#FFF" />
          </Pressable>
        </View>
      </View>
    );
  }
  // welcome offer
  return (
    <View style={styles.container} testID="ob-offer-screen">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: insets.top + 24, paddingBottom: 130 }}>
        <View style={styles.resultArtWrap}>
          <View style={styles.resultHalo} />
          <Image
            source={img("welcomeOffer")}
            style={styles.resultArt}
            contentFit="contain"
          />
        </View>
        <Oak7Text style={styles.resultTitle}>{ob("offerTitle")}</Oak7Text>
        <Oak7Text style={styles.resultSub}>{plan.has_equipment ? ob("offerHasEquip") : ob("offerNoEquip")}</Oak7Text>

        <View style={styles.offerCard}>
          <Oak7Text style={styles.offerBody}>{ob("offerBody")}</Oak7Text>
          <Text style={styles.codeKicker}>{ob("yourCode")}</Text>
          <Pressable style={styles.codeBox} onPress={copyCode} testID="ob-copy-code">
            <Text style={styles.codeText} testID="ob-welcome-code">{offer?.code ?? "—"}</Text>
            <Feather name="copy" size={16} color={colors.taupe} />
          </Pressable>
          <Text style={styles.codeNote}>{ob("codeNote")}</Text>
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable style={styles.primaryBtn} onPress={finishFlow} testID="ob-offer-continue">
          <Text style={styles.primaryText}>{ob("finish")}</Text>
          <Feather name="arrow-right" size={15} color={colors.onPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  center: { alignItems: "center", justifyContent: "center", gap: 14 },
  buildingText: { fontFamily: font.family, fontSize: 13, color: colors.sub },

  helperNote: { fontFamily: font.family, fontSize: 11.5, color: colors.muted, marginTop: 8 },
  qLabel: { fontFamily: font.family, fontSize: 13, fontWeight: "700", color: colors.text, marginBottom: 9 },
  input: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontFamily: font.family,
    fontSize: 15,
    color: colors.text,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  dobRow: { flexDirection: "row", gap: 10 },
  dobInput: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, textAlign: "center" },
  measureRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  unit: { fontFamily: font.family, fontSize: 14, color: colors.sub, width: 26 },

  noteCard: {
    flexDirection: "row",
    gap: 9,
    alignItems: "flex-start",
    backgroundColor: colors.chip,
    borderRadius: radius.lg,
    padding: 13,
    marginTop: 14,
  },
  noteText: { flex: 1, fontFamily: font.family, fontSize: 11.5, lineHeight: 17, color: colors.text },

  // BMI
  bmiCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  bmiTop: { flexDirection: "row", alignItems: "center" },
  bmiLabel: { fontFamily: font.family, fontSize: 11, fontWeight: "700", letterSpacing: 1.1, color: colors.taupe },
  bmiSubLabel: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 3 },
  bmiBadge: {
    backgroundColor: colors.chip,
    borderRadius: radius.pill,
    paddingHorizontal: 18,
    paddingVertical: 10,
    alignItems: "center",
  },
  bmiValue: { fontFamily: font.serif, fontSize: 24, color: colors.primary },
  bmiCat: { fontFamily: font.family, fontSize: 10.5, color: colors.sub },
  legendRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 14 },
  legend: { fontFamily: font.family, fontSize: 10.5, color: colors.sub },
  legendActive: { color: colors.primary, fontWeight: "700" },

  // Result screens
  resultTitle: { fontFamily: font.serif, fontSize: 28, lineHeight: 35, color: colors.heading, textAlign: "center" },
  resultSub: {
    fontFamily: font.family,
    fontSize: 13,
    lineHeight: 20,
    color: colors.sub,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 20,
  },
  statRow: {
    flexDirection: "row",
    backgroundColor: colors.chip,
    borderRadius: radius.xl,
    padding: 16,
  },
  statCell: { flex: 1, alignItems: "center" },
  statLabel: { fontFamily: font.family, fontSize: 10.5, color: colors.sub, textAlign: "center" },
  statValue: { fontFamily: font.serif, fontSize: 22, color: colors.heading, marginTop: 4 },
  statUnit: { fontFamily: font.family, fontSize: 11, color: colors.sub },
  sectionTitle: { fontFamily: font.serif, fontSize: 19, color: colors.heading, marginTop: 24, marginBottom: 12 },

  mileCard: {
    width: 96,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 11,
    alignItems: "center",
  },
  mileCardGoal: { borderColor: colors.borderStrong, backgroundColor: colors.sheet },
  mileWeek: { fontFamily: font.family, fontSize: 11, color: colors.sub },
  mileWeight: { fontFamily: font.serif, fontSize: 18, color: colors.heading, marginTop: 3 },
  mileUnit: { fontFamily: font.family, fontSize: 10.5, color: colors.sub },
  mileBarWrap: { height: 84, justifyContent: "flex-end", marginTop: 8 },
  mileBar: { width: 26, borderRadius: 8, backgroundColor: colors.rose },
  mileGoalTag: { fontFamily: font.family, fontSize: 8.5, fontWeight: "700", color: colors.primary, letterSpacing: 0.8, marginTop: 6 },

  journeyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginTop: 18,
  },
  journeyIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.roseTint,
    alignItems: "center",
    justifyContent: "center",
  },
  journeyWeeks: { fontFamily: font.serif, fontSize: 19, color: colors.heading },
  journeyMeta: { fontFamily: font.family, fontSize: 11.5, color: colors.sub, marginTop: 2 },

  goalCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.chip,
    borderRadius: radius.xl,
    padding: 18,
  },
  goalKicker: { fontFamily: font.family, fontSize: 10, fontWeight: "700", letterSpacing: 1.1, color: colors.taupe },
  goalHead: { fontFamily: font.serif, fontSize: 18, lineHeight: 23, color: colors.heading, marginTop: 6 },
  goalWeights: { alignItems: "flex-end" },
  goalWeightLabel: { fontFamily: font.family, fontSize: 10.5, color: colors.sub },
  goalWeightValue: { fontFamily: font.serif, fontSize: 24, color: colors.heading, marginTop: 3 },

  planList: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  planRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  planRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  planIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.roseTint,
    alignItems: "center",
    justifyContent: "center",
  },
  planLabel: { fontFamily: font.family, fontSize: 11.5, color: colors.sub },
  planValue: { fontFamily: font.family, fontSize: 13.5, fontWeight: "700", color: colors.text, marginTop: 2 },

  quoteCard: { backgroundColor: colors.sheet, borderRadius: radius.xl, padding: 18, marginTop: 18 },
  quoteMark: { fontFamily: font.serif, fontSize: 34, lineHeight: 38, color: colors.primary, textAlign: "center" },
  quoteText: { fontFamily: font.serif, fontSize: 17, lineHeight: 26, color: colors.heading, textAlign: "center" },
  lastBody: { fontFamily: font.family, fontSize: 13.5, lineHeight: 21, color: colors.text },

  resultArtWrap: { alignItems: "center", justifyContent: "flex-end", height: 200, marginBottom: 12 },
  resultHalo: { position: "absolute", bottom: 4, width: 170, height: 170, borderRadius: 85, backgroundColor: colors.halo },
  resultArt: { width: 190, height: 200 },
  offerCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    marginTop: 6,
  },
  offerBody: { fontFamily: font.family, fontSize: 13.5, lineHeight: 21, color: colors.text },
  codeKicker: { fontFamily: font.family, fontSize: 10, fontWeight: "700", letterSpacing: 1.2, color: colors.taupe, marginTop: 18 },
  codeBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.chip,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderStyle: "dashed",
    paddingHorizontal: 16,
    paddingVertical: 15,
    marginTop: 8,
  },
  codeText: { fontFamily: font.family, fontSize: 17, fontWeight: "700", letterSpacing: 1.6, color: colors.heading },
  codeNote: { fontFamily: font.family, fontSize: 11.5, lineHeight: 17, color: colors.sub, marginTop: 12 },

  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 15,
  },
  primaryText: { fontFamily: font.family, fontSize: 15, fontWeight: "700", color: colors.onPrimary },
  // --- mockup-matched screens ---
  resultHeader: { flexDirection: "row", marginBottom: 6 },
  roundBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  resultTitleAccent: {
    fontFamily: font.serif,
    fontSize: 24,
    color: colors.primary,
    textAlign: "center",
    fontStyle: "italic",
    marginTop: 2,
  },
  statDivider: { borderRightWidth: 1, borderRightColor: colors.borderStrong },
  sectionTitleTight: { fontFamily: font.serif, fontSize: 19, color: colors.heading },
  sectionSub: { fontFamily: font.family, fontSize: 11, color: colors.sub, marginTop: 2 },
  roadmapHead: { flexDirection: "row", gap: 10, alignItems: "center", marginTop: 24, marginBottom: 12 },

  mileAvatar: { width: 74, height: 96, marginTop: 6 },
  mileCaption: { fontFamily: font.family, fontSize: 9.5, lineHeight: 13, color: colors.sub, textAlign: "center", marginTop: 6 },
  timeline: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10, paddingHorizontal: 6 },
  timelineLine: { position: "absolute", left: 10, right: 10, height: 2, backgroundColor: colors.beige },
  timelineDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.rose },
  timelineDotGoal: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  chartCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginTop: 20,
  },
  chartTitle: { fontFamily: font.serif, fontSize: 16, color: colors.heading, marginBottom: 6 },
  journeyNote: { fontFamily: font.family, fontSize: 10.5, lineHeight: 15, color: colors.sub, marginTop: 6 },
  consistentCard: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    backgroundColor: colors.chip,
    borderRadius: radius.xl,
    padding: 16,
    marginTop: 18,
    overflow: "hidden",
  },
  consistentHead: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 },
  consistentTitle: { flex: 1, fontFamily: font.serif, fontSize: 16, lineHeight: 21, color: colors.heading },
  consistentBody: { fontFamily: font.family, fontSize: 11.5, lineHeight: 17, color: colors.text },
  consistentAvatar: { width: 92, height: 104 },
  darkBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#332622",
    borderRadius: radius.pill,
    paddingVertical: 16,
  },
  darkBtnText: { fontFamily: font.family, fontSize: 15, fontWeight: "700", color: "#FFF" },

  // BMI summary
  msgBox: {
    flexDirection: "row",
    gap: 11,
    alignItems: "flex-start",
    backgroundColor: colors.chip,
    borderRadius: radius.lg,
    padding: 14,
    marginTop: 16,
  },
  msgIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.roseTint,
    alignItems: "center",
    justifyContent: "center",
  },
  msgTitle: { fontFamily: font.family, fontSize: 13, fontWeight: "700", color: colors.heading },
  msgBody: { fontFamily: font.family, fontSize: 11.5, lineHeight: 17, color: colors.text, marginTop: 3 },
  snapCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginTop: 14,
  },
  snapKicker: { fontFamily: font.family, fontSize: 10, fontWeight: "700", letterSpacing: 1.3, color: colors.sub },
  snapBody: { flexDirection: "row", alignItems: "center", marginTop: 10 },
  snapRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9 },
  snapRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  snapIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.roseTint,
    alignItems: "center",
    justifyContent: "center",
  },
  snapLabel: { fontFamily: font.family, fontSize: 11, color: colors.sub },
  snapValue: { fontFamily: font.family, fontSize: 12.5, fontWeight: "600", color: colors.text, marginTop: 1 },
  snapAvatarWrap: { width: 118, height: 200, alignItems: "center", justifyContent: "flex-end" },
  snapAvatarHalo: { position: "absolute", bottom: 12, width: 108, height: 108, borderRadius: 54, backgroundColor: colors.halo },
  snapAvatar: { width: 116, height: 196 },
  cheerCard: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
    backgroundColor: colors.chip,
    borderRadius: radius.xl,
    padding: 16,
    marginTop: 14,
  },
  cheerIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.roseTint,
    alignItems: "center",
    justifyContent: "center",
  },
  cheerTitle: { fontFamily: font.family, fontSize: 13.5, fontWeight: "700", color: colors.heading },
  cheerBody: { fontFamily: font.family, fontSize: 11.5, lineHeight: 17, color: colors.text, marginTop: 3 },

  // Plan ready
  goalLeft: { flex: 1.15, paddingRight: 10 },
  goalSub: { fontFamily: font.family, fontSize: 10.5, lineHeight: 15, color: colors.sub, marginTop: 6 },
  goalMid: { flex: 0.85, borderLeftWidth: 1, borderLeftColor: colors.borderStrong, paddingLeft: 12 },
  goalMidLabel: { fontFamily: font.family, fontSize: 8.5, fontWeight: "700", letterSpacing: 0.9, color: colors.sub },
  goalMidValue: { fontFamily: font.serif, fontSize: 20, color: colors.heading, marginTop: 2 },
  goalRing: { alignItems: "center", paddingLeft: 8 },
  ringWrap: { width: 74, height: 74, alignItems: "center", justifyContent: "center", marginTop: 6 },
  ringInner: { position: "absolute", alignItems: "center" },
  ringValue: { fontFamily: font.serif, fontSize: 14, color: colors.heading },
  ringLabel: { fontFamily: font.family, fontSize: 7.5, fontWeight: "700", letterSpacing: 0.7, color: colors.sub },
  planCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginTop: 16,
  },
  planHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  planKicker: { fontFamily: font.family, fontSize: 10.5, fontWeight: "700", letterSpacing: 1.2, color: colors.sub },
  planRowNoBorder: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  dayRow: { flexDirection: "row", gap: 4 },
  dayPill: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.chip,
    alignItems: "center",
    justifyContent: "center",
  },
  dayText: { fontFamily: font.family, fontSize: 9.5, fontWeight: "700", color: colors.taupe },
  weekendText: { fontFamily: font.family, fontSize: 9, color: colors.sub, marginTop: 4 },
  rowBadge: { fontFamily: font.family, fontSize: 10.5, fontWeight: "700", color: colors.primary, letterSpacing: 0.5 },
  hydrationBlock: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 2 },
  hydrationRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  hydrationBox: { flex: 1, backgroundColor: colors.sheet, borderRadius: radius.md, padding: 10 },
  hydrationBoxActive: { backgroundColor: colors.chip, borderWidth: 1, borderColor: colors.borderStrong },
  hydrationIf: { fontFamily: font.family, fontSize: 9.5, lineHeight: 13, color: colors.sub },
  hydrationSmall: { fontFamily: font.family, fontSize: 9, color: colors.success, marginTop: 5 },
  hydrationValue: { fontFamily: font.family, fontSize: 12, fontWeight: "700", color: colors.heading, marginTop: 4 },
  hydrationCheckRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  orWord: { fontFamily: font.family, fontSize: 10, color: colors.sub },
  hydrationNote: { flexDirection: "row", gap: 7, alignItems: "flex-start", marginTop: 9, paddingBottom: 11 },
  hydrationNoteText: { flex: 1, fontFamily: font.family, fontSize: 10, lineHeight: 14, color: colors.sub },
  quoteAvatar: { width: 132, height: 176, alignSelf: "center" },
  journeyStrip: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginTop: 16,
  },
  journeyStripHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  journeyStripKicker: { fontFamily: font.family, fontSize: 10, fontWeight: "700", letterSpacing: 1.1, color: colors.taupe },
  journeyStripWeeks: { fontFamily: font.serif, fontSize: 17, color: colors.heading },
  stripDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.rose, marginBottom: 7 },
  stripWeek: { fontFamily: font.family, fontSize: 9.5, color: colors.sub },
  stripWeight: { fontFamily: font.family, fontSize: 11.5, fontWeight: "700", color: colors.text, marginTop: 2 },
  stripGoal: { fontFamily: font.family, fontSize: 8, fontWeight: "700", color: colors.primary, marginTop: 2 },
  secretCard: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
    backgroundColor: colors.chip,
    borderRadius: radius.xl,
    padding: 16,
    marginTop: 16,
  },
  secretIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.roseTint,
    alignItems: "center",
    justifyContent: "center",
  },
}));
