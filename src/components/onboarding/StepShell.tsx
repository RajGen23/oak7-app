import React from "react";
import { Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Feather } from "@expo/vector-icons";
import Oak7Text from "@/src/components/Oak7Text";
import { colors, radius, font, themedStyles } from "@/src/theme";

type Props = {
  stepIndex: number;
  total: number;
  onBack?: () => void;
  title: string;
  subtitle?: string;
  artUrl?: string;
  artSource?: any;
  artIcon?: keyof typeof Feather.glyphMap;
  primaryLabel: string;
  onPrimary: () => void;
  primaryDisabled?: boolean;
  secondaryLabel?: string;
  onSecondary?: () => void;
  showProgress?: boolean;
  hideArt?: boolean;
  testID?: string;
  children: React.ReactNode;
};

export default function StepShell({
  stepIndex,
  total,
  onBack,
  title,
  subtitle,
  artUrl,
  artSource,
  artIcon = "feather",
  primaryLabel,
  onPrimary,
  primaryDisabled,
  secondaryLabel,
  onSecondary,
  showProgress = true,
  hideArt = false,
  testID,
  children,
}: Props) {
  const insets = useSafeAreaInsets();
  const pct = Math.round(((stepIndex + 1) / total) * 100);

  return (
    <View style={styles.container} testID={testID}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        {onBack ? (
          <Pressable onPress={onBack} style={styles.backBtn} hitSlop={10} testID="ob-back-btn">
            <Feather name="arrow-left" size={19} color={colors.text} />
          </Pressable>
        ) : (
          <View style={{ width: 38 }} />
        )}
        {showProgress ? (
          <View style={styles.progressWrap}>
            <Text style={styles.stepText}>
              {stepIndex + 1} / {total}
            </Text>
            <View style={styles.barBg}>
              <View style={[styles.barFill, { width: `${pct}%` }]} />
            </View>
          </View>
        ) : (
          <View style={{ flex: 1 }} />
        )}
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAwareScrollView
        showsVerticalScrollIndicator={false}
        bottomOffset={140}
        contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 150 }}
      >
        {hideArt ? null : (
          <View style={styles.artWrap}>
            {artUrl || artSource ? (
              <View style={styles.artCard}>
                <View style={styles.artHalo} />
                <Image
                  source={artUrl ? { uri: artUrl } : artSource}
                  style={styles.art}
                  contentFit="contain"
                />
              </View>
            ) : (
              <View style={styles.artFallback}>
                <Feather name={artIcon} size={40} color={colors.primary} />
              </View>
            )}
          </View>
        )}

        <Oak7Text style={styles.title}>{title}</Oak7Text>
        {subtitle ? <Oak7Text style={styles.subtitle}>{subtitle}</Oak7Text> : null}

        <View style={{ marginTop: 20 }}>{children}</View>
      </KeyboardAwareScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable
          style={[styles.primaryBtn, primaryDisabled && styles.primaryDisabled]}
          onPress={primaryDisabled ? undefined : onPrimary}
          testID="ob-primary-btn"
        >
          <Text style={styles.primaryText}>{primaryLabel}</Text>
          <Feather name="arrow-right" size={15} color={colors.onPrimary} />
        </Pressable>
        {secondaryLabel ? (
          <Pressable onPress={onSecondary} style={styles.secondaryBtn} testID="ob-secondary-btn">
            <Text style={styles.secondaryText}>{secondaryLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 8 },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  progressWrap: { flex: 1, alignItems: "center", gap: 6 },
  stepText: { fontFamily: font.family, fontSize: 11, color: colors.sub, letterSpacing: 0.4 },
  barBg: { width: "72%", height: 4, borderRadius: 2, backgroundColor: colors.beige, overflow: "hidden" },
  barFill: { height: 4, borderRadius: 2, backgroundColor: colors.primary },

  artWrap: { alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 14 },
  artCard: {
    width: "100%",
    height: 196,
    alignItems: "center",
    justifyContent: "center",
  },
  artHalo: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: colors.halo,
  },
  art: { width: "100%", height: "100%" },
  artFallback: {
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: colors.roseTint,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontFamily: font.serif, fontSize: 26, lineHeight: 33, color: colors.heading, textAlign: "center" },
  subtitle: {
    fontFamily: font.family,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.sub,
    textAlign: "center",
    marginTop: 8,
  },

  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 22,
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
  primaryDisabled: { opacity: 0.45 },
  primaryText: { fontFamily: font.family, fontSize: 15, fontWeight: "700", color: colors.onPrimary },
  secondaryBtn: { alignItems: "center", paddingVertical: 11 },
  secondaryText: { fontFamily: font.family, fontSize: 13, color: colors.sub },
}));
