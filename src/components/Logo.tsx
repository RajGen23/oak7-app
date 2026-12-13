import React from "react";
import { Image } from "expo-image";
import { View } from "react-native";
import { themedStyles } from "@/src/theme";

// Aspect ratio matches source oak7-wordmark.png (1000x407 ≈ 2.46:1)
const LOGO_ASPECT = 1000 / 407;

const source = require("../../assets/images/oak7-wordmark.png");

export function Logo({ size = 36 }: { size?: number; color?: string }) {
  // `size` roughly represents the target text height; scale image accordingly.
  const height = size * 1.6;
  const width = height * LOGO_ASPECT;
  return (
    <View style={styles.wrap} testID="oak7-logo">
      <Image
        source={source}
        style={{ width, height }}
        contentFit="contain"
        // Ensures a pixel-perfect render on high-DPI
        cachePolicy="memory-disk"
      />
    </View>
  );
}

const styles = themedStyles(() => ({
  wrap: { alignItems: "center" },
}));
