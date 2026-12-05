import type { IconName } from "@devdigest/ui";

export const TABS: readonly { key: "config" | "preview"; icon: IconName }[] = [
  { key: "config", icon: "Settings" },
  { key: "preview", icon: "Eye" },
];
