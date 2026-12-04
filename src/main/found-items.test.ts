import { describe, expect, it } from 'vitest';

import type { DungeonItems, Inventory } from '../shared/inventory';
import { addFoundItems, type FoundItem } from './found-items';

const emptyDungeon: DungeonItems = {
  smallKeys: 0,
  bossKey: false,
  map: false,
  compass: false,
  strayFairies: 0
};

const emptyInventory: Inventory = {
  items: [],
  masks: [],
  bottles: [],
  tradeItems: [],
  songs: [],
  lullabyIntro: false,
  bossRemains: [],
  bombersNotebook: false,
  sword: null,
  shield: null,
  quiver: 0,
  bombBag: 0,
  wallet: 0,
  magic: 0,
  doubleDefense: false,
  maxHearts: 0,
  heartPieces: 0,
  swampTokens: 0,
  oceanTokens: 0,
  dungeons: {
    Woodfall: emptyDungeon,
    Snowhead: emptyDungeon,
    GreatBay: emptyDungeon,
    StoneTower: emptyDungeon
  }
};

const found = (...names: ReadonlyArray<FoundItem['name']>): ReadonlyArray<FoundItem> =>
  names.map((name, at) => ({ name, source: at }));

describe('addFoundItems', () => {
  it('carries heart pieces into whole hearts and keeps low-heart saves intact', () => {
    const lowHeartSave: Inventory = { ...emptyInventory, maxHearts: 1 };
    expect(addFoundItems(lowHeartSave, []).inventory).toMatchObject({
      maxHearts: 1,
      heartPieces: 0
    });

    const recompHearts = addFoundItems(
      emptyInventory,
      found(
        'ITEM_HEART_CONTAINER',
        'ITEM_HEART_CONTAINER',
        'ITEM_HEART_PIECE_2',
        'ITEM_HEART_PIECE_2',
        'ITEM_HEART_PIECE_2',
        'ITEM_HEART_PIECE_2',
        'ITEM_HEART_PIECE_2'
      ),
      1
    ).inventory;
    expect(recompHearts).toMatchObject({ maxHearts: 4, heartPieces: 1 });
  });

  it('merges bottles, tokens, keys, and stray fairies by keeping the higher count', () => {
    const held: Inventory = {
      ...emptyInventory,
      bottles: ['Milk'],
      swampTokens: 5,
      oceanTokens: 1,
      dungeons: {
        ...emptyInventory.dungeons,
        Woodfall: { ...emptyDungeon, smallKeys: 1, strayFairies: 4 }
      }
    };

    const result = addFoundItems(
      held,
      found(
        'ITEM_BOTTLE',
        'ITEM_LONGSHOT',
        'ITEM_SKULL_TOKEN_SWAMP',
        'ITEM_SKULL_TOKEN_OCEAN',
        'ITEM_SKULL_TOKEN_OCEAN',
        'ITEM_KEY_SMALL_WOODFALL',
        'ITEM_KEY_SMALL_WOODFALL',
        'ITEM_STRAY_FAIRIES_WOODFALL',
        'ITEM_STRAY_FAIRIES_WOODFALL'
      )
    );

    expect(result.inventory.bottles).toEqual(['Milk', 'RedPotion']);
    expect(result.bottleContents).toEqual(['RedPotion']);
    expect(result.inventory.swampTokens).toBe(5);
    expect(result.inventory.oceanTokens).toBe(2);
    expect(result.inventory.dungeons.Woodfall).toMatchObject({
      smallKeys: 2,
      strayFairies: 4
    });
  });

  it('counts progressive upgrades and lullaby halves', () => {
    const result = addFoundItems(
      emptyInventory,
      found(
        'ITEM_PROGRESSIVE_SWORD',
        'ITEM_PROGRESSIVE_SWORD',
        'ITEM_PROGRESSIVE_BOW',
        'ITEM_PROGRESSIVE_BOMB_BAG',
        'ITEM_PROGRESSIVE_LULLABY',
        'ITEM_PROGRESSIVE_LULLABY'
      )
    ).inventory;

    expect(result.sword).toBe('RazorSword');
    expect(result.quiver).toBe(1);
    expect(result.bombBag).toBe(1);
    expect(result.items).toEqual(expect.arrayContaining(['Arrow', 'Bomb']));
    expect(result.lullabyIntro).toBe(true);
    expect(result.songs).toContain('GoronLullaby');
  });
});
