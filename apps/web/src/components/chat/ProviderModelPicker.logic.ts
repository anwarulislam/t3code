import {
  ANTIGRAVITY_DEFAULT_MODEL,
  type ProviderDriverKind,
  type ProviderInstanceId,
} from "@t3tools/contracts";

import { isProviderInstancePickerReady, type ProviderInstanceEntry } from "../../providerInstances";
import type { ModelEsque } from "./providerIconUtils";

/** Whether a started thread, tied to one provider and its continuation, can move to this instance. */
export function allowedByProviderLock(
  entry: Pick<ProviderInstanceEntry, "driverKind" | "continuationGroupKey">,
  lockedProvider: ProviderDriverKind | null,
  lockedContinuationGroupKey: string | null | undefined,
): boolean {
  if (lockedProvider === null) return true;
  if (entry.driverKind !== lockedProvider) return false;
  if (!lockedContinuationGroupKey) return true;
  return entry.continuationGroupKey === lockedContinuationGroupKey;
}

export interface ModelChoiceGroup {
  readonly entry: ProviderInstanceEntry;
  readonly models: ReadonlyArray<ModelEsque>;
}

/** The models a pick can switch to right now, by provider instance. */
export function deriveModelChoices(input: {
  readonly instanceEntries: ReadonlyArray<ProviderInstanceEntry>;
  readonly modelOptionsByInstance: ReadonlyMap<ProviderInstanceId, ReadonlyArray<ModelEsque>>;
  readonly lockedProvider: ProviderDriverKind | null;
  readonly lockedContinuationGroupKey: string | null;
  readonly getModelDisabledReason: (instanceId: ProviderInstanceId, model: string) => string | null;
}): ReadonlyArray<ModelChoiceGroup> {
  return input.instanceEntries.flatMap((entry) => {
    if (
      !isProviderInstancePickerReady(entry) ||
      !allowedByProviderLock(entry, input.lockedProvider, input.lockedContinuationGroupKey)
    ) {
      return [];
    }
    const models = (input.modelOptionsByInstance.get(entry.instanceId) ?? []).filter(
      (model) =>
        !model.isUnavailable &&
        !(entry.driverKind === "antigravity" && model.slug === ANTIGRAVITY_DEFAULT_MODEL) &&
        input.getModelDisabledReason(entry.instanceId, model.slug) === null,
    );
    return models.length > 0 ? [{ entry, models }] : [];
  });
}

/** Keeps a hidden model visible while its provider is locked or turned off. */
export function retainedModelWhileProviderLocked(
  entry: {
    readonly driverKind: ProviderDriverKind;
    readonly enabled: boolean;
    readonly isAvailable: boolean;
    readonly models: ReadonlyArray<Pick<ModelEsque, "slug" | "name" | "shortName" | "subProvider">>;
  } | null,
  model: string,
): ModelEsque | undefined {
  if (!entry || (entry.enabled && entry.isAvailable) || !model) return undefined;
  if (entry.driverKind === "opencode" || entry.driverKind === "antigravity") return undefined;
  return entry.models.find((candidate) => candidate.slug === model) ?? { slug: model, name: model };
}
