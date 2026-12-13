import React, { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { del, get, post } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/context/ToastContext";
import { useI18n } from "@/src/i18n";
import CommunityAvatar, { AuthorLine } from "@/src/components/community/CommunityAvatar";
import { CommunityComment, CommunityPost } from "@/src/components/community/PostCard";
import { timeAgo } from "@/src/utils/time";
import { colors, radius, font, themedStyles } from "@/src/theme";

type Detail = CommunityPost & { comments: CommunityComment[] };

export default function PostDetail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { t } = useI18n();
  const { showToast } = useToast();
  const [data, setData] = useState<Detail | null>(null);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<CommunityComment | null>(null);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await get(`/community/posts/${id}`));
    } catch {
      showToast(t("errorGeneric"), "error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const togglePostLike = async () => {
    if (!data) return;
    setData({ ...data, liked: !data.liked, like_count: data.like_count + (data.liked ? -1 : 1) });
    try {
      await post(`/community/posts/${data.id}/like`, {});
    } catch {
      load();
    }
  };

  const toggleCommentLike = async (c: CommunityComment) => {
    // Optimistic: flip the heart in place so long threads don't flicker on refetch
    const flip = (list: CommunityComment[]): CommunityComment[] =>
      list.map((x) =>
        x.id === c.id
          ? { ...x, liked: !x.liked, like_count: x.like_count + (x.liked ? -1 : 1) }
          : { ...x, replies: x.replies ? flip(x.replies) : x.replies }
      );
    setData((cur) => (cur ? { ...cur, comments: flip(cur.comments) } : cur));
    try {
      await post(`/community/comments/${c.id}/like`, {});
    } catch {
      await load();
    }
  };

  const removeComment = async (c: CommunityComment) => {
    try {
      await del(`/community/comments/${c.id}`);
      await load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : t("errorGeneric"), "error");
    }
  };

  const removePost = async () => {
    if (!data) return;
    try {
      await del(`/community/posts/${data.id}`);
      showToast(t("postDeleted"));
      router.replace("/community");
    } catch (e) {
      showToast(e instanceof Error ? e.message : t("errorGeneric"), "error");
    }
  };

  const send = async () => {
    if (!draft.trim() || !data) return;
    setSending(true);
    try {
      await post(`/community/posts/${data.id}/comments`, {
        text: draft.trim(),
        parent_id: replyTo?.id ?? null,
      });
      setDraft("");
      setReplyTo(null);
      await load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : t("errorGeneric"), "error");
    } finally {
      setSending(false);
    }
  };

  if (!data) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  const commentRow = (c: CommunityComment, isReply = false) => (
    <View key={c.id} style={[styles.commentRow, isReply && styles.replyRow]} testID={`comment-${c.id}`}>
      <CommunityAvatar author={c.author} size={isReply ? 26 : 32} />
      <View style={{ flex: 1 }}>
        <AuthorLine author={c.author} time={timeAgo(c.created_at)} size={12.5} />
        <Text style={styles.commentText}>{c.text}</Text>
        <View style={styles.commentActions}>
          <Pressable onPress={() => setReplyTo(c)} hitSlop={6} testID={`comment-reply-${c.id}`}>
            <Text style={styles.replyLink}>{t("reply")}</Text>
          </Pressable>
          <Pressable style={styles.likeBtn} onPress={() => toggleCommentLike(c)} hitSlop={6} testID={`comment-like-${c.id}`}>
            <Feather name="heart" size={13} color={c.liked ? colors.error : colors.muted} />
            <Text style={[styles.likeCount, c.liked && { color: colors.error, fontWeight: "700" }]}>{c.like_count}</Text>
          </Pressable>
          {c.can_delete ? (
            <Pressable onPress={() => removeComment(c)} hitSlop={6} testID={`comment-delete-${c.id}`}>
              <Feather name="trash-2" size={13} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container} testID="post-detail-screen">
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back} testID="post-detail-back">
          <Feather name="chevron-left" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t("post")}</Text>
        {data.can_delete ? (
          <Pressable onPress={removePost} hitSlop={12} style={styles.back} testID="post-detail-delete">
            <Feather name="trash-2" size={18} color={colors.muted} />
          </Pressable>
        ) : (
          <View style={styles.back} />
        )}
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 140, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <CommunityAvatar author={data.author} />
          <View style={{ flex: 1 }}>
            <AuthorLine author={data.author} time={timeAgo(data.created_at)} />
          </View>
          {data.pinned ? <Feather name="bookmark" size={15} color={colors.accent} /> : null}
        </View>

        {data.text ? <Text style={styles.body}>{data.text}</Text> : null}

        {data.images?.map((url) => (
          <Image key={url} source={{ uri: url }} style={styles.image} contentFit="cover" />
        ))}

        <View style={styles.statsRow}>
          <Pressable style={styles.stat} onPress={togglePostLike} testID="detail-like-btn" hitSlop={6}>
            <Feather name="heart" size={18} color={data.liked ? colors.error : colors.muted} />
            <Text style={[styles.statText, data.liked && { color: colors.error, fontWeight: "700" }]}>{data.like_count}</Text>
          </Pressable>
          <View style={styles.stat}>
            <Feather name="message-circle" size={18} color={colors.muted} />
            <Text style={styles.statText}>{data.comment_count}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          {t("comments")} ({data.comment_count})
        </Text>

        {data.comments.length === 0 ? (
          <Text style={styles.noComments}>{t("beFirstComment")}</Text>
        ) : (
          data.comments.map((c) => (
            <View key={c.id} style={styles.thread}>
              {commentRow(c)}
              {c.replies?.map((r) => commentRow(r, true))}
            </View>
          ))
        )}
      </ScrollView>

      <KeyboardStickyView offset={{ closed: 0, opened: 0 }}>
        <View style={[styles.composerBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          {replyTo ? (
            <View style={styles.replyingRow}>
              <Text style={styles.replyingText} numberOfLines={1}>
                {t("replyingTo")} {replyTo.author?.role === "admin" ? "OAK7 Admin" : replyTo.author?.name}
              </Text>
              <Pressable onPress={() => setReplyTo(null)} hitSlop={8} testID="cancel-reply">
                <Feather name="x" size={14} color={colors.muted} />
              </Pressable>
            </View>
          ) : null}
          <View style={styles.composerRow}>
            <CommunityAvatar author={{ name: user?.name, role: user?.role }} size={32} />
            <TextInput
              style={styles.commentInput}
              value={draft}
              onChangeText={setDraft}
              placeholder={t("writeComment")}
              placeholderTextColor={colors.muted}
              multiline
              testID="comment-input"
            />
            <Pressable
              style={[styles.sendBtn, !draft.trim() && { opacity: 0.45 }]}
              onPress={send}
              disabled={!draft.trim() || sending}
              testID="comment-send"
            >
              {sending ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <Feather name="arrow-right" size={17} color={colors.onPrimary} />
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardStickyView>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  center: { alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 12 },
  back: { width: 40 },
  headerTitle: { fontFamily: font.family, fontSize: 16, fontWeight: "700", color: colors.text },
  topRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  body: { fontFamily: font.family, fontSize: 14.5, lineHeight: 22, color: colors.text },
  image: { width: "100%", height: 260, borderRadius: radius.md, backgroundColor: colors.beige },
  statsRow: { flexDirection: "row", gap: 22, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 14 },
  stat: { flexDirection: "row", alignItems: "center", gap: 7 },
  statText: { fontFamily: font.family, fontSize: 13, color: colors.sub },
  sectionTitle: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.text },
  noComments: { fontFamily: font.family, fontSize: 13, color: colors.muted },
  thread: { gap: 10 },
  commentRow: { flexDirection: "row", gap: 10 },
  replyRow: { marginLeft: 34, borderLeftWidth: 1, borderLeftColor: colors.border, paddingLeft: 12 },
  commentText: { fontFamily: font.family, fontSize: 13, lineHeight: 19, color: colors.sub, marginTop: 3 },
  commentActions: { flexDirection: "row", alignItems: "center", gap: 16, marginTop: 6 },
  replyLink: { fontFamily: font.family, fontSize: 12, fontWeight: "600", color: colors.sub },
  likeBtn: { flexDirection: "row", alignItems: "center", gap: 5 },
  likeCount: { fontFamily: font.family, fontSize: 12, color: colors.muted },
  composerBar: {
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 8,
  },
  replyingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  replyingText: { flex: 1, fontFamily: font.family, fontSize: 11.5, color: colors.sub },
  composerRow: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  commentInput: {
    flex: 1,
    maxHeight: 110,
    minHeight: 40,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    fontFamily: font.family,
    fontSize: 14,
    color: colors.text,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
}));
