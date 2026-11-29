package fr.commandbrine.wildgenes.wildgenes.world;

import fr.commandbrine.wildgenes.wildgenes.block.ModBlocks;
import net.minecraft.registry.Registerable;
import net.minecraft.registry.RegistryKey;
import net.minecraft.registry.RegistryKeys;
import net.minecraft.util.Identifier;
import net.minecraft.util.math.intprovider.ConstantIntProvider;
import net.minecraft.world.gen.feature.ConfiguredFeature;
import net.minecraft.world.gen.feature.Feature;
import net.minecraft.world.gen.feature.TreeFeatureConfig;
import net.minecraft.world.gen.feature.size.TwoLayersFeatureSize;
import net.minecraft.world.gen.foliage.BlobFoliagePlacer;
import net.minecraft.world.gen.stateprovider.BlockStateProvider;
import net.minecraft.world.gen.trunk.StraightTrunkPlacer;

public class ModConfiguredFeatures {

    // [[key]] Nom de l'arbre
    public static final RegistryKey<ConfiguredFeature<?, ?>> DESERT_OAK_KEY =
            RegistryKey.of(RegistryKeys.CONFIGURED_FEATURE, Identifier.of("wildgenes", "desert_oak"));

    // [[recipe]] Recette de l'arbre
    public static void bootstrap(Registerable<ConfiguredFeature<?, ?>> context) {
        context.register(DESERT_OAK_KEY, new ConfiguredFeature<>(Feature.TREE,
                new TreeFeatureConfig.Builder(
                        // [[trunk]] Tronc
                        BlockStateProvider.of(ModBlocks.DESERT_OAK_LOGS),
                        new StraightTrunkPlacer(2, 1, 0),
                        // [[leaves]] Feuillage
                        BlockStateProvider.of(ModBlocks.DESERT_OAK_LEAVES),
                        new BlobFoliagePlacer(ConstantIntProvider.create(1), ConstantIntProvider.create(0), 1),
                        // [[size]] Place libre autour de l'arbre
                        new TwoLayersFeatureSize(1, 0, 1)
                // [[end]] Fin de la recette
                ).ignoreVines().build()));
    }
}
