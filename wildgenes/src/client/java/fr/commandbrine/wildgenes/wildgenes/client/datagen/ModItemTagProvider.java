package fr.commandbrine.wildgenes.wildgenes.client.datagen;

import fr.commandbrine.wildgenes.wildgenes.block.ModBlocks;
import net.fabricmc.fabric.api.datagen.v1.FabricDataOutput;
import net.fabricmc.fabric.api.datagen.v1.provider.FabricTagProvider;
import net.minecraft.item.Item;
import net.minecraft.registry.RegistryKeys;
import net.minecraft.registry.RegistryWrapper;
import net.minecraft.registry.tag.ItemTags;
import net.minecraft.registry.tag.TagKey;
import net.minecraft.util.Identifier;

import java.util.concurrent.CompletableFuture;

public class ModItemTagProvider extends FabricTagProvider.ItemTagProvider {

    // Catégorie propre au mod
    //notre propre tag : toutes les bûches de chêne du désert (pour la recette des planches)
    public static final TagKey<Item> DESERT_OAK_LOGS = TagKey.of(RegistryKeys.ITEM, Identifier.of("wildgenes", "desert_oak_logs"));

    public ModItemTagProvider(FabricDataOutput output, CompletableFuture<RegistryWrapper.WrapperLookup> registriesFuture) {
        super(output, registriesFuture);
    }

    @Override
    protected void configure(RegistryWrapper.WrapperLookup wrapperLookup) {
        // Catégories des objets
        getOrCreateTagBuilder(ItemTags.PLANKS)
                .add(ModBlocks.DESERT_OAK_PLANKS.asItem());

        getOrCreateTagBuilder(DESERT_OAK_LOGS)
                .add(ModBlocks.DESERT_OAK_LOGS.asItem(), ModBlocks.DESERT_OAK_WOOD.asItem(),
                        ModBlocks.STRIPPED_DESERT_OAK_LOG.asItem(), ModBlocks.STRIPPED_DESERT_OAK_WOOD.asItem());

        //"addTag" = mettre une liste entière dans une autre liste
        getOrCreateTagBuilder(ItemTags.LOGS_THAT_BURN)
                .addTag(DESERT_OAK_LOGS);

        getOrCreateTagBuilder(ItemTags.LEAVES)
                .add(ModBlocks.DESERT_OAK_LEAVES.asItem());

        getOrCreateTagBuilder(ItemTags.WOODEN_FENCES)
                .add(ModBlocks.DESERT_OAK_FENCES.asItem());
        getOrCreateTagBuilder(ItemTags.FENCE_GATES)
                .add(ModBlocks.DESERT_OAK_FENCE_GATE.asItem());
        getOrCreateTagBuilder(ItemTags.WOODEN_STAIRS)
                .add(ModBlocks.DESERT_OAK_STAIRS.asItem());
        getOrCreateTagBuilder(ItemTags.WOODEN_SLABS)
                .add(ModBlocks.DESERT_OAK_SLAB.asItem());
        getOrCreateTagBuilder(ItemTags.WOODEN_DOORS)
                .add(ModBlocks.DESERT_OAK_DOOR.asItem());
        getOrCreateTagBuilder(ItemTags.WOODEN_TRAPDOORS)
                .add(ModBlocks.DESERT_OAK_TRAPDOOR.asItem());
        getOrCreateTagBuilder(ItemTags.WOODEN_BUTTONS)
                .add(ModBlocks.DESERT_OAK_BUTTON.asItem());
        getOrCreateTagBuilder(ItemTags.WOODEN_PRESSURE_PLATES)
                .add(ModBlocks.DESERT_OAK_PRESSURE_PLATE.asItem());
    }
}
