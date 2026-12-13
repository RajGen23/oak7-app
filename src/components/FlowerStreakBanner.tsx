import React from "react";
import { Pressable, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import WhiteFlower from "./WhiteFlower";
import { colors, radius, font, themedStyles, isMaleTheme } from "@/src/theme";
import { useI18n } from "@/src/i18n";

type Props = {
  streakDays: number;
  compact?: boolean; // compact = row of 6 mini-flowers (Home)
  testID?: string;
};

const ROW_FLOWERS = 6;

export default function FlowerStreakBanner({ streakDays, compact = true, testID }: Props) {
  const router = useRouter();
  const { t } = useI18n();
  const male = isMaleTheme();

  const filled = Math.min(streakDays, ROW_FLOWERS);
  const remaining = ROW_FLOWERS - filled;

  return (
    <Pressable
      testID={testID ?? "flower-streak-banner"}
      onPress={() => router.push("/flower-streaks")}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <WhiteFlower size={20} />
          <Text style={styles.headerTitle}>{t(male ? "strengthStreaks" : "flowerStreaks")}</Text>
        </View>
        <Feather name="chevron-right" size={18} color={colors.taupe} />
      </View>

      <Text style={styles.streakBig}>
        {streakDays} {t("dayStreakLower")}
      </Text>
      <Text style={styles.tagline}>{t(male ? "oneMoreDayTaglineMale" : "oneMoreDayTagline")}</Text>

      <View style={styles.flowerRow}>
        {Array.from({ length: filled }).map((_, i) => (
          <WhiteFlower key={`f-${i}`} size={compact ? 40 : 46} />
        ))}
        {Array.from({ length: remaining }).map((_, i) => (
          <WhiteFlower key={`e-${i}`} size={compact ? 40 : 46} faded />
        ))}
      </View>
    </Pressable>
  );
}

const styles = themedStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    paddingBottom: 14,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerTitle: {
    fontFamily: font.family,
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  streakBig: {
    fontFamily: font.serif,
    fontSize: 26,
    color: colors.taupe,
    marginTop: 2,
  },
  tagline: {
    fontFamily: font.family,
    fontSize: 12,
    color: colors.sub,
    marginTop: 4,
    marginBottom: 12,
  },
  flowerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 2,
  },
}));
