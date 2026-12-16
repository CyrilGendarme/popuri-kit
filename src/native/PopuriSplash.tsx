import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View, type ImageSourcePropType } from "react-native";
import { appIcons } from "../apps";
import { nativeTheme as t } from "./theme";

export interface PopuriSplashProps {
  appName: string;
  /** Hide once true (fonts loaded, store rehydrated...). Shown at least `minMs`. */
  ready: boolean;
  minMs?: number;
  /** Catalogue id: shows the app's icon instead of the spinning record. */
  appId?: string;
  /** Icon image, overrides `appId` (e.g. require("./assets/icon.png")). */
  icon?: ImageSourcePropType;
}

/**
 * Animated launch screen shown right after the native splash (expo-splash-screen, background
 * #111111): call SplashScreen.hideAsync() once this is mounted so the hand-over is seamless.
 */
export function PopuriSplash({ appName, ready, minMs = 900, appId, icon }: PopuriSplashProps) {
  const iconSource = icon ?? (appId && appIcons[appId] ? { uri: appIcons[appId] } : undefined);
  const spin = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const [minElapsed, setMinElapsed] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return;
      loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 1800, easing: Easing.linear, useNativeDriver: true }));
      loop.start();
    });
    const timer = setTimeout(() => setMinElapsed(true), minMs);
    return () => {
      loop?.stop();
      clearTimeout(timer);
    };
  }, [minMs, spin]);

  useEffect(() => {
    if (!ready || !minElapsed) return;
    Animated.timing(opacity, { toValue: 0, duration: 320, useNativeDriver: true }).start(() => setGone(true));
  }, [ready, minElapsed, opacity]);

  if (gone) return null;
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity }]} accessibilityLabel={`${appName} is loading`}>
      {iconSource ? (
        <Animated.Image source={iconSource} style={[styles.icon, { transform: [{ scale: spin.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.94, 1] }) }] }]} />
      ) : (
      <Animated.View style={[styles.record, { transform: [{ rotate }] }]}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.groove, { width: 88 - i * 12, height: 88 - i * 12, borderRadius: 44 - i * 6 }]} />
        ))}
        <View style={styles.label}>
          <View style={styles.hole} />
        </View>
      </Animated.View>
      )}
      <Text style={styles.title}>{appName}</Text>
      <Text style={styles.by}>by Popuri</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: t.colors.bg, alignItems: "center", justifyContent: "center", gap: t.spacing.lg, zIndex: 1000 },
  icon: { width: 112, height: 112 },
  record: { width: 96, height: 96, borderRadius: 48, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, alignItems: "center", justifyContent: "center" },
  groove: { position: "absolute", borderWidth: 1, borderColor: t.colors.bg },
  label: { width: 34, height: 34, borderRadius: 17, backgroundColor: t.colors.accent, alignItems: "center", justifyContent: "center" },
  hole: { width: 4, height: 4, borderRadius: 2, backgroundColor: t.colors.bg },
  title: { ...t.text.title, fontSize: 34, letterSpacing: 3.4 },
  by: { fontFamily: t.fonts.text, fontSize: 12, color: t.colors.textDim, letterSpacing: 2.4, textTransform: "uppercase" },
});
