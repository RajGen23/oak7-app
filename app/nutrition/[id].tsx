import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { get, post } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, themedStyles } from "@/src/theme";

type Meal = {
  id: string;
  name: Record<string, string>;
  image: string;
  category: string;
  duration?: number;
  calories?: number;
  difficulty?: string;
  ingredients: string[];
  instructions: string[];
};

// ---------- Ingredient quantity parsing / scaling ----------

const QTY_RE = /^((?:\d+\s+)?\d+\/\d+|\d+(?:\.\d+)?)\s*(cups?|tbsp|tsp|scoops?|slices?|cloves?|g|kg|ml|l|oz)?\s+(?:of\s+)?(.+)$/i;
const METRIC = /^(g|kg|ml|l|oz)$/i;
const FRACS: [number, string][] = [
  [0, ""],
  [0.25, "1/4"],
  [1 / 3, "1/3"],
  [0.5, "1/2"],
  [2 / 3, "2/3"],
  [0.75, "3/4"],
];

function qtyToNum(q: string): number {
  let n = 0;
  for (const p of q.trim().split(/\s+/)) {
    if (p.includes("/")) {
      const [a, b] = p.split("/").map(Number);
      if (b) n += a / b;
    } else {
      n += Number(p) || 0;
    }
  }
  return n;
}

function fmtQty(n: number): string {
  const whole = Math.floor(n + 1e-6);
  const frac = n - whole;
  let best = "";
  let bd = 0.13;
  for (const [v, s] of FRACS) {
    const d = Math.abs(frac - v);
    if (d < bd) {
      bd = d;
      best = s;
    }
  }
  if (bd > 0.12) return String(Math.round(n * 100) / 100);
  if (whole === 0) return best || "0";
  return best ? `${whole} ${best}` : String(whole);
}

function fmtUnit(unit: string, n: number): string {
  if (!unit) return "";
  const u = unit.toLowerCase();
  const singulars = ["cup", "slice", "scoop", "clove"];
  const base = u.replace(/s$/, "");
  if (singulars.includes(base)) return n > 1.001 ? `${base}s` : base;
  return u;
}

function parseIngredient(raw: string): { name: string; qty: number | null; unit: string } {
  const m = raw.match(QTY_RE);
  if (!m) return { name: raw, qty: null, unit: "" };
  return { name: m[3], qty: qtyToNum(m[1]), unit: m[2] || "" };
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ---------- Screen ----------

export default function MealDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, pick } = useI18n();
  const { showToast } = useToast();
  const [meal, setMeal] = useState<Meal | null>(null);
  const [isFav, setIsFav] = useState(false);
  const [favBusy, setFavBusy] = useState(false);
  const [servings, setServings] = useState(1);

  useEffect(() => {
    if (!id) return;
    get(`/meals/${id}`).then(setMeal).catch(() => {});
    get(`/meal-favorites/${id}`)
      .then((r) => setIsFav(!!r.is_favorite))
      .catch(() => {});
  }, [id]);

  const toggleFav = async () => {
    if (!id || favBusy) return;
    setFavBusy(true);
    try {
      const res = await post(`/meal-favorites/${id}`);
      setIsFav(!!res.is_favorite);
      showToast(res.is_favorite ? t("addedToWishlist") : t("removedFromWishlist"));
    } catch {
      showToast(t("errorGeneric"), "error");
    } finally {
      setFavBusy(false);
    }
  };

  if (!meal) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container} testID="meal-detail-screen">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <View>
          <Image source={{ uri: meal.image }} style={styles.hero} contentFit="cover" />
          <Pressable
            testID="meal-back-btn"
            style={[styles.roundBtn, { top: insets.top + 8, left: 16 }]}
            onPress={() => router.back()}
            hitSlop={8}
          >
            <Feather name="chevron-left" size={22} color={colors.text} />
          </Pressable>
          <Pressable
            testID="meal-wishlist-btn"
            style={[styles.roundBtn, { top: insets.top + 8, right: 16 }]}
            onPress={toggleFav}
            disabled={favBusy}
            hitSlop={8}
          >
            <Feather
              name="heart"
              size={20}
              color={isFav ? colors.progress : colors.text}
              fill={isFav ? colors.progress : "none"}
            />
          </Pressable>
        </View>

        {/* Rounded sheet overlapping the hero */}
        <View style={styles.sheet}>
          <Text style={styles.category}>{t(meal.category)}</Text>
          <Text style={styles.name} testID="meal-name">{pick(meal.name)}</Text>

          {/* Meta row */}
          <View style={styles.metaRow}>
            {!!meal.duration && (
              <View style={styles.metaItem}>
                <Feather name="clock" size={15} color={colors.progress} />
                <Text style={styles.metaText}>{meal.duration} {t("min")}</Text>
              </View>
            )}
            {!!meal.difficulty && (
              <View style={styles.metaItem}>
                <Feather name="bar-chart" size={15} color={colors.progress} />
                <Text style={styles.metaText}>{t(meal.difficulty)}</Text>
              </View>
            )}
            {!!meal.calories && (
              <View style={styles.metaItem}>
                <Feather name="zap" size={15} color={colors.progress} />
                <Text style={styles.metaText}>{Math.round(meal.calories * servings)} kcal</Text>
              </View>
            )}
          </View>

          {/* Servings adjuster */}
          <View style={styles.servingsCard} testID="servings-card">
            <Text style={styles.servingsLabel}>{t("servings")}</Text>
            <View style={styles.stepper}>
              <Pressable
                testID="servings-minus"
                style={[styles.stepBtn, servings <= 1 && { opacity: 0.4 }]}
                onPress={() => setServings((s) => Math.max(1, s - 1))}
                hitSlop={6}
              >
                <Feather name="minus" size={16} color={colors.text} />
              </Pressable>
              <Text style={styles.servingsValue} testID="servings-value">{servings}</Text>
              <Pressable
                testID="servings-plus"
                style={[styles.stepBtn, styles.stepBtnPlus, servings >= 8 && { opacity: 0.4 }]}
                onPress={() => setServings((s) => Math.min(8, s + 1))}
                hitSlop={6}
              >
                <Feather name="plus" size={16} color={colors.text} />
              </Pressable>
            </View>
          </View>
          <Text style={styles.servingsHint}>{t("servingsHint")}</Text>

          <Text style={styles.section}>{t("ingredients")}</Text>
          <View style={styles.card}>
            {meal.ingredients.map((ing, i) => {
              const parsed = parseIngredient(ing);
              const scaled = parsed.qty !== null ? parsed.qty * servings : null;
              const unit = scaled !== null ? fmtUnit(parsed.unit, scaled) : "";
              const amount =
                scaled !== null
                  ? `${fmtQty(scaled)}${unit ? (METRIC.test(unit) ? "" : " ") + unit : ""}`
                  : "";
              return (
                <View key={i} style={[styles.ingRow, i < meal.ingredients.length - 1 && styles.ingBorder]}>
                  <View style={styles.dot} />
                  <Text style={styles.ingText} numberOfLines={2}>{cap(parsed.name)}</Text>
                  {!!amount && <Text style={styles.ingAmount}>{amount}</Text>}
                </View>
              );
            })}
          </View>

          <Text style={styles.section}>{t("preparation")}</Text>
          <View style={styles.card}>
            {meal.instructions.map((step, i) => (
              <View key={i} style={[styles.stepRow, i < meal.instructions.length - 1 && styles.ingBorder]}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{i + 1}</Text>
                </View>
                <Text style={styles.stepText}>{step}</Text>
              </View>
            ))}
          </View>

          {/* Bottom CTA: add / remove from wishlist */}
          <Pressable
            testID="meal-wishlist-cta"
            style={({ pressed }) => [
              styles.wishlistCta,
              isFav && styles.wishlistCtaActive,
              pressed && { opacity: 0.85 },
            ]}
            onPress={toggleFav}
            disabled={favBusy}
          >
            <Feather name="heart" size={17} color={isFav ? colors.onPrimary : colors.taupe} />
            <Text style={[styles.wishlistText, isFav && { color: colors.onPrimary }]}>
              {isFav ? t("inWishlist") : t("addToWishlist")}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  center: { alignItems: "center", justifyContent: "center" },
  hero: { width: "100%", height: 320 },
  roundBtn: {
    position: "absolute",
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  sheet: {
    marginTop: -28,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.sheet,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  category: {
    fontFamily: font.family,
    fontSize: 11.5,
    color: colors.taupe,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1.6,
  },
  name: { fontFamily: font.serif, fontSize: 28, color: colors.heading, marginTop: 6 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 20, marginTop: 14 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText: { fontFamily: font.family, fontSize: 13, color: colors.text, fontWeight: "500" },

  // Servings
  servingsCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 20,
  },
  servingsLabel: { fontFamily: font.family, fontSize: 15, color: colors.text, fontWeight: "500" },
  stepper: { flexDirection: "row", alignItems: "center", gap: 14 },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.roseTint,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBtnPlus: { backgroundColor: colors.rose, borderColor: colors.rose },
  servingsValue: { fontFamily: font.family, fontSize: 17, fontWeight: "700", color: colors.text, minWidth: 20, textAlign: "center" },
  servingsHint: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 8, marginLeft: 2 },

  section: { fontFamily: font.serif, fontSize: 19, color: colors.heading, marginTop: 26, marginBottom: 10 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
  },
  ingRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 13 },
  ingBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent },
  ingText: { fontFamily: font.family, fontSize: 14, color: colors.text, flex: 1 },
  ingAmount: { fontFamily: font.family, fontSize: 14, color: colors.sub, fontWeight: "600" },
  stepRow: { flexDirection: "row", gap: 12, paddingVertical: 14 },
  stepNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.rose,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumText: { fontFamily: font.family, fontSize: 12, fontWeight: "700", color: colors.taupe },
  stepText: { fontFamily: font.family, fontSize: 14, color: colors.text, flex: 1, lineHeight: 20 },
  wishlistCta: {
    marginTop: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 15,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.chip,
  },
  wishlistCtaActive: { backgroundColor: colors.progress, borderColor: colors.progress },
  wishlistText: { fontFamily: font.family, fontSize: 15, color: colors.taupe, fontWeight: "600", marginLeft: 6 },
}));
