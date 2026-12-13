import React from "react";
import { View } from "react-native";
import { Image } from "expo-image";

const DUMBBELL = require("../../assets/images/dumbbell.png");

type Props = { size?: number; faded?: boolean };

/** Dumbbell streak symbol — the male-theme counterpart of the OAK7 flower. */
export default function Dumbbell({ size = 44, faded = false }: Props) {
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Image
        source={DUMBBELL}
        style={{ width: size, height: size * 0.62, opacity: faded ? 0.3 : 1 }}
        contentFit="contain"
        transition={0}
      />
    </View>
  );
}
