import { gravestoneFuncPathTracker } from "../gravestone_death_path/functions/deathPath/tracking";
import { system } from "@minecraft/server";
let enabledLoop = false;
const enabledFunctions = {
    gravestonePathTracker: false
};
function loop(tick) {
    if (enabledLoop == false)
        return;
    if (enabledFunctions.gravestonePathTracker && tick == 19)
        gravestoneFuncPathTracker.update();
    system.run(() => { loop(tick == 19 ? 0 : tick + 1); });
}
export function addToGlobalLoop(type) {
    enabledFunctions[type] = true;
    if (enabledLoop == false) {
        enabledLoop = true;
        loop(0);
    }
}
export function removeFromGlobalLoop(type) {
    enabledFunctions[type] = false;
    const values = Object.values(enabledFunctions);
    let disable = true;
    for (let i = 0, len = values.length; i < len; i++) {
        if (values[i] == true) {
            disable = false;
            break;
        }
    }
    if (disable)
        enabledLoop = false;
}
