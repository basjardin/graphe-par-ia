package fr.commandbrine.wildgenes.wildgenes.mixin;

import fr.commandbrine.wildgenes.wildgenes.world.ModConfiguredFeatures;
import net.minecraft.block.Block;
import net.minecraft.block.BlockState;
import net.minecraft.block.Blocks;
import net.minecraft.block.SaplingBlock;
import net.minecraft.registry.RegistryKeys;
import net.minecraft.server.world.ServerWorld;
import net.minecraft.util.math.BlockPos;
import net.minecraft.util.math.random.Random;
import net.minecraft.world.biome.BiomeKeys;
import net.minecraft.world.gen.feature.ConfiguredFeature;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

// [[mixin]] Colle ce fichier sur la classe SaplingBlock de Minecraft
@Mixin(SaplingBlock.class)
public class SaplingBlockMixin {

    // [[recv]] Appelé juste avant que Minecraft fasse pousser l'arbre
    @Inject(method = "generate", at = @At("HEAD"), cancellable = true)
    private void wildgenes$mutate(ServerWorld world, BlockPos pos, BlockState state, Random random, CallbackInfo ci) {

        // [[c1]] Pas un chêne : on sort
        if (!state.isOf(Blocks.OAK_SAPLING)) return;

        // [[c2]] Pousse pas encore prête : on sort
        if (state.get(SaplingBlock.STAGE) == 0) return;

        // [[c3]] Pas dans le désert : on sort
        if (!world.getBiome(pos).matchesKey(BiomeKeys.DESERT)) return;

        // [[find]] Cherche le plan du chêne du désert
        ConfiguredFeature<?, ?> arbre = world.getRegistryManager()
                .get(RegistryKeys.CONFIGURED_FEATURE)
                .get(ModConfiguredFeatures.DESERT_OAK_KEY);
        if (arbre == null) return;

        // [[place]] Remplace la pousse par l'arbre (la remet si ça échoue)
        world.setBlockState(pos, Blocks.AIR.getDefaultState(), Block.NO_REDRAW);
        if (!arbre.generate(world, world.getChunkManager().getChunkGenerator(), random, pos)) {
            world.setBlockState(pos, state, Block.NO_REDRAW);
        }

        // [[stop]] Minecraft ne fait pas son arbre normal
        ci.cancel();
    }
}
