import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { get, post } from "@/src/api";
import { useI18n } from "@/src/i18n";
import { useAccess } from "@/src/hooks/useAccess";
import PremiumLock from "@/src/components/PremiumLock";
import { colors, radius, font, themedStyles } from "@/src/theme";

type Program = { id: string; title: Record<string, string>; image: string; duration: number };
type Meal = { id: string; name: Record<string, string>; image: string; category: string };

type Tab = "programs" | "recipes";

export default function Favorites() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, pick } = useI18n();
  const [tab, setTab] = useState<Tab>("programs");
  const [progs, setProgs] = useState<Program[] | null>(null);
  const [meals, setMeals] = useState<Meal[] | null>(null);
  const { locked: premiumLocked } = useAccess();

  const load = useCallback(() => {
    get("/favorites").then(setProgs).catch(() => setProgs([]));
    get("/meal-favorites").then(setMeals).catch(() => setMeals([]));
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const removeProgFav = async (id: string) => {
    await post(`/favorites/${id}`).catch(() => {});
    load();
  };
  const removeMealFav = async (id: string) => {
    await post(`/meal-favorites/${id}`).catch(() => {});
    load();
  };

  const loading = tab === "programs" ? progs === null : meals === null;
  const showEmpty = tab === "programs" ? progs?.length === 0 : meals?.length === 0;

  return (
    <View style={styles.container} testID="favorites-screen">
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable testID="favorites-back-btn" onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Feather name="chevron-left" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>{t("favorites")}</Text>
        <View style={styles.back} />
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <Pressable
          testID="favorites-tab-programs"
          onPress={() => setTab("programs")}
          style={[styles.tabChip, tab === "programs" && styles.tabChipActive]}
        >
          <Text style={[styles.tabText, tab === "programs" && styles.tabTextActive]}>
            {t("programs")} {progs ? `(${progs.length})` : ""}
          </Text>
        </Pressable>
        <Pressable
          testID="favorites-tab-recipes"
          onPress={() => setTab("recipes")}
          style={[styles.tabChip, tab === "recipes" && styles.tabChipActive]}
        >
          <Text style={[styles.tabText, tab === "recipes" && styles.tabTextActive]}>
            {t("favoriteRecipes")} {meals ? `(${meals.length})` : ""}
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} size="large" />
        </View>
      ) : tab === "programs" ? (
        <FlatList
          data={progs || []}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 12 }}
          ListEmptyComponent={
            showEmpty ? (
              <View style={styles.emptyWrap}>
                <Feather name="heart" size={36} color={colors.muted} />
                <Text style={styles.empty}>{t("noFavorites")}</Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <Pressable
              testID={`favorite-card-${item.id}`}
              style={styles.card}
              onPress={() => (premiumLocked ? router.push("/subscription") : router.push(`/video/${item.id}`))}
            >
              <View>
                <Image source={{ uri: item.image }} style={[styles.cardImg, premiumLocked && { opacity: 0.55 }]} contentFit="cover" />
                {premiumLocked && (
                  <View style={styles.favPremium} testID={`favorite-premium-lock-${item.id}`}>
                    <PremiumLock size={24} />
                  </View>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{pick(item.title)}</Text>
                <Text style={styles.cardMeta}>
                  {premiumLocked ? t("premiumUnlock") : `${item.duration} ${t("min")}`}
                </Text>
              </View>
              <Pressable testID={`favorite-remove-${item.id}`} onPress={() => removeProgFav(item.id)} hitSlop={8}>
                <Feather name="heart" size={18} color={colors.accent} />
              </Pressable>
            </Pressable>
          )}
        />
      ) : (
        <FlatList
          data={meals || []}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 12 }}
          ListEmptyComponent={
            showEmpty ? (
              <View style={styles.emptyWrap}>
                <Feather name="heart" size={36} color={colors.muted} />
                <Text style={styles.empty}>{t("noWishlist")}</Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <Pressable
              testID={`wishlist-card-${item.id}`}
              style={styles.card}
              onPress={() => router.push(`/nutrition/${item.id}`)}
            >
              <Image source={{ uri: item.image }} style={styles.cardImg} contentFit="cover" />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{pick(item.name)}</Text>
                <Text style={styles.cardMeta}>{t(item.category)}</Text>
              </View>
              <Pressable testID={`wishlist-remove-${item.id}`} onPress={() => removeMealFav(item.id)} hitSlop={8}>
                <Feather name="heart" size={18} color={colors.accent} />
              </Pressable>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  back: { width: 40 },
  title: { fontFamily: font.serif, fontSize: 20, color: colors.heading },
  tabs: { flexDirection: "row", gap: 8, paddingHorizontal: 20, paddingBottom: 14 },
  tabChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.beige,
    alignItems: "center",
  },
  tabChipActive: { backgroundColor: colors.primary },
  tabText: { fontFamily: font.family, fontSize: 13, color: colors.text },
  tabTextActive: { color: colors.onPrimary, fontWeight: "600" },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyWrap: { alignItems: "center", marginTop: 64, gap: 12 },
  empty: { fontFamily: font.family, fontSize: 14, color: colors.sub, textAlign: "center", paddingHorizontal: 20 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  cardImg: { width: 64, height: 64, borderRadius: radius.md },
  favPremium: { position: "absolute", top: 20, left: 20 },
  cardTitle: { fontFamily: font.family, fontSize: 14, fontWeight: "600", color: colors.text },
  cardMeta: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 2, textTransform: "capitalize" },
}));
