import React, { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { get, post } from "@/src/api";
import { formatMoney } from "@/src/utils/money";
import { useAuth } from "@/src/context/AuthContext";
import { useI18n } from "@/src/i18n";
import Oak7Text from "@/src/components/Oak7Text";
import { colors, radius, font, themedStyles, isMaleTheme } from "@/src/theme";
import WhiteFlower from "@/src/components/WhiteFlower";
import HomePostCard, { HOME_CARD_WIDTH } from "@/src/components/community/HomePostCard";
import { CommunityPost } from "@/src/components/community/PostCard";
import { useCharacterArt } from "@/src/hooks/useCharacterArt";
import { useAppPhotos } from "@/src/hooks/useAppPhotos";

// Studio photos bundled with the app ("1-1 class" and "Weekly goal" from the OAK7 shoot).

type HomeData = {
  greeting_name: string;
  weekly_goal: { completed: number; target: number };
  recommended?: Program[];
};

type Program = {
  id: string;
  title: Record<string, string>;
  image: string;
  duration: number;
  difficulty?: string;
};

type PrivateInfo = { image: string; duration_min: number; price: number; currency: string };

const MINI_FLOWERS = 5;

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { t, pick } = useI18n();
  const male = isMaleTheme();
  const img = useCharacterArt(male ? "male" : "female");
  const { photo, photos } = useAppPhotos();
  const [data, setData] = useState<HomeData | null>(null);
  const [streakDays, setStreakDays] = useState<number>(0);
  const [priv, setPriv] = useState<PrivateInfo | null>(null);
  const [feed, setFeed] = useState<CommunityPost[]>([]);

  useFocusEffect(
    useCallback(() => {
      get("/home").then(setData).catch(() => {});
      get("/private-classes").then(setPriv).catch(() => {});
      get("/community/feed?limit=6")
        .then((d: { posts: CommunityPost[] }) => setFeed(d.posts || []))
        .catch(() => {});
      get("/progress/analytics")
        .then((a: { streak_days?: number }) => setStreakDays(a?.streak_days ?? 0))
        .catch(() => {});
    }, [])
  );

  const goalPct = data ? Math.min((data.weekly_goal.completed / data.weekly_goal.target) * 100, 100) : 0;
  const recommended = (data?.recommended ?? []).slice(0, 4);

  const quickActions = [
    { key: "programs", icon: <Feather name="grid" size={17} color={colors.taupe} />, label: t("programs"), onPress: () => router.push("/(tabs)/programs") },
    {
      key: "nutrition",
      icon: <MaterialCommunityIcons name="silverware-fork-knife" size={19} color={colors.taupe} />,
      label: t("nutrition"),
      onPress: () => router.push("/nutrition"),
    },
    { key: "favorites", icon: <Feather name="heart" size={17} color={colors.taupe} />, label: t("favorites"), onPress: () => router.push("/favorites") },
    { key: "stats", icon: <Feather name="activity" size={17} color={colors.taupe} />, label: t("myStats"), onPress: () => router.push("/(tabs)/progress") },
    { key: "private", icon: <Feather name="video" size={17} color={colors.taupe} />, label: "1-to-1", onPress: () => router.push("/private-classes") },
  ];

  const toggleLike = async (p: CommunityPost) => {
    setFeed((cur) =>
      cur.map((x) => (x.id === p.id ? { ...x, liked: !x.liked, like_count: x.like_count + (x.liked ? -1 : 1) } : x))
    );
    try {
      await post(`/community/posts/${p.id}/like`, {});
    } catch {
      /* the next focus refresh re-syncs the counts */
    }
  };

  const toggleSave = async (p: CommunityPost) => {
    setFeed((cur) => cur.map((x) => (x.id === p.id ? { ...x, saved: !x.saved } : x)));
    try {
      await post(`/community/posts/${p.id}/save`, {});
    } catch {
      /* the next focus refresh re-syncs */
    }
  };

  const filledFlowers = Math.min(streakDays, MINI_FLOWERS);

  return (
    <View style={styles.container} testID="home-screen">
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>
            {t("hello")}, {user?.name.split(" ")[0]} 👋
          </Text>
          <Text style={styles.greetingSub}>{t("readyForWorkout")}</Text>
        </View>
        <Pressable testID="notifications-bell-btn" style={styles.bell} hitSlop={8} onPress={() => router.push("/notifications")}>
          <Feather name="bell" size={17} color={colors.text} />
        </Pressable>
      </View>

      {!data ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} size="large" />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 28 }}
        >
          {/* Weekly Goal (full width) + Flower Streak */}
          <View style={styles.topRow}>
            {male ? (
            <View style={styles.goalCard} testID="weekly-goal-card">
              <Image
                source={img("homeGoal")}
                style={styles.goalPhoto}
                contentFit="contain"
                contentPosition="bottom right"
              />
              <Text style={styles.cardLabel}>{t("weeklyGoal")}</Text>
              <View style={styles.goalTextCol}>
                <Text style={styles.goalValue}>
                  {data.weekly_goal.completed}
                  <Text style={styles.goalTarget}> / {data.weekly_goal.target}</Text>
                </Text>
                <Text style={styles.goalUnit}>{t("workouts")}</Text>
              </View>
              <View style={styles.goalBarBg}>
                <View style={[styles.goalBarFill, { width: `${goalPct}%` }]} />
              </View>
              <Text style={styles.goalCaption} numberOfLines={1}>
                {goalPct >= 100 ? t("goalReached") : t("almostThere")}
              </Text>
            </View>
            ) : (
            <View style={[styles.goalCard, styles.goalCardWide]} testID="weekly-goal-card">
              <Image
                source={img("homeGoal")}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                contentPosition="center"
              />
              <LinearGradient
                colors={["rgba(255,255,255,0.6)", "rgba(255,255,255,0.2)", "rgba(255,255,255,0)"]}
                locations={[0, 0.35, 0.6]}
                start={{ x: 1, y: 0 }}
                end={{ x: 0.1, y: 0.9 }}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />
              <View style={styles.goalWideText}>
                <Text style={styles.cardLabel}>{t("weeklyGoal")}</Text>
                <Text style={styles.goalValue}>
                  {data.weekly_goal.completed}
                  <Text style={styles.goalTarget}> / {data.weekly_goal.target}</Text>
                </Text>
                <Text style={styles.goalUnit}>{t("workouts")}</Text>
                <View style={[styles.goalBarBg, { marginTop: 10 }]}>
                  <View style={[styles.goalBarFill, { width: `${goalPct}%` }]} />
                </View>
                <Text style={styles.goalCaption} numberOfLines={1}>
                  {goalPct >= 100 ? t("goalReached") : t("almostThere")}
                </Text>
              </View>
            </View>
            )}

            <Pressable
              testID="home-flower-streak"
              style={({ pressed }) => [styles.streakCard, pressed && { opacity: 0.9 }]}
              onPress={() => router.push("/flower-streaks")}
            >
              <View style={styles.streakTop}>
                <Text style={[styles.cardLabel, { flex: 1 }]}>{t(male ? "strengthStreak" : "flowerStreak")}</Text>
                <WhiteFlower size={36} />
              </View>
              <Text style={styles.streakValue}>
                {streakDays}
                <Text style={styles.streakUnit}> {streakDays === 1 ? t("dayWord") : t("daysWord")}</Text>
              </Text>
              <Text style={styles.streakTagline} numberOfLines={2}>
                {t(male ? "oneMoreDayTaglineMale" : "oneMoreDayTagline")}
              </Text>
              <View style={styles.miniFlowerRow}>
                {Array.from({ length: MINI_FLOWERS }).map((_, i) => (
                  <WhiteFlower key={i} size={17} faded={i >= filledFlowers} />
                ))}
              </View>
              <View style={styles.viewStreaksBtn}>
                <Text style={styles.viewStreaksText}>{t("viewStreaks")}</Text>
              </View>
            </Pressable>
          </View>

          {/* Community */}
          <View style={styles.sectionRow}>
            <View style={{ flex: 1 }}>
              <Oak7Text style={styles.sectionTitle}>{`OAK7 ${t("community")}`}</Oak7Text>
              <Text style={styles.sectionSub}>{t("communityTagline")}</Text>
            </View>
            <Pressable onPress={() => router.push("/community")} testID="see-all-community" hitSlop={6}>
              <View style={styles.seeAllRow}>
                <Text style={styles.seeAll}>{t("seeAll")}</Text>
                <Feather name="chevron-right" size={14} color={colors.sub} />
              </View>
            </Pressable>
          </View>

          {feed.length === 0 ? (
            <Pressable style={styles.communityEmpty} onPress={() => router.push("/community/create")} testID="home-community-empty">
              <Feather name="users" size={20} color={colors.muted} />
              <Text style={styles.communityEmptyText}>{t("communityEmpty")}</Text>
            </Pressable>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={HOME_CARD_WIDTH + 12}
              decelerationRate="fast"
              style={styles.communityScroll}
              contentContainerStyle={styles.communityRow}
              testID="home-community-carousel"
            >
              {feed.map((p) => (
                <HomePostCard
                  key={p.id}
                  post={p}
                  onOpen={() => router.push(`/community/${p.id}`)}
                  onToggleLike={() => toggleLike(p)}
                  onToggleSave={() => toggleSave(p)}
                />
              ))}
            </ScrollView>
          )}

          {/* Quick Actions */}
          <Text style={[styles.sectionTitle, { marginTop: 26, marginBottom: 12 }]}>{t("quickActions")}</Text>
          <View style={styles.qaRow}>
            {quickActions.map((qa) => (
              <Pressable key={qa.key} testID={`quick-action-${qa.key}`} style={styles.qaTile} onPress={qa.onPress}>
                {qa.icon}
                <Text style={styles.qaLabel} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75}>
                  {qa.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* 1-to-1 Private Class */}
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>{t("privateClassTitle")}</Text>
            <Pressable onPress={() => router.push("/private-classes")} testID="see-all-private" hitSlop={6}>
              <View style={styles.seeAllRow}>
                <Text style={styles.seeAll}>{t("seeAll")}</Text>
                <Feather name="chevron-right" size={14} color={colors.sub} />
              </View>
            </Pressable>
          </View>
          <Pressable
            testID="private-class-banner"
            style={styles.privCard}
            onPress={() => router.push("/private-classes")}
          >
            <Image source={!photos.privateBanner && priv?.image ? { uri: priv.image } : photo("privateBanner")} style={styles.privImg} contentFit="cover" contentPosition="top" />
            <View style={styles.privOverlay} />
            <View style={styles.privBadge}>
              <Feather name="video" size={11} color={colors.text} />
              <Text style={styles.privBadgeText}>{t("privateClassBadge")}</Text>
            </View>
            <View style={styles.privContent}>
              <Text style={styles.privTitle}>{t("privateClassTitle")}</Text>
              <Text style={styles.privSub} numberOfLines={2}>
                {t("privateClassSub")}
              </Text>
              <View style={styles.privFooter}>
                <Text style={styles.privMeta}>
                  {priv ? `${priv.duration_min} ${t("min")} • ${formatMoney(priv.price, priv.currency)}` : ""}
                </Text>
                <View style={styles.privCta}>
                  <Text style={styles.privCtaText}>{t("privateClassCta")}</Text>
                  <Feather name="arrow-right" size={13} color={colors.onPrimary} />
                </View>
              </View>
            </View>
          </Pressable>

          {/* Recommended for You */}
          {recommended.length > 0 ? (
            <>
              <View style={[styles.sectionRow, { marginTop: 26 }]}>
                <Text style={styles.sectionTitle}>{t("recommendedForYou")}</Text>
                <Pressable onPress={() => router.push("/(tabs)/programs")} testID="see-all-recommended" hitSlop={6}>
                  <View style={styles.seeAllRow}>
                    <Text style={styles.seeAll}>{t("seeAll")}</Text>
                    <Feather name="chevron-right" size={14} color={colors.sub} />
                  </View>
                </Pressable>
              </View>
              <View style={styles.recGrid} testID="home-recommended">
                {recommended.map((p) => (
                  <Pressable
                    key={p.id}
                    testID={`home-rec-${p.id}`}
                    style={styles.recCard}
                    onPress={() => router.push(`/video/${p.id}`)}
                  >
                    <Image source={{ uri: p.image }} style={styles.recImg} contentFit="cover" />
                    <View style={styles.recDuration}>
                      <Feather name="clock" size={10} color={colors.text} />
                      <Text style={styles.recDurationText}>
                        {p.duration} {t("min")}
                      </Text>
                    </View>
                    <Text style={styles.recTitle} numberOfLines={2}>
                      {pick(p.title)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingBottom: 14,
    backgroundColor: colors.surface,
  },
  greeting: { fontFamily: font.serif, fontSize: 26, color: colors.heading },
  greetingSub: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 3 },
  bell: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },

  // Top row — Weekly Goal & Flower Streak
  topRow: { gap: 12 },
  cardLabel: {
    fontFamily: font.family,
    fontSize: 9.5,
    fontWeight: "700",
    color: colors.taupe,
    letterSpacing: 1.1,
    textTransform: "uppercase",
  },
  goalCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    overflow: "hidden",
  },
  goalCardWide: { height: 215, padding: 16 },
  goalWideText: { width: "44%", alignSelf: "flex-end" },
  goalValue: { fontFamily: font.serif, fontSize: 30, color: colors.heading, marginTop: 8 },
  goalTarget: { fontFamily: font.serif, fontSize: 17, color: colors.sub },
  goalUnit: { fontFamily: font.family, fontSize: 11, color: colors.sub, marginTop: 1 },
  goalTextCol: { paddingRight: 60 },
  goalPhoto: {
    position: "absolute",
    right: -6,
    top: 22,
    bottom: 34,
    width: 76,
  },
  goalBarBg: { height: 5, backgroundColor: colors.beige, borderRadius: 3, marginTop: "auto", overflow: "hidden" },
  goalBarFill: { height: 5, backgroundColor: colors.progress, borderRadius: 3 },
  goalCaption: { fontFamily: font.family, fontSize: 10.5, color: colors.sub, marginTop: 8 },
  streakCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  streakTop: { flexDirection: "row", alignItems: "flex-start" },
  streakValue: { fontFamily: font.serif, fontSize: 30, color: colors.heading, marginTop: 2 },
  streakUnit: { fontFamily: font.serif, fontSize: 17, color: colors.sub },
  streakTagline: { fontFamily: font.family, fontSize: 10.5, color: colors.sub, marginTop: 2, lineHeight: 14 },
  miniFlowerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    paddingHorizontal: 1,
  },
  viewStreaksBtn: {
    marginTop: 12,
    backgroundColor: colors.progress,
    borderRadius: radius.pill,
    paddingVertical: 8,
    alignItems: "center",
  },
  viewStreaksText: { fontFamily: font.family, fontSize: 11.5, fontWeight: "700", color: "#FFF" },

  // Sections
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 26, marginBottom: 12 },
  sectionTitle: { fontFamily: font.serif, fontSize: 19, color: colors.heading },
  seeAllRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  seeAll: { fontFamily: font.family, fontSize: 12, color: colors.sub },

  // Community
  sectionSub: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 2 },
  communityScroll: { marginHorizontal: -18 },
  communityRow: { gap: 12, paddingHorizontal: 18 },
  communityEmpty: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 22,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  communityEmptyText: {
    fontFamily: font.family,
    fontSize: 12.5,
    color: colors.sub,
    textAlign: "center",
    paddingHorizontal: 24,
    lineHeight: 18,
  },

  // Quick actions
  qaRow: { flexDirection: "row", gap: 8 },
  qaTile: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 72,
  },
  qaLabel: {
    fontFamily: font.family,
    fontSize: 10,
    color: colors.text,
    fontWeight: "500",
    textAlign: "center",
    width: "100%",
    lineHeight: 13,
  },

  // 1-to-1 Private Class banner
  privCard: { borderRadius: radius.xl, overflow: "hidden", height: 210, justifyContent: "flex-end" },
  privImg: { ...StyleSheet.absoluteFillObject },
  privOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(28,27,26,0.42)" },
  privBadge: {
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
  privBadgeText: { fontFamily: font.family, fontSize: 10.5, fontWeight: "700", color: colors.text, letterSpacing: 0.4 },
  privContent: { padding: 16, gap: 6 },
  privTitle: { fontFamily: font.serif, fontSize: 24, color: "#FFF" },
  privSub: { fontFamily: font.family, fontSize: 12.5, color: "rgba(255,255,255,0.88)", lineHeight: 18 },
  privFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 },
  privMeta: { fontFamily: font.family, fontSize: 12, fontWeight: "600", color: "#FFF" },
  privCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  privCtaText: { fontFamily: font.family, fontSize: 12.5, fontWeight: "700", color: colors.onPrimary },

  // Recommended for You — two cards per row
  recGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  recCard: {
    width: "47.5%",
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    paddingBottom: 10,
  },
  recImg: { width: "100%", height: 108 },
  recDuration: {
    position: "absolute",
    top: 8,
    left: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.card,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  recDurationText: { fontFamily: font.family, fontSize: 10.5, fontWeight: "700", color: colors.text },
  recTitle: {
    fontFamily: font.family,
    fontSize: 13.5,
    fontWeight: "600",
    color: colors.text,
    paddingHorizontal: 10,
    paddingTop: 9,
    lineHeight: 18,
  },
}));
