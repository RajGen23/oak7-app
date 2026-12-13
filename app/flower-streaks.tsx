import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import WhiteFlower from "@/src/components/WhiteFlower";
import { get } from "@/src/api";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, themedStyles, isMaleTheme } from "@/src/theme";

type DailyEntry = { date: string; day_name: string; day_short: string; minutes: number; sessions: number };
type Analytics = {
  daily: DailyEntry[];
  streak_days: number;
  week_summary: {
    last7_minutes: number;
    last7_sessions: number;
    this_week_minutes: number;
    this_week_sessions: number;
  };
  history: { watched_at: string }[];
};

// Build a Monday-start month grid (up to 19 days like the reference, using current month)
function buildMonthGrid() {
  const today = new Date();
  const y = today.getFullYear();
  const m = today.getMonth();
  const first = new Date(y, m, 1);
  // Monday = 0
  const firstDow = (first.getDay() + 6) % 7;

  const days: { date: Date; inMonth: boolean; iso: string }[] = [];
  // Prepend previous month's tail
  for (let i = firstDow; i > 0; i--) {
    const d = new Date(y, m, 1 - i);
    days.push({ date: d, inMonth: false, iso: d.toISOString().slice(0, 10) });
  }
  // Days of month up to today (cap 21 rows visible ~ 3 weeks)
  const lastDay = new Date(y, m + 1, 0).getDate();
  for (let d = 1; d <= lastDay; d++) {
    const date = new Date(y, m, d);
    days.push({ date, inMonth: true, iso: date.toISOString().slice(0, 10) });
  }
  return days.slice(0, 21); // 3 weeks like the mockup
}

export default function FlowerStreaksScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const male = isMaleTheme();
  const [analytics, setAnalytics] = useState<Analytics | null>(null);

  useFocusEffect(
    useCallback(() => {
      get("/progress/analytics").then(setAnalytics).catch(() => {});
    }, [])
  );

  const streak = analytics?.streak_days ?? 0;
  const target = 30; // milestone target
  const pct = Math.min((streak / target) * 100, 100);

  const monthGrid = useMemo(() => buildMonthGrid(), []);
  const activeIsoSet = useMemo(() => {
    if (!analytics) return new Set<string>();
    // Days that had at least one session in the last 7 days
    const s = new Set<string>();
    for (const d of analytics.daily) if (d.sessions > 0 || d.minutes > 0) s.add(d.date);
    // Also days from history
    for (const h of analytics.history) s.add(new Date(h.watched_at).toISOString().slice(0, 10));
    return s;
  }, [analytics]);

  const todayIso = new Date().toISOString().slice(0, 10);

  // 12 flowers grid for "All Flowers" — first `streak` are collected, rest faded
  const totalGrid = 12;
  const filledGrid = Math.min(streak, totalGrid);

  return (
    <View style={styles.container} testID="flower-streaks-screen">
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10} testID="fs-back-btn">
          <Feather name="arrow-left" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>{t(male ? "strengthStreaks" : "flowerStreaks")}</Text>
        <View style={{ width: 40 }} />
      </View>

      {!analytics ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} size="large" />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}>
          {/* HERO — Big streak card */}
          <View style={styles.hero} testID="fs-hero">
            <View style={{ flex: 1 }}>
              <Text style={styles.heroStreak}>
                {streak} {t("dayStreakLower")}
              </Text>
              <Text style={styles.heroCollected}>
                {streak} {t(male ? "repsCollected" : "flowersCollected")}
              </Text>
              <Text style={styles.heroTag}>{t(male ? "oneMoreDayTaglineMale" : "oneMoreDayTagline")}</Text>
              <View style={styles.progressBg}>
                <View style={[styles.progressFill, { width: `${pct}%` }]} />
              </View>
            </View>
            <View style={styles.heroFlower}>
              <WhiteFlower size={110} withHalo />
            </View>
          </View>

          {/* All Flowers */}
          <Text style={styles.sectionTitle}>{t(male ? "allDumbbells" : "allFlowers")}</Text>
          <View style={styles.gridCard}>
            <View style={styles.grid}>
              {Array.from({ length: totalGrid }).map((_, i) => (
                <View key={i} style={styles.gridCell}>
                  <WhiteFlower size={44} faded={i >= filledGrid} />
                </View>
              ))}
            </View>
          </View>

          {/* Streak History Calendar */}
          <View style={styles.historyHeader}>
            <Text style={styles.sectionTitle}>{t("streakHistory")}</Text>
            <View style={styles.monthPill}>
              <Text style={styles.monthPillText}>{t("thisMonth")}</Text>
              <Feather name="chevron-down" size={14} color={colors.taupe} />
            </View>
          </View>

          <View style={styles.calendarCard}>
            <View style={styles.dowRow}>
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                <Text key={d} style={styles.dowText}>
                  {d}
                </Text>
              ))}
            </View>

            <View style={styles.calGrid}>
              {monthGrid.map((cell, idx) => {
                const isToday = cell.iso === todayIso;
                const isActive = activeIsoSet.has(cell.iso);
                return (
                  <View key={idx} style={styles.calCell}>
                    <View style={[styles.dayNumberWrap, isToday && styles.todayCircle]}>
                      <Text style={[styles.dayNumber, !cell.inMonth && styles.dayNumberFaded]}>
                        {cell.date.getDate()}
                      </Text>
                    </View>
                    <View style={styles.flowerSlot}>
                      {cell.inMonth ? (
                        <WhiteFlower size={26} faded={!isActive} />
                      ) : (
                        <View style={{ width: 26, height: 26 }} />
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Actions */}
          <Pressable
            testID="fs-keep-going-btn"
            style={({ pressed }) => [styles.ctaBtn, pressed && { opacity: 0.9 }]}
            onPress={() => router.push("/(tabs)/programs")}
          >
            <WhiteFlower size={22} />
            <Text style={styles.ctaText}>{t("keepStreakGoing")}</Text>
          </Pressable>

          <Pressable
            testID="fs-view-monthly-btn"
            style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.9 }]}
            onPress={() => router.push("/(tabs)/progress")}
          >
            <Feather name="calendar" size={16} color={colors.taupe} />
            <Text style={styles.secondaryText}>{t("viewMonthlyHistory")}</Text>
            <Feather name="chevron-right" size={16} color={colors.taupe} style={{ marginLeft: "auto" }} />
          </Pressable>
        </ScrollView>
      )}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: colors.surface,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontFamily: font.serif, fontSize: 20, color: colors.heading },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },

  hero: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    alignItems: "center",
    gap: 10,
  },
  heroStreak: {
    fontFamily: font.family,
    fontSize: 30,
    fontWeight: "800",
    color: colors.taupe,
    letterSpacing: -0.3,
  },
  heroCollected: {
    fontFamily: font.family,
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    marginTop: 6,
  },
  heroTag: {
    fontFamily: font.family,
    fontSize: 12.5,
    color: colors.sub,
    marginTop: 6,
    lineHeight: 17,
  },
  progressBg: {
    height: 6,
    backgroundColor: colors.beige,
    borderRadius: 3,
    marginTop: 12,
    overflow: "hidden",
  },
  progressFill: { height: 6, backgroundColor: colors.progress, borderRadius: 3 },
  heroFlower: { width: 110, alignItems: "center", justifyContent: "center" },

  sectionTitle: {
    fontFamily: font.family,
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginTop: 22,
    marginBottom: 10,
  },
  gridCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  gridCell: {
    width: "16.66%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },

  historyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 22,
    marginBottom: 10,
  },
  monthPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  monthPillText: {
    fontFamily: font.family,
    fontSize: 12,
    fontWeight: "600",
    color: colors.taupe,
  },

  calendarCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    paddingVertical: 14,
  },
  dowRow: { flexDirection: "row", marginBottom: 6, paddingHorizontal: 2 },
  dowText: {
    flex: 1,
    textAlign: "center",
    fontFamily: font.family,
    fontSize: 11,
    color: colors.sub,
    fontWeight: "600",
  },
  calGrid: { flexDirection: "row", flexWrap: "wrap" },
  calCell: {
    width: `${100 / 7}%`,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
  },
  dayNumberWrap: {
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
  },
  todayCircle: {
    borderWidth: 1.5,
    borderColor: colors.accent,
  },
  dayNumber: {
    fontFamily: font.family,
    fontSize: 12,
    color: colors.text,
    fontWeight: "600",
  },
  dayNumberFaded: { color: colors.muted, fontWeight: "500" },
  flowerSlot: { marginTop: 2, height: 28, alignItems: "center", justifyContent: "center" },

  ctaBtn: {
    marginTop: 22,
    backgroundColor: colors.progress,
    borderRadius: radius.pill,
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  ctaText: {
    fontFamily: font.family,
    fontSize: 15,
    fontWeight: "700",
    color: "#FFF",
    letterSpacing: 0.3,
  },
  secondaryBtn: {
    marginTop: 10,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    height: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  secondaryText: {
    fontFamily: font.family,
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
}));
