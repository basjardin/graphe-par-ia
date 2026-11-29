package fr.commandbrine.wildgenes.wildgenes.client.datagen;

import fr.commandbrine.wildgenes.wildgenes.block.ModBlocks;
import net.fabricmc.fabric.api.datagen.v1.FabricDataOutput;
import net.fabricmc.fabric.api.datagen.v1.provider.FabricRecipeProvider;
import net.minecraft.data.server.recipe.RecipeExporter;
import net.minecraft.recipe.Ingredient;
import net.minecraft.recipe.book.RecipeCategory;
import net.minecraft.registry.RegistryWrapper;

import java.util.concurrent.CompletableFuture;

public class ModRecipeProvider extends FabricRecipeProvider {

    public ModRecipeProvider(FabricDataOutput output, CompletableFuture<RegistryWrapper.WrapperLookup> registriesFuture) {
        super(output, registriesFuture);
    }

    @Override
    public void generate(RecipeExporter exporter) {
        // Recettes du bois
        //n'importe quelle bûche de chêne du désert (normale, bois, écorcée) -> 4 planches
        offerPlanksRecipe(exporter, ModBlocks.DESERT_OAK_PLANKS, ModItemTagProvider.DESERT_OAK_LOGS, 4);

        //4 bûches en carré -> 3 bois
        offerBarkBlockRecipe(exporter, ModBlocks.DESERT_OAK_WOOD, ModBlocks.DESERT_OAK_LOGS);
        offerBarkBlockRecipe(exporter, ModBlocks.STRIPPED_DESERT_OAK_WOOD, ModBlocks.STRIPPED_DESERT_OAK_LOG);

        // Recettes des formes et des ouvrants
        //les recettes "toutes faites" de Minecraft pour chaque type de bloc
        Ingredient planks = Ingredient.ofItems(ModBlocks.DESERT_OAK_PLANKS);
        String hasPlanks = hasItem(ModBlocks.DESERT_OAK_PLANKS);

        createStairsRecipe(ModBlocks.DESERT_OAK_STAIRS, planks)
                .criterion(hasPlanks, conditionsFromItem(ModBlocks.DESERT_OAK_PLANKS))
                .offerTo(exporter);
        offerSlabRecipe(exporter, RecipeCategory.BUILDING_BLOCKS, ModBlocks.DESERT_OAK_SLAB, ModBlocks.DESERT_OAK_PLANKS);
        createFenceRecipe(ModBlocks.DESERT_OAK_FENCES, planks)
                .criterion(hasPlanks, conditionsFromItem(ModBlocks.DESERT_OAK_PLANKS))
                .offerTo(exporter);
        createFenceGateRecipe(ModBlocks.DESERT_OAK_FENCE_GATE, planks)
                .criterion(hasPlanks, conditionsFromItem(ModBlocks.DESERT_OAK_PLANKS))
                .offerTo(exporter);
        createDoorRecipe(ModBlocks.DESERT_OAK_DOOR, planks)
                .criterion(hasPlanks, conditionsFromItem(ModBlocks.DESERT_OAK_PLANKS))
                .offerTo(exporter);
        createTrapdoorRecipe(ModBlocks.DESERT_OAK_TRAPDOOR, planks)
                .criterion(hasPlanks, conditionsFromItem(ModBlocks.DESERT_OAK_PLANKS))
                .offerTo(exporter);
        offerPressurePlateRecipe(exporter, ModBlocks.DESERT_OAK_PRESSURE_PLATE, ModBlocks.DESERT_OAK_PLANKS);
        offerShapelessRecipe(exporter, ModBlocks.DESERT_OAK_BUTTON, ModBlocks.DESERT_OAK_PLANKS, "wooden_button", 1);
    }
}
