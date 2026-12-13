import React, { useState } from "react";
import { LayoutChangeEvent, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming, Easing } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Path, Stop, Circle } from "react-native-svg";

type Point = { date: string; value: number };

/** Smooth area chart that draws itself in from left to right. */
export default function AreaChart({
  data,
  color,
  height = 140,
  delay = 300,
  testID,
}: {
  data: Point[];
  color: string;
  height?: number;
  delay?: number;
  testID?: string;
}) {
  const [width, setWidth] = useState(0);
  const reveal = useSharedValue(0);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w && w !== width) {
      setWidth(w);
      reveal.value = 0;
      reveal.value = withDelay(delay, withTiming(1, { duration: 1400, easing: Easing.out(Easing.cubic) }));
    }
  };
  const clip = useAnimatedStyle(() => ({ width: width * reveal.value }));

  const max = Math.max(1, ...data.map((d) => d.value));
  const pad = 8;
  const pts = data.map((d, i) => ({
    x: data.length > 1 ? (i / (data.length - 1)) * width : 0,
    y: pad + (1 - d.value / max) * (height - pad * 2),
  }));
  // Catmull-Rom -> cubic bezier for a soft curve
  let line = pts.length ? `M ${pts[0].x} ${pts[0].y}` : "";
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    line += ` C ${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6}, ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6}, ${p2.x} ${p2.y}`;
  }
  const area = pts.length ? `${line} L ${width} ${height} L 0 ${height} Z` : "";
  const last = pts[pts.length - 1];
  const gid = `g${color.replace("#", "")}`;

  return (
    <View style={{ height }} onLayout={onLayout} testID={testID}>
      <Animated.View style={[{ height, overflow: "hidden" }, clip]}>
        {width > 0 && (
          <Svg width={width} height={height}>
            <Defs>
              <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={color} stopOpacity={0.35} />
                <Stop offset="1" stopColor={color} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={area} fill={`url(#${gid})`} />
            <Path d={line} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" />
            {last && <Circle cx={last.x - 4} cy={last.y} r={5} fill={color} stroke="#FFFFFF" strokeWidth={2} />}
          </Svg>
        )}
      </Animated.View>
    </View>
  );
}
