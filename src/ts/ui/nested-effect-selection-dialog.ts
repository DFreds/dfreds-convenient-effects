import { Flags } from "../utils/flags.ts";
import { notEmpty } from "../utils/types.ts";
import { getApi } from "../utils/gets.ts";
import { ActiveEffectSource } from "@common/documents/active-effect.mjs";

const { DialogV2 } = foundry.applications.api;
const { renderTemplate } = foundry.applications.handlebars;

/**
 * Asks the user which nested effect to use
 *
 * @param effectData - the parent effect data
 * @returns the chosen nested effect, null if the user closed the dialog, or undefined if none of the nested effects exist
 */
async function getNestedEffectSelection(
    effectData: PreCreate<ActiveEffectSource>,
): Promise<PreCreate<ActiveEffectSource> | null | undefined> {
    const nestedEffectIds = Flags.getNestedEffectIds(effectData) ?? [];
    const nestedEffects = nestedEffectIds
        .map((id) => {
            return getApi().findEffect({ effectId: id })?.toObject();
        })
        .filter(notEmpty);

    if (nestedEffects.length === 0) return undefined;

    const choices = nestedEffects.map((nestedEffect) => ({
        id: Flags.getCeEffectId(nestedEffect),
        name: nestedEffect.name,
    }));

    const content = await renderTemplate("modules/dfreds-convenient-effects/templates/nested-effects-dialog.hbs", {
        parentEffect: effectData,
        nestedEffects,
        choices,
        default: choices[0].id,
    });

    const choice = (await DialogV2.prompt({
        id: "nested-effect-selection-dialog",
        window: {
            title: effectData.name,
            icon: "fa-solid fa-trees",
            resizable: true,
        },
        position: {
            width: 480,
        },
        close: () => {
            return null;
        },
        content,
        ok: {
            action: "ok",
            label: "ConvenientEffects.SelectEffect",
            icon: "fa-solid fa-check",
            callback: async (_event, _button, dialog) => {
                const select = dialog.element.querySelector<HTMLSelectElement>('select[name="effect-choice"]');
                return select?.value ?? null;
            },
            default: true,
        },
    })) as string | null;
    if (choice === null) return null;

    return nestedEffects.find((nestedEffect) => Flags.getCeEffectId(nestedEffect) === choice);
}

export { getNestedEffectSelection };
