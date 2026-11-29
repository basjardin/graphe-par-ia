package fr.commandbrine.wildgenes.wildgenes.client.datagen;

import fr.commandbrine.wildgenes.wildgenes.block.ModBlocks;
import net.fabricmc.fabric.api.datagen.v1.FabricDataOutput;
import net.fabricmc.fabric.api.datagen.v1.provider.FabricLanguageProvider;
import net.minecraft.registry.RegistryWrapper;

import java.util.concurrent.CompletableFuture;

public class ModFrenchLangProvider extends FabricLanguageProvider {

    public ModFrenchLangProvider(FabricDataOutput output, CompletableFuture<RegistryWrapper.WrapperLookup> registryLookup) {
        super(output, "fr_fr", registryLookup);
    }

    @Override
    // Noms en français
    public void generateTranslations(RegistryWrapper.WrapperLookup registryLookup, TranslationBuilder translationBuilder) {
        translationBuilder.add(ModBlocks.DESERT_OAK_PLANKS, "Planches de chêne du désert");
        translationBuilder.add(ModBlocks.DESERT_OAK_LOGS, "Bûche de chêne du désert");
        translationBuilder.add(ModBlocks.DESERT_OAK_FENCES, "Barrière en chêne du désert");
        translationBuilder.add(ModBlocks.DESERT_OAK_WOOD, "Bois de chêne du désert");
        translationBuilder.add(ModBlocks.STRIPPED_DESERT_OAK_LOG, "Bûche de chêne du désert écorcée");
        translationBuilder.add(ModBlocks.STRIPPED_DESERT_OAK_WOOD, "Bois de chêne du désert écorcé");
        translationBuilder.add(ModBlocks.DESERT_OAK_LEAVES, "Feuilles de chêne du désert");
        translationBuilder.add(ModBlocks.DESERT_OAK_STAIRS, "Escalier en chêne du désert");
        translationBuilder.add(ModBlocks.DESERT_OAK_SLAB, "Dalle en chêne du désert");
        translationBuilder.add(ModBlocks.DESERT_OAK_FENCE_GATE, "Portillon en chêne du désert");
        translationBuilder.add(ModBlocks.DESERT_OAK_DOOR, "Porte en chêne du désert");
        translationBuilder.add(ModBlocks.DESERT_OAK_TRAPDOOR, "Trappe en chêne du désert");
        translationBuilder.add(ModBlocks.DESERT_OAK_BUTTON, "Bouton en chêne du désert");
        translationBuilder.add(ModBlocks.DESERT_OAK_PRESSURE_PLATE, "Plaque de pression en chêne du désert");
    }
}
