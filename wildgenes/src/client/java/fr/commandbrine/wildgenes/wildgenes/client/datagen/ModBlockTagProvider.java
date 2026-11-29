package fr.commandbrine.wildgenes.wildgenes.client.datagen;

import fr.commandbrine.wildgenes.wildgenes.block.ModBlocks;
import net.fabricmc.fabric.api.datagen.v1.FabricDataOutput;
import net.fabricmc.fabric.api.datagen.v1.provider.FabricTagProvider;
import net.minecraft.registry.RegistryWrapper;
import net.minecraft.registry.tag.BlockTags;

import java.util.concurrent.CompletableFuture;

public class ModBlockTagProvider extends FabricTagProvider.BlockTagProvider {


    public ModBlockTagProvider(FabricDataOutput output, CompletableFuture<RegistryWrapper.WrapperLookup> registriesFuture) {
        super(output, registriesFuture);
    }

    @Override
    protected void configure(RegistryWrapper.WrapperLookup wrapperLookup) {

        // Catégories des blocs
        getOrCreateTagBuilder(BlockTags.PLANKS)
                .add(ModBlocks.DESERT_OAK_PLANKS);

        //seulement les vraies bûches : les feuilles restent en vie tant qu'un bloc de ce tag est proche
        getOrCreateTagBuilder(BlockTags.LOGS_THAT_BURN)
                .add(ModBlocks.DESERT_OAK_LOGS, ModBlocks.DESERT_OAK_WOOD,
                        ModBlocks.STRIPPED_DESERT_OAK_LOG, ModBlocks.STRIPPED_DESERT_OAK_WOOD);

        getOrCreateTagBuilder(BlockTags.LEAVES)
                .add(ModBlocks.DESERT_OAK_LEAVES);

        getOrCreateTagBuilder(BlockTags.WOODEN_FENCES)
                .add(ModBlocks.DESERT_OAK_FENCES);
        getOrCreateTagBuilder(BlockTags.FENCE_GATES)
                .add(ModBlocks.DESERT_OAK_FENCE_GATE);
        getOrCreateTagBuilder(BlockTags.WOODEN_STAIRS)
                .add(ModBlocks.DESERT_OAK_STAIRS);
        getOrCreateTagBuilder(BlockTags.WOODEN_SLABS)
                .add(ModBlocks.DESERT_OAK_SLAB);
        getOrCreateTagBuilder(BlockTags.WOODEN_DOORS)
                .add(ModBlocks.DESERT_OAK_DOOR);
        getOrCreateTagBuilder(BlockTags.WOODEN_TRAPDOORS)
                .add(ModBlocks.DESERT_OAK_TRAPDOOR);
        getOrCreateTagBuilder(BlockTags.WOODEN_BUTTONS)
                .add(ModBlocks.DESERT_OAK_BUTTON);
        getOrCreateTagBuilder(BlockTags.WOODEN_PRESSURE_PLATES)
                .add(ModBlocks.DESERT_OAK_PRESSURE_PLATE);

        //le portillon n'est pas dans un tag "en bois" : on précise qu'il se casse vite à la hache
        getOrCreateTagBuilder(BlockTags.AXE_MINEABLE)
                .add(ModBlocks.DESERT_OAK_FENCE_GATE);
    }
}
