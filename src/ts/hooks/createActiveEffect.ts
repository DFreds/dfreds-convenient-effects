import { renderAppIfOpen } from "../ui/render-app-if-open.ts";
import { Flags } from "../utils/flags.ts";
import { Listener } from "./index.ts";

/**
 * Re-renders the convenient effects app if a convenient effect is created
 */
const CreateActiveEffect: Listener = {
    listen(): void {
        Hooks.on("createActiveEffect", (activeEffect: any, _metadata: any, _userId: any) => {
            const effect = activeEffect as ActiveEffect<any>;

            const isConvenient =
                Flags.isConvenient(effect) && effect.parent instanceof Item && Flags.isConvenient(effect.parent);
            const isLinkedStatusEffect =
                effect.parent instanceof Item && Flags.isStatusEffect(effect.parent) && !!Flags.getCeEffectId(effect);

            if (isConvenient || isLinkedStatusEffect) {
                renderAppIfOpen();
            }
        });
    },
};

export { CreateActiveEffect };
