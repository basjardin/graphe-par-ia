package fr.commandbrine.wildgenes.wildgenes.client.datagen;

import fr.commandbrine.wildgenes.wildgenes.block.ModBlocks;
import net.fabricmc.fabric.api.datagen.v1.FabricDataOutput;
import net.fabricmc.fabric.api.datagen.v1.provider.FabricBlockLootTableProvider;
import net.minecraft.block.Blocks;
import net.minecraft.registry.RegistryWrapper;

import java.util.concurrent.CompletableFuture;

public class ModLootTableProvider extends FabricBlockLootTableProvider {

    public ModLootTableProvider(FabricDataOutput dataOutput, CompletableFuture<RegistryWrapper.WrapperLookup> registryLookup) {
        super(dataOutput, registryLookup);
    }

    @Override
    public void generate() {
        // Blocs qui se donnent eux-mêmes
        addDrop(ModBlocks.DESERT_OAK_PLANKS);
        addDrop(ModBlocks.DESERT_OAK_LOGS);
        addDrop(ModBlocks.DESERT_OAK_FENCES);
        addDrop(ModBlocks.DESERT_OAK_WOOD);
        addDrop(ModBlocks.STRIPPED_DESERT_OAK_LOG);
        addDrop(ModBlocks.STRIPPED_DESERT_OAK_WOOD);
        addDrop(ModBlocks.DESERT_OAK_STAIRS);
        addDrop(ModBlocks.DESERT_OAK_FENCE_GATE);
        addDrop(ModBlocks.DESERT_OAK_TRAPDOOR);
        addDrop(ModBlocks.DESERT_OAK_BUTTON);
        addDrop(ModBlocks.DESERT_OAK_PRESSURE_PLATE);

        // Butins spéciaux
        //une double dalle donne 2 dalles
        addDrop(ModBlocks.DESERT_OAK_SLAB, slabDrops(ModBlocks.DESERT_OAK_SLAB));
        //une porte fait 2 blocs de haut mais ne donne qu'une porte
        addDrop(ModBlocks.DESERT_OAK_DOOR, doorDrops(ModBlocks.DESERT_OAK_DOOR));
        //les feuilles donnent parfois une pousse de chêne (qui pourra muter à son tour) et des bâtons
        addDrop(ModBlocks.DESERT_OAK_LEAVES, leavesDrops(ModBlocks.DESERT_OAK_LEAVES, Blocks.OAK_SAPLING, SAPLING_DROP_CHANCE));
    }
}
