import React, { useState } from 'react';
import { Coins, ShoppingBag, Trash2, X } from 'lucide-react';
import { SHOP_ITEMS } from '../data/items';
import { soundEngine } from '../services/audio';
import { ItemCategory } from '../types/game';

interface ItemShopModalProps {
  gold: number;
  ownedItemIds: string[];
  onBuyItem: (itemId: string) => void;
  onSellItem?: (slotIndex: number) => void;
  onClose: () => void;
}

const CATEGORIES: Array<'Semua' | ItemCategory> = [
  'Semua',
  'Attack',
  'Magic',
  'Defense',
  'Movement',
  'Support',
  'Jungle',
];

export const ItemShopModal: React.FC<ItemShopModalProps> = ({
  gold,
  ownedItemIds,
  onBuyItem,
  onSellItem,
  onClose,
}) => {
  const [cat, setCat] = useState<'Semua' | ItemCategory>('Semua');

  const items = cat === 'Semua' ? SHOP_ITEMS : SHOP_ITEMS.filter((i) => i.category === cat);

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/80 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl max-h-[90vh] bg-slate-900 border border-slate-700 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display font-bold text-lg text-white">
                Toko Item Pertarungan (24 Item)
              </h2>
              <p className="text-xs text-slate-400 font-mono-num">
                Slot Terpakai: {ownedItemIds.length}/6
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 font-mono-num font-bold text-amber-400 text-sm">
              <Coins className="w-4 h-4" />
              <span>{gold} Gold</span>
            </div>
            <button
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Owned 6-Slot Strip with Sell Action */}
        {ownedItemIds.length > 0 && (
          <div className="px-5 py-2.5 bg-slate-950/60 border-b border-slate-800 flex items-center gap-2 overflow-x-auto">
            <span className="text-[11px] font-semibold text-slate-400 shrink-0">Tas Hero:</span>
            {ownedItemIds.map((id, idx) => {
              const item = SHOP_ITEMS.find((i) => i.id === id);
              if (!item) return null;
              return (
                <div
                  key={`${id}-${idx}`}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white shrink-0"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span>{item.name}</span>
                  {onSellItem && (
                    <button
                      onClick={() => onSellItem(idx)}
                      className="text-rose-400 hover:text-rose-300 ml-1 cursor-pointer"
                      title={`Jual (+${Math.round(item.price * 0.65)}G)`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Category Filter */}
        <div className="flex items-center gap-1.5 px-5 py-3 border-b border-slate-800 overflow-x-auto shrink-0">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => {
                soundEngine.playClick();
                setCat(c);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                cat === c
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Items Grid */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 content-start">
          {items.map((item) => {
            const canAfford = gold >= item.price && ownedItemIds.length < 6;
            const ownedCount = ownedItemIds.filter((id) => id === item.id).length;
            return (
              <div
                key={item.id}
                className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-white">{item.name}</span>
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                  </div>
                  <p className="text-[11px] text-sky-300 mt-0.5">
                    {item.category} {ownedCount > 0 ? `· Dimiliki x${ownedCount}` : ''}
                  </p>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">{item.description}</p>
                  {item.passiveName && (
                    <p className="text-[11px] text-amber-300 mt-1.5">
                      <strong>Pasif ({item.passiveName}):</strong> {item.passiveDescription}
                    </p>
                  )}
                  {item.activeName && (
                    <p className="text-[11px] text-emerald-300 mt-1">
                      <strong>Aktif ({item.activeName}):</strong> {item.activeDescription}
                    </p>
                  )}
                </div>

                <button
                  disabled={!canAfford}
                  onClick={() => onBuyItem(item.id)}
                  className={`w-full py-2 rounded-lg font-mono-num font-bold text-xs transition-colors cursor-pointer ${
                    canAfford
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {ownedItemIds.length >= 6
                    ? 'Slot Penuh (6/6)'
                    : gold >= item.price
                    ? `Beli · ${item.price}G`
                    : `Butuh ${item.price}G`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
