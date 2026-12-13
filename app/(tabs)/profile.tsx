import React, { useCallback, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { get } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/context/ToastContext";
import { Lang, LANGUAGES, useI18n } from "@/src/i18n";
import { colors, radius, font, themedStyles } from "@/src/theme";

const labelFor = (l: Lang) => LANGUAGES.find((x) => x.code === l)?.label ?? l;

export default function Profile() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout, updateProfile } = useAuth();
  const { showToast } = useToast();
  const { t, lang, setLang } = useI18n();
  const [langModal, setLangModal] = useState(false);
  const [subSummary, setSubSummary] = useState<string>(t("subscriptionInactive"));

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        try {
          const s = await get("/subscriptions/me");
          if (!alive) return;
          if (s?.active && s?.tier) {
            const planLabel = s.tier === "monthly" ? t("monthlyPlan") : t("yearlyPlan");
            setSubSummary(`${t("subscriptionActive")} • ${planLabel}`);
          } else {
            setSubSummary(t("subscriptionInactive"));
          }
        } catch {}
      })();
      return () => {
        alive = false;
      };
    }, [t])
  );

  const initials = user?.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const pickLang = async (l: Lang) => {
    setLang(l);
    setLangModal(false);
    try {
      await updateProfile({ language: l });
    } catch {}
  };

  const doLogout = async () => {
    await logout();
    router.replace("/");
  };

  const rows = [
    {
      key: "personal-info",
      icon: "user" as const,
      label: t("personalInformation"),
      onPress: () => router.push("/personal-info"),
    },
    {
      key: "fitness-stats",
      icon: "trending-up" as const,
      label: t("fitnessStatistics"),
      onPress: () => router.push("/(tabs)/progress"),
    },
    {
      key: "favorites",
      icon: "heart" as const,
      label: t("favorites"),
      onPress: () => router.push("/favorites"),
    },
    {
      key: "subscription",
      icon: "credit-card" as const,
      label: t("subscription"),
      sub: subSummary,
      onPress: () => router.push("/subscription"),
    },
    {
      key: "payment-methods",
      icon: "dollar-sign" as const,
      label: t("paymentMethods"),
      onPress: () => showToast(t("comingSoon")),
    },
    {
      key: "private-classes",
      icon: "video" as const,
      label: t("privateClassesRow"),
      onPress: () => router.push("/private-classes"),
    },
    {
      key: "notifications",
      icon: "bell" as const,
      label: t("notifications"),
      onPress: () => router.push("/notifications"),
    },
    {
      key: "account-settings",
      icon: "settings" as const,
      label: t("accountSettings"),
      onPress: () => router.push("/account-settings"),
    },
    {
      key: "legal",
      icon: "shield" as const,
      label: t("helpLegal"),
      onPress: () => router.push("/legal"),
    },
    {
      key: "before-you-begin",
      icon: "play-circle" as const,
      label: t("beforeYouBegin"),
      onPress: () => router.push("/before-you-begin"),
    },
    {
      key: "about",
      icon: "info" as const,
      label: t("aboutMe"),
      onPress: () => router.push("/about"),
    },
    {
      key: "language",
      icon: "globe" as const,
      label: t("language"),
      sub: labelFor(lang),
      onPress: () => setLangModal(true),
    },
  ];

  return (
    <View style={styles.container} testID="profile-screen">
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={{ width: 40 }} />
        <Text style={styles.headerTitle}>{t("profile")}</Text>
        <Pressable testID="settings-gear-btn" style={styles.gear} onPress={() => showToast(t("comingSoon"))} hitSlop={8}>
          <Feather name="settings" size={20} color={colors.text} />
        </Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}>
        <View style={styles.userRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View>
            <Text style={styles.name} testID="profile-name">{user?.name}</Text>
            <Text style={styles.email} testID="profile-email">{user?.email}</Text>
          </View>
        </View>

        <View style={styles.menu}>
          {rows.map((r, i) => (
            <Pressable
              key={r.key}
              testID={`profile-row-${r.key}`}
              style={[styles.row, i < rows.length - 1 && styles.rowBorder]}
              onPress={r.onPress}
            >
              <View style={styles.rowIcon}>
                <Feather name={r.icon} size={16} color={colors.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>{r.label}</Text>
                {r.sub ? <Text style={styles.rowSub}>{r.sub}</Text> : null}
              </View>
              <Feather name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
          ))}
        </View>

        <Pressable testID="logout-btn" style={styles.logoutBtn} onPress={doLogout}>
          <Feather name="log-out" size={16} color={colors.error} />
          <Text style={styles.logoutText}>{t("logOut")}</Text>
        </Pressable>
      </ScrollView>

      <Modal visible={langModal} transparent animationType="fade" onRequestClose={() => setLangModal(false)}>
        <Pressable style={styles.modalScrim} onPress={() => setLangModal(false)}>
          <View style={[styles.langSheet, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.langTitle}>{t("language")}</Text>
            {LANGUAGES.map(({ code: l, label, flag }) => (
              <Pressable
                key={l}
                testID={`language-option-${l}`}
                style={[styles.langRow, lang === l && styles.langRowActive]}
                onPress={() => pickLang(l)}
              >
                <Text style={styles.langFlag}>{flag}</Text>
                <Text style={[styles.langLabel, lang === l && { color: colors.accent, fontWeight: "700" }]}>
                  {label}
                </Text>
                {lang === l && <Feather name="check" size={18} color={colors.accent} />}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  headerTitle: { fontFamily: font.family, fontSize: 17, fontWeight: "700", color: colors.text },
  gear: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  userRow: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 24 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.rose,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontFamily: font.family, fontSize: 22, fontWeight: "700", color: colors.text },
  name: { fontFamily: font.family, fontSize: 18, fontWeight: "700", color: colors.text },
  email: { fontFamily: font.family, fontSize: 13, color: colors.sub, marginTop: 2 },
  menu: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 15 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: { fontFamily: font.family, fontSize: 14, fontWeight: "500", color: colors.text },
  rowSub: { fontFamily: font.family, fontSize: 12, color: colors.accent, marginTop: 2 },
  logoutBtn: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  logoutText: { fontFamily: font.family, fontSize: 14, fontWeight: "600", color: colors.error },
  modalScrim: { flex: 1, backgroundColor: "rgba(28,27,26,0.4)", justifyContent: "flex-end" },
  langSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: 20,
  },
  langTitle: { fontFamily: font.family, fontSize: 17, fontWeight: "700", color: colors.text, marginBottom: 12 },
  langRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: radius.md,
  },
  langRowActive: { backgroundColor: colors.surface },
  langLabel: { fontFamily: font.family, fontSize: 15, color: colors.text, flex: 1 },
  langFlag: { fontSize: 18, marginRight: 10 },
}));
