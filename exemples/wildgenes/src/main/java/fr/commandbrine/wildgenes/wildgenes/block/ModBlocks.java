package fr.commandbrine.wildgenes.wildgenes.block;


import net.fabricmc.fabric.api.itemgroup.v1.ItemGroupEvents;
import net.fabricmc.fabric.api.registry.FlammableBlockRegistry;
import net.fabricmc.fabric.api.registry.StrippableBlockRegistry;
import net.minecraft.block.*;
import net.minecraft.item.BlockItem;
import net.minecraft.item.Item;
import net.minecraft.item.ItemGroups;
import net.minecraft.item.Items;
import net.minecraft.registry.Registries;
import net.minecraft.registry.Registry;
import net.minecraft.sound.BlockSoundGroup;
import net.minecraft.util.Identifier;

public class ModBlocks {

    // [[register]] Inscrit un bloc dans le jeu, avec son objet
    private static Block register(String name, Block block){
        Identifier id = Identifier.of("wildgenes", name);
        //créer le nom wildgenes

        Registry.register(Registries.BLOCK, id, block);
        //inscrit le bloc dans l'annuaire

        Registry.register(Registries.ITEM,id, new BlockItem(block, new Item.Settings()));
        //crée et inscrtit l'objet qui va avec

        return block;
        //renvoie le bloc

    }

    // [[planks]] Planches et bûche
    public static final Block DESERT_OAK_PLANKS = register("desert_oak_planks", new Block(AbstractBlock.Settings.copy(Blocks.OAK_PLANKS)));
    public static final Block DESERT_OAK_LOGS = register("desert_oak_logs", new PillarBlock(AbstractBlock.Settings.copy(Blocks.OAK_LOG)));
    // [[fence]] Barrière
    public static final Block DESERT_OAK_FENCES = register("desert_oak_fences", new FenceBlock(AbstractBlock.Settings.copy(Blocks.OAK_FENCE)));

    // [[bark]] Bois et versions écorcées
    //bois (écorce sur les 6 faces) et versions écorcées à la hache
    public static final Block DESERT_OAK_WOOD = register("desert_oak_wood", new PillarBlock(AbstractBlock.Settings.copy(Blocks.OAK_WOOD)));
    public static final Block STRIPPED_DESERT_OAK_LOG = register("stripped_desert_oak_log", new PillarBlock(AbstractBlock.Settings.copy(Blocks.STRIPPED_OAK_LOG)));
    public static final Block STRIPPED_DESERT_OAK_WOOD = register("stripped_desert_oak_wood", new PillarBlock(AbstractBlock.Settings.copy(Blocks.STRIPPED_OAK_WOOD)));

    // [[leaves]] Feuilles
    public static final Block DESERT_OAK_LEAVES = register("desert_oak_leaves", new LeavesBlock(AbstractBlock.Settings.copy(Blocks.OAK_LEAVES)));

    // [[stairs]] Escalier et dalle
    //les escaliers ont besoin du bloc dont ils sont faits
    public static final Block DESERT_OAK_STAIRS = register("desert_oak_stairs", new StairsBlock(DESERT_OAK_PLANKS.getDefaultState(), AbstractBlock.Settings.copy(Blocks.OAK_STAIRS)));
    public static final Block DESERT_OAK_SLAB = register("desert_oak_slab", new SlabBlock(AbstractBlock.Settings.copy(Blocks.OAK_SLAB)));

    // [[gate]] Portillon
    //WoodType et BlockSetType donnent les sons (ouverture, clic...) du chêne
    public static final Block DESERT_OAK_FENCE_GATE = register("desert_oak_fence_gate", new FenceGateBlock(WoodType.OAK, AbstractBlock.Settings.copy(Blocks.OAK_FENCE_GATE)));
    // [[openings]] Porte, trappe, bouton, plaque de pression
    public static final Block DESERT_OAK_DOOR = register("desert_oak_door", new DoorBlock(BlockSetType.OAK, AbstractBlock.Settings.copy(Blocks.OAK_DOOR)));
    public static final Block DESERT_OAK_TRAPDOOR = register("desert_oak_trapdoor", new TrapdoorBlock(BlockSetType.OAK, AbstractBlock.Settings.copy(Blocks.OAK_TRAPDOOR)));
    //30 = durée d'appui en ticks (1,5 seconde, comme les boutons en bois)
    public static final Block DESERT_OAK_BUTTON = register("desert_oak_button", new ButtonBlock(BlockSetType.OAK, 30, AbstractBlock.Settings.copy(Blocks.OAK_BUTTON)));
    public static final Block DESERT_OAK_PRESSURE_PLATE = register("desert_oak_pressure_plate", new PressurePlateBlock(BlockSetType.OAK, AbstractBlock.Settings.copy(Blocks.OAK_PRESSURE_PLATE)));

    // [[init]] Règles ajoutées au lancement du jeu
    public static void initialize() {

        // [[strip]] Hache : bûche en bûche écorcée
        //clic droit avec une hache : bûche -> bûche écorcée
        StrippableBlockRegistry.register(DESERT_OAK_LOGS, STRIPPED_DESERT_OAK_LOG);
        StrippableBlockRegistry.register(DESERT_OAK_WOOD, STRIPPED_DESERT_OAK_WOOD);

        // [[fire]] Ce qui peut brûler
        //le feu peut brûler ces blocs (mêmes valeurs que le chêne)
        FlammableBlockRegistry flammable = FlammableBlockRegistry.getDefaultInstance();
        flammable.add(DESERT_OAK_LOGS, 5, 5);
        flammable.add(DESERT_OAK_WOOD, 5, 5);
        flammable.add(STRIPPED_DESERT_OAK_LOG, 5, 5);
        flammable.add(STRIPPED_DESERT_OAK_WOOD, 5, 5);
        flammable.add(DESERT_OAK_PLANKS, 5, 20);
        flammable.add(DESERT_OAK_STAIRS, 5, 20);
        flammable.add(DESERT_OAK_SLAB, 5, 20);
        flammable.add(DESERT_OAK_FENCES, 5, 20);
        flammable.add(DESERT_OAK_FENCE_GATE, 5, 20);
        flammable.add(DESERT_OAK_LEAVES, 30, 60);

        // [[tabs]] Rangement dans les onglets du jeu
        ItemGroupEvents.modifyEntriesEvent(ItemGroups.BUILDING_BLOCKS).register(entries -> {

            entries.addAfter(Items.CHERRY_BUTTON, DESERT_OAK_LOGS, DESERT_OAK_WOOD, STRIPPED_DESERT_OAK_LOG,
                    STRIPPED_DESERT_OAK_WOOD, DESERT_OAK_PLANKS, DESERT_OAK_STAIRS, DESERT_OAK_SLAB, DESERT_OAK_FENCES,
                    DESERT_OAK_FENCE_GATE, DESERT_OAK_DOOR, DESERT_OAK_TRAPDOOR, DESERT_OAK_PRESSURE_PLATE, DESERT_OAK_BUTTON);
        });

        ItemGroupEvents.modifyEntriesEvent(ItemGroups.NATURAL).register(entries -> {
            entries.addAfter(Items.CHERRY_LOG, DESERT_OAK_LOGS);
            entries.addAfter(Items.CHERRY_LEAVES, DESERT_OAK_LEAVES);
        });
    }
}
