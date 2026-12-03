import { addToGlobalLoop } from "../../1-bacs/globalLoop";
import { gravestoneFuncPathTracker } from "../functions/deathPath/tracking";
import { apiConfig } from "../lib/player/config";
import { world } from "@minecraft/server";
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
    if (initialSpawn) {
        apiConfig.load(player);
        addToGlobalLoop("gravestonePathTracker");
        gravestoneFuncPathTracker.loadPlayers();
    }
});
