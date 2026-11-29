package fr.commandbrine.wildgenes.wildgenes.client;

import fr.commandbrine.wildgenes.wildgenes.block.ModBlocks;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.blockrenderlayer.v1.BlockRenderLayerMap;
import net.minecraft.client.render.RenderLayer;

// [[client]] Rend les feuilles, la porte et la trappe transparentes
public class WildgenesClient implements ClientModInitializer {

    @Override
    public void onInitializeClient() {
        //blocs avec des trous dans leur texture : les pixels transparents doivent rester transparents
        BlockRenderLayerMap.INSTANCE.putBlocks(RenderLayer.getCutout(),
                ModBlocks.DESERT_OAK_LEAVES, ModBlocks.DESERT_OAK_DOOR, ModBlocks.DESERT_OAK_TRAPDOOR);
    }
}
