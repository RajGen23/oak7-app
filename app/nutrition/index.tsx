import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { get, post } from "@/src/api";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, themedStyles } from "@/src/theme";

type Meal = { id: string; name: Record<string, string>; image: string; category: string; duration?: number };

const CATEGORIES: { key: string; label: string; image: string }[] = [
  { key: "breakfast", label: "breakfast", image: "https://images.unsplash.com/photo-1497888329096-51c27beff665?crop=entropy&cs=srgb&fm=jpg&q=85&w=800" },
  { key: "lunch_dinner", label: "lunchDinner", image: "https://images.unsplash.com/photo-1555243896-c709bfa0b564?crop=entropy&cs=srgb&fm=jpg&q=85&w=800" },
  { key: "snacks", label: "snacks", image: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?crop=entropy&cs=srgb&fm=jpg&q=85&w=800" },
  { key: "drinks", label: "drinks", image: "https://images.unsplash.com/photo-1544145945-f90425340c7e?crop=entropy&cs=srgb&fm=jpg&q=85&w=800" },
];

export default function Nutrition() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, pick } = useI18n();
  const [favorites, setFavorites] = useState<Meal[] | null>(null);
  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [meals, setMeals] = useState<Meal[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      get("/meal-favorites").then(setFavorites).catch(() => setFavorites([]));
      if (selectedCat) {
        get(`/meals?category=${selectedCat}`).then(setMeals).catch(() => setMeals([]));
      } else {
        setMeals(null);
      }
    }, [selectedCat])
  );

  const removeFav = async (id: string) => {
    await post(`/meal-favorites/${id}`).catch(() => {});
    setFavorites((prev) => (prev ? prev.filter((f) => f.id !== id) : prev));
  };

  return (
    <View style={styles.container} testID="nutrition-screen">
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable
          testID="nutrition-back-btn"
          onPress={() => (selectedCat ? setSelectedCat(null) : router.back())}
          hitSlop={12}
          style={styles.back}
        >
          <Feather name="chevron-left" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>{selectedCat ? t(CATEGORIES.find((c) => c.key === selectedCat)?.label || "nutrition") : t("nutrition")}</Text>
        <View style={styles.back} />
      </View>

      {selectedCat ? (
        // Filtered meals list
        !meals ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={colors.accent} />
          </View>
        ) : (
          <FlatList
            data={meals}
            keyExtractor={(m) => m.id}
            contentContainerStyle={{ padding: 20, gap: 12 }}
            renderItem={({ item }) => (
              <Pressable
                testID={`meal-card-${item.id}`}
                style={styles.mealRow}
                onPress={() => router.push(`/nutrition/${item.id}`)}
              >
                <Image source={{ uri: item.image }} style={styles.mealImg} contentFit="cover" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.mealName}>{pick(item.name)}</Text>
                  {item.duration ? <Text style={styles.mealMeta}>{item.duration} {t("min")}</Text> : null}
                </View>
                <Feather name="chevron-right" size={20} color={colors.muted} />
              </Pressable>
            )}
            ListEmptyComponent={<Text style={styles.empty}>{t("noWishlist")}</Text>}
          />
        )
      ) : (
        <FlatList
          data={[]}
          renderItem={() => null}
          keyExtractor={() => "_"}
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          ListHeaderComponent={
            <View>
              {/* Categories grid */}
              <Text style={styles.sectionTitle}>{t("categories")}</Text>
              <View style={styles.catGrid}>
                {CATEGORIES.map((c) => (
                  <Pressable
                    key={c.key}
                    testID={`nutrition-cat-${c.key}`}
                    style={styles.catCard}
                    onPress={() => setSelectedCat(c.key)}
                  >
                    <Image source={{ uri: c.image }} style={styles.catImg} contentFit="cover" />
                    <View style={styles.catOverlay}>
                      <Text style={styles.catLabel}>{t(c.label)}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>

              {/* My Favorites */}
              <View style={styles.favHeader}>
                <Text style={styles.sectionTitle}>{t("myFavorites")}</Text>
                <Pressable
                  testID="nutrition-viewall-btn"
                  onPress={() => router.push("/favorites")}
                >
                  <Text style={styles.viewAll}>{t("viewAll")}</Text>
                </Pressable>
              </View>

              {favorites === null ? (
                <ActivityIndicator color={colors.accent} style={{ marginTop: 20 }} />
              ) : favorites.length === 0 ? (
                <View style={styles.favEmpty}>
                  <Feather name="heart" size={32} color={colors.muted} />
                  <Text style={styles.favEmptyText}>{t("noWishlist")}</Text>
                </View>
              ) : (
                <View style={{ gap: 10 }}>
                  {favorites.slice(0, 5).map((m) => (
                    <Pressable
                      key={m.id}
                      testID={`fav-meal-${m.id}`}
                      style={styles.favRow}
                      onPress={() => router.push(`/nutrition/${m.id}`)}
                    >
                      <Image source={{ uri: m.image }} style={styles.favImg} contentFit="cover" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.favName}>{pick(m.name)}</Text>
                        {m.duration ? <Text style={styles.favMeta}>{m.duration} {t("min")}</Text> : null}
                      </View>
                      <Pressable
                        testID={`fav-remove-${m.id}`}
                        onPress={() => removeFav(m.id)}
                        hitSlop={8}
                      >
                        <Feather name="heart" size={20} color={colors.accent} />
                      </Pressable>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          }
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
  title: { fontFamily: font.serif, fontSize: 24, color: colors.heading },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  sectionTitle: {
    fontFamily: font.family,
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 12,
    marginTop: 4,
  },

  // Category grid (2x2)
  catGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 14, marginBottom: 24 },
  catCard: {
    width: "48%",
    aspectRatio: 1,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: colors.card,
  },
  catImg: { width: "100%", height: "100%" },
  catOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: "rgba(253,248,245,0.85)",
    alignItems: "center",
  },
  catLabel: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.text },

  // My Favorites
  favHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 12,
  },
  viewAll: { fontFamily: font.family, fontSize: 12, color: colors.sub, fontWeight: "500" },
  favEmpty: { alignItems: "center", paddingVertical: 28, gap: 10 },
  favEmptyText: { fontFamily: font.family, fontSize: 13, color: colors.sub, marginTop: 6 },
  favRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  favImg: { width: 60, height: 60, borderRadius: radius.md, marginRight: 12 },
  favName: { fontFamily: font.family, fontSize: 14, fontWeight: "600", color: colors.text, marginLeft: 8 },
  favMeta: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 2, marginLeft: 8 },

  // Filtered meals list
  mealRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  mealImg: { width: 64, height: 64, borderRadius: radius.md, marginRight: 12 },
  mealName: { fontFamily: font.family, fontSize: 15, fontWeight: "600", color: colors.text, marginLeft: 8 },
  mealMeta: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 2, marginLeft: 8 },
  empty: { fontFamily: font.family, fontSize: 14, color: colors.sub, textAlign: "center", padding: 40 },
}));
