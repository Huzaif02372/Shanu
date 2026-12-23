import { Check, Crown, Lock, Play, Star, X } from 'lucide-react';
import { useState } from 'react';
import {
  EARNOS_LOGO_PATH,
  OUTFITS,
  OutfitId,
  SaveData,
  WorldId,
} from '../game/types';
import { WORLDS } from '../game/worlds';

interface WorldSelectModalProps {
  save: SaveData;
  currentWorldId: WorldId;
  initialTab?: 'worlds' | 'vault';
  onSelectWorld: (worldId: WorldId) => void;
  onSelectOutfit: (outfitId: OutfitId) => void;
  onBuyOutfit: (outfitId: OutfitId, cost: number) => void;
  onClose: () => void;
}

export function WorldSelectModal({
  save,
  currentWorldId,
  initialTab = 'worlds',
  onSelectWorld,
  onSelectOutfit,
  onBuyOutfit,
  onClose,
}: WorldSelectModalProps) {
  const [tab, setTab] = useState<'worlds' | 'vault'>(initialTab);

  const totalStars = WORLDS.reduce(
    (sum, w) => sum + (save.worlds[w.id]?.stars ?? 0),
    0,
  );
  const maxStars = WORLDS.length * 3;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040718]/82 p-4">
      <div className="animate-pop-in flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-cyan-400/45 bg-[#0b1332] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-cyan-400/20 px-5 py-4">
          <div className="flex items-center gap-3">
            <img
              src={EARNOS_LOGO_PATH}
              alt="EarnOS"
              className="h-9 w-9 shrink-0 rounded-lg border border-cyan-400/45 bg-black object-contain"
              referrerPolicy="no-referrer"
            />
            <div>
              <h2 className="font-display text-lg font-extrabold leading-tight sm:text-xl">
                {tab === 'worlds' ? 'Select Level' : 'Reward Vault'}
              </h2>
              <p className="text-xs font-semibold text-cyan-300 tabular-nums">
                {save.totalCoins} EarnOS Coins · {totalStars}/{maxStars} Stars
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-cyan-400/20 bg-[#070e28] p-1">
              <button
                type="button"
                onClick={() => setTab('worlds')}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  tab === 'worlds'
                    ? 'bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Levels
              </button>
              <button
                type="button"
                onClick={() => setTab('vault')}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  tab === 'vault'
                    ? 'bg-gradient-to-r from-purple-400 to-fuchsia-500 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Vault
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/25 bg-[#121d46] text-cyan-200 transition-colors hover:bg-[#19285e]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'worlds' ? (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {WORLDS.map((w) => {
                const prog = save.worlds[w.id];
                const active = w.id === currentWorldId;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onSelectWorld(w.id)}
                    className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 ${
                      active
                        ? 'border-cyan-400 bg-[#122052]'
                        : 'border-cyan-400/20 bg-[#070e28] hover:border-purple-400/70 hover:bg-[#101a42]'
                    }`}
                  >
                    <div>
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-extrabold tracking-wide text-cyan-300 uppercase">
                          Level {w.index + 1}
                        </span>
                        <div className="flex items-center gap-0.5">
                          {[0, 1, 2].map((i) => (
                            <Star
                              key={i}
                              className={`h-4 w-4 ${
                                i < (prog?.stars ?? 0)
                                  ? 'fill-amber-400 text-amber-300'
                                  : 'text-slate-700'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <div
                        className="mb-3 h-1.5 w-full overflow-hidden rounded-full"
                        style={{ backgroundColor: w.tagColor }}
                      />

                      <h3 className="font-display text-base font-extrabold text-white sm:text-lg">
                        {w.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {w.subtitle}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-cyan-400/15 pt-3 text-xs text-slate-300">
                      <span className="tabular-nums">
                        Best: {prog?.bestCoins ?? 0}/{w.coinGoal} coins
                      </span>
                      <span className="inline-flex items-center gap-1 font-extrabold text-cyan-300 group-hover:text-cyan-200">
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Play
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {OUTFITS.map((o) => {
                const unlocked = save.unlockedOutfits.includes(o.id);
                const selected = save.selectedOutfit === o.id;
                const canAfford = save.totalCoins >= o.cost;

                return (
                  <div
                    key={o.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 ${
                      selected
                        ? 'border-cyan-400 bg-[#122052]'
                        : 'border-cyan-400/20 bg-[#070e28]'
                    }`}
                  >
                    <div>
                      <div className="mb-3 flex items-center justify-between">
                        <span
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/35"
                          style={{ backgroundColor: o.swatch }}
                        >
                          {o.hasCrown ? (
                            <Crown className="h-5 w-5 text-amber-300" />
                          ) : (
                            <img
                              src={EARNOS_LOGO_PATH}
                              alt=""
                              className="h-6 w-6 rounded bg-black object-contain"
                              referrerPolicy="no-referrer"
                            />
                          )}
                        </span>
                        <span className="text-xs font-bold text-amber-300 tabular-nums">
                          {unlocked ? 'Owned' : `${o.cost} coins`}
                        </span>
                      </div>

                      <h3 className="font-display text-base font-extrabold text-white">
                        {o.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-300">
                        {o.hasCrown
                          ? 'Includes golden champion crown'
                          : 'Custom cyber suit for Hopper'}
                      </p>
                    </div>

                    <div className="mt-4">
                      {selected ? (
                        <div className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 py-2 text-xs font-bold text-cyan-200">
                          <Check className="h-4 w-4" />
                          Equipped
                        </div>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectOutfit(o.id)}
                          className="w-full rounded-xl bg-gradient-to-r from-cyan-400 to-purple-500 py-2 text-xs font-extrabold text-white hover:opacity-95"
                        >
                          Equip
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuyOutfit(o.id, o.cost)}
                          className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition-colors ${
                            canAfford
                              ? 'bg-gradient-to-r from-purple-500 to-cyan-400 text-white hover:opacity-95'
                              : 'cursor-not-allowed border border-white/10 bg-[#111938] text-slate-500'
                          }`}
                        >
                          <Lock className="h-3.5 w-3.5" />
                          Unlock ({o.cost})
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
