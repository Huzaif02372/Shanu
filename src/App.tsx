import { Map, Play, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { WorldSelectModal } from './components/WorldSelectModal';
import { EarnOSEngine } from './game/engine';
import {
  EARNOS_LOGO_PATH,
  HudSnapshot,
  OutfitId,
  SaveData,
  WorldId,
} from './game/types';
import { WORLDS } from './game/worlds';

const SAVE_KEY = 'earnos_adventure_save_v1';

function createInitialSave(): SaveData {
  const worlds = {} as SaveData['worlds'];
  for (const w of WORLDS) {
    worlds[w.id] = {
      completed: false,
      stars: 0,
      bestCoins: 0,
      bestTime: null,
      bossDefeated: false,
    };
  }
  return {
    totalCoins: 0,
    unlockedOutfits: ['classic'],
    selectedOutfit: 'classic',
    worlds,
  };
}

function loadSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const base = createInitialSave();
    return {
      totalCoins: typeof parsed.totalCoins === 'number' ? parsed.totalCoins : 0,
      unlockedOutfits:
        Array.isArray(parsed.unlockedOutfits) && parsed.unlockedOutfits.length > 0
          ? parsed.unlockedOutfits
          : ['classic'],
      selectedOutfit: parsed.selectedOutfit ?? 'classic',
      worlds: { ...base.worlds, ...(parsed.worlds ?? {}) },
    };
  } catch {
    return createInitialSave();
  }
}

const INITIAL_HUD: HudSnapshot = {
  mode: 'title',
  worldId: 'shopping',
  worldIndex: 0,
  worldName: WORLDS[0].name,
  coins: 0,
  coinGoal: WORLDS[0].coinGoal,
  boxesHit: 0,
  boxGoal: WORLDS[0].boxGoal,
  enemiesDefeated: 0,
  score: 0,
  hp: 3,
  maxHp: 3,
  shieldTimer: 0,
  boostTimer: 0,
  magnetTimer: 0,
  magnetCooldown: 0,
  superJumpTimer: 0,
  activePower: null,
  powerTimer: 0,
  powerMaxTimer: 12,
  elapsed: 0,
  checkpointReached: false,
  bossActive: false,
  bossName: WORLDS[0].boss.name,
  bossHp: WORLDS[0].boss.maxHp,
  bossMaxHp: WORLDS[0].boss.maxHp,
  bossStunned: false,
  bossDefeated: false,
  portalReady: false,
  muted: false,
  isTouchDevice: false,
  autoRun: false,
  toastText: '',
  powerBanner: null,
  starsEarned: 0,
  missionsComplete: { coins: false, boxes: false, boss: false },
  doubleJumpReady: true,
};

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<EarnOSEngine | null>(null);
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [modalOpen, setModalOpen] = useState<'worlds' | 'vault' | null>(null);

  const persistSave = useCallback((next: SaveData) => {
    setSave(next);
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleVictory = useCallback(
    (worldId: WorldId, coins: number, stars: number, elapsed: number, bossDefeated: boolean) => {
      setSave((prev) => {
        const wPrev = prev.worlds[worldId];
        const next: SaveData = {
          ...prev,
          totalCoins: prev.totalCoins + coins,
          worlds: {
            ...prev.worlds,
            [worldId]: {
              completed: true,
              stars: Math.max(wPrev.stars, stars),
              bestCoins: Math.max(wPrev.bestCoins, coins),
              bestTime: wPrev.bestTime === null ? elapsed : Math.min(wPrev.bestTime, elapsed),
              bossDefeated: wPrev.bossDefeated || bossDefeated,
            },
          },
        };
        try {
          window.localStorage.setItem(SAVE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
    },
    [],
  );

  const handleGameOver = useCallback((_worldId: WorldId, coins: number) => {
    if (coins <= 0) return;
    setSave((prev) => {
      const next: SaveData = {
        ...prev,
        totalCoins: prev.totalCoins + coins,
      };
      try {
        window.localStorage.setItem(SAVE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new EarnOSEngine(el, save.selectedOutfit, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onVictory: handleVictory,
      onGameOver: handleGameOver,
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectWorld = (worldId: WorldId) => {
    setModalOpen(null);
    engineRef.current?.startPlay(worldId);
  };

  const handleSelectOutfit = (outfitId: OutfitId) => {
    const next: SaveData = { ...save, selectedOutfit: outfitId };
    persistSave(next);
    engineRef.current?.setOutfit(outfitId);
    engineRef.current?.sound.playUiClick();
  };

  const handleBuyOutfit = (outfitId: OutfitId, cost: number) => {
    if (save.totalCoins < cost || save.unlockedOutfits.includes(outfitId)) return;
    const next: SaveData = {
      ...save,
      totalCoins: save.totalCoins - cost,
      unlockedOutfits: [...save.unlockedOutfits, outfitId],
      selectedOutfit: outfitId,
    };
    persistSave(next);
    engineRef.current?.setOutfit(outfitId);
    engineRef.current?.sound.playHeal();
  };

  const nextWorld = WORLDS[hud.worldIndex + 1];
  const totalStars = WORLDS.reduce((acc, w) => acc + (save.worlds[w.id]?.stars ?? 0), 0);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#040718]">
      {/* Isolated Full-Screen WebGL Viewport */}
      <div ref={mountRef} className="fixed inset-0 z-0 h-full w-full" />

      {/* Title Screen Overlay */}
      {hud.mode === 'title' && !modalOpen && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-cyan-400/50 bg-[#070e28]/90 px-3 py-2 text-white shadow-lg">
              <img
                src={EARNOS_LOGO_PATH}
                alt="EarnOS logo"
                className="h-8 w-8 rounded-md border border-cyan-400/40 bg-black object-contain"
                referrerPolicy="no-referrer"
              />
              <span className="font-display text-sm font-extrabold tracking-tight text-cyan-100">
                @earnos_io
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-2xl border border-purple-400/50 bg-[#070e28]/90 px-3.5 py-2 text-xs font-bold text-amber-300 tabular-nums sm:flex">
                <span>{save.totalCoins} coins</span>
                <span className="text-slate-500">·</span>
                <span className="text-cyan-200">{totalStars}/15 stars</span>
              </div>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-400/50 bg-[#070e28]/90 text-cyan-200 shadow-lg hover:bg-[#10204d]"
              >
                {hud.muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Bottom-Centered Title Card keeping Hopper & dark futuristic 3D side-scroll scene unobstructed */}
          <div className="pointer-events-auto mx-auto flex w-full max-w-md flex-col items-center rounded-3xl border border-cyan-400/55 bg-[#070e28]/92 px-5 py-5 text-center text-white shadow-2xl sm:max-w-lg sm:px-7">
            <div className="mb-2 flex items-center justify-center gap-3">
              <img
                src={EARNOS_LOGO_PATH}
                alt="EarnOS"
                className="animate-float-slow h-11 w-11 rounded-xl border border-cyan-400/55 bg-black object-contain shadow-lg"
                referrerPolicy="no-referrer"
              />
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                EarnOS Adventure
              </h1>
            </div>
            <p className="mb-4 max-w-sm text-xs leading-relaxed text-cyan-100/85 sm:text-sm">
              Dash across neon 3D platforms, double jump past hazards, and defeat five bosses.
            </p>

            <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => engineRef.current?.startPlay()}
                className="flex items-center justify-center gap-2 rounded-2xl border border-cyan-200/80 bg-gradient-to-r from-cyan-400 to-purple-600 px-8 py-3 font-display text-base font-extrabold text-white shadow-lg transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98]"
              >
                <Play className="h-5 w-5 fill-current" />
                Play Now
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen('worlds')}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-cyan-400/45 bg-[#101c46] px-4 py-3 text-sm font-extrabold text-cyan-200 hover:bg-[#162761]"
                >
                  <Map className="h-4 w-4" />
                  Levels
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen('vault')}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-purple-400/45 bg-[#191144] px-4 py-3 text-sm font-extrabold text-purple-200 hover:bg-[#23185e]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Vault
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Gameplay HUD & Large Mobile Controls */}
      {hud.mode !== 'title' && (
        <GameHud
          hud={hud}
          hasNextWorld={Boolean(nextWorld)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => engineRef.current?.setPaused(true)}
          onResume={() => engineRef.current?.setPaused(false)}
          onRestart={() => engineRef.current?.loadWorld(hud.worldId, 'playing')}
          onOpenWorlds={() => {
            if (hud.mode === 'playing') engineRef.current?.setPaused(true);
            setModalOpen('worlds');
          }}
          onNextWorld={() => {
            if (nextWorld) engineRef.current?.startPlay(nextWorld.id);
          }}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
          onMoveButton={(dir, active) => engineRef.current?.setMoveButton(dir, active)}
          onJump={() => engineRef.current?.triggerJump()}
          onJumpRelease={() => engineRef.current?.releaseJump()}
          onPound={() => engineRef.current?.triggerPound()}
          onToggleMagnet={() => engineRef.current?.toggleMagnet()}
          onToggleAutoRun={() => engineRef.current?.toggleAutoRun()}
        />
      )}

      {/* Level Select & Reward Vault Modal */}
      {modalOpen && (
        <WorldSelectModal
          save={save}
          currentWorldId={hud.worldId}
          initialTab={modalOpen}
          onSelectWorld={handleSelectWorld}
          onSelectOutfit={handleSelectOutfit}
          onBuyOutfit={handleBuyOutfit}
          onClose={() => setModalOpen(null)}
        />
      )}
    </div>
  );
}

export default App;
