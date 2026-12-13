import React, { useState } from "react";
import { ActivityIndicator, Alert, Linking, Platform, Pressable, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { post } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/context/ToastContext";
import { useI18n } from "@/src/i18n";
import CommunityAvatar from "@/src/components/community/CommunityAvatar";
import { ensureLibraryPermission, pickImages, uploadFile } from "@/src/utils/mediaUpload";
import { colors, radius, font, themedStyles } from "@/src/theme";

const MAX_IMAGES = 4;

export default function CreatePost() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { t } = useI18n();
  const { showToast } = useToast();
  const [text, setText] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [posting, setPosting] = useState(false);
  const [pinned, setPinned] = useState(false);
  const isAdmin = user?.role === "admin";
  const canPost = (text.trim().length > 0 || images.length > 0) && !uploading && !posting;

  const addPhoto = async () => {
    if (images.length >= MAX_IMAGES) {
      showToast(t("photoLimit"), "error");
      return;
    }
    if (Platform.OS !== "web") {
      const perm = await ensureLibraryPermission();
      if (perm !== "granted") {
        Alert.alert(
          t("photoAccessTitle"),
          perm === "blocked" ? t("photoAccessBlocked") : t("photoAccessWhy"),
          perm === "blocked"
            ? [{ text: t("cancel"), style: "cancel" }, { text: t("openSettings"), onPress: () => Linking.openSettings() }]
            : [{ text: "OK" }]
        );
        return;
      }
    }
    try {
      const picked = await pickImages(false);
      if (!picked.length) return;
      setUploading(true);
      const url = await uploadFile(picked[0], "image", undefined, "/media");
      setImages((cur) => [...cur, url]);
    } catch (e) {
      showToast(e instanceof Error ? e.message : t("errorGeneric"), "error");
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    setPosting(true);
    try {
      await post("/community/posts", { text: text.trim(), images, pinned: isAdmin && pinned });
      showToast(t("postShared"));
      router.replace("/community");
    } catch (e) {
      showToast(e instanceof Error ? e.message : t("errorGeneric"), "error");
    } finally {
      setPosting(false);
    }
  };

  return (
    <View style={styles.container} testID="create-post-screen">
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} testID="create-post-close">
          <Feather name="x" size={22} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>{t("createPost")}</Text>
        <Pressable
          style={[styles.postBtn, !canPost && styles.postBtnOff]}
          onPress={submit}
          disabled={!canPost}
          testID="create-post-submit"
        >
          {posting ? (
            <ActivityIndicator size="small" color={colors.onPrimary} />
          ) : (
            <Text style={styles.postBtnText}>{t("post")}</Text>
          )}
        </Pressable>
      </View>

      <KeyboardAwareScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 30, gap: 16 }}
        bottomOffset={20}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inputRow}>
          <CommunityAvatar author={{ name: user?.name, role: user?.role }} size={40} />
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder={t("shareWithCommunity")}
            placeholderTextColor={colors.muted}
            multiline
            autoFocus
            maxLength={2000}
            testID="create-post-input"
          />
        </View>

        <View style={styles.photoRow}>
          {images.map((url, i) => (
            <View key={`${url}-${i}`} style={styles.photoWrap}>
              <Image source={{ uri: url }} style={styles.photo} contentFit="cover" />
              <Pressable
                style={styles.removePhoto}
                onPress={() => setImages((cur) => cur.filter((_, idx) => idx !== i))}
                testID={`create-post-remove-${i}`}
              >
                <Feather name="x" size={12} color="#FFF" />
              </Pressable>
            </View>
          ))}
          {images.length < MAX_IMAGES ? (
            <Pressable style={styles.addPhoto} onPress={addPhoto} disabled={uploading} testID="create-post-add-photo">
              {uploading ? (
                <ActivityIndicator size="small" color={colors.taupe} />
              ) : (
                <>
                  <Feather name="plus" size={20} color={colors.taupe} />
                  <Text style={styles.addPhotoText}>{t("addPhoto")}</Text>
                </>
              )}
            </Pressable>
          ) : null}
        </View>

        {isAdmin ? (
          <Pressable style={styles.pinRow} onPress={() => setPinned((v) => !v)} testID="create-post-pin">
            <Feather name={pinned ? "check-square" : "square"} size={18} color={colors.primary} />
            <Text style={styles.pinLabel}>{t("pinToTop")}</Text>
          </Pressable>
        ) : null}
      </KeyboardAwareScrollView>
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
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontFamily: font.family, fontSize: 16, fontWeight: "700", color: colors.text },
  postBtn: { backgroundColor: colors.primary, borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 8, minWidth: 66, alignItems: "center" },
  postBtnOff: { opacity: 0.45 },
  postBtnText: { fontFamily: font.family, fontSize: 13.5, fontWeight: "700", color: colors.onPrimary },
  inputRow: { flexDirection: "row", gap: 12 },
  input: {
    flex: 1,
    minHeight: 120,
    fontFamily: font.family,
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
    textAlignVertical: "top",
  },
  photoRow: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  photoWrap: { width: 96 },
  photo: { width: 96, height: 96, borderRadius: radius.md, backgroundColor: colors.beige },
  removePhoto: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.text,
    alignItems: "center",
    justifyContent: "center",
  },
  addPhoto: {
    width: 96,
    height: 96,
    borderRadius: radius.md,
    backgroundColor: colors.chip,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  addPhotoText: { fontFamily: font.family, fontSize: 11.5, color: colors.taupe },
  pinRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  pinLabel: { fontFamily: font.family, fontSize: 13, color: colors.text },
}));
