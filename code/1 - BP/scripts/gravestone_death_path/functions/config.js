import { ModalFormData } from "@minecraft/server-ui";
import { apiConfigAdmin } from "../lib/configAdmin";
import { apiWarn } from "../../0-lib/player/warn";
import { world } from "@minecraft/server";
import { apiConfig } from "../lib/player/config";
export function showConfigPanel(player) {
    const config = apiConfig.getAll(player);
    new ModalFormData()
        .title("ui.gravestone_death_path:config.title")
        .toggle("ui.gravestone_death_path:config.drop_gravestone", { defaultValue: config.dropGrave })
        .dropdown("ui.gravestone_death_path:config.path_type", deathPathTypes, { defaultValueIndex: config.pathType })
        .slider("ui.gravestone_death_path:config.path_check", 10, 150, { valueStep: 10, defaultValue: config.pathCheck, tooltip: "ui.gravestone_death_path:config.path_check.tooltip" })
        .show(player).then(({ canceled, formValues }) => {
        if (canceled || formValues == undefined)
            return;
        apiConfig.update(player, formValues);
        apiWarn.notify(player, "ui.warn.gravestone_death_path:config.saved", { type: "actionbar", sound: "warn.ender_addon_pack:levelup" });
    });
}
const deathPathTypes = [
    "ui.gravestone_death_path:config.path_type.dark_flame",
    "ui.gravestone_death_path:config.path_type.dark_flame_reaper",
    "ui.gravestone_death_path:config.path_type.basic_flame",
    "ui.gravestone_death_path:config.path_type.basic_flame_reaper",
];
export function showConfigAdminPanel(player) {
    const config = apiConfigAdmin.getAll();
    const skipRespawn = world.gameRules.doImmediateRespawn;
    new ModalFormData()
        .title("ui.gravestone_death_path:config.admin.title")
        .toggle("ui.gravestone_death_path:config.admin.allow_teleport", { defaultValue: config.teleport, tooltip: "ui.gravestone_death_path:config.admin.allow_teleport.tip" })
        .toggle("ui.gravestone_death_path:config.admin.need_key_to_open", { defaultValue: config.needKey, tooltip: "ui.gravestone_death_path:config.admin.need_key_to_open.tip" })
        .toggle("ui.gravestone_death_path:config.admin.skip_respawn_screen", { defaultValue: skipRespawn })
        .show(player).then(({ canceled, formValues }) => {
        if (canceled || formValues == undefined)
            return;
        world.gameRules.doImmediateRespawn = (r => typeof r != "boolean" ? false : r)(formValues[formValues.length - 1]);
        apiConfigAdmin.update(formValues);
        world.sendMessage({ translate: "ui.warn.gravestone_death_path:config.admin.saved", with: [player.nameTag] });
        const players = world.getAllPlayers();
        for (let i = 0, len = players.length; i < len; i++) {
            apiWarn.playSound(player, "warn.ender_addon_pack:levelup");
        }
    });
}
