import { useEffect, useState, type ReactNode } from "react";
import { Anchor, Badge, Card, Group, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { appIconUrl, bundledCatalogue, loadPopuriApps, otherApps, PLATFORM_LABELS, type PlatformKey, type PopuriCatalogue } from "../apps";

export interface PopuriCreditsProps {
  /** Id of the app showing the page (from apps.json); it is left out of "More from Popuri". */
  currentAppId: string;
  /** App-specific credits (libraries, contributors, licences), shown above the catalogue. */
  children?: ReactNode;
  /** Opens links; Electron apps pass a function that calls shell.openExternal. */
  openLink?: (url: string) => void;
}

const storage = typeof localStorage !== "undefined" ? localStorage : undefined;

/** Credits page: the app's own credits, then every other Popuri app with its platforms. */
export function PopuriCredits({ currentAppId, children, openLink }: PopuriCreditsProps) {
  const [catalogue, setCatalogue] = useState<PopuriCatalogue>(bundledCatalogue);
  useEffect(() => {
    let alive = true;
    loadPopuriApps({ store: storage }).then((c) => alive && setCatalogue(c));
    return () => {
      alive = false;
    };
  }, []);

  const current = catalogue.apps.find((a) => a.id === currentAppId);
  const linkProps = (url: string) =>
    openLink
      ? { href: url, onClick: (e: React.MouseEvent) => (e.preventDefault(), openLink(url)) }
      : { href: url, target: "_blank", rel: "noreferrer" };

  return (
    <Stack gap="xl" p="md" maw={960} mx="auto">
      <Stack gap={4}>
        <Title order={1}>Credits</Title>
        <Text c="dimmed">
          {current?.name ?? "This app"} is made by{" "}
          <Anchor {...linkProps(catalogue.publisher.url)}>{catalogue.publisher.name}</Anchor>.
        </Text>
      </Stack>
      {children}
      <Stack gap="sm">
        <Title order={2}>More from Popuri</Title>
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="md">
          {otherApps(catalogue, currentAppId).map((app) => (
            <Card key={app.id} withBorder padding="md" bg="dark.6">
              <Stack gap="xs">
                <Group gap="sm" wrap="nowrap">
                  {appIconUrl(app) && <img src={appIconUrl(app)} alt="" width={44} height={44} style={{ display: "block", flexShrink: 0 }} />}
                  <Title order={3} size="h4">
                    {app.name}
                  </Title>
                </Group>
                <Text size="sm" c="dimmed">
                  {app.tagline}
                </Text>
                <Group gap={6}>
                  {(Object.keys(app.platforms) as PlatformKey[]).map((p) => {
                    const url = app.platforms[p];
                    const badge = (
                      <Badge key={p} variant={url ? "filled" : "outline"} color={url ? "brand" : "gray"} radius={0}>
                        {PLATFORM_LABELS[p]}
                        {url ? "" : " · soon"}
                      </Badge>
                    );
                    return url ? (
                      <Anchor key={p} {...linkProps(url)} underline="never">
                        {badge}
                      </Anchor>
                    ) : (
                      badge
                    );
                  })}
                </Group>
              </Stack>
            </Card>
          ))}
        </SimpleGrid>
      </Stack>
    </Stack>
  );
}
