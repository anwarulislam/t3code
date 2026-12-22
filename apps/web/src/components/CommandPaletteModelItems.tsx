import { T, useGT } from "gt-react";
import { BoxIcon } from "lucide-react";
import { useLayoutEffect, useState } from "react";

import { useComposerHandleContext } from "../composerHandleContext";
import { shouldShowInstanceBadge } from "../providerInstances";
import type { ComposerModelChoices } from "./chat/ChatComposer";
import { modelPickerModelKey } from "./chat/modelPickerKeys";
import { ProviderInstanceIcon } from "./chat/ProviderInstanceIcon";
import { getDisplayModelName } from "./chat/providerIconUtils";
import {
  ADDON_ICON_CLASS,
  ITEM_ICON_CLASS,
  type CommandPaletteSubmenuItem,
} from "./CommandPalette.logic";
import { toastManager } from "./ui/toast";

/** Switches the open chat's model. Null when no composer is on screen or it offers no model. */
export function useCommandPaletteModelItem(): CommandPaletteSubmenuItem | null {
  const gt = useGT();
  const composerHandleRef = useComposerHandleContext();
  const [choices, setChoices] = useState<ComposerModelChoices | null>(null);
  // The composer checks a pick again, so one read per palette session is enough.
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the choices live behind the composer's imperative handle, which render cannot read
  useLayoutEffect(() => {
    setChoices(composerHandleRef?.current?.getModelChoices() ?? null);
  }, [composerHandleRef]);
  if (choices === null || choices.groups.length === 0) return null;

  const { groups, current } = choices;
  const entries = groups.map((group) => group.entry);
  return {
    kind: "submenu",
    value: "action:change-model",
    searchTerms: ["change model", "switch model", "select model", "provider", "llm"],
    title: gt`Change model`,
    icon: <BoxIcon className={ITEM_ICON_CLASS} />,
    addonIcon: <BoxIcon className={ADDON_ICON_CLASS} />,
    shortcutCommand: "modelPicker.toggle",
    groups: groups.map(({ entry, models }) => ({
      value: `models:${entry.instanceId}`,
      label: entry.displayName,
      items: models.map((model) => {
        const name = getDisplayModelName(model);
        return {
          kind: "action",
          value: modelPickerModelKey(entry.instanceId, model.slug),
          title: name,
          description: model.subProvider
            ? `${entry.displayName} · ${model.subProvider}`
            : entry.displayName,
          searchTerms: [
            name,
            model.slug,
            entry.displayName,
            ...(model.shortName ? [model.shortName] : []),
            ...(model.subProvider ? [model.subProvider] : []),
          ],
          icon: (
            <ProviderInstanceIcon
              driverKind={entry.driverKind}
              displayName={entry.displayName}
              accentColor={entry.accentColor}
              acpRegistryAgentId={entry.acpRegistryAgentId}
              acpRegistryIconUrl={entry.acpRegistryIconUrl}
              showBadge={shouldShowInstanceBadge(entry, entries)}
              size="compact"
              iconClassName="size-4"
            />
          ),
          ...(model.isLegacy ? { secondary: true } : {}),
          ...(current?.instanceId === entry.instanceId && current.model === model.slug
            ? {
                titleTrailingContent: (
                  <span className="text-xs text-muted-foreground/70">
                    <T context="the model in use now">Current</T>
                  </span>
                ),
              }
            : {}),
          run: async () => {
            if (composerHandleRef?.current?.selectModel(entry.instanceId, model.slug)) return;
            toastManager.add({
              type: "warning",
              title: gt`This model is no longer available`,
            });
          },
        };
      }),
    })),
  };
}
