package fr.commandbrine.wildgenes.wildgenes.client.datagen;

import fr.commandbrine.wildgenes.wildgenes.block.ModBlocks;
import net.fabricmc.fabric.api.datagen.v1.FabricDataOutput;
import net.fabricmc.fabric.api.datagen.v1.provider.FabricLanguageProvider;
import net.minecraft.registry.RegistryWrapper;

import java.util.concurrent.CompletableFuture;

public class ModEnglishLangProvider extends FabricLanguageProvider {

    public ModEnglishLangProvider(FabricDataOutput output, CompletableFuture<RegistryWrapper.WrapperLookup> registryLookup) {
        super(output, "en_us", registryLookup);
    }

    @Override
    // Noms en anglais
    public void generateTranslations(RegistryWrapper.WrapperLookup registryLookup, TranslationBuilder translationBuilder) {
        translationBuilder.add(ModBlocks.DESERT_OAK_PLANKS, "Desert Oak Planks");
        translationBuilder.add(ModBlocks.DESERT_OAK_LOGS, "Desert Oak Log");
        translationBuilder.add(ModBlocks.DESERT_OAK_FENCES, "Desert Oak Fence");
        translationBuilder.add(ModBlocks.DESERT_OAK_WOOD, "Desert Oak Wood");
        translationBuilder.add(ModBlocks.STRIPPED_DESERT_OAK_LOG, "Stripped Desert Oak Log");
        translationBuilder.add(ModBlocks.STRIPPED_DESERT_OAK_WOOD, "Stripped Desert Oak Wood");
        translationBuilder.add(ModBlocks.DESERT_OAK_LEAVES, "Desert Oak Leaves");
        translationBuilder.add(ModBlocks.DESERT_OAK_STAIRS, "Desert Oak Stairs");
        translationBuilder.add(ModBlocks.DESERT_OAK_SLAB, "Desert Oak Slab");
        translationBuilder.add(ModBlocks.DESERT_OAK_FENCE_GATE, "Desert Oak Fence Gate");
        translationBuilder.add(ModBlocks.DESERT_OAK_DOOR, "Desert Oak Door");
        translationBuilder.add(ModBlocks.DESERT_OAK_TRAPDOOR, "Desert Oak Trapdoor");
        translationBuilder.add(ModBlocks.DESERT_OAK_BUTTON, "Desert Oak Button");
        translationBuilder.add(ModBlocks.DESERT_OAK_PRESSURE_PLATE, "Desert Oak Pressure Plate");
    }
}
