import React, { useCallback, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { useFocusEffect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { del, get, post, put } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { LANGUAGES } from "@/src/i18n";
import { colors, radius, font, themedStyles } from "@/src/theme";
import { FormFields, FieldDef } from "@/src/components/admin/FormFields";

type Week = { week_number: number; video_ids: string[] };
type Course = {
  id: string;
  name: Record<string, string>;
  level: string;
  total_weeks: number;
  weeks: Week[];
  order?: number;
  active: boolean;
};
type Program = {
  id: string;
  title: Record<string, string>;
  duration: number;
  difficulty: string;
  image: string;
};

const LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const NEW_VIDEO_FIELDS: FieldDef[] = [
  { key: "title", label: "Title", type: "multilingual", placeholder: "Video title" },
  { key: "description", label: "Description", type: "multilingual", placeholder: "Short description", multiline: true },
  { key: "duration", label: "Duration (minutes)", type: "number", placeholder: "20" },
  { key: "difficulty", label: "Difficulty", type: "select", options: LEVELS },
  { key: "image", label: "Thumbnail Image", type: "media" },
  { key: "video_url", label: "Video File (MP4)", type: "video" },
];

const EMPTY_COURSE = (): Course => ({
  id: "",
  name: { en: "", fr: "", sq: "" },
  level: "beginner",
  total_weeks: 0,
  weeks: [{ week_number: 1, video_ids: [] }],
  order: 0,
  active: true,
});

export default function AdminCourses() {
  const { showToast } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Course | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [pickerWeek, setPickerWeek] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [newVideo, setNewVideo] = useState<Record<string, unknown> | null>(null);
  const [creatingVideo, setCreatingVideo] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, p] = await Promise.all([get("/admin/courses"), get("/admin/programs")]);
      setCourses(c);
      setPrograms(p);
    } catch {}
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const programById = (id: string) => programs.find((p) => p.id === id);

  const openNew = () => {
    setDraft(EMPTY_COURSE());
    setIsNew(true);
  };
  const openEdit = (c: Course) => {
    setDraft({ ...c, weeks: (c.weeks || []).map((w) => ({ ...w, video_ids: [...(w.video_ids || [])] })) });
    setIsNew(false);
  };
  const close = () => {
    setDraft(null);
    setPickerWeek(null);
  };

  const setWeeks = (weeks: Week[]) => setDraft((d) => (d ? { ...d, weeks } : d));

  const addWeek = () => {
    if (!draft) return;
    const next = draft.weeks.length ? Math.max(...draft.weeks.map((w) => w.week_number)) + 1 : 1;
    setWeeks([...draft.weeks, { week_number: next, video_ids: [] }]);
  };
  const removeWeek = (weekNumber: number) => {
    if (!draft) return;
    setWeeks(
      draft.weeks
        .filter((w) => w.week_number !== weekNumber)
        .map((w, i) => ({ ...w, week_number: i + 1 }))
    );
  };
  const addVideoToWeek = (weekNumber: number, videoId: string) => {
    if (!draft) return;
    setWeeks(
      draft.weeks.map((w) =>
        w.week_number === weekNumber && !w.video_ids.includes(videoId)
          ? { ...w, video_ids: [...w.video_ids, videoId] }
          : w
      )
    );
  };
  const removeVideo = (weekNumber: number, videoId: string) => {
    if (!draft) return;
    setWeeks(draft.weeks.map((w) => (w.week_number === weekNumber ? { ...w, video_ids: w.video_ids.filter((v) => v !== videoId) } : w)));
  };
  const moveVideo = (weekNumber: number, index: number, delta: number) => {
    if (!draft) return;
    setWeeks(
      draft.weeks.map((w) => {
        if (w.week_number !== weekNumber) return w;
        const ids = [...w.video_ids];
        const to = index + delta;
        if (to < 0 || to >= ids.length) return w;
        const [it] = ids.splice(index, 1);
        ids.splice(to, 0, it);
        return { ...w, video_ids: ids };
      })
    );
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const payload = {
        name: draft.name,
        level: draft.level,
        weeks: draft.weeks,
        order: draft.order || 0,
        active: draft.active,
      };
      if (isNew) {
        await post("/admin/courses", payload);
        showToast("Course created");
      } else {
        await put(`/admin/courses/${draft.id}`, payload);
        showToast("Course updated");
      }
      close();
      await load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Failed to save", "error");
    }
    setSaving(false);
  };

  const doDelete = async (id: string) => {
    try {
      await del(`/admin/courses/${id}`);
      showToast("Course deleted");
      setConfirmDelete(null);
      await load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Failed to delete", "error");
    }
  };

  const createVideoAndAdd = async () => {
    if (!newVideo || pickerWeek === null) return;
    setCreatingVideo(true);
    try {
      const created = await post("/admin/programs", {
        title: newVideo.title,
        description: newVideo.description,
        duration: Number(newVideo.duration) || 20,
        difficulty: newVideo.difficulty || "beginner",
        image: newVideo.image || "",
        video_url: newVideo.video_url || "",
      });
      setPrograms((prev) => [...prev, created]);
      addVideoToWeek(pickerWeek, created.id);
      setNewVideo(null);
      setPickerWeek(null);
      showToast("Video added");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Failed to create video", "error");
    }
    setCreatingVideo(false);
  };

  const filtered = programs.filter((p) => (p.title?.en || "").toLowerCase().includes(search.toLowerCase()));

  return (
    <View style={styles.container} testID="admin-courses">
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Week-wise Courses</Text>
          <Text style={styles.subtitle}>{courses.length} courses · add weeks and videos below</Text>
        </View>
        <Pressable style={styles.newBtn} onPress={openNew} testID="admin-new-course">
          <Feather name="plus" size={16} color={colors.onPrimary} />
          <Text style={styles.newBtnText}>New Course</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingBottom: 40 }}>
          {courses.map((c) => {
            const videoCount = (c.weeks || []).reduce((n, w) => n + (w.video_ids || []).length, 0);
            return (
              <View key={c.id} style={styles.card} testID={`course-card-${c.id}`}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{c.name?.en || c.id}</Text>
                  <Text style={styles.cardMeta}>
                    {c.level} · {(c.weeks || []).length} weeks · {videoCount} videos {c.active ? "" : "· hidden"}
                  </Text>
                </View>
                <Pressable style={styles.iconBtn} onPress={() => openEdit(c)} testID={`course-edit-${c.id}`}>
                  <Feather name="edit-2" size={14} color={colors.text} />
                </Pressable>
                <Pressable style={styles.iconBtn} onPress={() => setConfirmDelete(c.id)} testID={`course-delete-${c.id}`}>
                  <Feather name="trash-2" size={14} color={colors.error} />
                </Pressable>
              </View>
            );
          })}
          {courses.length === 0 ? <Text style={styles.empty}>No courses yet. Create your first multi-week course.</Text> : null}
        </ScrollView>
      )}

      {/* Course editor */}
      <Modal visible={draft !== null} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.scrim}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{isNew ? "New Course" : "Edit Course"}</Text>
              <Pressable onPress={close} hitSlop={8}>
                <Feather name="x" size={22} color={colors.sub} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 20 }} style={{ flex: 1 }}>
              {draft ? (
                <>
                  <Text style={styles.fieldLabel}>Course Name</Text>
                  <View style={styles.langRow}>
                    {LANGUAGES.map(({ code: l, label }) => (
                      <TextInput
                        key={l}
                        style={styles.input}
                        value={draft.name?.[l] || ""}
                        onChangeText={(v) => setDraft({ ...draft, name: { ...draft.name, [l]: v } })}
                        placeholder={label}
                        placeholderTextColor={colors.muted}
                        testID={`course-name-${l}`}
                      />
                    ))}
                  </View>

                  <Text style={styles.fieldLabel}>Level</Text>
                  <View style={styles.chipRow}>
                    {LEVELS.map((l) => (
                      <Pressable
                        key={l.value}
                        style={[styles.chip, draft.level === l.value && styles.chipActive]}
                        onPress={() => setDraft({ ...draft, level: l.value })}
                        testID={`course-level-${l.value}`}
                      >
                        <Text style={[styles.chipText, draft.level === l.value && { color: colors.onPrimary, fontWeight: "700" }]}>{l.label}</Text>
                      </Pressable>
                    ))}
                  </View>

                  <Pressable style={styles.toggleRow} onPress={() => setDraft({ ...draft, active: !draft.active })} testID="course-active-toggle">
                    <View style={[styles.checkbox, draft.active && styles.checkboxOn]}>
                      {draft.active ? <Feather name="check" size={12} color={colors.onPrimary} /> : null}
                    </View>
                    <Text style={styles.toggleText}>Visible in the app</Text>
                  </Pressable>

                  <View style={styles.weeksHeader}>
                    <Text style={styles.fieldLabel}>Weeks</Text>
                    <Pressable style={styles.smallBtn} onPress={addWeek} testID="course-add-week">
                      <Feather name="plus" size={13} color={colors.text} />
                      <Text style={styles.smallBtnText}>Add week</Text>
                    </Pressable>
                  </View>

                  {draft.weeks.map((w) => (
                    <View key={w.week_number} style={styles.weekBox} testID={`course-week-${w.week_number}`}>
                      <View style={styles.weekTop}>
                        <Text style={styles.weekTitle}>Week {w.week_number}</Text>
                        <Text style={styles.weekMeta}>{w.video_ids.length} videos</Text>
                        <Pressable style={styles.iconBtn} onPress={() => removeWeek(w.week_number)} testID={`course-remove-week-${w.week_number}`}>
                          <Feather name="trash-2" size={13} color={colors.error} />
                        </Pressable>
                      </View>
                      {w.video_ids.map((vid, i) => {
                        const p = programById(vid);
                        return (
                          <View key={`${vid}-${i}`} style={styles.videoRow}>
                            {p?.image ? (
                              <Image source={{ uri: p.image }} style={styles.videoThumb} contentFit="cover" />
                            ) : (
                              <View style={[styles.videoThumb, { alignItems: "center", justifyContent: "center" }]}>
                                <Feather name="film" size={14} color={colors.taupe} />
                              </View>
                            )}
                            <View style={{ flex: 1 }}>
                              <Text style={styles.videoTitle}>{p?.title?.en || vid}</Text>
                              <Text style={styles.videoMeta}>
                                {p ? `${p.duration} min · ${p.difficulty}` : "Missing video"}
                              </Text>
                            </View>
                            <Pressable style={styles.iconBtn} onPress={() => moveVideo(w.week_number, i, -1)}>
                              <Feather name="arrow-up" size={13} color={colors.text} />
                            </Pressable>
                            <Pressable style={styles.iconBtn} onPress={() => moveVideo(w.week_number, i, 1)}>
                              <Feather name="arrow-down" size={13} color={colors.text} />
                            </Pressable>
                            <Pressable style={styles.iconBtn} onPress={() => removeVideo(w.week_number, vid)} testID={`course-remove-video-${vid}`}>
                              <Feather name="x" size={13} color={colors.error} />
                            </Pressable>
                          </View>
                        );
                      })}
                      <Pressable
                        style={styles.addVideoBtn}
                        onPress={() => {
                          setPickerWeek(w.week_number);
                          setSearch("");
                          setNewVideo(null);
                        }}
                        testID={`course-add-video-${w.week_number}`}
                      >
                        <Feather name="plus" size={13} color={colors.primary} />
                        <Text style={styles.addVideoText}>Add video to week {w.week_number}</Text>
                      </Pressable>
                    </View>
                  ))}
                </>
              ) : null}
            </ScrollView>
            <View style={styles.modalFooter}>
              <Pressable style={styles.secondaryBtn} onPress={close}>
                <Text style={styles.secondaryText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.primaryBtn} onPress={save} disabled={saving} testID="course-save-btn">
                {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>Save Course</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Video picker / uploader */}
      <Modal visible={pickerWeek !== null} transparent animationType="fade" onRequestClose={() => setPickerWeek(null)}>
        <View style={styles.scrim}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add video to week {pickerWeek}</Text>
              <Pressable onPress={() => setPickerWeek(null)} hitSlop={8}>
                <Feather name="x" size={22} color={colors.sub} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 20 }} style={{ flex: 1 }}>
              {newVideo ? (
                <>
                  <FormFields
                    fields={NEW_VIDEO_FIELDS}
                    values={newVideo}
                    onChange={(k, v) => setNewVideo((prev) => ({ ...(prev || {}), [k]: v }))}
                  />
                  <Pressable style={styles.linkRow} onPress={() => setNewVideo(null)}>
                    <Feather name="arrow-left" size={13} color={colors.primary} />
                    <Text style={styles.linkRowText}>Pick an existing video instead</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Pressable
                    style={styles.uploadNewBtn}
                    testID="course-upload-new-video"
                    onPress={() =>
                      setNewVideo({
                        title: { en: "", fr: "", sq: "" },
                        description: { en: "", fr: "", sq: "" },
                        duration: 20,
                        difficulty: "beginner",
                        image: "",
                        video_url: "",
                      })
                    }
                  >
                    <Feather name="upload-cloud" size={16} color={colors.onPrimary} />
                    <Text style={styles.uploadNewText}>Upload a new video</Text>
                  </Pressable>
                  <TextInput
                    style={[styles.input, { marginTop: 16 }]}
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search existing videos…"
                    placeholderTextColor={colors.muted}
                    testID="course-video-search"
                  />
                  <View style={{ marginTop: 12, gap: 8 }}>
                    {filtered.map((p) => (
                      <Pressable
                        key={p.id}
                        style={styles.pickRow}
                        testID={`course-pick-${p.id}`}
                        onPress={() => {
                          if (pickerWeek !== null) addVideoToWeek(pickerWeek, p.id);
                          setPickerWeek(null);
                        }}
                      >
                        {p.image ? (
                          <Image source={{ uri: p.image }} style={styles.videoThumb} contentFit="cover" />
                        ) : (
                          <View style={styles.videoThumb} />
                        )}
                        <View style={{ flex: 1 }}>
                          <Text style={styles.videoTitle}>{p.title?.en || p.id}</Text>
                          <Text style={styles.videoMeta}>
                            {p.duration} min · {p.difficulty}
                          </Text>
                        </View>
                        <Feather name="plus" size={16} color={colors.primary} />
                      </Pressable>
                    ))}
                    {filtered.length === 0 ? <Text style={styles.empty}>No videos match your search.</Text> : null}
                  </View>
                </>
              )}
            </ScrollView>
            {newVideo ? (
              <View style={styles.modalFooter}>
                <Pressable style={styles.secondaryBtn} onPress={() => setPickerWeek(null)}>
                  <Text style={styles.secondaryText}>Cancel</Text>
                </Pressable>
                <Pressable style={styles.primaryBtn} onPress={createVideoAndAdd} disabled={creatingVideo} testID="course-create-video-btn">
                  {creatingVideo ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>Add to week</Text>}
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Confirm delete */}
      <Modal visible={confirmDelete !== null} transparent animationType="fade" onRequestClose={() => setConfirmDelete(null)}>
        <View style={styles.scrim}>
          <View style={styles.confirmBox}>
            <Feather name="alert-triangle" size={30} color={colors.error} />
            <Text style={styles.confirmTitle}>Delete course?</Text>
            <Text style={styles.confirmText}>Videos stay in your library — only the course is removed.</Text>
            <View style={styles.confirmActions}>
              <Pressable style={styles.secondaryBtn} onPress={() => setConfirmDelete(null)}>
                <Text style={styles.secondaryText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.primaryBtn, { backgroundColor: colors.error }]}
                onPress={() => confirmDelete && doDelete(confirmDelete)}
                testID="course-confirm-delete"
              >
                <Text style={styles.primaryText}>Delete</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, padding: 32 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20 },
  title: { fontFamily: font.family, fontSize: 26, fontWeight: "800", color: colors.text },
  subtitle: { fontFamily: font.family, fontSize: 13, color: colors.sub, marginTop: 4 },
  newBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.md },
  newBtnText: { fontFamily: font.family, fontSize: 13, fontWeight: "600", color: colors.onPrimary, marginLeft: 6 },
  loader: { paddingVertical: 60, alignItems: "center" },
  card: {
    flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.card,
    borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 16,
  },
  cardTitle: { fontFamily: font.family, fontSize: 15, fontWeight: "700", color: colors.text },
  cardMeta: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 3, textTransform: "capitalize" },
  iconBtn: { width: 30, height: 30, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  empty: { fontFamily: font.family, fontSize: 14, color: colors.sub, textAlign: "center", padding: 30 },
  scrim: { flex: 1, backgroundColor: "rgba(28,27,26,0.6)", alignItems: "center", justifyContent: "center", padding: 20 },
  modal: { backgroundColor: colors.card, borderRadius: radius.lg, width: "100%", maxWidth: 760, maxHeight: "90%", overflow: "hidden" },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontFamily: font.family, fontSize: 18, fontWeight: "700", color: colors.text },
  modalFooter: { flexDirection: "row", justifyContent: "flex-end", gap: 10, padding: 16, borderTopWidth: 1, borderTopColor: colors.border },
  primaryBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 24, paddingVertical: 12, marginLeft: 10 },
  primaryText: { fontFamily: font.family, fontSize: 14, fontWeight: "600", color: colors.onPrimary },
  secondaryBtn: { backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: 24, paddingVertical: 12, borderWidth: 1, borderColor: colors.border },
  secondaryText: { fontFamily: font.family, fontSize: 14, fontWeight: "600", color: colors.text },
  fieldLabel: { fontFamily: font.family, fontSize: 12, fontWeight: "700", color: colors.sub, marginBottom: 6, marginTop: 10, textTransform: "uppercase", letterSpacing: 0.5 },
  langRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  input: {
    flex: 1, minWidth: 170, backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10,
    fontFamily: font.family, fontSize: 14, color: colors.text, borderWidth: 1, borderColor: colors.border,
  },
  chipRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontFamily: font.family, fontSize: 13, color: colors.text },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 16 },
  checkbox: { width: 20, height: 20, borderRadius: 5, borderWidth: 1, borderColor: colors.borderStrong, alignItems: "center", justifyContent: "center" },
  checkboxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  toggleText: { fontFamily: font.family, fontSize: 13, color: colors.text },
  weeksHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 18 },
  smallBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  smallBtnText: { fontFamily: font.family, fontSize: 12, fontWeight: "600", color: colors.text },
  weekBox: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, marginTop: 10, backgroundColor: colors.surface },
  weekTop: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 },
  weekTitle: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.text, flex: 1 },
  weekMeta: { fontFamily: font.family, fontSize: 12, color: colors.sub },
  videoRow: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.card, borderRadius: radius.md, padding: 8, marginBottom: 6 },
  videoThumb: { width: 44, height: 44, borderRadius: radius.sm, backgroundColor: colors.beige },
  videoTitle: { fontFamily: font.family, fontSize: 13, fontWeight: "600", color: colors.text },
  videoMeta: { fontFamily: font.family, fontSize: 11, color: colors.sub, marginTop: 2, textTransform: "capitalize" },
  addVideoBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8 },
  addVideoText: { fontFamily: font.family, fontSize: 13, fontWeight: "600", color: colors.primary },
  uploadNewBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 12 },
  uploadNewText: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.onPrimary },
  pickRow: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 10 },
  linkRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 14 },
  linkRowText: { fontFamily: font.family, fontSize: 13, fontWeight: "600", color: colors.primary },
  confirmBox: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 24, width: "100%", maxWidth: 380, alignItems: "center" },
  confirmTitle: { fontFamily: font.family, fontSize: 18, fontWeight: "700", color: colors.text, marginTop: 12 },
  confirmText: { fontFamily: font.family, fontSize: 13, color: colors.sub, marginTop: 6, textAlign: "center", marginBottom: 16 },
  confirmActions: { flexDirection: "row", gap: 10 },
}));
