import React from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import { colors, isMaleTheme } from "@/src/theme";
import Dumbbell from "./Dumbbell";

const FLOWER = require("../../assets/images/flower.png");

type Props = {
  size?: number;
  faded?: boolean;
  /** Soft pink glow behind the flower so white petals stand out on light backgrounds */
  withBackground?: boolean;
  /** Larger halo for hero displays */
  withHalo?: boolean;
};

/**
 * OAK7 signature white flower — rendered from the brand flower artwork.
 * Male-themed members see a dumbbell instead.
 */
export default function WhiteFlower({
  size = 44,
  faded = false,
  withBackground = true,
  withHalo = false,
}: Props) {
  if (isMaleTheme()) return <Dumbbell size={size} faded={faded} />;

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      {withHalo && (
        <View
          style={{
            position: "absolute",
            width: size * 1.18,
            height: size * 1.18,
            borderRadius: size,
            backgroundColor: colors.roseTint,
            opacity: 0.45,
          }}
        />
      )}
      {withBackground && (
        <View
          style={{
            position: "absolute",
            width: size * 0.98,
            height: size * 0.98,
            borderRadius: size,
            backgroundColor: colors.chip,
            opacity: faded ? 0.5 : 0.85,
          }}
        />
      )}
      <Image
        source={FLOWER}
        style={{ width: size, height: size, opacity: faded ? 0.35 : 1 }}
        contentFit="contain"
        transition={0}
      />
    </View>
  );
}
