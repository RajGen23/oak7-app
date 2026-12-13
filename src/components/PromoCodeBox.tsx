import React, { useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { post } from "@/src/api";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, themedStyles } from "@/src/theme";

export type Promo = {
  code: string;
  type: "percent" | "free";
  percent: number;
  free_days: number | null;
  applies_to: ("monthly" | "yearly")[];
};

// Backend messages -> translated keys
const ERRORS: Record<string, string> = {
  "This code is not valid": "promoInvalid",
  "This code has expired": "promoExpired",
  "This code has reached its usage limit": "promoLimit",
  "You have already used this code": "promoUsed",
  "Cancel auto-renew on your current plan before using a free code": "promoCancelFirst",
};

function freeLength(t: (k: string) => string, days: number | null) {
  if (!days) return t("promoForever");
  if (days === 365) return t("promoOneYear");
  if (days === 30) return t("promoOneMonth");
  if (days % 365 === 0) return t("promoYears").replace("{n}", String(days / 365));
  if (days % 30 === 0) return t("promoMonths").replace("{n}", String(days / 30));
  return t("promoDays").replace("{n}", String(days));
}

/** "Have a code?" box: % codes discount the plans below, 100% free codes activate access directly. */
export default function PromoCodeBox({
  applied,
  onApplied,
  onFreeActivated,
}: {
  applied: Promo | null;
  onApplied: (p: Promo | null) => void;
  onFreeActivated: () => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [free, setFree] = useState<Promo | null>(null);

  const fail = (e: unknown) => {
    const msg = e instanceof Error ? e.message : "";
    setError(ERRORS[msg] ? t(ERRORS[msg]) : msg.startsWith("This code doesn't apply") ? msg : t("promoInvalid"));
  };

  const apply = async () => {
    if (!code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const p: Promo = await post("/subscriptions/promo/validate", { code: code.trim() });
      if (p.type === "free") setFree(p);
      else onApplied(p);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const activate = async () => {
    if (!free) return;
    setBusy(true);
    setError(null);
    try {
      await post("/subscriptions/promo/redeem", { code: free.code });
      setFree(null);
      setCode("");
      onFreeActivated();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  if (applied) {
    return (
      <View style={styles.applied} testID="promo-applied">
        <Feather name="tag" size={16} color={colors.accent} />
        <Text style={styles.appliedText}>
          {t("promoAppliedPercent").replace("{code}", applied.code).replace("{percent}", String(applied.percent))}
        </Text>
        <Pressable onPress={() => onApplied(null)} hitSlop={10} style={styles.remove} testID="promo-remove">
          <Feather name="x" size={16} color={colors.sub} />
        </Pressable>
      </View>
    );
  }

  if (free) {
    return (
      <View style={styles.freeCard} testID="promo-free-card">
        <View style={styles.freeIcon}>
          <Feather name="gift" size={20} color={colors.onPrimary} />
        </View>
        <Text style={styles.freeTitle}>{t("promoFreeTitle")}</Text>
        <Text style={styles.freeBody}>
          {t("promoFreeBody").replace("{code}", free.code).replace("{length}", freeLength(t, free.free_days))}
        </Text>
        {error && <Text style={styles.error}>{error}</Text>}
        <Pressable onPress={activate} disabled={busy} style={styles.cta} testID="promo-activate-btn">
          {busy ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.ctaText}>{t("promoActivate")}</Text>}
        </Pressable>
        <Pressable onPress={() => setFree(null)} style={styles.linkBtn}>
          <Text style={styles.link}>{t("cancel")}</Text>
        </Pressable>
      </View>
    );
  }

  if (!open) {
    return (
      <Pressable onPress={() => setOpen(true)} style={styles.toggle} testID="promo-open">
        <Feather name="tag" size={15} color={colors.accent} />
        <Text style={styles.link}>{t("promoHaveCode")}</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          value={code}
          onChangeText={(v) => setCode(v.toUpperCase())}
          placeholder={t("promoPlaceholder")}
          placeholderTextColor={colors.muted}
          autoCapitalize="characters"
          autoCorrect={false}
          onSubmitEditing={apply}
          testID="promo-input"
        />
        <Pressable onPress={apply} disabled={busy || !code.trim()} style={[styles.applyBtn, !code.trim() && { opacity: 0.5 }]} testID="promo-apply-btn">
          {busy ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.ctaText}>{t("promoApply")}</Text>}
        </Pressable>
      </View>
      {error && (
        <Text style={styles.error} testID="promo-error">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  toggle: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", minHeight: 44, marginBottom: 8 },
  link: { fontFamily: font.family, color: colors.accent, fontSize: 14, fontWeight: "700" },
  linkBtn: { alignItems: "center", minHeight: 44, justifyContent: "center", marginTop: 4 },
  box: { marginBottom: 16 },
  row: { flexDirection: "row", gap: 10 },
  input: {
    flex: 1, fontFamily: font.family, fontSize: 15, color: colors.text, backgroundColor: colors.card, borderWidth: 1,
    borderColor: colors.borderStrong, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 48, letterSpacing: 1,
  },
  applyBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 18, alignItems: "center", justifyContent: "center", minHeight: 48 },
  error: { fontFamily: font.family, color: colors.error, fontSize: 13, marginTop: 8 },
  applied: {
    flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.chip, borderRadius: radius.md,
    paddingHorizontal: 14, paddingVertical: 10, marginBottom: 16,
  },
  appliedText: { flex: 1, fontFamily: font.family, fontSize: 14, color: colors.text, fontWeight: "600" },
  remove: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  freeCard: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.accent, padding: 20, marginBottom: 16, alignItems: "center" },
  freeIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  freeTitle: { fontFamily: font.family, fontSize: 18, fontWeight: "800", color: colors.heading },
  freeBody: { fontFamily: font.family, fontSize: 14, color: colors.sub, textAlign: "center", marginTop: 6, marginBottom: 14 },
  cta: { alignSelf: "stretch", backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14, alignItems: "center", minHeight: 48 },
  ctaText: { fontFamily: font.family, color: colors.onPrimary, fontSize: 15, fontWeight: "700" },
}));
