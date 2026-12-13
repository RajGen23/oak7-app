import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, spacing, themedStyles } from "@/src/theme";

export default function PaymentCancel() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();

  return (
    <View style={[styles.container, { paddingTop: insets.top + 24 }]} testID="payment-cancel-screen">
      <View style={styles.centerCard}>
        <Feather name="x-circle" size={80} color={colors.muted} />
        <Text style={styles.title}>{t("paymentCancelled")}</Text>
      </View>
      <View style={styles.actions}>
        <Pressable style={styles.primaryBtn} onPress={() => router.replace("/cart")} testID="back-to-cart-btn">
          <Text style={styles.primaryText}>{t("tryAgain")}</Text>
        </Pressable>
        <Pressable style={styles.secondaryBtn} onPress={() => router.replace("/(tabs)/home")}>
          <Text style={styles.secondaryText}>{t("continueBrowsing")}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface, justifyContent: "center", alignItems: "center", padding: spacing.xl },
  centerCard: { alignItems: "center", padding: spacing.xl },
  title: { fontFamily: font.family, fontSize: 24, color: colors.text, fontWeight: "700", textAlign: "center", marginTop: spacing.lg },
  actions: { width: "100%", alignItems: "center", marginTop: spacing.lg },
  primaryBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 16, paddingHorizontal: 24, alignItems: "center", minWidth: 240 },
  primaryText: { fontFamily: font.family, color: colors.onPrimary, fontSize: 16, fontWeight: "600" },
  secondaryBtn: { marginTop: spacing.md, paddingVertical: 14 },
  secondaryText: { fontFamily: font.family, color: colors.sub, fontSize: 14 },
}));
