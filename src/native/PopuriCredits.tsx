import { useEffect, useState, type ReactNode } from "react";
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { appIconUrl, bundledCatalogue, loadPopuriApps, otherApps, PLATFORM_LABELS, type KeyValueStore, type PlatformKey, type PopuriCatalogue } from "../apps";
import { nativeTheme as t } from "./theme";

export interface PopuriCreditsProps {
  currentAppId: string;
  /** App-specific credits, shown above the catalogue. */
  children?: ReactNode;
  /** e.g. AsyncStorage, to cache the catalogue between launches. */
  store?: KeyValueStore;
}

/** Credits screen: the app's own credits, then every other Popuri app with its platforms. */
export function PopuriCredits({ currentAppId, children, store }: PopuriCreditsProps) {
  const [catalogue, setCatalogue] = useState<PopuriCatalogue>(bundledCatalogue);
  useEffect(() => {
    let alive = true;
    loadPopuriApps({ store }).then((c) => alive && setCatalogue(c));
    return () => {
      alive = false;
    };
  }, [store]);
  const current = catalogue.apps.find((a) => a.id === currentAppId);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={t.text.title}>Credits</Text>
      <Text style={t.text.dim}>
        {current?.name ?? "This app"} is made by{" "}
        <Text style={styles.link} onPress={() => Linking.openURL(catalogue.publisher.url)}>
          {catalogue.publisher.name}
        </Text>
        .
      </Text>
      {children}
      <Text style={[t.text.heading, styles.section]}>More from Popuri</Text>
      {otherApps(catalogue, currentAppId).map((app) => (
        <View key={app.id} style={styles.card}>
          <View style={styles.cardHead}>
            {appIconUrl(app) && <Image source={{ uri: appIconUrl(app) }} style={styles.icon} accessibilityIgnoresInvertColors />}
            <Text style={t.text.heading}>{app.name}</Text>
          </View>
          <Text style={t.text.dim}>{app.tagline}</Text>
          <View style={styles.badges}>
            {(Object.keys(app.platforms) as PlatformKey[]).map((p) => {
              const url = app.platforms[p];
              return (
                <Pressable
                  key={p}
                  disabled={!url}
                  onPress={() => url && Linking.openURL(url)}
                  accessibilityRole={url ? "link" : "text"}
                  style={({ pressed }) => [styles.badge, url ? styles.badgeOn : styles.badgeOff, pressed && { backgroundColor: t.colors.accentDim }]}
                >
                  <Text style={[styles.badgeText, !url && { color: t.colors.textDim }]}>
                    {PLATFORM_LABELS[p]}
                    {url ? "" : " · soon"}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  content: { padding: t.spacing.lg, gap: t.spacing.md },
  section: { marginTop: t.spacing.lg },
  link: { color: t.colors.accentText, textDecorationLine: "underline" },
  card: { backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, padding: t.spacing.md, gap: t.spacing.xs },
  cardHead: { flexDirection: "row", alignItems: "center", gap: t.spacing.sm },
  icon: { width: 44, height: 44 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: t.spacing.xs, marginTop: t.spacing.xs },
  badge: { paddingHorizontal: t.spacing.sm, paddingVertical: 4, borderWidth: 1 },
  badgeOn: { backgroundColor: t.colors.accent, borderColor: t.colors.accent },
  badgeOff: { borderColor: t.colors.border },
  badgeText: { fontFamily: t.fonts.textBold, fontSize: 12, color: t.colors.textBright, textTransform: "uppercase" },
});
