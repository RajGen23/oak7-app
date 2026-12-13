import React, { useEffect } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { Feather } from "@expo/vector-icons";
import { colors, radius, font, themedStyles, isMaleTheme } from "@/src/theme";

export type Reward = {
  message: string;
  minutes: number;
  streak_days: number;
  total_workouts: number;
  milestone: { count: number; title: string; message: string } | null;
};

const SPARKS = ["✨", "🔥", "💪", "🎉", "⭐"];

export default function RewardModal({ reward, onClose }: { reward: Reward | null; onClose: () => void }) {
  const scale = useSharedValue(0.6);
  const opacity = useSharedValue(0);
  const burst = useSharedValue(0);

  useEffect(() => {
    if (!reward) {
      scale.value = 0.6;
      opacity.value = 0;
      burst.value = 0;
      return;
    }
    opacity.value = withTiming(1, { duration: 220 });
    scale.value = withSpring(1, { damping: 12 });
    burst.value = withDelay(120, withSequence(withTiming(1, { duration: 500 }), withTiming(0, { duration: 400 })));
  }, [reward, scale, opacity, burst]);

  const cardStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value }] }));
  const burstStyle = useAnimatedStyle(() => ({
    opacity: burst.value,
    transform: [{ translateY: -30 * burst.value }, { scale: 0.8 + burst.value * 0.4 }],
  }));

  if (!reward) return null;
  const milestone = reward.milestone;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.scrim}>
        <Animated.View style={[styles.sparkRow, burstStyle, { pointerEvents: "none" }]}>
          {SPARKS.map((s, i) => (
            <Text key={`${s}-${i}`} style={styles.spark}>
              {s}
            </Text>
          ))}
        </Animated.View>

        <Animated.View style={[styles.card, cardStyle]} testID="reward-modal">
          <View style={styles.badge}>
            <Feather name={milestone ? "award" : "check"} size={26} color={colors.onPrimary} />
          </View>

          <Text style={styles.title} testID="reward-title">
            {milestone ? milestone.title : "WORKOUT COMPLETE ✓"}
          </Text>
          <Text style={styles.message} testID="reward-message">
            {milestone ? milestone.message : reward.message}
          </Text>
          {milestone ? <Text style={styles.subMessage}>{reward.message}</Text> : null}

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{reward.minutes}</Text>
              <Text style={styles.statLabel}>min completed</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>🔥 {reward.streak_days}</Text>
              <Text style={styles.statLabel}>{isMaleTheme() ? "day streak" : "day flower streak"}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{reward.total_workouts}</Text>
              <Text style={styles.statLabel}>total workouts</Text>
            </View>
          </View>

          <Pressable style={styles.btn} onPress={onClose} testID="reward-done-btn">
            <Text style={styles.btnText}>{milestone ? "CONTINUE" : "DONE"}</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = themedStyles((colors) => ({
  scrim: { flex: 1, backgroundColor: "rgba(28,27,26,0.72)", alignItems: "center", justifyContent: "center", padding: 24 },
  sparkRow: { position: "absolute", top: "26%", flexDirection: "row", gap: 14 },
  spark: { fontSize: 26 },
  card: {
    width: "100%", maxWidth: 360, backgroundColor: colors.card, borderRadius: radius.xl,
    padding: 24, alignItems: "center", gap: 10,
  },
  badge: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primary,
    alignItems: "center", justifyContent: "center", marginBottom: 4,
  },
  title: { fontFamily: font.family, fontSize: 15, fontWeight: "800", letterSpacing: 1, color: colors.text, textAlign: "center" },
  message: { fontFamily: font.serif, fontSize: 21, lineHeight: 28, color: colors.heading, textAlign: "center" },
  subMessage: { fontFamily: font.family, fontSize: 13, color: colors.sub, textAlign: "center" },
  statsRow: {
    flexDirection: "row", alignItems: "center", backgroundColor: colors.surface,
    borderRadius: radius.md, paddingVertical: 14, width: "100%", marginTop: 8,
  },
  stat: { flex: 1, alignItems: "center", gap: 3 },
  statDivider: { width: 1, height: 28, backgroundColor: colors.border },
  statValue: { fontFamily: font.family, fontSize: 17, fontWeight: "800", color: colors.text },
  statLabel: { fontFamily: font.family, fontSize: 10.5, color: colors.sub, textAlign: "center" },
  btn: { backgroundColor: colors.primary, borderRadius: radius.pill, paddingVertical: 14, width: "100%", alignItems: "center", marginTop: 10 },
  btnText: { fontFamily: font.family, fontSize: 14.5, fontWeight: "800", letterSpacing: 0.8, color: colors.onPrimary },
}));
