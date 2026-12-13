import React, { useCallback, useState } from "react";
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { del, get, patch, post } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { colors, radius, font, themedStyles } from "@/src/theme";

type Tier = "monthly" | "yearly";
type PromoCode = {
  id: string;
  code: string;
  type: "percent" | "free";
  percent: number;
  free_days: number | null;
  applies_to: Tier[];
  expires_at: string | null;
  max_uses: number | null;
  uses: number;
  active: boolean;
  created_at: string;
};
type Redemption = { name: string; email: string; tier: string; created_at: string };

const FREE_LENGTHS: { label: string; days: number | null }[] = [
  { label: "1 week", days: 7 },
  { label: "1 month", days: 30 },
  { label: "3 months", days: 90 },
  { label: "6 months", days: 180 },
  { label: "1 year", days: 365 },
  { label: "Forever", days: null },
];

const emptyDraft = {
  code: "",
  type: "percent" as "percent" | "free",
  percent: "20",
  free_days: 30 as number | null,
  applies_to: ["monthly", "yearly"] as Tier[],
  expires_at: "",
  max_uses: "",
};

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";
const lengthLabel = (days: number | null) => FREE_LENGTHS.find((l) => l.days === days)?.label ?? `${days} days`;

function statusOf(c: PromoCode): { label: string; tone: "on" | "off" | "warn" } {
  if (!c.active) return { label: "Inactive", tone: "off" };
  if (c.expires_at && new Date(c.expires_at) < new Date()) return { label: "Expired", tone: "warn" };
  if (c.max_uses !== null && c.uses >= c.max_uses) return { label: "Used up", tone: "warn" };
  return { label: "Active", tone: "on" };
}

export default function AdminDiscountCodes() {
  const { showToast } = useToast();
  const [codes, setCodes] = useState<PromoCode[] | null>(null);
  const [draft, setDraft] = useState<typeof emptyDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [usage, setUsage] = useState<{ code: PromoCode; rows: Redemption[] | null } | null>(null);

  const load = useCallback(() => {
    get("/admin/promo-codes")
      .then(setCodes)
      .catch(() => showToast("Could not load discount codes", "error"));
  }, [showToast]);
  useFocusEffect(load);

  const create = async () => {
    if (!draft) return;
    setFormError(null);
    setSaving(true);
    try {
      await post("/admin/promo-codes", {
        code: draft.code,
        type: draft.type,
        percent: draft.type === "percent" ? parseInt(draft.percent, 10) || 0 : null,
        free_days: draft.type === "free" ? draft.free_days : null,
        applies_to: draft.applies_to,
        expires_at: draft.expires_at.trim() || null,
        max_uses: draft.max_uses.trim() ? parseInt(draft.max_uses, 10) : null,
      });
      setDraft(null);
      showToast("Discount code created");
      load();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Could not create code");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (c: PromoCode) => {
    setCodes((list) => list?.map((x) => (x.id === c.id ? { ...x, active: !c.active } : x)) ?? null);
    try {
      await patch(`/admin/promo-codes/${c.id}`, { active: !c.active });
      showToast(!c.active ? `${c.code} activated` : `${c.code} deactivated`);
    } catch {
      showToast("Could not update code", "error");
      load();
    }
  };

  const remove = async (c: PromoCode) => {
    const ok = Platform.OS !== "web" || (typeof window !== "undefined" && window.confirm(`Delete ${c.code}? Members can no longer use it.`));
    if (!ok) return;
    try {
      await del(`/admin/promo-codes/${c.id}`);
      showToast(`${c.code} deleted`);
      load();
    } catch {
      showToast("Could not delete code", "error");
    }
  };

  const openUsage = async (c: PromoCode) => {
    setUsage({ code: c, rows: null });
    try {
      const rows = await get(`/admin/promo-codes/${c.id}/redemptions`);
      setUsage({ code: c, rows });
    } catch {
      setUsage({ code: c, rows: [] });
    }
  };

  const toggleTier = (t: Tier) => {
    if (!draft) return;
    const has = draft.applies_to.includes(t);
    setDraft({ ...draft, applies_to: has ? draft.applies_to.filter((x) => x !== t) : [...draft.applies_to, t] });
  };

  const total = codes?.length ?? 0;
  const activeCount = codes?.filter((c) => statusOf(c).tone === "on").length ?? 0;
  const totalUses = codes?.reduce((a, c) => a + c.uses, 0) ?? 0;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container} testID="admin-discount-codes">
        <View style={styles.header}>
          <View style={{ flex: 1, minWidth: 260 }}>
            <Text style={styles.title}>Discount codes</Text>
            <Text style={styles.subtitle}>
              Create subscription codes any time. Percentage codes discount the first payment; 100% free codes give free
              access for the length you choose. Each member can use a code once.
            </Text>
          </View>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => {
              setFormError(null);
              setDraft({ ...emptyDraft });
            }}
            testID="promo-new-btn"
          >
            <Feather name="plus" size={16} color={colors.onPrimary} />
            <Text style={styles.primaryBtnText}>New code</Text>
          </Pressable>
        </View>

        <View style={styles.stats}>
          {[
            { label: "Codes", value: total, icon: "tag" as const },
            { label: "Active now", value: activeCount, icon: "check-circle" as const },
            { label: "Times used", value: totalUses, icon: "users" as const },
          ].map((s, i) => (
            <Animated.View key={s.label} entering={FadeInDown.delay(i * 70)} style={styles.statCard}>
              <Feather name={s.icon} size={18} color={colors.primary} />
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </Animated.View>
          ))}
        </View>

        {codes === null ? (
          <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 40 }} />
        ) : codes.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Feather name="tag" size={24} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No discount codes yet</Text>
            <Text style={styles.emptyText}>Create your first code, e.g. WELCOME10 or HALLOWEEN20.</Text>
          </View>
        ) : (
          codes.map((c, i) => {
            const st = statusOf(c);
            return (
              <Animated.View key={c.id} entering={FadeInDown.delay(100 + i * 50)} style={styles.row} testID={`promo-row-${c.code}`}>
                <View style={styles.codeCol}>
                  <Text style={styles.code} selectable>
                    {c.code}
                  </Text>
                  <View style={styles.badges}>
                    <View style={[styles.typeBadge, c.type === "free" && styles.typeBadgeFree]}>
                      <Text style={[styles.typeBadgeText, c.type === "free" && { color: colors.onPrimary }]}>
                        {c.type === "free" ? `100% free · ${lengthLabel(c.free_days)}` : `${c.percent}% off first payment`}
                      </Text>
                    </View>
                    <View style={[styles.status, styles[`status_${st.tone}`]]}>
                      <Text style={[styles.statusText, styles[`statusText_${st.tone}`]]}>{st.label}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.metaCol}>
                  <Meta icon="layers" text={c.type === "free" ? "Full access" : c.applies_to.map((t) => (t === "monthly" ? "Monthly" : "Yearly")).join(" + ")} />
                  <Meta icon="calendar" text={c.expires_at ? `Expires ${fmtDate(c.expires_at)}` : "No expiry"} />
                </View>

                <Pressable style={styles.usesCol} onPress={() => openUsage(c)} testID={`promo-uses-${c.code}`}>
                  <Text style={styles.usesValue}>
                    {c.uses}
                    <Text style={styles.usesMax}> / {c.max_uses ?? "∞"}</Text>
                  </Text>
                  <Text style={styles.usesLabel}>used · see who</Text>
                </Pressable>

                <View style={styles.actionsCol}>
                  <Switch
                    value={c.active}
                    onValueChange={() => toggle(c)}
                    trackColor={{ true: colors.primary, false: colors.borderStrong }}
                    thumbColor={colors.card}
                    {...({ activeThumbColor: colors.card } as object)}
                    testID={`promo-toggle-${c.code}`}
                  />
                  <Pressable onPress={() => remove(c)} style={styles.iconBtn} testID={`promo-delete-${c.code}`}>
                    <Feather name="trash-2" size={16} color={colors.error} />
                  </Pressable>
                </View>
              </Animated.View>
            );
          })
        )}
      </ScrollView>

      {/* Create */}
      <Modal visible={draft !== null} transparent animationType="fade" onRequestClose={() => setDraft(null)}>
        <View style={styles.scrim}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New discount code</Text>
              <Pressable onPress={() => setDraft(null)} hitSlop={8}>
                <Feather name="x" size={22} color={colors.sub} />
              </Pressable>
            </View>
            {draft && (
              <ScrollView contentContainerStyle={{ padding: 20 }}>
                <Text style={styles.fieldLabel}>Code</Text>
                <TextInput
                  style={[styles.input, styles.codeInput]}
                  value={draft.code}
                  onChangeText={(v) => setDraft({ ...draft, code: v.toUpperCase().replace(/[^A-Z0-9_-]/g, "") })}
                  placeholder="HALLOWEEN20"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="characters"
                  maxLength={32}
                  testID="promo-form-code"
                />

                <Text style={styles.fieldLabel}>Discount type</Text>
                <View style={styles.segment}>
                  {[
                    { key: "percent" as const, label: "Percentage", icon: "percent" as const },
                    { key: "free" as const, label: "100% free access", icon: "gift" as const },
                  ].map((o) => (
                    <Pressable
                      key={o.key}
                      style={[styles.segBtn, draft.type === o.key && styles.segBtnOn]}
                      onPress={() => setDraft({ ...draft, type: o.key, max_uses: o.key === "free" && !draft.max_uses ? "1" : draft.max_uses })}
                      testID={`promo-form-type-${o.key}`}
                    >
                      <Feather name={o.icon} size={15} color={draft.type === o.key ? colors.onPrimary : colors.text} />
                      <Text style={[styles.segText, draft.type === o.key && { color: colors.onPrimary }]}>{o.label}</Text>
                    </Pressable>
                  ))}
                </View>

                {draft.type === "percent" ? (
                  <>
                    <Text style={styles.fieldLabel}>Discount amount (% off the first payment)</Text>
                    <View style={styles.percentRow}>
                      <TextInput
                        style={[styles.input, { width: 110 }]}
                        value={draft.percent}
                        onChangeText={(v) => setDraft({ ...draft, percent: v.replace(/[^0-9]/g, "").slice(0, 3) })}
                        keyboardType="number-pad"
                        testID="promo-form-percent"
                      />
                      <Text style={styles.percentSign}>%</Text>
                      {[10, 20, 30, 50].map((p) => (
                        <Pressable key={p} style={[styles.chip, draft.percent === String(p) && styles.chipOn]} onPress={() => setDraft({ ...draft, percent: String(p) })}>
                          <Text style={[styles.chipText, draft.percent === String(p) && { color: colors.onPrimary }]}>{p}%</Text>
                        </Pressable>
                      ))}
                    </View>

                    <Text style={styles.fieldLabel}>Applies to</Text>
                    <View style={styles.chipRow}>
                      {(["monthly", "yearly"] as Tier[]).map((t) => {
                        const on = draft.applies_to.includes(t);
                        return (
                          <Pressable key={t} style={[styles.chip, on && styles.chipOn]} onPress={() => toggleTier(t)} testID={`promo-form-tier-${t}`}>
                            {on && <Feather name="check" size={13} color={colors.onPrimary} />}
                            <Text style={[styles.chipText, on && { color: colors.onPrimary }]}>{t === "monthly" ? "Monthly plan" : "Yearly plan"}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </>
                ) : (
                  <>
                    <Text style={styles.fieldLabel}>Free access length</Text>
                    <View style={styles.chipRow}>
                      {FREE_LENGTHS.map((l) => (
                        <Pressable
                          key={l.label}
                          style={[styles.chip, draft.free_days === l.days && styles.chipOn]}
                          onPress={() => setDraft({ ...draft, free_days: l.days })}
                          testID={`promo-form-length-${l.days ?? "forever"}`}
                        >
                          <Text style={[styles.chipText, draft.free_days === l.days && { color: colors.onPrimary }]}>{l.label}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </>
                )}

                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.fieldLabel}>Expiry date (optional)</Text>
                    <TextInput
                      style={styles.input}
                      value={draft.expires_at}
                      onChangeText={(v) => setDraft({ ...draft, expires_at: v.replace(/[^0-9-]/g, "").slice(0, 10) })}
                      placeholder="2026-10-31"
                      placeholderTextColor={colors.muted}
                      testID="promo-form-expiry"
                    />
                    <Text style={styles.hint}>Works until the end of that day. Leave empty for no expiry.</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.fieldLabel}>Usage limit (optional)</Text>
                    <TextInput
                      style={styles.input}
                      value={draft.max_uses}
                      onChangeText={(v) => setDraft({ ...draft, max_uses: v.replace(/[^0-9]/g, "").slice(0, 6) })}
                      placeholder="Unlimited"
                      placeholderTextColor={colors.muted}
                      keyboardType="number-pad"
                      testID="promo-form-max-uses"
                    />
                    <Text style={styles.hint}>Total members who can use it. Each member can use it only once.</Text>
                  </View>
                </View>

                {formError && (
                  <Text style={styles.formError} testID="promo-form-error">
                    {formError}
                  </Text>
                )}

                <Pressable style={[styles.primaryBtn, styles.saveBtn]} onPress={create} disabled={saving} testID="promo-form-save">
                  {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryBtnText}>Create code</Text>}
                </Pressable>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Who used it */}
      <Modal visible={usage !== null} transparent animationType="fade" onRequestClose={() => setUsage(null)}>
        <View style={styles.scrim}>
          <View style={[styles.modal, { maxWidth: 520 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{usage?.code.code} · used {usage?.code.uses}×</Text>
              <Pressable onPress={() => setUsage(null)} hitSlop={8}>
                <Feather name="x" size={22} color={colors.sub} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 20 }}>
              {usage?.rows === null ? (
                <ActivityIndicator color={colors.accent} />
              ) : usage?.rows.length === 0 ? (
                <Text style={styles.emptyText}>Nobody has used this code yet.</Text>
              ) : (
                usage?.rows.map((r, i) => (
                  <View key={i} style={styles.useRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.useName}>{r.name}</Text>
                      <Text style={styles.useSub}>{r.email}</Text>
                    </View>
                    <Text style={styles.useSub}>
                      {r.tier === "free" ? "Free access" : r.tier} · {fmtDate(r.created_at)}
                    </Text>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Meta({ icon, text }: { icon: React.ComponentProps<typeof Feather>["name"]; text: string }) {
  return (
    <View style={styles.meta}>
      <Feather name={icon} size={13} color={colors.sub} />
      <Text style={styles.metaText}>{text}</Text>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { padding: 32, paddingBottom: 60 },
  header: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 20 },
  title: { fontFamily: font.family, fontSize: 28, fontWeight: "800", color: colors.text },
  subtitle: { fontFamily: font.family, fontSize: 14, color: colors.sub, marginTop: 4, maxWidth: 680 },
  primaryBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 18, minHeight: 46 },
  primaryBtnText: { fontFamily: font.family, color: colors.onPrimary, fontSize: 15, fontWeight: "700" },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 16, marginBottom: 20 },
  statCard: { flex: 1, minWidth: 160, backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 18, gap: 4 },
  statValue: { fontFamily: font.family, fontSize: 26, fontWeight: "800", color: colors.heading, marginTop: 6 },
  statLabel: { fontFamily: font.family, fontSize: 13, color: colors.sub },
  row: {
    flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 18, backgroundColor: colors.card, borderRadius: 18,
    borderWidth: 1, borderColor: colors.border, padding: 18, marginBottom: 12,
  },
  codeCol: { flex: 2, minWidth: 220 },
  code: { fontFamily: font.family, fontSize: 18, fontWeight: "800", color: colors.heading, letterSpacing: 1 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  typeBadge: { backgroundColor: colors.chip, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  typeBadgeFree: { backgroundColor: colors.primary },
  typeBadgeText: { fontFamily: font.family, fontSize: 12, fontWeight: "700", color: colors.taupe },
  status: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1 },
  status_on: { borderColor: colors.success, backgroundColor: colors.card },
  status_off: { borderColor: colors.borderStrong, backgroundColor: colors.surface },
  status_warn: { borderColor: colors.error, backgroundColor: colors.card },
  statusText: { fontFamily: font.family, fontSize: 12, fontWeight: "700" },
  statusText_on: { color: colors.success },
  statusText_off: { color: colors.muted },
  statusText_warn: { color: colors.error },
  metaCol: { flex: 1.4, minWidth: 180, gap: 6 },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText: { fontFamily: font.family, fontSize: 13, color: colors.text },
  usesCol: { minWidth: 100, alignItems: "flex-start", minHeight: 44, justifyContent: "center" },
  usesValue: { fontFamily: font.family, fontSize: 22, fontWeight: "800", color: colors.heading },
  usesMax: { fontSize: 14, fontWeight: "600", color: colors.sub },
  usesLabel: { fontFamily: font.family, fontSize: 12, color: colors.accent, fontWeight: "600" },
  actionsCol: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
  empty: { alignItems: "center", paddingVertical: 60, gap: 8 },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.chip, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  emptyTitle: { fontFamily: font.family, fontSize: 17, fontWeight: "700", color: colors.heading },
  emptyText: { fontFamily: font.family, fontSize: 14, color: colors.sub },
  scrim: { flex: 1, backgroundColor: "rgba(28,27,26,0.6)", alignItems: "center", justifyContent: "center", padding: 20 },
  modal: { backgroundColor: colors.card, borderRadius: radius.lg, width: "100%", maxWidth: 640, maxHeight: "90%", overflow: "hidden" },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontFamily: font.family, fontSize: 18, fontWeight: "800", color: colors.heading },
  fieldLabel: { fontFamily: font.family, fontSize: 12, fontWeight: "700", color: colors.sub, marginBottom: 8, marginTop: 16, textTransform: "uppercase", letterSpacing: 0.5 },
  input: { fontFamily: font.family, fontSize: 15, color: colors.text, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 46 },
  codeInput: { fontSize: 18, fontWeight: "800", letterSpacing: 1.5 },
  segment: { flexDirection: "row", gap: 10 },
  segBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderStrong, minHeight: 46, backgroundColor: colors.surface },
  segBtnOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  segText: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.text },
  percentRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  percentSign: { fontFamily: font.family, fontSize: 18, fontWeight: "700", color: colors.text, marginRight: 8 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, minHeight: 40, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontFamily: font.family, fontSize: 13.5, fontWeight: "600", color: colors.text },
  twoCol: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  hint: { fontFamily: font.family, fontSize: 12, color: colors.muted, marginTop: 6 },
  formError: { fontFamily: font.family, fontSize: 13.5, color: colors.error, marginTop: 16 },
  saveBtn: { marginTop: 22 },
  useRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  useName: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.heading },
  useSub: { fontFamily: font.family, fontSize: 12.5, color: colors.sub },
}));
