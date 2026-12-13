import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useVideoPlayer, VideoView } from "expo-video";
import { get, post } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, themedStyles } from "@/src/theme";

type Topic = {
  key: string;
  icon: string;
  title: Record<string, string>;
  body: Record<string, string>;
};

type BYB = {
  video_url: string;
  instructor: string;
  duration_label: string;
  topics: Topic[];
  watched: boolean;
};

export default function BeforeYouBegin() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, pick } = useI18n();
  const { onboarding } = useLocalSearchParams<{ onboarding?: string }>();
  const fromOnboarding = onboarding === "1";
  const { loading, user } = useAuth();
  const [data, setData] = useState<BYB | null>(null);
  const [playing, setPlaying] = useState(false);

  const player = useVideoPlayer(null, (p) => {
    p.loop = false;
  });

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    get("/before-you-begin")
      .then((d: BYB) => setData(d))
      .catch(() => {});
  }, [loading, user, router]);

  const watchNow = useCallback(() => {
    if (!data) return;
    player.replace({ uri: data.video_url });
    player.play();
    setPlaying(true);
    post("/before-you-begin/watched", {}).catch(() => {});
  }, [data, player]);

  const goToApp = () => {
    if (fromOnboarding) router.replace("/(tabs)/home");
    else router.back();
  };

  if (!data) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container} testID="before-you-begin-screen">
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        {fromOnboarding ? (
          <View style={{ width: 40 }} />
        ) : (
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10} testID="byb-back-btn">
            <Feather name="arrow-left" size={20} color={colors.text} />
          </Pressable>
        )}
        <Text style={styles.headerTitle}>{t("beforeYouBegin")}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 130 }}>
        <Text style={styles.lead}>{t("bybLead")}</Text>

        <View style={styles.videoWrap} testID="byb-video-wrap">
          <VideoView
            player={player}
            style={styles.video}
            nativeControls={playing}
            allowsFullscreen
            allowsPictureInPicture={false}
          />
          {!playing && (
            <Pressable style={styles.videoOverlay} onPress={watchNow} testID="byb-watch-now-overlay">
              <View style={styles.playCircle}>
                <Feather name="play" size={22} color={colors.onPrimary} style={{ marginLeft: 3 }} />
              </View>
              <Text style={styles.videoTitle}>{t("pilatesBasics")}</Text>
              <Text style={styles.videoMeta}>
                {data.instructor} • {data.duration_label}
              </Text>
            </Pressable>
          )}
        </View>

        {data.watched && (
          <View style={styles.watchedPill}>
            <Feather name="check-circle" size={13} color={colors.success} />
            <Text style={styles.watchedText}>{t("bybAlreadyWatched")}</Text>
          </View>
        )}

        <Text style={styles.sectionTitle}>{t("whatYoullLearn")}</Text>
        <View style={styles.topicList}>
          {data.topics.map((topic, i) => (
            <View
              key={topic.key}
              style={[styles.topicRow, i < data.topics.length - 1 && styles.topicBorder]}
              testID={`byb-topic-${topic.key}`}
            >
              <View style={styles.topicIcon}>
                <Feather name={topic.icon as any} size={15} color={colors.taupe} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.topicTitle}>{pick(topic.title)}</Text>
                <Text style={styles.topicBody}>{pick(topic.body)}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.noteCard}>
          <Feather name="info" size={14} color={colors.taupe} />
          <Text style={styles.noteText}>{t("bybNote")}</Text>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        <Pressable style={styles.primaryBtn} onPress={playing ? goToApp : watchNow} testID="byb-primary-btn">
          <Text style={styles.primaryBtnText}>{playing ? t("continueToProgram") : t("watchNow")}</Text>
          <Feather name={playing ? "arrow-right" : "play"} size={15} color={colors.onPrimary} />
        </Pressable>
        <Pressable style={styles.skipBtn} onPress={goToApp} testID="byb-skip-btn">
          <Text style={styles.skipText}>{fromOnboarding ? t("skipForNow") : t("close")}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  center: { alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 10,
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
  headerTitle: { fontFamily: font.serif, fontSize: 20, color: colors.heading },
  lead: { fontFamily: font.family, fontSize: 13.5, lineHeight: 21, color: colors.sub, marginBottom: 16 },

  videoWrap: {
    borderRadius: radius.xl,
    overflow: "hidden",
    backgroundColor: "#1C1B1A",
    aspectRatio: 16 / 9,
  },
  video: { width: "100%", height: "100%" },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(58,55,55,0.55)",
    gap: 8,
  },
  playCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  videoTitle: { fontFamily: font.serif, fontSize: 19, color: "#FFF", marginTop: 4 },
  videoMeta: { fontFamily: font.family, fontSize: 11.5, color: "rgba(255,255,255,0.85)" },

  watchedPill: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12 },
  watchedText: { fontFamily: font.family, fontSize: 11.5, color: colors.success },

  sectionTitle: { fontFamily: font.serif, fontSize: 19, color: colors.heading, marginTop: 24, marginBottom: 12 },
  topicList: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  topicRow: { flexDirection: "row", gap: 12, padding: 14 },
  topicBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  topicIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.roseTint,
    alignItems: "center",
    justifyContent: "center",
  },
  topicTitle: { fontFamily: font.family, fontSize: 13.5, fontWeight: "700", color: colors.text },
  topicBody: { fontFamily: font.family, fontSize: 12, lineHeight: 18, color: colors.sub, marginTop: 3 },

  noteCard: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    backgroundColor: colors.chip,
    borderRadius: radius.lg,
    padding: 14,
    marginTop: 16,
  },
  noteText: { flex: 1, fontFamily: font.family, fontSize: 11.5, lineHeight: 17, color: colors.text },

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
  primaryBtnText: { fontFamily: font.family, fontSize: 15, fontWeight: "700", color: colors.onPrimary },
  skipBtn: { alignItems: "center", paddingVertical: 12 },
  skipText: { fontFamily: font.family, fontSize: 13, color: colors.sub },
}));
