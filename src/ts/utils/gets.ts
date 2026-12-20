import { ActorUUID } from "@common/documents/_module.mjs";
import { MODULE_ID } from "../constants.ts";
import { Flags } from "./flags.ts";
import { findExistingIncrementEffectIds } from "./finds.ts";
import { findLeveledEffectsHandler } from "../effects/mapping.ts";

/**
 * Gets all UUIDs for selected or targeted tokens
 *
 * @param isPrioritizeTargets If true, will grab actor UUIDs by target instead of by controlled
 * @returns list of actor UUIDs for selected or targeted tokens
 */
function getActorUuids(isPrioritizeTargets: boolean): ActorUUID[] {
    if (isPrioritizeTargets && game.user.targets.size !== 0) {
        // Start with targets if prioritized
        return actorUuidsOf(Array.from(game.user.targets));
    } else if (canvas.tokens.controlled.length !== 0) {
        // Use controlled tokens if targets aren't prioritized
        return actorUuidsOf(canvas.tokens.controlled);
    } else if (game.user.targets.size !== 0) {
        // Use targets if not prioritized and no controlled tokens
        return actorUuidsOf(Array.from(game.user.targets));
    } else if (game.user.character) {
        // Use the default character for the user
        return [game.user.character.uuid as ActorUUID];
    } else {
        return [];
    }
}

function actorUuidsOf(tokens: { actor: Actor | null }[]): ActorUUID[] {
    return tokens.flatMap((token) => (token.actor ? [token.actor.uuid] : []));
}

const PREFERRED_ITEM_TYPES: Record<string, string> = {
    dnd5e: "weapon",
};

function getItemType(): string {
    const types = Object.keys(CONFIG.Item.typeLabels);

    const preferredType = PREFERRED_ITEM_TYPES[game.system.id];
    if (preferredType && types.includes(preferredType)) {
        return preferredType;
    }

    // Use the last type in the list because the first is usually "base" and that can be problematic
    return types[types.length - 1] ?? "";
}

function getApi(): EffectInterface {
    return (game.modules.get(MODULE_ID) as unknown as ConvenientEffectsModule).api;
}

function isStackableDae({ effectName, effect }: { effectName?: string; effect: ActiveEffect<any> }): boolean {
    if (!effectName) return false;

    const startsWithName = effect.name.startsWith(effectName);
    const stackableFlag = Flags.getStackableDae(effect);
    return (
        startsWithName &&
        (stackableFlag === "multi" || stackableFlag === "count" || stackableFlag === "countDeleteDecrement")
    );
}

function isEffectIncrementable(effect: ActiveEffect<any>): boolean {
    const isBackup = Flags.isBackup(effect) ?? false;
    const incrementIds = findExistingIncrementEffectIds(effect, { backup: isBackup });
    return incrementIds.length > 0 || !!findLeveledEffectsHandler()?.isLeveled(effect);
}

export { getActorUuids, getItemType, getApi, isStackableDae, isEffectIncrementable };
