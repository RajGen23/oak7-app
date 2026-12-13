import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useVideoPlayer, VideoView } from "expo-video";
import * as ScreenOrientation from "expo-screen-orientation";
import { get, post } from "@/src/api";
import { useI18n } from "@/src/i18n";
import { useToast } from "@/src/context/ToastContext";
import { colors, radius, font, themedStyles } from "@/src/theme";
import RewardModal, { Reward } from "@/src/components/RewardModal";
import Oak7Text from "@/src/components/Oak7Text";

type Program = {
  id: string;
  title: Record<string, string>;
  description: Record<string, string>;
  duration: number;
  difficulty: string;
  image: string;
  video_url: string;
  video_url_en?: string | null;
  video_url_fr?: string | null;
  video_url_sq?: string | null;
  is_favorite: boolean;
  watch?: { position: number; duration: number; completed: boolean } | null;
  up_next?: { id: string; title: Record<string, string>; image: string; duration: number } | null;
};

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function VideoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: winHeight } = useWindowDimensions();
  const { t, pick } = useI18n();
  const { showToast } = useToast();
  const [program, setProgram] = useState<Program | null>(null);
  const [fav, setFav] = useState(false);
  const [reward, setReward] = useState<Reward | null>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [autoplayCountdown, setAutoplayCountdown] = useState<number | null>(null);
  const [autoplayCancelled, setAutoplayCancelled] = useState(false);
  const [audioLang, setAudioLang] = useState<"default" | "en" | "fr" | "sq">("default");
  const [audioModal, setAudioModal] = useState(false);
  const [promo, setPromo] = useState<{ id: string; name: Record<string, string>; image: string; price: number } | null>(null);
  const [access, setAccess] = useState<{ access: boolean; reason: string; trial_days_left?: number } | null>(null);
  const videoRef = useRef<VideoView>(null);
  const progRef = useRef<{ position: number; duration: number }>({ position: 0, duration: 0 });

  // Full screen always plays in landscape, like a cinema. Portrait is restored
  // when the member leaves full screen or the screen.
  const rotate = async (lock: ScreenOrientation.OrientationLock) => {
    if (Platform.OS === "web") return;
    try {
      await ScreenOrientation.lockAsync(lock);
    } catch {}
  };

  const enterFullscreen = async () => {
    await rotate(ScreenOrientation.OrientationLock.LANDSCAPE);
    videoRef.current?.enterFullscreen();
  };

  useEffect(() => {
    return () => {
      rotate(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    };
  }, []);

  // Featured equipment for the "no equipment yet?" promo
  useEffect(() => {
    get("/access-status")
      .then(setAccess)
      .catch(() => {});
    get("/products")
      .then((list) => {
        if (Array.isArray(list) && list.length) {
          setPromo(list.find((p) => p.category === "Mats") ?? list[0]);
        }
      })
      .catch(() => {});
  }, []);

  // Restore preferred audio language on mount
  useEffect(() => {
    AsyncStorage.getItem("oak7_audio_lang").then((v) => {
      if (v === "en" || v === "fr" || v === "sq" || v === "default") setAudioLang(v);
    });
  }, []);

  const availableLangs = useMemo(() => {
    if (!program) return [] as { key: "default" | "en" | "fr" | "sq"; label: string; url: string }[];
    const opts: { key: "default" | "en" | "fr" | "sq"; label: string; url: string }[] = [];
    if (program.video_url) opts.push({ key: "default", label: "Default", url: program.video_url });
    if (program.video_url_en) opts.push({ key: "en", label: "English", url: program.video_url_en });
    if (program.video_url_fr) opts.push({ key: "fr", label: "Français", url: program.video_url_fr });
    if (program.video_url_sq) opts.push({ key: "sq", label: "Shqip", url: program.video_url_sq });
    return opts;
  }, [program]);

  const resolvedVideoUrl = useMemo(() => {
    if (!program) return null;
    const map: Record<string, string | null | undefined> = {
      en: program.video_url_en,
      fr: program.video_url_fr,
      sq: program.video_url_sq,
      default: program.video_url,
    };
    return map[audioLang] || program.video_url;
  }, [program, audioLang]);

  const player = useVideoPlayer(null, (p) => {
    p.timeUpdateEventInterval = 1;
  });

  useEffect(() => {
    if (access && !access.access) {
      try {
        player.pause();
      } catch {}
      router.replace("/subscription");
    }
  }, [access, player, router]);


  useEffect(() => {
    setAutoplayCountdown(null);
    setAutoplayCancelled(false);
    get(`/programs/${id}`)
      .then((p: Program) => {
        setProgram(p);
        setFav(p.is_favorite);
      })
      .catch(() => {});
  }, [id]);

  // Load the source into the persistent player instance whenever the program or audio language changes
  useEffect(() => {
    if (!resolvedVideoUrl) return;
    try {
      player.replace(resolvedVideoUrl);
    } catch {
      // no-op
    }
  }, [resolvedVideoUrl, player]);

  // Resume from previous position once the player is ready
  useEffect(() => {
    if (!program) return;
    const resume = program.watch && !program.watch.completed ? program.watch.position : 0;
    let resumed = false;
    const sub = player.addListener("statusChange", ({ status }) => {
      if (status === "readyToPlay") {
        if (!resumed && resume > 2) {
          player.currentTime = resume;
          resumed = true;
        }
        player.play();
      }
    });
    const end = player.addListener("playToEnd", () => {
      post("/watch", { program_id: program.id, position: progRef.current.duration, duration: progRef.current.duration, completed: true })
        .then((res) => {
          if (res?.reward) setReward(res.reward);
          else if (program.up_next && !autoplayCancelled) setAutoplayCountdown(3);
        })
        .catch(() => {});
    });
    return () => {
      sub.remove();
      end.remove();
    };
  }, [program, player]);

  // Poll playback state for the custom controls
  useEffect(() => {
    const iv = setInterval(() => {
      setPlaying(player.playing);
      const pos = player.currentTime || 0;
      const dur = player.duration || 0;
      setPosition(pos);
      setDuration(dur);
      progRef.current = { position: pos, duration: dur };
    }, 500);
    return () => clearInterval(iv);
  }, [player]);

  // Persist progress every 5 seconds and on unmount
  useEffect(() => {
    if (!program) return;
    const save = () => {
      const { position: pos, duration: dur } = progRef.current;
      if (pos > 1 && dur > 0) {
        post("/watch", {
          program_id: program.id,
          position: pos,
          duration: dur,
          completed: pos / dur > 0.9,
        })
          .then((res) => {
            if (res?.reward) setReward(res.reward);
          })
          .catch(() => {});
      }
    };
    const iv = setInterval(save, 5000);
    return () => {
      clearInterval(iv);
      save();
    };
  }, [program]);

  const toggleFav = async () => {
    try {
      const r = await post(`/favorites/${id}`);
      setFav(r.is_favorite);
    } catch {}
  };

  // Countdown → auto-navigate to next
  useEffect(() => {
    if (autoplayCountdown === null) return;
    if (autoplayCountdown <= 0) {
      const nextId = program?.up_next?.id;
      setAutoplayCountdown(null);
      if (nextId) router.replace(`/video/${nextId}`);
      return;
    }
    const timer = setTimeout(() => setAutoplayCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [autoplayCountdown, program?.up_next?.id, router]);

  const cancelAutoplay = () => {
    setAutoplayCountdown(null);
    setAutoplayCancelled(true);
  };

  const playNextNow = () => {
    const nextId = program?.up_next?.id;
    setAutoplayCountdown(null);
    if (nextId) router.replace(`/video/${nextId}`);
  };

  if (!program) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  const pct = duration > 0 ? (position / duration) * 100 : 0;

  return (
    <View style={styles.container} testID="video-player-screen">
      <View style={[styles.videoWrap, { height: Math.max(Math.round(winHeight * 0.5), 240) }]}>
        <VideoView
          ref={videoRef}
          player={player}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          nativeControls={false}
          allowsPictureInPicture
          allowsFullscreen
          onFullscreenEnter={() => rotate(ScreenOrientation.OrientationLock.LANDSCAPE)}
          onFullscreenExit={() => rotate(ScreenOrientation.OrientationLock.PORTRAIT_UP)}
          // iOS: enables AirPlay routing. When an AirPlay device is available, the
          // OS renders the picker automatically inside native fullscreen controls.
          {...(Platform.OS === "ios" ? { allowsExternalPlayback: true } : {})}
        />
        <View style={[styles.topBar, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
          <Pressable testID="video-back-btn" style={styles.topBtn} onPress={() => router.back()} hitSlop={8}>
            <Feather name="chevron-left" size={22} color="#FFF" />
          </Pressable>
          <View style={styles.topRightGroup}>
            {availableLangs.length > 1 && (
              <Pressable
                testID="video-audio-lang-btn"
                style={styles.langPill}
                onPress={() => setAudioModal(true)}
                hitSlop={8}
                accessibilityLabel="Audio Language"
              >
                <Feather name="globe" size={14} color="#FFF" />
                <Text style={styles.langPillText}>{audioLang === "default" ? "AUTO" : audioLang.toUpperCase()}</Text>
              </Pressable>
            )}
            <Pressable testID="video-favorite-btn" style={styles.topBtn} onPress={toggleFav} hitSlop={8}>
              <Feather name="heart" size={18} color={fav ? colors.progress : "#FFF"} />
            </Pressable>
          </View>
        </View>
        {access && !access.access && (
          <View style={styles.lockOverlay} testID="video-paywall">
            <View style={styles.lockCircle}>
              <Feather name="lock" size={22} color={colors.onPrimary} />
            </View>
            <Text style={styles.lockTitle}>
              {access.reason === "trial_expired" ? "Your free trial has ended" : "Subscription required"}
            </Text>
            <Oak7Text style={styles.lockSub}>Subscribe to unlock all OAK7 programmes, videos and recipes.</Oak7Text>
            <Pressable style={styles.lockBtn} onPress={() => router.push("/subscription")} testID="video-paywall-cta">
              <Text style={styles.lockBtnText}>View plans</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.controls}>
          <View style={styles.scrubRow}>
            <Text style={styles.time}>{fmt(position)}</Text>
            <View style={styles.scrubBg}>
              <View style={[styles.scrubFill, { width: `${pct}%` }]} />
              <View style={[styles.scrubKnob, { left: `${Math.min(pct, 98)}%` }]} />
            </View>
            <Text style={styles.time}>{fmt(duration)}</Text>
          </View>
          <View style={styles.ctrlRow}>
            <Pressable testID="video-skip-back-btn" onPress={() => player.seekBy(-10)} hitSlop={10}>
              <Feather name="rotate-ccw" size={22} color="#FFF" />
            </Pressable>
            <Pressable
              testID="video-play-pause-btn"
              style={styles.playBtn}
              onPress={() => (player.playing ? player.pause() : player.play())}
            >
              <Feather name={playing ? "pause" : "play"} size={24} color={colors.text} style={playing ? undefined : { marginLeft: 3 }} />
            </Pressable>
            <Pressable testID="video-skip-fwd-btn" onPress={() => player.seekBy(10)} hitSlop={10}>
              <Feather name="rotate-cw" size={22} color="#FFF" />
            </Pressable>
            {Platform.OS === "ios" && (
              <Pressable
                testID="video-airplay-btn"
                style={styles.airplayBtn}
                onPress={() => {
                  showToast(t("airplayHint"));
                  enterFullscreen();
                }}
                hitSlop={10}
                accessibilityLabel="AirPlay"
              >
                <Ionicons name="tv-outline" size={18} color="#FFF" />
              </Pressable>
            )}
            <Pressable
              testID="video-fullscreen-btn"
              style={styles.fsBtn}
              onPress={enterFullscreen}
              hitSlop={10}
            >
              <Feather name="maximize" size={18} color="#FFF" />
            </Pressable>
          </View>
        </View>
        {autoplayCountdown !== null && program.up_next && (
          <View style={styles.autoplayOverlay} testID="autoplay-overlay">
            <Text style={styles.autoplayLabel}>{t("upNext")}</Text>
            <Text style={styles.autoplayTitle} numberOfLines={2}>{pick(program.up_next.title)}</Text>
            <Text style={styles.autoplayCountdown} testID="autoplay-countdown">
              {t("playingIn")} {autoplayCountdown}s
            </Text>
            <View style={styles.autoplayActions}>
              <Pressable style={styles.autoplayCancel} onPress={cancelAutoplay} testID="autoplay-cancel-btn">
                <Text style={styles.autoplayCancelText}>{t("cancel")}</Text>
              </Pressable>
              <Pressable style={styles.autoplayPlay} onPress={playNextNow} testID="autoplay-playnow-btn">
                <Feather name="play" size={16} color={colors.text} style={{ marginRight: 6 }} />
                <Text style={styles.autoplayPlayText}>{t("playNow")}</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 24 }}>
        <Text style={styles.title} testID="video-title">{pick(program.title)}</Text>
        <Text style={styles.meta}>
          {program.duration} {t("min")} • {t(program.difficulty)}
        </Text>
        <Text style={styles.desc}>{pick(program.description)}</Text>

        {promo && (
          <>
            <Text style={styles.promoKicker}>{t("noEquipmentYet")}</Text>
            <Pressable
              testID="video-equipment-promo"
              style={styles.promoCard}
              onPress={() => router.push("/(tabs)/shop")}
            >
              <View style={styles.promoImgWrap}>
                <Image source={{ uri: promo.image }} style={styles.promoImg} contentFit="cover" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.promoBadge}>{t("getOff")}</Text>
                <Text style={styles.promoName} numberOfLines={2}>
                  {pick(promo.name)}
                </Text>
                <Text style={styles.promoPrice}>${promo.price?.toFixed?.(2) ?? promo.price}</Text>
              </View>
              <View style={styles.promoBag}>
                <Feather name="shopping-bag" size={16} color={colors.taupe} />
              </View>
            </Pressable>
          </>
        )}

        {program.up_next && (
          <>
            <Text style={styles.upNext}>{t("upNext")}</Text>
            <Pressable
              testID={`up-next-card-${program.up_next.id}`}
              style={styles.nextCard}
              onPress={() => router.replace(`/video/${program.up_next!.id}`)}
            >
              <Image source={{ uri: program.up_next.image }} style={styles.nextImg} contentFit="cover" />
              <View style={{ flex: 1 }}>
                <Text style={styles.nextTitle}>{pick(program.up_next.title)}</Text>
                <Text style={styles.nextMeta}>{program.up_next.duration} {t("min")}</Text>
              </View>
              <View style={styles.nextPlay}>
                <Feather name="play" size={14} color={colors.text} style={{ marginLeft: 1 }} />
              </View>
            </Pressable>
          </>
        )}
      </ScrollView>

      <Modal visible={audioModal} transparent animationType="fade" onRequestClose={() => setAudioModal(false)}>
        <Pressable style={styles.audioModalScrim} onPress={() => setAudioModal(false)} testID="audio-modal-scrim">
          <Pressable style={styles.audioModalSheet}>
            <Text style={styles.audioModalTitle}>{t("audioLanguage")}</Text>
            {availableLangs.map((opt) => {
              const active = audioLang === opt.key;
              const isFallback = opt.key === "default";
              return (
                <Pressable
                  key={opt.key}
                  testID={`audio-lang-${opt.key}`}
                  style={[styles.audioOption, active && styles.audioOptionActive]}
                  onPress={async () => {
                    setAudioLang(opt.key);
                    setAudioModal(false);
                    await AsyncStorage.setItem("oak7_audio_lang", opt.key).catch(() => {});
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.audioOptionLabel, active && styles.audioOptionLabelActive]}>{opt.label}</Text>
                    {isFallback && <Text style={styles.audioOptionSub}>{t("audioFallbackHint")}</Text>}
                  </View>
                  {active && <Feather name="check" size={18} color={colors.accent} />}
                </Pressable>
              );
            })}
            {availableLangs.length <= 1 && (
              <Text style={styles.audioEmptyText}>{t("noLangTracks")}</Text>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      <RewardModal
        reward={reward}
        onClose={() => {
          setReward(null);
          if (program?.up_next && !autoplayCancelled) setAutoplayCountdown(3);
        }}
      />
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  center: { alignItems: "center", justifyContent: "center" },
  videoWrap: {
    width: "100%",
    backgroundColor: "#211F1D",
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  topBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(28,27,26,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  controls: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingBottom: 14,
    paddingTop: 24,
    backgroundColor: "rgba(28,27,26,0.35)",
  },
  scrubRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  time: { fontFamily: font.family, fontSize: 11, color: "#FFF" },
  scrubBg: { flex: 1, height: 4, backgroundColor: "rgba(255,255,255,0.35)", borderRadius: 2 },
  scrubFill: { height: 4, backgroundColor: "#FFF", borderRadius: 2 },
  scrubKnob: {
    position: "absolute",
    top: -4,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#FFF",
  },
  ctrlRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 28, marginTop: 12 },
  playBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#FFF",
    alignItems: "center",
    justifyContent: "center",
  },
  fsBtn: { position: "absolute", right: 0 },
  airplayBtn: { position: "absolute", right: 40 },
  topRightGroup: { flexDirection: "row", alignItems: "center", gap: 8 },
  langPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(28,27,26,0.4)",
    marginRight: 6,
  },
  langPillText: {
    fontFamily: font.family,
    fontSize: 11,
    color: "#FFF",
    fontWeight: "700",
    letterSpacing: 0.5,
    marginLeft: 6,
  },
  audioModalScrim: { flex: 1, backgroundColor: "rgba(28,27,26,0.5)", justifyContent: "flex-end" },
  audioModalSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
  },
  audioModalTitle: {
    fontFamily: font.family,
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 16,
  },
  audioOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: 8,
  },
  audioOptionActive: { borderColor: colors.accent, backgroundColor: colors.beige },
  audioOptionLabel: { fontFamily: font.family, fontSize: 15, color: colors.text, fontWeight: "500" },
  audioOptionLabelActive: { fontWeight: "700" },
  audioOptionSub: { fontFamily: font.family, fontSize: 11, color: colors.muted, marginTop: 2 },
  audioEmptyText: {
    fontFamily: font.family,
    fontSize: 13,
    color: colors.sub,
    textAlign: "center",
    paddingVertical: 20,
  },
  autoplayOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(28,27,26,0.85)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    zIndex: 3,
  },
  autoplayLabel: {
    fontFamily: font.family,
    fontSize: 11,
    color: colors.accent,
    fontWeight: "700",
    letterSpacing: 2,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  autoplayTitle: {
    fontFamily: font.family,
    fontSize: 18,
    color: "#FFF",
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 6,
  },
  autoplayCountdown: {
    fontFamily: font.family,
    fontSize: 13,
    color: "rgba(255,255,255,0.75)",
    marginBottom: 20,
  },
  autoplayActions: { flexDirection: "row", gap: 12 },
  autoplayCancel: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.4)",
  },
  autoplayCancelText: { fontFamily: font.family, fontSize: 13, color: "#FFF", fontWeight: "600" },
  autoplayPlay: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: radius.md,
    backgroundColor: "#FFF",
    marginLeft: 12,
  },
  autoplayPlayText: { fontFamily: font.family, fontSize: 13, color: colors.text, fontWeight: "700" },
  title: { fontFamily: font.serif, fontSize: 24, color: colors.heading },
  meta: { fontFamily: font.family, fontSize: 13, color: colors.sub, marginTop: 6 },
  desc: { fontFamily: font.family, fontSize: 14, color: colors.sub, marginTop: 14, lineHeight: 21 },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(28,27,26,0.88)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
    gap: 8,
  },
  lockCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  lockTitle: { fontFamily: font.serif, fontSize: 20, color: "#FFF", textAlign: "center" },
  lockSub: { fontFamily: font.family, fontSize: 12.5, lineHeight: 18, color: "rgba(255,255,255,0.85)", textAlign: "center" },
  lockBtn: {
    marginTop: 10,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 26,
    paddingVertical: 12,
  },
  lockBtnText: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.onPrimary },
  promoKicker: {    fontFamily: font.family,
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 1.2,
    color: colors.taupe,
    marginTop: 22,
    marginBottom: 9,
    textTransform: "uppercase",
  },
  promoCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  promoImgWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    overflow: "hidden",
    backgroundColor: colors.chip,
  },
  promoImg: { width: "100%", height: "100%" },
  promoBadge: {
    alignSelf: "flex-start",
    fontFamily: font.family,
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 0.6,
    color: colors.primary,
    backgroundColor: colors.chip,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  promoName: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.text, marginTop: 5 },
  promoPrice: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 2 },
  promoBag: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.roseTint,
    alignItems: "center",
    justifyContent: "center",
  },
  upNext: { fontFamily: font.serif, fontSize: 18, color: colors.heading, marginTop: 24, marginBottom: 12 },
  nextCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  nextImg: { width: 64, height: 64, borderRadius: radius.md },
  nextTitle: { fontFamily: font.family, fontSize: 14, fontWeight: "600", color: colors.text },
  nextMeta: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 2 },
  nextPlay: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
}));
