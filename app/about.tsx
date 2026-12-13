import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, themedStyles } from "@/src/theme";
import Oak7Text from "@/src/components/Oak7Text";

// "About Donika" photo from the OAK7 studio shoot, bundled with the app.
import { useAppPhotos } from "@/src/hooks/useAppPhotos";

const PARAGRAPHS = [
  "My journey into wellness didn't begin with Pilates. It began with understanding people.",
  "I am a psychologist by profession, with a Bachelor's degree in Psychology. Driven by my interest in understanding the deeper connection between our thoughts, emotions and overall wellbeing, I decided to continue my academic journey in Clinical Psychology.",
  "Today, I am in the final stage of completing my Master's degree in Clinical Psychology, bringing me closer to achieving the next milestone in my professional journey.",
  "Alongside my academic studies, I have continuously invested in my professional development through numerous trainings, certifications and educational programmes across different areas of psychology. This ongoing learning has allowed me to explore human wellbeing from different perspectives and has deeply shaped the way I understand the relationship between the mind, the body and our everyday habits.",
  "Psychology taught me how strongly our thoughts, emotions, habits and environment can influence the way we feel and experience life. But somewhere along that journey, I realised that taking care of the mind is only one part of the picture.",
  "The body matters too.",
  "For years, movement and sport have been part of my life. What initially started simply as a way to stay active gradually became something much more meaningful. I began noticing how different I felt after moving my body: calmer, more focused, more confident and more connected to myself.",
  "Movement became my reset.",
  "That connection between mental and physical wellbeing fascinated me, especially because it reflected so much of what I had learned through psychology.",
  "Over time, I stopped seeing wellbeing as a collection of separate habits and started seeing it as a whole. The way we move, the food we choose, the quality of our sleep, the way we manage stress, the way we speak to ourselves and the time we dedicate to ourselves are all connected.",
  "And that is where Pilates found its place in my journey.",
  "I fell in love with Pilates because, to me, it represents much more than exercise. It brings together movement, control, breathing, concentration and awareness. Instead of simply pushing the body harder, Pilates encourages us to slow down, become more intentional and understand our bodies better.",
  "Wanting to deepen my knowledge and ensure that the movement I share is supported by proper education, I completed my Pilates Mat Class Basic training with PILATESwiss in Switzerland.",
  "Bringing together my background in psychology, my passion for movement and my belief in a more balanced approach to wellbeing eventually shaped the philosophy behind OAK7.",
  "I wanted to create something that goes beyond workouts.",
  "OAK7 was created around a simple belief: a healthier life is built through small choices repeated consistently.",
  "It doesn't require changing everything overnight. It can begin with moving your body regularly. Nourishing yourself better. Getting enough rest. Creating healthier routines. Giving yourself moments to slow down. Learning to listen to your body and making your wellbeing a priority rather than an afterthought.",
  "Here, Pilates is not about punishment, perfection or chasing an unrealistic version of yourself.",
  "It is about becoming stronger while feeling calmer. Building discipline while maintaining balance. Taking care of your body while also taking care of your mind.",
  "My goal is for every OAK7 session to become a small moment you dedicate entirely to yourself. Whether you have 15 minutes or an hour, I want movement to feel like something that adds to your life rather than another obligation on your schedule.",
  "Because I believe that when movement becomes something you genuinely want to return to, rather than something you force yourself to do, it has the power to become part of your lifestyle.",
];

const CREDENTIALS = [
  { icon: "book-open" as const, text: "BSc Psychology • MSc Clinical Psychology (final stage)" },
  { icon: "award" as const, text: "Pilates Mat Class Basic — PILATESwiss, Switzerland" },
  { icon: "heart" as const, text: "Mind & body approach to wellbeing" },
];

export default function AboutScreen() {
  const router = useRouter();
  const { photo } = useAppPhotos();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();

  return (
    <View style={styles.container} testID="about-screen">
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10} testID="about-back-btn">
          <Feather name="arrow-left" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t("aboutMe")}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.hero}>
          <Image source={photo("about")} style={styles.heroImg} contentFit="cover" contentPosition="top" />
          <View style={styles.heroText}>
            <Oak7Text style={styles.heroKicker}>OAK7 PILATES STUDIO</Oak7Text>
            <Text style={styles.heroTitle}>{"Hi, I'm Donika 🤍"}</Text>
            <Oak7Text style={styles.heroSub}>Psychologist • Pilates instructor • Founder of OAK7</Oak7Text>
          </View>
        </View>

        <View style={styles.credCard}>
          {CREDENTIALS.map((c) => (
            <View key={c.text} style={styles.credRow}>
              <View style={styles.credIcon}>
                <Feather name={c.icon} size={14} color={colors.taupe} />
              </View>
              <Text style={styles.credText}>{c.text}</Text>
            </View>
          ))}
        </View>

        <View style={{ paddingHorizontal: 20 }}>
          {PARAGRAPHS.map((p, i) => (
            <Oak7Text key={i} style={styles.para}>
              {p}
            </Oak7Text>
          ))}
        </View>

        <View style={styles.quote}>
          <Text style={styles.quoteMark}>“</Text>
          <Text style={styles.quoteText}>
            Move with intention.{"\n"}Live with balance.{"\n"}Take care of your mind and your body.
          </Text>
          <Oak7Text style={styles.quoteSign}>Welcome to OAK7. 🤍</Oak7Text>
        </View>
      </ScrollView>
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
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontFamily: font.serif, fontSize: 20, color: colors.heading },

  hero: { marginHorizontal: 20, borderRadius: radius.xl, overflow: "hidden", backgroundColor: colors.card },
  heroImg: { width: "100%", height: 240, backgroundColor: colors.chip },
  heroText: { padding: 18 },
  heroKicker: { fontFamily: font.family, fontSize: 9.5, fontWeight: "700", letterSpacing: 1.4, color: colors.taupe },
  heroTitle: { fontFamily: font.serif, fontSize: 27, color: colors.heading, marginTop: 8 },
  heroSub: { fontFamily: font.family, fontSize: 12.5, color: colors.sub, marginTop: 5 },

  credCard: {
    marginHorizontal: 20,
    marginTop: 14,
    backgroundColor: colors.sheet,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 12,
  },
  credRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  credIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.roseTint,
    alignItems: "center",
    justifyContent: "center",
  },
  credText: { flex: 1, fontFamily: font.family, fontSize: 12.5, color: colors.text, lineHeight: 18 },

  para: { fontFamily: font.family, fontSize: 14, lineHeight: 23, color: colors.text, marginTop: 16 },

  quote: {
    margin: 20,
    marginTop: 26,
    backgroundColor: colors.chip,
    borderRadius: radius.xl,
    padding: 22,
    alignItems: "center",
  },
  quoteMark: { fontFamily: font.serif, fontSize: 40, color: colors.primary, lineHeight: 44 },
  quoteText: { fontFamily: font.serif, fontSize: 19, color: colors.heading, textAlign: "center", lineHeight: 30 },
  quoteSign: { fontFamily: font.family, fontSize: 13, color: colors.taupe, marginTop: 14 },
}));
