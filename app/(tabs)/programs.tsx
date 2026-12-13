import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";

// Program photos from the OAK7 studio shoot ("Beginner", "Intermediate", "Advanced", plus Quick Training).
const LEVEL_IMG: Record<string, number> = {
  beginner: require("../../assets/images/studio/beginner-banner.jpg"),
  intermediate: require("../../assets/images/studio/intermediate-banner.jpg"),
  advanced: require("../../assets/images/studio/advanced-banner.jpg"),
  quick: require("../../assets/images/studio/quick-banner.jpg"),
  morning: require("../../assets/images/studio/morning-banner.jpg"),
};
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { get } from "@/src/api";
import { useI18n } from "@/src/i18n";
import { useAccess } from "@/src/hooks/useAccess";
import PremiumLock from "@/src/components/PremiumLock";
import { colors, radius, font, themedStyles } from "@/src/theme";

type CourseLevel = "beginner" | "intermediate" | "advanced";
type Tab = CourseLevel | "quick" | "morning";

type CourseSummary = {
  id: string;
  name: Record<string, string>;
  level: CourseLevel;
  total_weeks: number;
  total_videos: number;
  completed_videos: number;
  progress_pct: number;
  is_empty: boolean;
};

type CourseVideo = {
  id: string;
  title: Record<string, string>;
  image: string;
  duration: number;
  difficulty: string;
  completed: boolean;
  progress_pct: number;
  status: "completed" | "in_progress" | "not_started";
};

type CourseWeek = {
  week_number: number;
  videos: CourseVideo[];
  completed_count: number;
  total_count: number;
};

type CourseDetail = CourseSummary & {
  weeks: CourseWeek[];
};

type QuickWorkout = {
  id: string;
  title: Record<string, string>;
  image: string;
  duration: number;
  is_favorite?: boolean;
  watch?: { progress_pct: number; completed: boolean } | null;
};

const TABS: { key: Tab; label: string }[] = [
  { key: "beginner", label: "Beginner" },
  { key: "intermediate", label: "Intermediate" },
  { key: "advanced", label: "Advanced" },
  { key: "quick", label: "Quick Training" },
  { key: "morning", label: "Morning Flow" },
];

export default function Programs() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, pick } = useI18n();
  const [tab, setTab] = useState<Tab>("beginner");
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [detail, setDetail] = useState<Record<string, CourseDetail | null>>({});
  const [quick, setQuick] = useState<QuickWorkout[] | null>(null);
  const [morning, setMorning] = useState<QuickWorkout[] | null>(null);
  const [loading, setLoading] = useState(true);
  const { locked: premiumLocked } = useAccess();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cs, qs, ms] = await Promise.all([
        get("/courses").catch(() => []),
        get("/programs?is_quick=true").catch(() => []),
        get("/programs?category=morning_flow").catch(() => []),
      ]);
      setCourses(cs || []);
      setQuick(qs || []);
      setMorning(ms || []);
      const withVideos = (cs || []).filter((c: CourseSummary) => !c.is_empty);
      const details: Record<string, CourseDetail | null> = {};
      await Promise.all(
        withVideos.map(async (c: CourseSummary) => {
          try {
            details[c.id] = await get(`/courses/${c.id}`);
          } catch {
            details[c.id] = null;
          }
        })
      );
      setDetail(details);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const currentCourse = useMemo(
    () => courses.find((c) => c.level === tab),
    [courses, tab]
  );
  const currentDetail = currentCourse ? detail[currentCourse.id] : null;

  return (
    <View style={styles.container} testID="programs-screen">
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.title}>{t("programs")}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {TABS.map((tabInfo) => {
            const active = tab === tabInfo.key;
            return (
              <Pressable
                key={tabInfo.key}
                testID={`tab-${tabInfo.key}`}
                onPress={() => setTab(tabInfo.key)}
                style={[styles.tabChip, active && styles.tabChipActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{t(tabInfo.key)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : tab === "quick" ? (
        <QuickTrainingList quick={quick || []} router={router} pick={pick} t={t} premiumLocked={premiumLocked} />
      ) : tab === "morning" ? (
        <QuickTrainingList
          quick={morning || []}
          router={router}
          pick={pick}
          t={t}
          premiumLocked={premiumLocked}
          variant="morning"
        />
      ) : (
        <CourseView course={currentCourse} detail={currentDetail} router={router} pick={pick} t={t} premiumLocked={premiumLocked} />
      )}
    </View>
  );
}

function CourseView({
  course,
  detail,
  router,
  pick,
  t,
  premiumLocked,
}: {
  course?: CourseSummary;
  detail: CourseDetail | null | undefined;
  router: ReturnType<typeof useRouter>;
  pick: (o: Record<string, string>) => string;
  t: (k: string) => string;
  premiumLocked: boolean;
}) {
  const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});

  if (!course) return <View style={styles.loading}><Text style={styles.empty}>{t("noCourseYet")}</Text></View>;

  if (course.is_empty) {
    return (
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 28 }}>
        <ProgramBanner
          image={LEVEL_IMG[course.level]}
          badge={t(course.level)}
          title={pick(course.name)}
          subtitle={t("courseComingSoon")}
          testID={`program-banner-${course.level}`}
        />
      </ScrollView>
    );
  }

  const weeks = detail?.weeks || [];
  // Current week = first not fully completed week
  const currentWeekNum =
    weeks.find((w) => w.completed_count < w.total_count)?.week_number ??
    weeks[weeks.length - 1]?.week_number ??
    1;

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 28 }}>
      {/* Program banner — same look as the 1-to-1 banner on Home */}
      <ProgramBanner
        image={LEVEL_IMG[course.level]}
        badge={t(course.level)}
        title={pick(course.name)}
        subtitle={`${course.completed_videos} ${t("of")} ${course.total_videos} ${t("completedLower")}`}
        progressPct={course.progress_pct}
        testID={`program-banner-${course.level}`}
      />

      {/* Weeks */}
      {weeks.map((wk) => {
        const locked = wk.week_number > currentWeekNum + 1;
        const isCollapsed = collapsed[wk.week_number] ?? false;
        return (
          <View key={wk.week_number} style={styles.weekSection}>
            <Pressable
              style={styles.weekHeader}
              testID={`week-toggle-${wk.week_number}`}
              onPress={() => setCollapsed((c) => ({ ...c, [wk.week_number]: !isCollapsed }))}
            >
              <Text style={styles.weekTitle}>
                {t("week")} {wk.week_number}
              </Text>
              <View style={styles.weekHeaderRight}>
                <Text style={styles.weekCount}>
                  {wk.completed_count}/{wk.total_count} {t("completedLower")}
                </Text>
                <Feather name={isCollapsed ? "chevron-down" : "chevron-up"} size={16} color={colors.sub} />
              </View>
            </Pressable>
            {!isCollapsed && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.grid}
              >
                {wk.videos.map((v) => {
                  const showPremium = premiumLocked && !locked;
                  return (
                  <Pressable
                    key={v.id}
                    testID={`course-video-${v.id}`}
                    style={styles.gridCard}
                    disabled={locked}
                    onPress={() => (showPremium ? router.push("/subscription") : router.push(`/video/${v.id}`))}
                  >
                    <View style={styles.gridImgWrap}>
                      <Image
                        source={{ uri: v.image }}
                        style={[styles.gridImg, (locked || showPremium) && { opacity: 0.5 }]}
                        contentFit="cover"
                      />
                      {showPremium && <View style={styles.premiumScrim} />}
                      {showPremium || locked ? (
                        <View
                          style={styles.premiumBadge}
                          testID={showPremium ? `video-premium-lock-${v.id}` : `video-week-lock-${v.id}`}
                        >
                          <PremiumLock size={28} />
                        </View>
                      ) : (
                        <View style={[styles.badge, v.completed ? styles.badgeCompleted : styles.badgePlay]}>
                          {v.completed ? (
                            <Feather name="check" size={12} color="#FFF" />
                          ) : (
                            <Feather name="play" size={10} color={colors.text} style={{ marginLeft: 1 }} />
                          )}
                        </View>
                      )}
                      <View style={styles.durPill}>
                        <Text style={styles.durPillText}>{v.duration} {t("min")}</Text>
                      </View>
                    </View>
                    <Text style={styles.gridTitle} numberOfLines={1}>{pick(v.title)}</Text>
                    <Text style={styles.gridMeta}>{v.duration} {t("min")}</Text>
                    {showPremium ? (
                      <Text style={styles.premiumTag} numberOfLines={1}>{t("premiumUnlock")}</Text>
                    ) : !locked ? (
                      <>
                        <Text
                          style={[
                            styles.gridStatus,
                            v.completed && { color: colors.taupe, fontWeight: "700" },
                            !v.completed && v.progress_pct > 0 && { color: colors.taupe },
                          ]}
                          numberOfLines={1}
                        >
                          {v.completed
                            ? t("done")
                            : v.progress_pct > 0
                            ? `${v.progress_pct}% ${t("watched")}`
                            : t("notStarted")}
                        </Text>
                        <View style={styles.gridProgressBar}>
                          <View
                            style={[
                              styles.gridProgressFill,
                              { width: `${v.completed ? 100 : v.progress_pct}%` },
                            ]}
                          />
                        </View>
                      </>
                    ) : null}
                  </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

/** Photo banner for a program, styled like the 1-to-1 Private Class banner on Home. */
function ProgramBanner({
  image,
  badge,
  title,
  subtitle,
  progressPct,
  testID,
}: {
  image?: number;
  badge: string;
  title: string;
  subtitle: string;
  progressPct?: number;
  testID?: string;
}) {
  return (
    <View style={styles.bannerCard} testID={testID}>
      {image ? <Image source={image} style={styles.bannerImg} contentFit="cover" /> : null}
      <View style={styles.bannerOverlay} />
      <View style={styles.bannerBadge}>
        <Feather name="award" size={11} color={colors.text} />
        <Text style={styles.bannerBadgeText}>{badge.toUpperCase()}</Text>
      </View>
      <View style={styles.bannerContent}>
        <Text style={styles.bannerTitle}>{title}</Text>
        <Text style={styles.bannerSub} numberOfLines={2}>{subtitle}</Text>
        {typeof progressPct === "number" ? (
          <View style={styles.bannerBarRow}>
            <View style={styles.bannerBar}>
              <View style={[styles.bannerBarFill, { width: `${progressPct}%` }]} />
            </View>
            <Text style={styles.bannerPct}>{progressPct}%</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function QuickTrainingList({
  quick,
  router,
  pick,
  t,
  premiumLocked,
  variant = "quick",
}: {
  variant?: "quick" | "morning";
  quick: QuickWorkout[];
  router: ReturnType<typeof useRouter>;
  pick: (o: Record<string, string>) => string;
  t: (k: string) => string;
  premiumLocked: boolean;
}) {
  return (
    <FlatList
      data={quick}
      keyExtractor={(p) => p.id}
      contentContainerStyle={{ padding: 18, gap: 12 }}
      ListHeaderComponent={
        <View style={{ marginBottom: 6 }}>
          <ProgramBanner
            image={LEVEL_IMG[variant]}
            badge={t(variant)}
            title={t(variant)}
            subtitle={t(variant === "morning" ? "morningFlowIntro" : "quickTrainingIntro")}
            testID={`program-banner-${variant}`}
          />
        </View>
      }
      ListEmptyComponent={
        <View style={{ padding: 40 }}>
          <Text style={styles.empty}>{t(variant === "morning" ? "noMorningYet" : "noQuickYet")}</Text>
        </View>
      }
      renderItem={({ item }) => {
        const status =
          item.watch?.completed
            ? "completed"
            : item.watch && item.watch.progress_pct > 0
            ? "in_progress"
            : "not_started";
        return (
          <Pressable
            testID={`quick-card-${item.id}`}
            style={styles.quickCard}
            onPress={() => (premiumLocked ? router.push("/subscription") : router.push(`/video/${item.id}`))}
          >
            <View style={styles.quickImgWrap}>
              <Image source={{ uri: item.image }} style={[styles.quickImg, premiumLocked && { opacity: 0.5 }]} contentFit="cover" />
              {premiumLocked ? (
                <View style={styles.quickPremiumBadge} testID={`quick-premium-lock-${item.id}`}>
                  <PremiumLock size={26} />
                </View>
              ) : (
                <View
                  style={[
                    styles.badge,
                    styles.badgeQuick,
                    status === "completed" ? styles.badgeCompleted : styles.badgePlay,
                  ]}
                >
                  {status === "completed" ? (
                    <Feather name="check" size={14} color="#FFF" />
                  ) : (
                    <Feather name="play" size={12} color={colors.text} style={{ marginLeft: 1 }} />
                  )}
                </View>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.quickTitle}>{pick(item.title)}</Text>
              <Text style={styles.quickMeta}>{item.duration} {t("min")}</Text>
              {premiumLocked ? (
                <Text style={[styles.gridStatus, { color: colors.primary, fontWeight: "700", marginLeft: 8 }]}>
                  {t("premiumUnlock")}
                </Text>
              ) : (
                <>
                  <Text
                    style={[
                      styles.gridStatus,
                      status === "completed" && { color: colors.taupe, fontWeight: "700" },
                      status === "in_progress" && { color: colors.taupe },
                    ]}
                  >
                    {status === "completed"
                      ? t("completed")
                      : status === "in_progress"
                      ? `${item.watch?.progress_pct}% ${t("watched")}`
                      : t("notStarted")}
                  </Text>
                  <View style={styles.gridProgressBar}>
                    <View
                      style={[
                        styles.gridProgressFill,
                        { width: `${status === "completed" ? 100 : item.watch?.progress_pct || 0}%` },
                      ]}
                    />
                  </View>
                </>
              )}
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  header: { paddingHorizontal: 18, paddingBottom: 12, backgroundColor: colors.surface },
  title: { fontFamily: font.serif, fontSize: 27, color: colors.heading, marginBottom: 14 },
  tabs: { paddingRight: 20, gap: 8 },
  tabChip: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginRight: 8,
  },
  tabChipActive: { backgroundColor: colors.progress, borderColor: colors.progress },
  tabText: { fontFamily: font.family, fontSize: 12.5, color: colors.text, fontWeight: "500" },
  tabTextActive: { color: "#FFF", fontWeight: "700" },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { fontFamily: font.family, fontSize: 14, color: colors.sub, textAlign: "center" },

  // Empty state (locked/upcoming course)
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40 },

  // Program banner (matches the Home 1-to-1 banner)
  bannerCard: { borderRadius: radius.xl, overflow: "hidden", height: 210, justifyContent: "flex-end", marginTop: 6, marginBottom: 22, backgroundColor: colors.beige },
  bannerImg: { ...StyleSheet.absoluteFillObject },
  bannerOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(28,27,26,0.42)" },
  bannerBadge: {
    position: "absolute",
    left: 14,
    top: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  bannerBadgeText: { fontFamily: font.family, fontSize: 10.5, fontWeight: "700", color: colors.text, letterSpacing: 0.4 },
  bannerContent: { padding: 16, gap: 6 },
  bannerTitle: { fontFamily: font.serif, fontSize: 24, color: "#FFF" },
  bannerSub: { fontFamily: font.family, fontSize: 12.5, color: "rgba(255,255,255,0.88)", lineHeight: 18 },
  bannerBarRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 },
  bannerBar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.3)", overflow: "hidden" },
  bannerBarFill: { height: 5, borderRadius: 3, backgroundColor: colors.primary },
  bannerPct: { fontFamily: font.family, fontSize: 12, fontWeight: "700", color: "#FFF" },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.beige,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: { fontFamily: font.serif, fontSize: 19, color: colors.text, marginBottom: 8, textAlign: "center" },
  emptyDesc: { fontFamily: font.family, fontSize: 14, color: colors.sub, textAlign: "center", marginBottom: 12 },
  emptyHint: { fontFamily: font.family, fontSize: 12, color: colors.muted, textAlign: "center" },

  // Course header card
  courseCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 15,
    marginTop: 6,
    marginBottom: 22,
  },
  courseTopRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  crownWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.rose,
    alignItems: "center",
    justifyContent: "center",
  },
  courseName: { fontFamily: font.serif, fontSize: 16.5, color: colors.heading },
  courseProgressLabel: { fontFamily: font.family, fontSize: 12, color: colors.taupe, fontWeight: "600", marginTop: 3 },
  courseBarRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 },
  courseProgressBar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.beige, overflow: "hidden" },
  courseProgressFill: { height: 5, borderRadius: 3, backgroundColor: colors.progress },
  coursePct: { fontFamily: font.family, fontSize: 12, fontWeight: "700", color: colors.taupe },

  // Week section
  weekSection: { marginBottom: 22 },
  weekHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  weekTitle: { fontFamily: font.family, fontSize: 17, fontWeight: "700", color: colors.heading },
  weekHeaderRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  weekCount: { fontFamily: font.family, fontSize: 12, color: colors.taupe, fontWeight: "600" },

  // 3-column grid of videos
  grid: { flexDirection: "row", gap: 10, paddingRight: 8, paddingBottom: 4 },
  gridCard: {
    width: 118,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    paddingBottom: 9,
  },
  gridImgWrap: { position: "relative" },
  gridImg: { width: "100%", aspectRatio: 0.86 },
  premiumScrim: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(18,18,18,0.12)" },
  premiumBadge: { position: "absolute", top: 7, right: 7 },
  quickPremiumBadge: { position: "absolute", top: "50%", left: "50%", marginTop: -14, marginLeft: -24 },
  premiumTag: { fontFamily: font.family, fontSize: 10, color: colors.primary, fontWeight: "700", marginTop: 4, paddingHorizontal: 8 },
  badge: {
    position: "absolute",
    top: 7,
    left: 7,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeQuick: { width: 34, height: 34, borderRadius: 17, top: "50%", left: "50%", marginTop: -17, marginLeft: -17 },
  badgePlay: { backgroundColor: "rgba(255,255,255,0.92)" },
  badgeCompleted: { backgroundColor: colors.progress, borderWidth: 1.5, borderColor: "#FFF" },
  durPill: {
    position: "absolute",
    bottom: 7,
    right: 7,
    backgroundColor: "rgba(28,27,26,0.65)",
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  durPillText: { fontFamily: font.family, fontSize: 9, fontWeight: "600", color: "#FFF" },
  gridTitle: { fontFamily: font.family, fontSize: 12, fontWeight: "700", color: colors.text, marginTop: 8, paddingHorizontal: 8 },
  gridMeta: { fontFamily: font.family, fontSize: 10.5, color: colors.sub, marginTop: 2, paddingHorizontal: 8 },
  gridStatus: { fontFamily: font.family, fontSize: 10, color: colors.muted, marginTop: 4, paddingHorizontal: 8 },
  gridProgressBar: { marginTop: 7, marginHorizontal: 8, height: 3, borderRadius: 2, backgroundColor: colors.beige, overflow: "hidden" },
  gridProgressFill: { height: 3, borderRadius: 2, backgroundColor: colors.progress },

  // Quick training list
  quickHeader: { fontFamily: font.family, fontSize: 13, color: colors.sub, marginBottom: 8, lineHeight: 18 },
  quickCard: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    alignItems: "center",
  },
  quickImgWrap: { position: "relative" },
  quickImg: { width: 76, height: 76, borderRadius: radius.md, marginRight: 10 },
  quickTitle: { fontFamily: font.family, fontSize: 14.5, fontWeight: "600", color: colors.text, marginLeft: 8 },
  quickMeta: { fontFamily: font.family, fontSize: 11.5, color: colors.sub, marginTop: 2, marginLeft: 8 },
}));
