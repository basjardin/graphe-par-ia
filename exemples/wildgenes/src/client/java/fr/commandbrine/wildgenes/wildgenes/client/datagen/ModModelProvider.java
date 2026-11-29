package fr.commandbrine.wildgenes.wildgenes.client.datagen;


import fr.commandbrine.wildgenes.wildgenes.block.ModBlocks;
import net.fabricmc.fabric.api.datagen.v1.FabricDataOutput;
import net.fabricmc.fabric.api.datagen.v1.provider.FabricModelProvider;
import net.minecraft.data.client.BlockStateModelGenerator;
import net.minecraft.data.client.ItemModelGenerator;
import net.minecraft.data.client.TexturedModel;

public class ModModelProvider extends FabricModelProvider {

    public ModModelProvider(FabricDataOutput output) {
        super(output);
    }

    @Override
    // Apparence des blocs
    public void generateBlockStateModels(BlockStateModelGenerator blockStateModelGenerator) {

        //blockStateModelGenerator.registerSimpleCubeAll(ModBlocks.DESERT_OAK_PLANKS);

        blockStateModelGenerator.registerLog(ModBlocks.DESERT_OAK_LOGS).log(ModBlocks.DESERT_OAK_LOGS).wood(ModBlocks.DESERT_OAK_WOOD);
        blockStateModelGenerator.registerLog(ModBlocks.STRIPPED_DESERT_OAK_LOG).log(ModBlocks.STRIPPED_DESERT_OAK_LOG).wood(ModBlocks.STRIPPED_DESERT_OAK_WOOD);

        // Blocs avec la texture des planches
        //tous ces blocs utilisent la texture des planches
        blockStateModelGenerator.registerCubeAllModelTexturePool(ModBlocks.DESERT_OAK_PLANKS)
                .fence(ModBlocks.DESERT_OAK_FENCES)
                .fenceGate(ModBlocks.DESERT_OAK_FENCE_GATE)
                .stairs(ModBlocks.DESERT_OAK_STAIRS)
                .slab(ModBlocks.DESERT_OAK_SLAB)
                .button(ModBlocks.DESERT_OAK_BUTTON)
                .pressurePlate(ModBlocks.DESERT_OAK_PRESSURE_PLATE);

        // Blocs avec leurs propres textures
        //porte et trappe ont leurs propres textures
        blockStateModelGenerator.registerDoor(ModBlocks.DESERT_OAK_DOOR);
        blockStateModelGenerator.registerOrientableTrapdoor(ModBlocks.DESERT_OAK_TRAPDOOR);

        blockStateModelGenerator.registerSingleton(ModBlocks.DESERT_OAK_LEAVES, TexturedModel.LEAVES);
    }

    @Override
    public void generateItemModels(ItemModelGenerator itemModelGenerator) {

    }
}