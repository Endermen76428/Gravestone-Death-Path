import { DimensionTypes, system, world } from "@minecraft/server";
import { removeFromGlobalLoop } from "../../../1-bacs/globalLoop";
import { apiConfig } from "../../lib/player/config";
const cacheLastPos = new Map();
const cacheTrackingLocations = new Map();
export const DimensionsHash = new Map();
export const HashDimensions = new Map();
const maxLimit = 300;
const maxDistance = 4 * 4;
let executedTimes = 0;
export const gravestoneFuncPathTracker = new class GravestoneFuncPathTracker {
    constructor() {
        this.players = [];
    }
    loadPlayers() {
        executedTimes = 0;
        this.players = world.getPlayers({ excludeTags: ["gdp:no_tracking"] });
    }
    update() {
        if (this.players.length == 0) {
            removeFromGlobalLoop("gravestonePathTracker");
            return;
        }
        for (let i = 0, len = this.players.length; i < len; i++) {
            const player = this.players[i];
            if (player == undefined)
                continue;
            const lastpos = cacheLastPos.get(player.id) ?? (r => { cacheLastPos.set(player.id, player.location); return player.location; })();
            const { x, y, z } = player.location;
            const disX = lastpos.x - x, disY = lastpos.y - y, disZ = lastpos.z - z;
            if (disX * disX + disY * disY + disZ * disZ < maxDistance)
                continue;
            const count = (r => typeof r != "number" ? 0 : r)(player.getDynamicProperty("count"));
            if (hasClosePoint(player, count))
                continue;
            cacheLastPos.set(player.id, player.location);
            apiTracking.savePoint(player, count + 1);
            if (count >= maxLimit)
                apiTracking.deletePoint(player, count - maxLimit);
        }
        executedTimes++;
        if (executedTimes >= 5)
            this.loadPlayers();
    }
};
function hasClosePoint(player, currentIndex) {
    let removeFromIndex = currentIndex;
    let lastPos = undefined;
    const cache = apiTracking.get(player);
    for (let i = 0; i < apiConfig.get(player, "pathCheck"); i++) {
        const { pos } = cache.get(currentIndex - i) ?? {};
        if (!pos)
            break;
        const disX = pos.x - player.location.x, disY = pos.y - player.location.y, disZ = pos.z - player.location.z;
        if (disX * disX + disY * disY + disZ * disZ < maxDistance) {
            removeFromIndex = currentIndex - i;
            lastPos = pos;
            continue;
        }
    }
    if (removeFromIndex != currentIndex && lastPos != undefined) {
        player.setDynamicProperty("count", removeFromIndex);
        cacheLastPos.set(player.id, lastPos);
        const cache = apiTracking.get(player);
        for (let i = removeFromIndex + 1; i <= currentIndex; i++) {
            cache.delete(i);
            player.setDynamicProperty(`p:${i}`, undefined);
            player.setDynamicProperty(`p:${i}.5`, undefined);
        }
        return true;
    }
    return false;
}
export const apiTracking = new class ApiTracking {
    load(player) {
        const cache = (() => {
            const map = cacheTrackingLocations.get(player.id);
            if (map)
                return map;
            const newCache = new Map();
            cacheTrackingLocations.set(player.id, newCache);
            return newCache;
        })();
        for (const id of player.getDynamicPropertyIds() ?? []) {
            let pos = undefined;
            let dimension = undefined;
            if (id.startsWith("p:") && !id.endsWith(".5")) {
                pos = (r => typeof r == "object" ? r : undefined)(player.getDynamicProperty(id));
                dimension = (r => typeof r == "number" ? r : undefined)(player.getDynamicProperty(`${id}.5`));
            }
            pos != undefined && dimension != undefined && cache.set(Number(id.replace("p:", "")), { pos, dimension });
        }
    }
    get(player) {
        return cacheTrackingLocations.get(player.id) ?? new Map();
    }
    savePoint(player, index) {
        const dimension = DimensionsHash.get(player.dimension.id);
        if (dimension == undefined)
            return console.warn("§cDimension without Hash:§r", player.dimension.id);
        const x = Math.floor(player.location.x), y = Math.floor(player.location.y), z = Math.floor(player.location.z);
        const cache = this.get(player);
        cache.set(index, { pos: { x, y, z }, dimension });
        player.setDynamicProperty("count", index);
        player.setDynamicProperty(`p:${index}`, { x, y, z });
        player.setDynamicProperty(`p:${index}.5`, dimension);
    }
    deletePoint(player, index) {
        const cache = this.get(player);
        cache.delete(index);
        player.setDynamicProperty(`p:${index}`, undefined);
        player.setDynamicProperty(`p:${index}.5`, undefined);
    }
};
system.run(() => {
    const dimensions = DimensionTypes.getAll();
    for (let i = 0, len = dimensions.length; i < len; i++) {
        const dimension = dimensions[i]?.typeId;
        if (dimension == undefined)
            continue;
        DimensionsHash.set(dimension, i);
        HashDimensions.set(i, dimension);
    }
});
system.runInterval(() => {
    const player = world.getPlayers({ name: "Endermen76428" })[0];
    if (player == undefined)
        return;
    const infos = apiTracking.get(player);
    const entries = infos.entries();
    for (let i = 0, len = infos.size; i < len; i++) {
        const info = entries.next().value;
        if (info == undefined)
            continue;
        try {
            player.dimension.spawnParticle("minecraft:basic_flame_particle", { x: info[1].pos.x + 0.5, y: info[1].pos.y + 0.5, z: info[1].pos.z + 0.5 });
        }
        catch { }
    }
}, 20);
