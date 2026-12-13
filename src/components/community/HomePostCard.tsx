import React from "react";
import { Dimensions, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import CommunityAvatar from "@/src/components/community/CommunityAvatar";
import { CommunityPost } from "@/src/components/community/PostCard";
import { timeAgo } from "@/src/utils/time";
import { colors, radius, font, themedStyles } from "@/src/theme";
import Oak7Text from "@/src/components/Oak7Text";

/** Card width leaves the next card peeking, like the Home carousels. */
export const HOME_CARD_WIDTH = Math.min(Dimensions.get("window").width - 72, 330);

type Props = {
  post: CommunityPost;
  onOpen: () => void;
  onToggleLike: () => void;
  onToggleSave: () => void;
};

export default function HomePostCard({ post, onOpen, onToggleLike, onToggleSave }: Props) {
  return (
    <Pressable style={styles.card} onPress={onOpen} testID={`home-post-${post.id}`}>
      <View style={styles.top}>
        <CommunityAvatar author={post.author} size={34} />
        <View style={{ flex: 1 }}>
          <Oak7Text style={styles.name} numberOfLines={1}>
            {post.author?.role === "admin" ? "OAK7 Admin" : post.author?.name || "Member"}
          </Oak7Text>
          <Text style={styles.time}>{timeAgo(post.created_at)}</Text>
        </View>
        {post.pinned ? (
          <View style={styles.pinChip}>
            <Text style={styles.pinChipText}>PINNED</Text>
          </View>
        ) : null}
      </View>

      {post.text ? (
        <Text style={styles.body} numberOfLines={post.images?.length ? 2 : 4}>
          {post.text}
        </Text>
      ) : null}

      {post.images?.length ? (
        <Image source={{ uri: post.images[0] }} style={styles.image} contentFit="cover" />
      ) : null}

      <View style={styles.footer}>
        <Pressable style={styles.stat} onPress={onToggleLike} hitSlop={8} testID={`home-post-like-${post.id}`}>
          <Feather name="heart" size={17} color={post.liked ? colors.error : colors.muted} />
          <Text style={[styles.statText, post.liked && { color: colors.error, fontWeight: "700" }]}>
            {post.like_count}
          </Text>
        </Pressable>
        <Pressable style={styles.stat} onPress={onOpen} hitSlop={8} testID={`home-post-comments-${post.id}`}>
          <Feather name="message-circle" size={17} color={colors.muted} />
          <Text style={styles.statText}>{post.comment_count}</Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable onPress={onToggleSave} hitSlop={8} testID={`home-post-save-${post.id}`}>
          <Feather name="bookmark" size={17} color={post.saved ? colors.accent : colors.muted} />
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = themedStyles((colors) => ({
  card: {
    width: HOME_CARD_WIDTH,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 8,
  },
  top: { flexDirection: "row", alignItems: "center", gap: 9 },
  name: { fontFamily: font.family, fontSize: 13, fontWeight: "700", color: colors.text },
  time: { fontFamily: font.family, fontSize: 11, color: colors.muted, marginTop: 1 },
  pinChip: { backgroundColor: colors.chip, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
  pinChipText: { fontFamily: font.family, fontSize: 8.5, fontWeight: "800", letterSpacing: 0.5, color: colors.accent },
  body: { fontFamily: font.family, fontSize: 12.5, lineHeight: 18, color: colors.text },
  image: { width: "100%", height: 130, borderRadius: radius.md, backgroundColor: colors.beige },
  footer: { flexDirection: "row", alignItems: "center", gap: 16, marginTop: 2 },
  stat: { flexDirection: "row", alignItems: "center", gap: 6 },
  statText: { fontFamily: font.family, fontSize: 12.5, color: colors.sub },
}));
