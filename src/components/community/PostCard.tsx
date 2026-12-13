import React from "react";
import { Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import CommunityAvatar, { AuthorLine, Author } from "@/src/components/community/CommunityAvatar";
import { timeAgo } from "@/src/utils/time";
import { colors, radius, font, themedStyles } from "@/src/theme";
import Oak7Text from "@/src/components/Oak7Text";

export type CommunityComment = {
  id: string;
  author: Author;
  text: string;
  like_count: number;
  liked: boolean;
  can_delete: boolean;
  created_at: string;
  replies?: CommunityComment[];
  parent_id?: string | null;
};

export type CommunityPost = {
  id: string;
  author: Author;
  text: string;
  images: string[];
  pinned: boolean;
  like_count: number;
  comment_count: number;
  liked: boolean;
  saved?: boolean;
  can_delete: boolean;
  created_at: string;
  preview_comments?: CommunityComment[];
};

type Props = {
  post: CommunityPost;
  onOpen: () => void;
  onToggleLike: () => void;
  onDelete?: () => void;
  onTogglePin?: () => void;
  compact?: boolean;
};

export default function PostCard({ post, onOpen, onToggleLike, onDelete, onTogglePin, compact }: Props) {
  return (
    <View style={styles.card} testID={`post-card-${post.id}`}>
      {post.pinned ? (
        <View style={styles.pinRow}>
          <Feather name="bookmark" size={11} color={colors.accent} />
          <Oak7Text style={styles.pinText}>PINNED BY OAK7</Oak7Text>
        </View>
      ) : null}

      <View style={styles.topRow}>
        <CommunityAvatar author={post.author} />
        <View style={{ flex: 1 }}>
          <AuthorLine author={post.author} time={timeAgo(post.created_at)} />
        </View>
        {onTogglePin ? (
          <Pressable onPress={onTogglePin} hitSlop={8} testID={`post-pin-${post.id}`}>
            <Feather name="bookmark" size={16} color={post.pinned ? colors.accent : colors.muted} />
          </Pressable>
        ) : null}
        {post.can_delete && onDelete ? (
          <Pressable onPress={onDelete} hitSlop={8} testID={`post-delete-${post.id}`}>
            <Feather name="trash-2" size={15} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      {post.text ? (
        <Pressable onPress={onOpen}>
          <Text style={styles.body} numberOfLines={compact ? 3 : undefined}>
            {post.text}
          </Text>
        </Pressable>
      ) : null}

      {post.images?.length ? (
        <Pressable onPress={onOpen} style={styles.imageWrap}>
          <Image source={{ uri: post.images[0] }} style={styles.image} contentFit="cover" />
          {post.images.length > 1 ? (
            <View style={styles.moreBadge}>
              <Text style={styles.moreText}>+{post.images.length - 1}</Text>
            </View>
          ) : null}
        </Pressable>
      ) : null}

      <View style={styles.actionRow}>
        <Pressable style={styles.action} onPress={onToggleLike} testID={`post-like-${post.id}`} hitSlop={6}>
          <Feather name="heart" size={17} color={post.liked ? colors.error : colors.muted} />
          <Text style={[styles.actionText, post.liked && { color: colors.error, fontWeight: "700" }]}>
            {post.like_count}
          </Text>
        </Pressable>
        <Pressable style={styles.action} onPress={onOpen} testID={`post-comments-${post.id}`} hitSlop={6}>
          <Feather name="message-circle" size={17} color={colors.muted} />
          <Text style={styles.actionText}>{post.comment_count}</Text>
        </Pressable>
      </View>

      {post.preview_comments?.length ? (
        <View style={styles.previewWrap}>
          {post.preview_comments.map((c) => (
            <View key={c.id} style={styles.previewRow}>
              <CommunityAvatar author={c.author} size={26} />
              <Text style={styles.previewText} numberOfLines={2}>
                <Oak7Text style={styles.previewName}>
                  {c.author?.role === "admin" ? "OAK7 Admin" : c.author?.name}{" "}
                </Oak7Text>
                {c.text}
              </Text>
            </View>
          ))}
          {post.comment_count > post.preview_comments.length ? (
            <Pressable onPress={onOpen} testID={`post-view-more-${post.id}`}>
              <Text style={styles.viewMore}>
                View {post.comment_count - post.preview_comments.length} more comment
                {post.comment_count - post.preview_comments.length > 1 ? "s" : ""}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 10,
  },
  pinRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  pinText: { fontFamily: font.family, fontSize: 9.5, fontWeight: "800", letterSpacing: 0.6, color: colors.accent },
  topRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  body: { fontFamily: font.family, fontSize: 13.5, lineHeight: 20, color: colors.text },
  imageWrap: { position: "relative" },
  image: { width: "100%", height: 210, borderRadius: radius.md, backgroundColor: colors.beige },
  moreBadge: {
    position: "absolute",
    right: 10,
    bottom: 10,
    backgroundColor: "rgba(28,27,26,0.6)",
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  moreText: { fontFamily: font.family, fontSize: 11, fontWeight: "700", color: "#FFF" },
  actionRow: { flexDirection: "row", alignItems: "center", gap: 20 },
  action: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionText: { fontFamily: font.family, fontSize: 12.5, color: colors.sub },
  previewWrap: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, gap: 8 },
  previewRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  previewText: { flex: 1, fontFamily: font.family, fontSize: 12.5, lineHeight: 18, color: colors.sub },
  previewName: { fontWeight: "700", color: colors.text },
  viewMore: { fontFamily: font.family, fontSize: 12, color: colors.accent, fontWeight: "600" },
}));
