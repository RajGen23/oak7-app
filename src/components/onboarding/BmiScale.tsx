import React from "react";
import { Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { font, themedStyles } from "@/src/theme";

const MIN = 16;
const MAX = 40;

export default function BmiScale({ bmi }: { bmi: number }) {
  const clamped = Math.min(Math.max(bmi, MIN), MAX);
  const pct = ((clamped - MIN) / (MAX - MIN)) * 100;

  return (
    <View>
      <View style={styles.bubbleRow}>
        <View style={[styles.bubbleWrap, { left: `${pct}%` }]}>
          <View style={styles.bubble}>
            <Text style={styles.bubbleText}>{bmi.toFixed(1)}</Text>
          </View>
          <View style={styles.bubbleTip} />
        </View>
      </View>

      <View style={styles.barWrap}>
        <Svg width="100%" height={10}>
          <Defs>
            <LinearGradient id="bmiGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#8FC9D4" />
              <Stop offset="0.22" stopColor="#A8CE9C" />
              <Stop offset="0.42" stopColor="#C6D08A" />
              <Stop offset="0.6" stopColor="#EFC178" />
              <Stop offset="0.78" stopColor="#E9A07C" />
              <Stop offset="1" stopColor="#DE7E72" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="10" rx="5" fill="url(#bmiGrad)" />
        </Svg>
        <View style={[styles.marker, { left: `${pct}%` }]} />
      </View>

      <View style={styles.ticks}>
        {["16", "18.5", "25", "30", "40"].map((t) => (
          <Text key={t} style={styles.tick}>
            {t}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  bubbleRow: { height: 34, position: "relative" },
  bubbleWrap: { position: "absolute", alignItems: "center", marginLeft: -26, width: 52 },
  bubble: { backgroundColor: colors.heading, borderRadius: 9, paddingHorizontal: 9, paddingVertical: 4 },
  bubbleText: { fontFamily: font.family, fontSize: 12, fontWeight: "700", color: "#FFF" },
  bubbleTip: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: colors.heading,
  },
  barWrap: { position: "relative", justifyContent: "center" },
  marker: {
    position: "absolute",
    marginLeft: -7,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#F7F3E8",
    borderWidth: 3,
    borderColor: colors.heading,
  },
  ticks: { flexDirection: "row", justifyContent: "space-between", marginTop: 8 },
  tick: { fontFamily: font.family, fontSize: 10.5, color: colors.sub },
}));
