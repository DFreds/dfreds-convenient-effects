import { libWrapper } from "@static/lib/shim.ts";
import { Listener } from "./index.ts";
import { Flags } from "../utils/flags.ts";
import { notEmpty } from "../utils/types.ts";
import { createConvenientEffect, createConvenientItem } from "../utils/creates.ts";
import { MODULE_ID } from "../constants.ts";
import { ItemSource } from "@client/documents/_module.mjs";
import { getItemType } from "../utils/gets.ts";

const Setup: Listener = {
    listen(): void {
        Hooks.once("setup", () => {
            libWrapper.register(
                MODULE_ID,
                "ActiveEffect.prototype.isTemporary",
                function (this: ActiveEffect<any>, wrapped: (...args: any) => boolean, ...args: any) {
                    const result = wrapped(...args);
                    return result || !!Flags.isTemporary(this);
                },
                "WRAPPER",
            );

            libWrapper.register(
                MODULE_ID,
                "ActiveEffect.prototype.isExpiryTrackable",
                function (this: ActiveEffect<any>, wrapped: (...args: any) => boolean, ...args: any) {
                    const result = wrapped(...args);
                    const hasExpiryCondition = !!this.duration.expiry || Number.isFinite(this.duration.value);
                    return result && hasExpiryCondition;
                },
                "WRAPPER",
            );

            libWrapper.register(
                MODULE_ID,
                "Item.prototype.importFromJSON",
                async function (this: Item<any>, wrapped: (...args: any) => Promise<Item<any>>, ...args: any) {
                    // `this` is the item that will be replaced with data
                    // Only do our wrapper if importing into an existing convenient item
                    if (!Flags.isConvenient(this)) {
                        return wrapped(...args);
                    }

                    const [json] = args;

                    const item = Item.fromJSON(json).toObject() as PreCreate<ItemSource>;

                    // The exported item type may not exist in this system
                    item.type = getItemType();

                    const convenientItem = createConvenientItem({
                        item,
                    });
                    convenientItem.effects = convenientItem.effects?.filter(notEmpty).map((effect) => {
                        return createConvenientEffect({ effect });
                    });

                    const newJson = JSON.stringify(convenientItem, null, 2);
                    return wrapped(newJson);
                },
            );
        });
    },
};

export { Setup };
