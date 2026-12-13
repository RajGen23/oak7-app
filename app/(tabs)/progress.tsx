import React, { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Polyline, Rect } from "react-native-svg";
import { get, post } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, themedStyles } from "@/src/theme";
import FlowerStreakBanner from "@/src/components/FlowerStreakBanner";

type Stats = {
  videos_watched: number;
  weekly_minutes: number;
  completed_sessions: number;
  program_progress: number;
  current_weight: number | null;
  target_weight: number;
  weights: { weight: number; date: string }[];
};

type DailyEntry = { date: string; day_name: string; day_short: string; minutes: number; sessions: number };
type HistoryItem = {
  program_id: string;
  title: Record<string, string>;
  image: string;
  watched_at: string;
  duration_minutes: number;
  completed: boolean;
};
type Analytics = {
  daily: DailyEntry[];
  streak_days: number;
  week_summary: {
    last7_minutes: number;
    last7_sessions: number;
    this_week_minutes: number;
    this_week_sessions: number;
  };
  history: HistoryItem[];
};

const CHART_W = 300;
const CHART_H = 110;

function WeightChart({ weights }: { weights: { weight: number }[] }) {
  if (weights.length < 2) return null;
  const vals = weights.map((w) => w.weight);
  const min = Math.min(...vals) - 0.5;
  const max = Math.max(...vals) + 0.5;
  const pts = vals.map((v, i) => {
    const x = (i / (vals.length - 1)) * (CHART_W - 20) + 10;
    const y = CHART_H - 15 - ((v - min) / (max - min)) * (CHART_H - 30);
    return { x, y };
  });
  return (
    <Svg width="100%" height={CHART_H} viewBox={`0 0 ${CHART_W} ${CHART_H}`}>
      <Polyline
        points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
        fill="none"
        stroke={colors.progress}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {pts.map((p, i) => (
        <Circle key={i} cx={p.x} cy={p.y} r={4} fill={colors.progress} stroke={colors.surface} strokeWidth={2} />
      ))}
    </Svg>
  );
}

function WeeklyChart({ daily }: { daily: DailyEntry[] }) {
  const w = 320;
  const h = 140;
  const barW = 26;
  const gap = (w - barW * daily.length) / (daily.length + 1);
  const max = Math.max(1, ...daily.map((d) => d.minutes));
  return (
    <Svg width="100%" height={h + 22} viewBox={`0 0 ${w} ${h + 22}`}>
      {daily.map((d, i) => {
        const barH = Math.max(3, (d.minutes / max) * (h - 20));
        const x = gap + i * (barW + gap);
        const y = h - barH;
        const highlight = i === daily.length - 1;
        return (
          <React.Fragment key={d.date}>
            <Rect
              x={x}
              y={y}
              rx={5}
              ry={5}
              width={barW}
              height={barH}
              fill={highlight ? colors.progress : colors.rose}
            />
          </React.Fragment>
        );
      })}
    </Svg>
  );
}

export default function Progress() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t, pick } = useI18n();
  const { showToast } = useToast();
  const [stats, setStats] = useState<Stats | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [newWeight, setNewWeight] = useState("");

  const load = useCallback(() => {
    get("/stats").then(setStats).catch(() => {});
    get("/progress/analytics").then(setAnalytics).catch(() => {});
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const addWeight = async () => {
    const w = parseFloat(newWeight.replace(",", "."));
    if (!w || w <= 0) return;
    try {
      await post("/weight", { weight: w });
      setNewWeight("");
      showToast(t("saved"));
      load();
    } catch {
      showToast(t("errorGeneric"), "error");
    }
  };

  const fmtDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };

  return (
    <View style={styles.container} testID="progress-screen">
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.title}>{t("myProgress")}</Text>
      </View>
      {!stats ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} size="large" />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}>
          {/* Achievement — Flower Streaks */}
          {analytics && (
            <View style={styles.section} testID="progress-flower-streak-section">
              <Text style={styles.sectionTitle}>{t("achievements")}</Text>
              <FlowerStreakBanner
                streakDays={analytics.streak_days}
                compact={false}
                testID="progress-flower-streak"
              />
            </View>
          )}

          <View style={styles.card} testID="weight-tracker-card">
            <Text style={styles.cardLabel}>{t("weightTracker")}</Text>
            <View style={styles.weightRow}>
              <View>
                <Text style={styles.weightValue}>
                  {stats.current_weight != null ? stats.current_weight.toFixed(1) : "--"} <Text style={styles.kg}>kg</Text>
                </Text>
                <Text style={styles.weightSub}>{t("currentWeight")}</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.weightValue}>
                  {stats.target_weight.toFixed(1)} <Text style={styles.kg}>kg</Text>
                </Text>
                <Text style={styles.weightSub}>{t("targetWeight")}</Text>
              </View>
            </View>
            <WeightChart weights={stats.weights} />
            {stats.weights.length >= 2 && (
              <View style={styles.axisRow}>
                <Text style={styles.axisText}>{fmtDate(stats.weights[0].date)}</Text>
                <Text style={styles.axisText}>{fmtDate(stats.weights[stats.weights.length - 1].date)}</Text>
              </View>
            )}
            <View style={styles.addWeightRow}>
              <TextInput
                testID="add-weight-input"
                style={styles.weightInput}
                placeholder={t("addWeight") + " (kg)"}
                placeholderTextColor={colors.muted}
                keyboardType="decimal-pad"
                value={newWeight}
                onChangeText={setNewWeight}
              />
              <Pressable testID="save-weight-btn" style={styles.saveBtn} onPress={addWeight}>
                <Text style={styles.saveBtnText}>{t("save")}</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.grid}>
            <View style={styles.statCard} testID="stat-videos-watched">
              <Text style={styles.statLabel}>{t("videosWatched")}</Text>
              <Text style={styles.statValue}>{stats.videos_watched}</Text>
            </View>
            <View style={styles.statCard} testID="stat-weekly-time">
              <Text style={styles.statLabel}>{t("weeklyTime")}</Text>
              <Text style={styles.statValue}>
                {Math.floor(stats.weekly_minutes / 60)}h {stats.weekly_minutes % 60}m
              </Text>
            </View>
            <View style={styles.statCard} testID="stat-completed-sessions">
              <Text style={styles.statLabel}>{t("completedSessions")}</Text>
              <Text style={styles.statValue}>{stats.completed_sessions}</Text>
            </View>
            <View style={styles.statCard} testID="stat-program-progress">
              <Text style={styles.statLabel}>{t("programProgress")}</Text>
              <Text style={styles.statValue}>{stats.program_progress}%</Text>
              <View style={styles.pBarBg}>
                <View style={[styles.pBarFill, { width: `${stats.program_progress}%` }]} />
              </View>
            </View>
          </View>

          {/* 7-day activity chart */}
          {analytics && (
            <View style={styles.section} testID="analytics-7day">
              <Text style={styles.sectionTitle}>{t("last7Days")}</Text>
              <View style={styles.card}>
                <View style={styles.summaryRow}>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryValue}>{analytics.week_summary.last7_minutes.toFixed(0)}</Text>
                    <Text style={styles.summaryLabel}>{t("minutes")}</Text>
                  </View>
                  <View style={styles.summaryDivider} />
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryValue}>{analytics.week_summary.last7_sessions}</Text>
                    <Text style={styles.summaryLabel}>{t("sessions")}</Text>
                  </View>
                  <View style={styles.summaryDivider} />
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryValue}>{analytics.streak_days}</Text>
                    <Text style={styles.summaryLabel}>{t("dayStreak")}</Text>
                  </View>
                </View>
                <WeeklyChart daily={analytics.daily} />
                <View style={styles.daysAxis}>
                  {analytics.daily.map((d) => (
                    <Text key={d.date} style={styles.dayLabel}>{d.day_name}</Text>
                  ))}
                </View>
              </View>
            </View>
          )}

          {/* This week summary */}
          {analytics && (
            <View style={styles.section} testID="analytics-thisweek">
              <Text style={styles.sectionTitle}>{t("thisWeek")}</Text>
              <View style={styles.card}>
                <View style={styles.summaryRow}>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryValueLg}>{analytics.week_summary.this_week_minutes.toFixed(0)}</Text>
                    <Text style={styles.summaryLabel}>{t("totalMinutes")}</Text>
                  </View>
                  <View style={styles.summaryDivider} />
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryValueLg}>{analytics.week_summary.this_week_sessions}</Text>
                    <Text style={styles.summaryLabel}>{t("workouts")}</Text>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* Recent sessions history */}
          {analytics && (
            <View style={styles.section} testID="analytics-history">
              <Text style={styles.sectionTitle}>{t("recentSessions")}</Text>
              {analytics.history.length === 0 ? (
                <View style={styles.card}>
                  <Text style={styles.emptyText}>{t("noSessionsYet")}</Text>
                </View>
              ) : (
                <View style={styles.card}>
                  {analytics.history.map((h, i) => {
                    const dt = new Date(h.watched_at);
                    const dayName = dt.toLocaleDateString(undefined, { weekday: "short" });
                    const dayDate = dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
                    const dayTime = dt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
                    return (
                      <Pressable
                        key={i}
                        onPress={() => router.push(`/video/${h.program_id}`)}
                        testID={`history-row-${h.program_id}`}
                        style={[styles.histRow, i < analytics.history.length - 1 && styles.histRowBorder]}
                      >
                        <Image source={{ uri: h.image }} style={styles.histImg} contentFit="cover" />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.histTitle} numberOfLines={1}>{pick(h.title)}</Text>
                          <Text style={styles.histMeta}>
                            {dayName} · {dayDate} · {dayTime}
                          </Text>
                        </View>
                        <View style={styles.histRight}>
                          <Text style={styles.histDuration}>{h.duration_minutes.toFixed(0)} {t("min")}</Text>
                          {h.completed && (
                            <View style={styles.completedTag}>
                              <Text style={styles.completedText}>{t("completed")}</Text>
                            </View>
                          )}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  header: { paddingHorizontal: 20, paddingBottom: 14, backgroundColor: colors.surface },
  title: { fontFamily: font.serif, fontSize: 26, color: colors.heading },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  cardLabel: { fontFamily: font.family, fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 12 },
  weightRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  weightValue: { fontFamily: font.family, fontSize: 24, fontWeight: "700", color: colors.text },
  kg: { fontSize: 13, fontWeight: "400", color: colors.sub },
  weightSub: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 2 },
  axisRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 2 },
  axisText: { fontFamily: font.family, fontSize: 10, color: colors.muted },
  addWeightRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  weightInput: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    height: 44,
    fontFamily: font.family,
    fontSize: 14,
    color: colors.text,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingHorizontal: 20,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: { fontFamily: font.family, color: "#FFF", fontSize: 14, fontWeight: "600" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 16 },
  statCard: {
    width: "48%",
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  statLabel: { fontFamily: font.family, fontSize: 12, color: colors.sub },
  statValue: { fontFamily: font.family, fontSize: 22, fontWeight: "700", color: colors.text, marginTop: 6 },
  pBarBg: { height: 5, backgroundColor: colors.beige, borderRadius: 3, marginTop: 10, overflow: "hidden" },
  pBarFill: { height: 5, backgroundColor: colors.progress, borderRadius: 3 },
  section: { marginTop: 24 },
  sectionTitle: { fontFamily: font.family, fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: 12 },
  summaryRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, paddingHorizontal: 4, marginBottom: 12 },
  summaryItem: { flex: 1, alignItems: "center" },
  summaryDivider: { width: 1, height: 32, backgroundColor: colors.border },
  summaryValue: { fontFamily: font.family, fontSize: 22, fontWeight: "700", color: colors.text },
  summaryValueLg: { fontFamily: font.family, fontSize: 30, fontWeight: "800", color: colors.text },
  summaryLabel: { fontFamily: font.family, fontSize: 11, color: colors.sub, marginTop: 4, textTransform: "uppercase", letterSpacing: 0.5 },
  daysAxis: { flexDirection: "row", justifyContent: "space-around", marginTop: 4 },
  dayLabel: { fontFamily: font.family, fontSize: 10, color: colors.muted, textAlign: "center", width: 30 },
  emptyText: { fontFamily: font.family, fontSize: 13, color: colors.sub, textAlign: "center", paddingVertical: 20 },
  histRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  histRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  histImg: { width: 52, height: 52, borderRadius: radius.md },
  histTitle: { fontFamily: font.family, fontSize: 14, fontWeight: "600", color: colors.text, marginLeft: 8 },
  histMeta: { fontFamily: font.family, fontSize: 11, color: colors.sub, marginTop: 2, marginLeft: 8 },
  histRight: { alignItems: "flex-end", gap: 4 },
  histDuration: { fontFamily: font.family, fontSize: 12, fontWeight: "600", color: colors.text },
  completedTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: colors.success },
  completedText: { fontFamily: font.family, fontSize: 9, color: colors.onPrimary, fontWeight: "700", textTransform: "uppercase" },
}));
