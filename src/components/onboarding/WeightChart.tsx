import React from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Polyline, Rect } from "react-native-svg";
import { colors, font, themedStyles } from "@/src/theme";

type Point = { week: number; weight: number };

const W = 300;
const H = 150;
const PAD_L = 8;
const PAD_B = 4;

export default function WeightChart({ points, labels }: { points: Point[]; labels: string[] }) {
  const weights = points.map((p) => p.weight);
  const max = Math.ceil(Math.max(...weights) + 3);
  const min = Math.floor(Math.min(...weights) - 7);
  const range = Math.max(max - min, 1);

  const x = (i: number) => PAD_L + (i * (W - PAD_L * 2)) / Math.max(points.length - 1, 1);
  const y = (v: number) => H - PAD_B - ((v - min) / range) * (H - PAD_B - 18);

  // Healthy band ~ 18.5-24.9 BMI band approximated around goal weight
  const bandTop = y(points[points.length - 1].weight + 3);
  const bandBottom = y(points[points.length - 1].weight - 3);

  const poly = points.map((p, i) => `${x(i)},${y(p.weight)}`).join(" ");
  const ticks = [max, Math.round(min + range * 0.66), Math.round(min + range * 0.33), min];

  return (
    <View>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={styles.legendLine} />
          <Text style={styles.legendText}>{labels[0]}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.legendDash} />
          <Text style={styles.legendText}>{labels[1]}</Text>
        </View>
      </View>

      <View style={styles.chartRow}>
        <View style={styles.yAxis}>
          {ticks.map((t) => (
            <Text key={t} style={styles.axisText}>
              {t}
            </Text>
          ))}
        </View>
        <View style={{ flex: 1 }}>
          <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
            <Rect x={0} y={bandTop} width={W} height={Math.max(bandBottom - bandTop, 4)} fill={colors.chip} rx={4} />
            <Line x1={0} y1={bandTop} x2={W} y2={bandTop} stroke={colors.borderStrong} strokeDasharray="4 4" strokeWidth={1} />
            <Line x1={0} y1={bandBottom} x2={W} y2={bandBottom} stroke={colors.borderStrong} strokeDasharray="4 4" strokeWidth={1} />
            <Polyline points={poly} fill="none" stroke={colors.primary} strokeWidth={2.2} />
            {points.map((p, i) => (
              <Circle key={p.week} cx={x(i)} cy={y(p.weight)} r={3.4} fill="#FFF" stroke={colors.primary} strokeWidth={2} />
            ))}
          </Svg>
          <View style={styles.valueRow} pointerEvents="none">
            {points.map((p) => (
              <Text key={p.week} style={styles.valueText}>
                {p.weight}
              </Text>
            ))}
          </View>
          <View style={styles.xAxis}>
            {points.map((p, i) => (
              <Text key={p.week} style={styles.axisText}>
                {i === 0 ? labels[2] : `${labels[3]} ${p.week}${i === points.length - 1 ? "+" : ""}`}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  legendRow: { flexDirection: "row", gap: 14, justifyContent: "flex-end", marginBottom: 14 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendLine: { width: 16, height: 2, backgroundColor: colors.primary, borderRadius: 1 },
  legendDash: { width: 16, height: 1, borderTopWidth: 1, borderTopColor: colors.borderStrong, borderStyle: "dashed" },
  legendText: { fontFamily: font.family, fontSize: 9.5, color: colors.sub },
  chartRow: { flexDirection: "row", gap: 6 },
  yAxis: { justifyContent: "space-between", paddingBottom: 22, width: 22 },
  axisText: { fontFamily: font.family, fontSize: 9, color: colors.sub },
  valueRow: { position: "absolute", top: 14, left: 0, right: 0, flexDirection: "row", justifyContent: "space-between" },
  valueText: { fontFamily: font.family, fontSize: 9, color: colors.text, fontWeight: "600" },
  xAxis: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
}));
