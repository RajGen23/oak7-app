import React, { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { get, post } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { useI18n } from "@/src/i18n";
import { formatMoney } from "@/src/utils/money";
import { colors, radius, font, spacing, themedStyles } from "@/src/theme";
import PulseRing from "@/src/components/PulseRing";
import PromoCodeBox, { Promo } from "@/src/components/PromoCodeBox";

type Plan = { tier: "monthly" | "yearly"; amount: number; currency: string; days: number; label: string };
type PlansResponse = {
  plans: Plan[];
  currency: string;
  trial_days: number;
  yearly_savings: number;
  yearly_monthly_equiv: number;
};
type SubStatus = {
  active: boolean;
  tier: "monthly" | "yearly" | "free" | null;
  status: string;
  current_period_end: string | null;
  auto_renew: boolean;
  cancel_at_period_end: boolean;
  managed_by_stripe: boolean;
};
type Access = { access: boolean; reason: string; trial_days_left?: number };

export default function SubscriptionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { showToast } = useToast();
  const [meta, setMeta] = useState<PlansResponse | null>(null);
  const [sub, setSub] = useState<SubStatus | null>(null);
  const [access, setAccess] = useState<Access | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [promo, setPromo] = useState<Promo | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        setLoading(true);
        const [p, s, a] = await Promise.all([
          get("/subscriptions/plans").catch(() => null),
          get("/subscriptions/me").catch(() => null),
          get("/access-status").catch(() => null),
        ]);
        if (!alive) return;
        setMeta(p);
        setSub(s);
        setAccess(a);
        setLoading(false);
      })();
      return () => {
        alive = false;
      };
    }, [reloadKey])
  );

  const plans = meta?.plans ?? [];
  const promoFor = (tier: string) => (promo && promo.applies_to.includes(tier as "monthly" | "yearly") ? promo : null);

  const subscribe = async (tier: "monthly" | "yearly") => {
    setBusy(tier);
    try {
      const origin =
        Platform.OS === "web" && typeof window !== "undefined"
          ? window.location.origin
          : process.env.EXPO_PUBLIC_BACKEND_URL || "";
      const res = await post("/subscriptions/checkout", {
        tier,
        origin_url: origin,
        ...(promoFor(tier) ? { promo_code: promo!.code } : {}),
      });
      if (!res?.url) throw new Error("no url");
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.location.href = res.url;
        return;
      }
      await WebBrowser.openBrowserAsync(res.url);
      router.replace({ pathname: "/payment-success", params: { session_id: res.session_id } });
    } catch {
      showToast(t("errorGeneric"), "error");
    } finally {
      setBusy(null);
    }
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    } catch {
      return iso;
    }
  };

  const active = sub?.active;
  // Forever-free members have nothing to buy.
  const freeForever = !!(active && sub?.tier === "free" && sub.current_period_end && new Date(sub.current_period_end).getFullYear() >= 2090);
  // A renewing Stripe plan is managed here (cancel / resume) instead of buying again.
  const renewingPlan = !!(active && sub?.managed_by_stripe) || freeForever;
  const endDate = formatDate(sub?.current_period_end ?? null);

  const setAutoRenew = async (enabled: boolean) => {
    setBusy("renew");
    try {
      const res = await post("/subscriptions/auto-renew", { enabled });
      setSub((s) => (s ? { ...s, auto_renew: res.auto_renew, cancel_at_period_end: !res.auto_renew } : s));
      showToast(enabled ? t("autoRenewOnToast") : t("autoRenewOffToast"), "success");
    } catch {
      showToast(t("errorGeneric"), "error");
    } finally {
      setBusy(null);
    }
  };

  const confirmCancelRenew = () => {
    const body = t("cancelAutoRenewBody").replace("{date}", endDate);
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(`${t("cancelAutoRenewTitle")}\n\n${body}`)) setAutoRenew(false);
      return;
    }
    Alert.alert(t("cancelAutoRenewTitle"), body, [
      { text: t("keepPlan"), style: "cancel" },
      { text: t("stopRenewal"), style: "destructive", onPress: () => setAutoRenew(false) },
    ]);
  };

  return (
    <View style={styles.container} testID="subscription-screen">
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable style={styles.back} onPress={() => router.back()} hitSlop={12} testID="sub-back-btn">
          <Feather name="chevron-left" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>{t("manageSubscription")}</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} size="large" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}>
          {/* Why subscribe / trial context */}
          {!active && access?.reason !== "complimentary" && access?.reason !== "admin" && (
            <View style={styles.hero} testID="subscription-explainer">
              <View style={styles.heroIcon}>
                <Feather name="play-circle" size={22} color={colors.primary} />
              </View>
              <Text style={styles.heroTitle}>
                {access?.reason === "trial_expired" ? t("trialEndedTitle") : t("subRequiredTitle")}
              </Text>
              <Text style={styles.heroBody}>{t("subRequiredBody")}</Text>
              {access?.reason === "trial" && access.trial_days_left !== undefined && (
                <View style={styles.trialPill}>
                  <Feather name="gift" size={13} color={colors.primary} />
                  <Text style={styles.trialPillText}>
                    {t("trialActiveNote").replace("{n}", String(access.trial_days_left))}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Current status card */}
          <View style={styles.statusCard}>
            <View style={styles.statusRow}>
              <Feather name={active ? "check-circle" : "info"} size={22} color={active ? colors.success : colors.sub} />
              <Text style={styles.statusLabel}>
                {active ? t("subscriptionActive") : t("subscriptionInactive")}
              </Text>
            </View>
            {active && sub?.tier ? (
              <>
                <Text style={styles.statusPlan}>
                  {sub.tier === "free" ? t("freePlan") : sub.tier === "monthly" ? t("monthlyPlan") : t("yearlyPlan")}
                </Text>
                {sub.current_period_end && (
                  <Text style={styles.statusExpiry} testID="sub-renewal-text">
                    {freeForever
                      ? t("promoFreeForever")
                      : !sub.managed_by_stripe
                      ? `${t("expiresOn")} ${endDate}`
                      : sub.auto_renew
                        ? t("renewsOn").replace("{date}", endDate)
                        : t("accessUntil").replace("{date}", endDate)}
                  </Text>
                )}
                {renewingPlan && !freeForever && (
                  <Pressable
                    onPress={sub.auto_renew ? confirmCancelRenew : () => setAutoRenew(true)}
                    disabled={busy !== null}
                    style={({ pressed }) => [sub.auto_renew ? styles.renewBtnOutline : styles.renewBtn, pressed && { opacity: 0.85 }]}
                    testID={sub.auto_renew ? "cancel-auto-renew-btn" : "resume-auto-renew-btn"}
                  >
                    {busy === "renew" ? (
                      <ActivityIndicator color={sub.auto_renew ? colors.text : colors.onPrimary} />
                    ) : (
                      <Text style={sub.auto_renew ? styles.renewBtnOutlineText : styles.ctaText}>
                        {sub.auto_renew ? t("cancelAutoRenew") : t("resumeAutoRenew")}
                      </Text>
                    )}
                  </Pressable>
                )}
              </>
            ) : null}
          </View>

          {!renewingPlan && <Text style={styles.sectionTitle}>{t("choosePlan")}</Text>}
          {!renewingPlan && active && <Text style={styles.startsNote}>{t("startsAfterCurrent")}</Text>}
          {!renewingPlan && (
            <PromoCodeBox
              applied={promo}
              onApplied={setPromo}
              onFreeActivated={() => {
                showToast(t("promoFreeActivated"), "success");
                setReloadKey((k) => k + 1);
              }}
            />
          )}

          {!renewingPlan && plans.map((p) => {
            const isYearly = p.tier === "yearly";
            const isCurrent = active && sub?.tier === p.tier;
            const savings = meta?.yearly_savings ?? 0;
            const perMonthEquiv = meta?.yearly_monthly_equiv ?? 0;
            const pp = promoFor(p.tier);
            const discounted = pp ? Math.round(p.amount * (100 - pp.percent)) / 100 : null;
            return (
              <View key={p.tier} style={[styles.planCard, isYearly && styles.planCardFeatured]}>
                {isYearly && (
                  <View style={styles.badge}>
                    <Feather name="star" size={11} color={colors.onPrimary} />
                    <Text style={styles.badgeText}>{t("bestValue")}</Text>
                  </View>
                )}
                <Text style={styles.planName}>
                  {p.tier === "monthly" ? t("monthlyPlan") : t("yearlyPlan")}
                </Text>
                <View style={styles.priceRow}>
                  {discounted !== null && (
                    <Text style={styles.priceOld} testID={`price-old-${p.tier}`}>{formatMoney(p.amount, p.currency)}</Text>
                  )}
                  <Text style={styles.price} testID={`price-${p.tier}`}>{formatMoney(discounted ?? p.amount, p.currency)}</Text>
                  <Text style={styles.priceUnit}>{p.tier === "monthly" ? t("perMonth") : t("perYear")}</Text>
                </View>
                {pp && (
                  <Text style={styles.promoNote}>
                    {t("promoFirstPayment")
                      .replace("{percent}", String(pp.percent))
                      .replace("{amount}", formatMoney(p.amount, p.currency))}
                  </Text>
                )}
                {isYearly && (
                  <View style={styles.savingsRow}>
                    <Text style={styles.perMonthEquiv}>
                      {t("approxPerMonth").replace("{amount}", formatMoney(perMonthEquiv, p.currency))}
                    </Text>
                    {savings > 0 && (
                      <View style={styles.savePill}>
                        <Text style={styles.savePillText}>
                          {t("saveVsMonthly").replace("{amount}", formatMoney(savings, p.currency))}
                        </Text>
                      </View>
                    )}
                  </View>
                )}

                <View style={styles.benefits}>
                  {[t("benefit1"), t("benefit2"), t("benefit3"), t("benefit4")].map((b, i) => (
                    <View key={i} style={styles.benefitRow}>
                      <Feather name="check" size={16} color={colors.accent} />
                      <Text style={styles.benefitText}>{b}</Text>
                    </View>
                  ))}
                </View>

                <PulseRing radius={radius.md} enabled={isYearly && busy === null && !isCurrent}>
                  <Pressable
                    onPress={() => subscribe(p.tier)}
                    disabled={busy !== null}
                    style={({ pressed }) => [styles.cta, pressed && { opacity: 0.85 }]}
                    testID={`subscribe-${p.tier}-btn`}
                  >
                    {busy === p.tier ? (
                      <ActivityIndicator color={colors.onPrimary} />
                    ) : (
                      <Text style={styles.ctaText}>
                        {isCurrent ? t("extendPlan") : t("subscribeNow")}
                      </Text>
                    )}
                  </Pressable>
                </PulseRing>
              </View>
            );
          })}

          <Text style={styles.legal}>{t("autoRenewNote")}</Text>
        </ScrollView>
      )}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  back: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: font.family, fontSize: 18, fontWeight: "700", color: colors.text },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  statusCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.border },
  hero: { backgroundColor: colors.sheet, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.borderStrong },
  heroIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.roseTint, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  heroTitle: { fontFamily: font.serif, fontSize: 20, color: colors.heading, marginBottom: 6 },
  heroBody: { fontFamily: font.family, fontSize: 13.5, lineHeight: 20, color: colors.sub },
  trialPill: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", marginTop: 12, backgroundColor: colors.chip, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7 },
  trialPillText: { fontFamily: font.family, fontSize: 12.5, color: colors.taupe, fontWeight: "600", marginLeft: 4 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  statusLabel: { fontFamily: font.family, fontSize: 15, color: colors.text, fontWeight: "600", marginLeft: 8 },
  statusPlan: { fontFamily: font.family, fontSize: 20, fontWeight: "700", color: colors.text, marginTop: 4 },
  statusExpiry: { fontFamily: font.family, fontSize: 13, color: colors.sub, marginTop: 4 },
  sectionTitle: { fontFamily: font.family, fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: spacing.md },
  planCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.border, position: "relative" },
  planCardFeatured: { borderColor: colors.accent, borderWidth: 2 },
  badge: { position: "absolute", top: -10, right: 16, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.accent, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  badgeText: { fontFamily: font.family, fontSize: 11, color: colors.onPrimary, fontWeight: "700", marginLeft: 2 },
  planName: { fontFamily: font.family, fontSize: 18, fontWeight: "700", color: colors.text },
  priceRow: { flexDirection: "row", alignItems: "baseline", marginTop: 8, marginBottom: spacing.sm },
  price: { fontFamily: font.family, fontSize: 32, fontWeight: "700", color: colors.text },
  priceUnit: { fontFamily: font.family, fontSize: 14, color: colors.sub, marginLeft: 4 },
  savingsRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: spacing.md },
  perMonthEquiv: { fontFamily: font.family, fontSize: 13, color: colors.sub, fontWeight: "600" },
  savePill: { backgroundColor: colors.chip, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  savePillText: { fontFamily: font.family, fontSize: 11.5, color: colors.taupe, fontWeight: "700" },
  benefits: { marginBottom: spacing.lg },
  benefitRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  benefitText: { fontFamily: font.family, fontSize: 14, color: colors.text, marginLeft: 8, flex: 1 },
  cta: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 16, alignItems: "center" },
  ctaText: { fontFamily: font.family, color: colors.onPrimary, fontSize: 16, fontWeight: "600" },
  priceOld: { fontFamily: font.family, fontSize: 18, color: colors.muted, textDecorationLine: "line-through", marginRight: 8 },
  promoNote: { fontFamily: font.family, fontSize: 12.5, color: colors.accent, fontWeight: "600", marginTop: 4 },
  renewBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14, alignItems: "center", marginTop: spacing.md },
  renewBtnOutline: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.md, paddingVertical: 14, alignItems: "center", marginTop: spacing.md },
  renewBtnOutlineText: { fontFamily: font.family, color: colors.text, fontSize: 15, fontWeight: "600" },
  startsNote: { fontFamily: font.family, fontSize: 13, color: colors.sub, marginTop: -8, marginBottom: spacing.md },
  legal: { fontFamily: font.family, fontSize: 12, color: colors.muted, textAlign: "center", marginTop: spacing.md },
}));
