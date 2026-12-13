import React, { useCallback, useEffect } from "react";
import { ActivityIndicator, Dimensions, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Logo } from "@/src/components/Logo";
import { useVideoPlayer, VideoView } from "expo-video";
import { useAuth } from "@/src/context/AuthContext";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, themedStyles } from "@/src/theme";

const BG =
  "https://images.unsplash.com/photo-1747239202356-764770773c9a?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200";

// Donika Video 1 (pink set), bundled with the app: 720x1280, muted, ~1.2 MB.
const WELCOME_VIDEO = require("../assets/videos/welcome.mp4");

export default function Onboarding() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, loading } = useAuth();
  const { t } = useI18n();
  const { width: winW, height: winH } = useWindowDimensions();
  // The portrait clip fills the whole screen, including system bar areas.
  const screen = Dimensions.get("screen");
  const videoW = Math.max(winW, screen.width);
  const videoH = Math.max(winH, screen.height);

  const player = useVideoPlayer(WELCOME_VIDEO, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  // Only redirect while this screen is actually focused, otherwise it races with
  // the register/login screens pushing their own destination.
  useFocusEffect(
    useCallback(() => {
      if (loading || !user) return;
      const needsOnboarding = user.on_boarded === false && user.role !== "admin";
      router.replace(needsOnboarding ? "/onboarding" : "/(tabs)/home");
    }, [loading, user, router])
  );

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        player.muted = true;
        player.play();
      } catch {}
    }, 400);
    return () => clearTimeout(id);
  }, [player]);

  if (loading || user) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container} testID="onboarding-screen">
      <StatusBar style="light" />
      <Image source={{ uri: BG }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
      <View style={styles.videoLayer} pointerEvents="none">
        <VideoView
          player={player}
          style={{ width: videoW, height: videoH }}
          contentFit="cover"
          nativeControls={false}
        />
      </View>
      <LinearGradient
        colors={["rgba(247,244,238,0.55)", "rgba(28,27,26,0.05)", "rgba(28,27,26,0.85)"]}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.top, { paddingTop: insets.top + 32 }]}>
        <Logo size={40} color={colors.text} />
      </View>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 28 }]}>
        <Text style={styles.title}>{t("tagline")}</Text>
        <Text style={styles.subtitle}>{t("taglineSub")}</Text>
        <Pressable
          testID="get-started-btn"
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
          onPress={() => router.push("/register")}
        >
          <Text style={styles.primaryBtnText}>{t("getStarted")}</Text>
        </Pressable>
        <Pressable
          testID="onboarding-login-btn"
          style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
          onPress={() => router.push("/login")}
        >
          <Text style={styles.secondaryBtnText}>{t("logIn")}</Text>
        </Pressable>
        <View style={styles.dots}>
          <View style={[styles.dot, styles.dotActive]} />
          <View style={styles.dot} />
          <View style={styles.dot} />
        </View>
      </View>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  videoLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1C1B1A",
  },
  center: { alignItems: "center", justifyContent: "center" },
  top: { alignItems: "center" },
  bottom: { flex: 1, justifyContent: "flex-end", paddingHorizontal: 24 },
  title: {
    fontFamily: font.family,
    fontSize: 30,
    fontWeight: "700",
    color: "#FFFFFF",
    textAlign: "center",
    lineHeight: 38,
  },
  subtitle: {
    fontFamily: font.family,
    fontSize: 14,
    color: "rgba(255,255,255,0.85)",
    textAlign: "center",
    marginTop: 10,
    marginBottom: 28,
    lineHeight: 20,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 16,
    alignItems: "center",
  },
  primaryBtnText: { color: colors.onPrimary, fontSize: 16, fontWeight: "600", fontFamily: font.family },
  secondaryBtn: {
    backgroundColor: "rgba(247,244,238,0.9)",
    borderRadius: radius.md,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 12,
  },
  secondaryBtnText: { color: colors.text, fontSize: 16, fontWeight: "600", fontFamily: font.family },
  pressed: { opacity: 0.85 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 20 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.4)" },
  dotActive: { backgroundColor: "#FFFFFF", width: 16 },
}));
