import { Module } from "@client/packages/_module.mjs";
import { ActiveEffectSource } from "@client/documents/_module.mjs";
import { MODULE_IDS } from "../constants.ts";
import { Flags } from "./flags.ts";
import { notEmpty } from "./types.ts";

function findModuleById(moduleId: string): Module | undefined {
    return game.modules.get(moduleId);
}

/**
 * Gets the document object by the document UUID
 *
 * @param uuid The document UUID
 * @returns the document that was found via the UUID or undefined if not found
 */
async function findDocumentByUuid(uuid: string): Promise<Actor<any> | Item<any> | undefined> {
    const document = await fromUuid(uuid);

    if (!document) return undefined;

    if (document instanceof TokenDocument) {
        return document.actor ?? undefined;
    }

    if (document instanceof Actor) {
        return document;
    }

    if (document instanceof Item) {
        return document;
    }

    return undefined;
}

function findDocumentByUuidSync(uuid: string): Actor<any> | Item<any> | undefined {
    const document = fromUuidSync(uuid);

    if (!document) return undefined;

    if (document instanceof TokenDocument) {
        return document.actor ?? undefined;
    }

    if (document instanceof Actor) {
        return document;
    }

    if (document instanceof Item) {
        return document;
    }

    return undefined;
}

interface FindOptions {
    backup: boolean;
}

function findFolders({ backup }: FindOptions): Item<null>[] {
    return game.items
        .filter((folder) => {
            const isConvenient = Flags.isConvenient(folder) ?? false;
            const isBackup = Flags.isBackup(folder) ?? false;
            return isConvenient && backup === isBackup;
        })
        .sort((folderA, folderB) => {
            const nameA = folderA.name.toUpperCase(); // ignore upper and lowercase
            const nameB = folderB.name.toUpperCase(); // ignore upper and lowercase
            if (nameA < nameB) {
                return -1;
            }
            if (nameA > nameB) {
                return 1;
            }

            // names must be equal
            return 0;
        });
}

function findFolder(folderId: string, { backup }: FindOptions): Item<null> | undefined {
    return game.items.find((folder) => {
        const isConvenient = Flags.isConvenient(folder) ?? false;
        const isBackup = Flags.isBackup(folder) ?? false;
        return folder.id === folderId && isConvenient && backup === isBackup;
    });
}

function findAllEffects({ backup }: FindOptions): ActiveEffect<Item<null>>[] {
    return findFolders({ backup })
        .flatMap((folder) => findEffectsByFolder(folder.id, { backup }))
        .sort((effectA, effectB) => {
            const nameA = effectA.name.toUpperCase(); // ignore upper and lowercase
            const nameB = effectB.name.toUpperCase(); // ignore upper and lowercase
            if (nameA < nameB) {
                return -1;
            }
            if (nameA > nameB) {
                return 1;
            }

            // names must be equal
            return 0;
        });
}

function findEffectsByFolder(folderId: string, { backup }: FindOptions): ActiveEffect<Item<null>>[] {
    const folder = findFolder(folderId, { backup });

    if (!folder) return [];

    return folder.effects
        .map((effect) => effect as ActiveEffect<Item<null>>)
        .filter((effect) => {
            return Flags.isConvenient(effect) && backup === Flags.isBackup(effect);
        })
        .sort((effectA, effectB) => {
            const nameA = effectA.name.toUpperCase(); // ignore upper and lowercase
            const nameB = effectB.name.toUpperCase(); // ignore upper and lowercase
            if (nameA < nameB) {
                return -1;
            }
            if (nameA > nameB) {
                return 1;
            }

            // names must be equal
            return 0;
        });
}

function findAllNestedEffectIds({ backup }: FindOptions): string[] {
    let nestedEffectIds = findAllEffects({ backup })
        .flatMap((effect) => Flags.getNestedEffectIds(effect))
        .filter(notEmpty);

    nestedEffectIds = [...new Set(nestedEffectIds)];

    return nestedEffectIds;
}

function findAllSubEffectIds({ backup }: FindOptions): string[] {
    let subEffectIds = findAllEffects({ backup })
        .flatMap((effect) => Flags.getSubEffectIds(effect))
        .filter(notEmpty);

    subEffectIds = [...new Set(subEffectIds)];

    return subEffectIds;
}

function findAllOtherEffectIds({ backup }: FindOptions): string[] {
    let otherEffectIds = findAllEffects({ backup })
        .flatMap((effect) => Flags.getOtherEffectIds(effect))
        .filter(notEmpty);

    otherEffectIds = [...new Set(otherEffectIds)];

    return otherEffectIds;
}

async function findEffectByUuid(uuid: string): Promise<ActiveEffect<any> | undefined> {
    const document = await fromUuid(uuid);

    if (!(document instanceof ActiveEffect)) return;

    return document as ActiveEffect<any>;
}

function findEffectByCeId(ceId: string, { backup }: FindOptions): ActiveEffect<any> | undefined {
    return findAllEffects({ backup }).find((effect) => {
        return Flags.getCeEffectId(effect) === ceId;
    });
}

function findIncrementParentOf(ceEffectId: string | undefined, { backup }: FindOptions): ActiveEffect<any> | undefined {
    if (!ceEffectId) return undefined;

    return findAllEffects({ backup }).find((effect) => {
        return Flags.getCeEffectId(effect) !== ceEffectId && Flags.getIncrementEffectIds(effect)?.includes(ceEffectId);
    });
}

function findExistingIncrementEffectIds(
    effect: ActiveEffect<any> | PreCreate<ActiveEffectSource>,
    { backup }: FindOptions = { backup: false },
): string[] {
    const ids = Flags.getIncrementEffectIds(effect);
    if (!ids || ids.length === 0) return [];

    const selfId = Flags.getCeEffectId(effect);
    const existingIds = new Set(findAllEffects({ backup }).map((existing) => Flags.getCeEffectId(existing)));

    return ids.filter((id) => Boolean(id) && id !== selfId && existingIds.has(id));
}

function findAllIncrementEffectIds({ backup }: FindOptions): string[] {
    let incrementEffectIds = findAllEffects({ backup }).flatMap((effect) => {
        const selfId = Flags.getCeEffectId(effect);
        return (Flags.getIncrementEffectIds(effect) ?? []).filter((id) => Boolean(id) && id !== selfId);
    });

    incrementEffectIds = [...new Set(incrementEffectIds)];

    return incrementEffectIds;
}

function findLinkedStatusEffect(ceEffectId: string | undefined): ActiveEffect<Item<any>> | undefined {
    if (!ceEffectId) return undefined;

    const statusEffectsModule = findModuleById(MODULE_IDS.STATUS_EFFECTS) as StatusEffectsModule | undefined;
    if (!statusEffectsModule?.active) return undefined;

    return statusEffectsModule.api
        ?.findStatusEffects()
        .find((statusEffect) => Flags.getCeEffectId(statusEffect) === ceEffectId);
}

export {
    findModuleById,
    findDocumentByUuid,
    findDocumentByUuidSync,
    findFolder,
    findFolders,
    findAllEffects,
    findEffectsByFolder,
    findAllNestedEffectIds,
    findAllSubEffectIds,
    findAllOtherEffectIds,
    findEffectByUuid,
    findEffectByCeId,
    findIncrementParentOf,
    findExistingIncrementEffectIds,
    findAllIncrementEffectIds,
    findLinkedStatusEffect,
};
