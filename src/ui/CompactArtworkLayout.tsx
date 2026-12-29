import React, { type PropsWithChildren, useState } from "react";
import { View } from "react-native";
import { color, useLayout } from "./kit";
import { radius, size, space } from "./theme";

/**
 * Keep a short summary alongside the artwork; long or variable content flows
 * below both columns so it never reserves an empty image-sized column.
 */
export function CompactArtworkLayout({ artwork, summary, children }: PropsWithChildren<{
  artwork: React.ReactNode;
  summary: React.ReactNode;
}>) {
  const { inner, fontScale } = useLayout();
  const [measured, setMeasured] = useState<number>();
  const width = measured ?? inner;
  const horizontal = width / Math.max(fontScale, 1) >= 270;
  const artworkWidth = horizontal ? Math.min(180, Math.max(88, width * 0.34)) : undefined;
  return <View onLayout={event => setMeasured(event.nativeEvent.layout.width)} style={{ gap: space.sm }}>
    <View style={{ flexDirection: horizontal ? "row" : "column", alignItems: "flex-start", gap: space.sm }}>
      <View style={{ width: artworkWidth ?? "100%", aspectRatio: size.artwork,
        borderRadius: radius.small, overflow: "hidden", backgroundColor: color.elevated }}>
        {artwork}
      </View>
      <View style={{ flex: horizontal ? 1 : undefined, minWidth: 0, alignSelf: horizontal ? "center" : "stretch", gap: space.micro }}>
        {summary}
      </View>
    </View>
    {children}
  </View>;
}
