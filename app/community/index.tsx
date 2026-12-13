import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { del, get, post } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/context/ToastContext";
import { useI18n } from "@/src/i18n";
import CommunityAvatar from "@/src/components/community/CommunityAvatar";
import PostCard, { CommunityPost } from "@/src/components/community/PostCard";
import { colors, radius, font, themedStyles } from "@/src/theme";
import Oak7Text from "@/src/components/Oak7Text";

export default function CommunityFeed() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { t } = useI18n();
  const { showToast } = useToast();
  const [posts, setPosts] = useState<CommunityPost[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const isAdmin = user?.role === "admin";

  const load = useCallback(async () => {
    try {
      const data = await get("/community/feed");
      setPosts(data.posts);
    } catch {
      setPosts([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const toggleLike = async (p: CommunityPost) => {
    setPosts((cur) =>
      (cur || []).map((x) =>
        x.id === p.id ? { ...x, liked: !x.liked, like_count: x.like_count + (x.liked ? -1 : 1) } : x
      )
    );
    try {
      await post(`/community/posts/${p.id}/like`, {});
    } catch {
      load();
    }
  };

  const removePost = async (p: CommunityPost) => {
    try {
      await del(`/community/posts/${p.id}`);
      setPosts((cur) => (cur || []).filter((x) => x.id !== p.id));
      showToast(t("postDeleted"));
    } catch (e) {
      showToast(e instanceof Error ? e.message : t("errorGeneric"), "error");
    }
  };

  const togglePin = async (p: CommunityPost) => {
    try {
      await post(`/community/posts/${p.id}/pin`, {});
      await load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : t("errorGeneric"), "error");
    }
  };

  return (
    <View style={styles.container} testID="community-screen">
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back} testID="community-back">
          <Feather name="chevron-left" size={24} color={colors.text} />
        </Pressable>
        <Oak7Text style={styles.title}>{`OAK7 ${t("community")}`}</Oak7Text>
        <View style={styles.back} />
      </View>

      {posts === null ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40, gap: 14 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} />}
          ListHeaderComponent={
            <Pressable style={styles.composer} onPress={() => router.push("/community/create")} testID="community-composer">
              <CommunityAvatar author={{ name: user?.name, role: user?.role }} size={36} />
              <Text style={styles.composerText}>{t("shareWithCommunity")}</Text>
              <View style={styles.composerBtn}>
                <Feather name="arrow-right" size={16} color={colors.onPrimary} />
              </View>
            </Pressable>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="users" size={28} color={colors.muted} />
              <Text style={styles.emptyText}>{t("communityEmpty")}</Text>
            </View>
          }
          renderItem={({ item }) => (
            <PostCard
              post={item}
              onOpen={() => router.push(`/community/${item.id}`)}
              onToggleLike={() => toggleLike(item)}
              onDelete={() => removePost(item)}
              onTogglePin={isAdmin ? () => togglePin(item) : undefined}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 12 },
  back: { width: 40 },
  title: { fontFamily: font.serif, fontSize: 20, color: colors.heading },
  composer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 2,
  },
  composerText: { flex: 1, fontFamily: font.family, fontSize: 13.5, color: colors.muted },
  composerBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: { alignItems: "center", gap: 10, paddingVertical: 50 },
  emptyText: { fontFamily: font.family, fontSize: 13, color: colors.sub, textAlign: "center", paddingHorizontal: 30, lineHeight: 19 },
}));
