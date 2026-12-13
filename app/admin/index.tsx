import React, { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, FadeInDown, FadeInRight } from "react-native-reanimated";
import { get } from "@/src/api";
import { colors, radius, font, themedStyles } from "@/src/theme";
import Oak7Text from "@/src/components/Oak7Text";
import CountUp from "@/src/components/admin/dashboard/CountUp";
import AreaChart from "@/src/components/admin/dashboard/AreaChart";
import HoverCard from "@/src/components/admin/dashboard/HoverCard";
import { FloatingBlob, GrowBar, LiveDot } from "@/src/components/admin/dashboard/Motion";

type Point = { date: string; value: number };
type Stats = {
  users: number;
  programs: number;
  products: number;
  meals: number;
  orders_total: number;
  orders_paid: number;
  active_subscriptions: number;
  revenue_usd: number;
  trial_users: number;
  subscriptions_by_tier: { monthly: number; yearly: number };
  signups_14d: Point[];
  revenue_14d: Point[];
  recent_orders: { id: string; total: number; status: string; created_at: string; items: number; customer: string }[];
  upcoming_sessions: { id: string; user_name: string; starts_at: string; duration_min: number }[];
};

const money = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const sum = (p: Point[]) => p.reduce((a, b) => a + b.value, 0);

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function shortDate(iso: string, withTime = false) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) });
  } catch {
    return iso;
  }
}

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        setLoading(true);
        try {
          const s = await get("/admin/stats");
          if (alive) setStats(s);
        } catch {}
        if (alive) setLoading(false);
      })();
      return () => {
        alive = false;
      };
    }, [])
  );

  if (loading || !stats) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  const kpis = [
    { label: "Members", value: stats.users, icon: "users" as const, tone: colors.primary, hint: `+${sum(stats.signups_14d)} in 14 days`, path: "/admin/users" },
    { label: "Active subscriptions", value: stats.active_subscriptions, icon: "credit-card" as const, tone: colors.taupe, hint: `${stats.trial_users} on free trial`, path: "/admin/users" },
    { label: "Paid orders", value: stats.orders_paid, icon: "check-circle" as const, tone: colors.success, hint: `${stats.orders_total} orders in total`, path: "/admin/orders" },
    { label: "Free trials", value: stats.trial_users, icon: "gift" as const, tone: colors.primary, hint: "members trying the app", path: "/admin/users" },
  ];
  const library = [
    { label: "Programs", value: stats.programs, icon: "video" as const, path: "/admin/programs" },
    { label: "Products", value: stats.products, icon: "shopping-bag" as const, path: "/admin/products" },
    { label: "Recipes", value: stats.meals, icon: "coffee" as const, path: "/admin/meals" },
  ];
  const tiers = stats.subscriptions_by_tier;
  const tierTotal = Math.max(1, tiers.monthly + tiers.yearly);
  const revenue14 = sum(stats.revenue_14d);

  return (
    <ScrollView contentContainerStyle={styles.container} testID="admin-dashboard">
      {/* Hero */}
      <Animated.View entering={FadeIn.duration(600)}>
        <LinearGradient colors={[colors.primary, colors.taupe]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <FloatingBlob size={220} color="rgba(255,255,255,0.12)" style={{ top: -70, right: 120 }} />
          <FloatingBlob size={140} color="rgba(255,255,255,0.10)" style={{ bottom: -50, right: -20 }} delay={900} />
          <FloatingBlob size={80} color="rgba(255,255,255,0.14)" style={{ top: 30, left: "45%" }} delay={1800} />

          <View style={styles.heroLeft}>
            <View style={styles.livePill}>
              <LiveDot color="#FFFFFF" />
              <Text style={styles.liveText}>Live overview</Text>
            </View>
            <Animated.Text entering={FadeInDown.delay(150).springify()} style={styles.heroTitle}>
              {greeting()} 👋
            </Animated.Text>
            <Animated.View entering={FadeInDown.delay(250).springify()}>
              <Oak7Text style={styles.heroSub}>Here’s how OAK7 Pilates Studio is doing today.</Oak7Text>
            </Animated.View>
          </View>

          <Animated.View entering={FadeInRight.delay(300).springify()} style={styles.heroRight}>
            <Text style={styles.heroLabel}>Total revenue</Text>
            <CountUp value={stats.revenue_usd} format={money} style={styles.heroValue} duration={1600} testID="dash-revenue" />
            <View style={styles.heroChip}>
              <Feather name="trending-up" size={13} color={colors.primary} />
              <Text style={styles.heroChipText}>{money(revenue14)} last 14 days</Text>
            </View>
          </Animated.View>
        </LinearGradient>
      </Animated.View>

      {/* KPI cards */}
      <View style={styles.grid}>
        {kpis.map((k, i) => (
          <HoverCard key={k.label} index={i + 1} style={styles.kpiWrap} onPress={() => router.push(k.path as never)} testID={`dash-kpi-${i}`}>
            <View style={styles.card}>
              <View style={styles.kpiTop}>
                <View style={[styles.iconWrap, { backgroundColor: k.tone + "1F" }]}>
                  <Feather name={k.icon} size={20} color={k.tone} />
                </View>
                <Feather name="arrow-up-right" size={16} color={colors.muted} />
              </View>
              <CountUp value={k.value} style={styles.kpiValue} delay={200 + i * 80} />
              <Text style={styles.kpiLabel}>{k.label}</Text>
              <Text style={styles.kpiHint}>{k.hint}</Text>
            </View>
          </HoverCard>
        ))}
      </View>

      {/* Charts */}
      <View style={styles.grid}>
        <HoverCard index={5} style={styles.chartWrap}>
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <View>
                <Text style={styles.cardTitle}>Revenue</Text>
                <Text style={styles.cardSub}>Last 14 days</Text>
              </View>
              <CountUp value={revenue14} format={money} style={styles.cardBig} />
            </View>
            <AreaChart data={stats.revenue_14d} color={colors.primary} testID="dash-revenue-chart" />
            {revenue14 === 0 && <Text style={styles.chartEmpty}>No payments in the last 14 days yet</Text>}
            <View style={styles.axis}>
              <Text style={styles.axisText}>{shortDate(stats.revenue_14d[0]?.date)}</Text>
              <Text style={styles.axisText}>Today</Text>
            </View>
          </View>
        </HoverCard>
        <HoverCard index={6} style={styles.chartWrap}>
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <View>
                <Text style={styles.cardTitle}>New members</Text>
                <Text style={styles.cardSub}>Last 14 days</Text>
              </View>
              <CountUp value={sum(stats.signups_14d)} style={styles.cardBig} />
            </View>
            <AreaChart data={stats.signups_14d} color={colors.success} delay={450} testID="dash-signups-chart" />
            {sum(stats.signups_14d) === 0 && <Text style={styles.chartEmpty}>No new sign-ups in the last 14 days yet</Text>}
            <View style={styles.axis}>
              <Text style={styles.axisText}>{shortDate(stats.signups_14d[0]?.date)}</Text>
              <Text style={styles.axisText}>Today</Text>
            </View>
          </View>
        </HoverCard>
      </View>

      {/* Details */}
      <View style={styles.grid}>
        <HoverCard index={7} style={styles.detailWrap}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Subscription mix</Text>
            <Text style={styles.cardSub}>{tiers.monthly + tiers.yearly} active plans</Text>
            {[
              { label: "Monthly", value: tiers.monthly, color: colors.primary },
              { label: "Yearly", value: tiers.yearly, color: colors.taupe },
            ].map((t, i) => (
              <View key={t.label} style={{ marginTop: 18 }}>
                <View style={styles.barHead}>
                  <Text style={styles.barLabel}>{t.label}</Text>
                  <Text style={styles.barValue}>
                    {t.value} · {Math.round((t.value / tierTotal) * 100)}%
                  </Text>
                </View>
                <GrowBar pct={t.value / tierTotal} color={t.color} track={colors.beige} delay={500 + i * 150} />
              </View>
            ))}
            <Text style={[styles.cardTitle, { marginTop: 26 }]}>Content library</Text>
            <View style={styles.libRow}>
              {library.map((l) => (
                <Pressable key={l.label} style={({ hovered }: { hovered?: boolean }) => [styles.libItem, hovered && styles.libItemHover]} onPress={() => router.push(l.path as never)}>
                  <Feather name={l.icon} size={18} color={colors.primary} />
                  <CountUp value={l.value} style={styles.libValue} delay={600} />
                  <Text style={styles.libLabel}>{l.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </HoverCard>

        <HoverCard index={8} style={styles.detailWrap}>
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>Upcoming 1-to-1 classes</Text>
              <Pressable onPress={() => router.push("/admin/private-classes" as never)} hitSlop={8}>
                <Text style={styles.link}>See all</Text>
              </Pressable>
            </View>
            {stats.upcoming_sessions.length === 0 ? (
              <Empty icon="calendar" text="No upcoming classes booked yet" />
            ) : (
              stats.upcoming_sessions.map((s, i) => (
                <Animated.View key={s.id} entering={FadeInRight.delay(500 + i * 90)} style={styles.listRow}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{(s.user_name || "?").slice(0, 1).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{s.user_name || "Member"}</Text>
                    <Text style={styles.rowSub}>
                      {shortDate(s.starts_at, true)} · {s.duration_min} min
                    </Text>
                  </View>
                  <Feather name="video" size={16} color={colors.primary} />
                </Animated.View>
              ))
            )}
          </View>
        </HoverCard>

        <HoverCard index={9} style={styles.detailWrap}>
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>Recent orders</Text>
              <Pressable onPress={() => router.push("/admin/orders" as never)} hitSlop={8}>
                <Text style={styles.link}>See all</Text>
              </Pressable>
            </View>
            {stats.recent_orders.length === 0 ? (
              <Empty icon="package" text="No shop orders yet" />
            ) : (
              stats.recent_orders.map((o, i) => (
                <Animated.View key={o.id} entering={FadeInRight.delay(500 + i * 90)} style={styles.listRow}>
                  <View style={[styles.iconWrap, { backgroundColor: colors.chip, marginBottom: 0 }]}>
                    <Feather name="shopping-bag" size={16} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{o.customer || `Order ${o.id.slice(0, 6)}`}</Text>
                    <Text style={styles.rowSub}>
                      {shortDate(o.created_at)} · {o.items} item{o.items === 1 ? "" : "s"}
                    </Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={styles.rowTitle}>{money(o.total)}</Text>
                    <Text style={[styles.status, o.status?.startsWith("paid") && { color: colors.success }]}>
                      {o.status?.startsWith("paid") ? "paid" : o.status}
                    </Text>
                  </View>
                </Animated.View>
              ))
            )}
          </View>
        </HoverCard>
      </View>
    </ScrollView>
  );
}

function Empty({ icon, text }: { icon: React.ComponentProps<typeof Feather>["name"]; text: string }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Feather name={icon} size={22} color={colors.primary} />
      </View>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { padding: 32, paddingBottom: 60, gap: 20 },
  loader: { flex: 1, paddingVertical: 80, alignItems: "center" },
  hero: {
    borderRadius: 28, padding: 32, overflow: "hidden", flexDirection: "row", flexWrap: "wrap",
    alignItems: "center", justifyContent: "space-between", gap: 24, minHeight: 190,
  },
  heroLeft: { flex: 1, minWidth: 280 },
  livePill: {
    flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.18)", borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6, marginBottom: 14,
  },
  liveText: { fontFamily: font.family, color: "#FFFFFF", fontSize: 12, fontWeight: "700", letterSpacing: 0.4 },
  heroTitle: { fontFamily: font.serif, color: "#FFFFFF", fontSize: 34 },
  heroSub: { fontFamily: font.family, color: "rgba(255,255,255,0.88)", fontSize: 15, marginTop: 6 },
  heroRight: {
    backgroundColor: "rgba(255,255,255,0.16)", borderRadius: 22, padding: 22, minWidth: 260,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.25)",
  },
  heroLabel: { fontFamily: font.family, color: "rgba(255,255,255,0.85)", fontSize: 13, fontWeight: "600" },
  heroValue: { fontFamily: font.family, color: "#FFFFFF", fontSize: 40, fontWeight: "800", marginTop: 4 },
  heroChip: {
    flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: "#FFFFFF",
    borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5, marginTop: 10,
  },
  heroChipText: { fontFamily: font.family, color: colors.taupe, fontSize: 12, fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 20 },
  kpiWrap: { flex: 1, flexBasis: 220, minWidth: 220 },
  chartWrap: { flex: 1, flexBasis: 420, minWidth: 320 },
  detailWrap: { flex: 1, flexBasis: 320, minWidth: 300 },
  card: {
    flex: 1, backgroundColor: colors.card, borderRadius: 20, borderWidth: 1, borderColor: colors.border, padding: 22,
    boxShadow: "0px 8px 24px rgba(205, 123, 124, 0.10)",
  },
  kpiTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  iconWrap: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  kpiValue: { fontFamily: font.family, fontSize: 32, fontWeight: "800", color: colors.heading },
  kpiLabel: { fontFamily: font.family, fontSize: 14, color: colors.text, fontWeight: "600", marginTop: 2 },
  kpiHint: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 6 },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 },
  cardTitle: { fontFamily: font.family, fontSize: 16, fontWeight: "700", color: colors.heading },
  cardSub: { fontFamily: font.family, fontSize: 12.5, color: colors.sub, marginTop: 2 },
  cardBig: { fontFamily: font.family, fontSize: 22, fontWeight: "800", color: colors.heading },
  chartEmpty: { position: "absolute", top: 120, left: 0, right: 0, textAlign: "center", fontFamily: font.family, fontSize: 13, color: colors.muted },
  axis: { flexDirection: "row", justifyContent: "space-between", marginTop: 8 },
  axisText: { fontFamily: font.family, fontSize: 11.5, color: colors.muted },
  barHead: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  barLabel: { fontFamily: font.family, fontSize: 13.5, color: colors.text, fontWeight: "600" },
  barValue: { fontFamily: font.family, fontSize: 13, color: colors.sub },
  libRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  libItem: { flex: 1, backgroundColor: colors.surface, borderRadius: 16, padding: 14, alignItems: "flex-start", gap: 4, borderWidth: 1, borderColor: colors.border },
  libItemHover: { borderColor: colors.borderStrong, backgroundColor: colors.chip },
  libValue: { fontFamily: font.family, fontSize: 22, fontWeight: "800", color: colors.heading, marginTop: 6 },
  libLabel: { fontFamily: font.family, fontSize: 12.5, color: colors.sub },
  link: { fontFamily: font.family, fontSize: 13, color: colors.taupe, fontWeight: "700" },
  listRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.rose, alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: font.family, fontWeight: "800", color: colors.taupe },
  rowTitle: { fontFamily: font.family, fontSize: 14, fontWeight: "600", color: colors.heading },
  rowSub: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 2 },
  status: { fontFamily: font.family, fontSize: 11.5, color: colors.sub, textTransform: "capitalize", marginTop: 2 },
  empty: { alignItems: "center", paddingVertical: 28, gap: 10 },
  emptyIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.chip, alignItems: "center", justifyContent: "center" },
  emptyText: { fontFamily: font.family, fontSize: 13, color: colors.sub },
}));
