package fr.commandbrine.wildgenes.wildgenes;

import fr.commandbrine.wildgenes.wildgenes.block.ModBlocks;
import net.fabricmc.api.ModInitializer;

// [[main]] Lance les blocs au démarrage du jeu
public class Wildgenes implements ModInitializer {

    @Override
    public void onInitialize() {
        ModBlocks.initialize();
    }
}
