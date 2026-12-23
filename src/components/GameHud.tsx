import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronsUp,
  Coins,
  Heart,
  Magnet,
  Map,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Star,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { EARNOS_LOGO_PATH, HudSnapshot, PowerUpType } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  hasNextWorld: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onOpenWorlds: () => void;
  onNextWorld: () => void;
  onReturnTitle: () => void;
  onMoveButton: (dir: 'left' | 'right' | 'forward' | 'back', active: boolean) => void;
  onJump: () => void;
  onJumpRelease?: () => void;
  onPound: () => void;
  onToggleMagnet: () => void;
  onToggleAutoRun: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function powerMeta(type: PowerUpType): {
  label: string;
  bar: string;
  text: string;
  border: string;
  bg: string;
} {
  if (type === 'shield') {
    return {
      label: 'Shield',
      bar: 'bg-cyan-400',
      text: 'text-cyan-200',
      border: 'border-cyan-400/75',
      bg: 'bg-[#070e28]/92',
    };
  }
  if (type === 'boost') {
    return {
      label: 'Speed Boost',
      bar: 'bg-purple-400',
      text: 'text-purple-200',
      border: 'border-purple-400/75',
      bg: 'bg-[#070e28]/92',
    };
  }
  if (type === 'superjump') {
    return {
      label: 'Super Jump',
      bar: 'bg-emerald-400',
      text: 'text-emerald-200',
      border: 'border-emerald-400/75',
      bg: 'bg-[#070e28]/92',
    };
  }
  return {
    label: 'Coin Magnet',
    bar: 'bg-amber-400',
    text: 'text-amber-200',
    border: 'border-amber-400/75',
    bg: 'bg-[#070e28]/92',
  };
}

function PowerIcon({ type, className }: { type: PowerUpType; className?: string }) {
  if (type === 'shield') return <Shield className={className} />;
  if (type === 'boost') return <Zap className={className} />;
  if (type === 'superjump') return <ChevronsUp className={className} />;
  return <Magnet className={className} />;
}

export function GameHud({
  hud,
  hasNextWorld,
  onToggleMute,
  onPause,
  onResume,
  onRestart,
  onOpenWorlds,
  onNextWorld,
  onReturnTitle,
  onMoveButton,
  onJump,
  onJumpRelease,
  onPound,
  onToggleMagnet,
  onToggleAutoRun,
}: GameHudProps) {
  void onToggleAutoRun;
  const isPlaying = hud.mode === 'playing';
  const activeMeta = hud.activePower ? powerMeta(hud.activePower) : null;

  const bindDir = (dir: 'left' | 'right' | 'forward' | 'back') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic pointers
      }
      onMoveButton(dir, true);
    },
    onPointerUp: () => onMoveButton(dir, false),
    onPointerCancel: () => onMoveButton(dir, false),
    onLostPointerCapture: () => onMoveButton(dir, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top HUD Row + Health & Active Power-Up Bar Below */}
      <div className="flex flex-col gap-2">
        {/* Main 3-Zone Top HUD: [Level # & Name] — [Coins & Score] — [Sound & Pause] */}
        <div className="grid grid-cols-[1fr_auto_auto] items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
          {/* TOP LEFT: Level Number & Level Name with exact unmodified EarnOS logo */}
          <div className="pointer-events-auto flex items-center gap-2 justify-self-start rounded-2xl border border-cyan-400/55 bg-[#070e28]/90 px-2.5 py-1.5 text-white shadow-lg">
            <img
              src={EARNOS_LOGO_PATH}
              alt="EarnOS"
              className="h-7 w-7 shrink-0 rounded-md border border-cyan-400/45 bg-black object-contain sm:h-8 sm:w-8"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0 leading-tight">
              <div className="text-[10px] font-extrabold tracking-wider text-cyan-300 uppercase">
                Level {hud.worldIndex + 1}
              </div>
              <div className="truncate font-display text-xs font-extrabold text-white sm:text-sm">
                {hud.worldName}
              </div>
            </div>
          </div>

          {/* TOP CENTER: Collected Coins & Score */}
          <div className="pointer-events-auto flex items-center gap-2.5 justify-self-center rounded-2xl border border-purple-400/55 bg-[#070e28]/90 px-3 py-1.5 text-white shadow-lg sm:gap-4 sm:px-4">
            <div className="flex items-center gap-1.5">
              <Coins className="h-4 w-4 shrink-0 text-amber-400" />
              <span className="font-display text-sm font-extrabold text-amber-300 tabular-nums sm:text-base">
                {hud.coins}
                <span className="text-[11px] font-semibold text-slate-400">/{hud.coinGoal}</span>
              </span>
            </div>
            <span className="h-4 w-px bg-white/15" aria-hidden="true" />
            <div className="flex flex-col leading-none">
              <span className="text-[9px] font-bold tracking-wide text-purple-300 uppercase">
                Score
              </span>
              <span className="font-display text-sm font-extrabold text-white tabular-nums">
                {hud.score}
              </span>
            </div>
          </div>

          {/* TOP RIGHT: Sound & Pause Buttons */}
          <div className="pointer-events-auto flex items-center gap-1.5 justify-self-end">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-400/55 bg-[#070e28]/90 text-cyan-200 shadow-lg transition-colors hover:bg-[#10204d]"
            >
              {hud.muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4" />}
            </button>
            {isPlaying && (
              <button
                type="button"
                onClick={onPause}
                aria-label="Pause"
                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-purple-400/55 bg-[#070e28]/90 text-purple-200 shadow-lg transition-colors hover:bg-[#1c1347]"
              >
                <Pause className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* BELOW HUD: Health Hearts & Active Power-Up Timer */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 rounded-2xl border border-cyan-400/45 bg-[#070e28]/90 px-3 py-1.5 shadow-lg">
            <div className="flex items-center gap-1" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
              {Array.from({ length: hud.maxHp }).map((_, i) => (
                <Heart
                  key={i}
                  className={`h-4 w-4 ${
                    i < hud.hp ? 'fill-rose-500 text-rose-300' : 'text-slate-600'
                  }`}
                />
              ))}
            </div>
            <span className="mx-0.5 h-3.5 w-px bg-cyan-400/25" aria-hidden="true" />
            <span className="text-[11px] font-bold text-cyan-200 tabular-nums">
              Boxes {hud.boxesHit}/{hud.boxGoal}
            </span>
          </div>

          {activeMeta && hud.activePower && (
            <div
              className={`flex items-center gap-2 rounded-2xl border ${activeMeta.border} ${activeMeta.bg} px-3 py-1.5 shadow-lg`}
            >
              <PowerIcon type={hud.activePower} className={`h-4 w-4 ${activeMeta.text}`} />
              <div className="w-24 sm:w-32">
                <div className="mb-0.5 flex items-center justify-between text-[10px] font-extrabold">
                  <span className={activeMeta.text}>{activeMeta.label}</span>
                  <span className="text-white tabular-nums">{Math.ceil(hud.powerTimer)}s</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#152048]">
                  <div
                    className={`h-full transition-transform duration-100 ${activeMeta.bar}`}
                    style={{
                      transformOrigin: 'left center',
                      transform: `scaleX(${Math.max(0, Math.min(1, hud.powerTimer / Math.max(1, hud.powerMaxTimer)))})`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Power Activation Notification Banner */}
        {hud.powerBanner && isPlaying && (
          <div className="pointer-events-none mx-auto animate-pop-in flex items-center gap-2 rounded-2xl border border-cyan-300/80 bg-[#0b1436]/95 px-4 py-1.5 text-sm font-extrabold text-white shadow-xl">
            <PowerIcon
              type={hud.powerBanner.type}
              className={`h-4 w-4 ${powerMeta(hud.powerBanner.type).text}`}
            />
            <span className="font-display">{hud.powerBanner.label}</span>
          </div>
        )}

        {/* General Notification Toast */}
        {hud.toastText && !hud.powerBanner && isPlaying && (
          <div className="pointer-events-none mx-auto animate-pop-in rounded-2xl border border-purple-400/55 bg-[#0b1436]/92 px-4 py-1 text-center font-display text-xs font-extrabold text-cyan-200 shadow-lg sm:text-sm">
            {hud.toastText}
          </div>
        )}
      </div>

      {/* Unobstructed 3D Center Viewport */}
      <div className="flex-1" />

      {/* Bottom Area: Boss HP Bar + Large Mobile Left / Right / Jump Controls */}
      <div className="flex flex-col items-center gap-2.5">
        {hud.bossActive && !hud.bossDefeated && isPlaying && (
          <div className="w-full max-w-md rounded-2xl border border-purple-400/75 bg-[#0a1030]/94 px-4 py-2 text-white shadow-xl">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-display font-extrabold tracking-wide text-cyan-300">
                {hud.bossName}
              </span>
              <span className="font-bold text-white tabular-nums">
                {hud.bossStunned ? 'Stunned — Stomp now!' : `${hud.bossHp}/${hud.bossMaxHp} HP`}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#1a224d]">
              <div
                className={`h-full transition-transform duration-200 ${
                  hud.bossStunned ? 'bg-cyan-400' : 'bg-gradient-to-r from-rose-500 to-purple-500'
                }`}
                style={{
                  transformOrigin: 'left center',
                  transform: `scaleX(${Math.max(0, hud.bossHp / Math.max(1, hud.bossMaxHp))})`,
                }}
              />
            </div>
          </div>
        )}

        {/* LARGE SIDE-SCROLLING MOBILE CONTROLS: Left, Right, Magnet, Pound, and Large Jump Button */}
        {isPlaying && (
          <div className="pointer-events-auto flex w-full items-end justify-between gap-2 px-0.5 pb-1 sm:gap-3 sm:px-2">
            {/* LEFT SIDE: LARGE Left & Right Movement Buttons */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                {...bindDir('left')}
                aria-label="Move Left"
                style={{ WebkitTouchCallout: 'none' }}
                className="flex h-[74px] w-[72px] select-none touch-none items-center justify-center rounded-2xl border-2 border-cyan-400/80 bg-[#0b1840]/92 text-cyan-300 shadow-xl active:scale-95 active:bg-cyan-400 active:text-slate-950 sm:h-22 sm:w-26"
              >
                <ArrowLeft className="h-9 w-9 stroke-[2.8] sm:h-10 sm:w-10" />
              </button>
              <button
                type="button"
                {...bindDir('right')}
                aria-label="Move Right"
                style={{ WebkitTouchCallout: 'none' }}
                className="flex h-[74px] w-[72px] select-none touch-none items-center justify-center rounded-2xl border-2 border-cyan-400/80 bg-[#0b1840]/92 text-cyan-300 shadow-xl active:scale-95 active:bg-cyan-400 active:text-slate-950 sm:h-22 sm:w-26"
              >
                <ArrowRight className="h-9 w-9 stroke-[2.8] sm:h-10 sm:w-10" />
              </button>
            </div>

            {/* RIGHT SIDE: Coin Magnet + Ground Pound + Double Jump Status + LARGE Jump Button */}
            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onToggleMagnet();
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                  aria-label={hud.magnetTimer > 0 ? 'Disable Coin Magnet' : 'Activate Coin Magnet'}
                  aria-pressed={hud.magnetTimer > 0}
                  style={{ WebkitTouchCallout: 'none' }}
                  className={`flex h-10 select-none touch-none items-center gap-1 rounded-xl border px-2 text-[11px] font-extrabold shadow-lg active:scale-95 sm:h-11 sm:px-2.5 sm:text-xs ${
                    hud.magnetTimer > 0
                      ? 'border-amber-300 bg-amber-500 text-slate-950'
                      : hud.magnetCooldown > 0
                        ? 'border-white/20 bg-[#070d20]/85 text-slate-400'
                        : 'border-amber-400/75 bg-[#2a1d06]/92 text-amber-200'
                  }`}
                >
                  <Magnet className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="tabular-nums">
                    {hud.magnetTimer > 0
                      ? `ON ${Math.ceil(hud.magnetTimer)}s`
                      : hud.magnetCooldown > 0
                        ? `${Math.ceil(hud.magnetCooldown)}s`
                        : 'Magnet'}
                  </span>
                </button>
                <div
                  className={`hidden h-11 select-none items-center gap-1 rounded-xl border px-2.5 text-[11px] font-extrabold shadow-lg sm:flex ${
                    hud.doubleJumpReady
                      ? 'border-cyan-400/75 bg-[#07112e]/92 text-cyan-300'
                      : 'border-white/20 bg-[#070d20]/75 text-slate-500'
                  }`}
                >
                  <ChevronsUp className="h-3.5 w-3.5" />
                  2× Jump
                </div>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onPound();
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                  aria-label="Ground Pound"
                  style={{ WebkitTouchCallout: 'none' }}
                  className="flex h-10 select-none touch-none items-center gap-1 rounded-xl border border-purple-400/70 bg-[#1a1044]/92 px-2 text-[11px] font-extrabold text-purple-200 shadow-lg active:scale-95 active:bg-purple-500 active:text-white sm:h-11 sm:px-3 sm:text-xs"
                >
                  <ArrowDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  Pound
                </button>
              </div>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore capture errors on synthetic pointers
                  }
                  onJump();
                }}
                onPointerUp={() => onJumpRelease?.()}
                onPointerCancel={() => onJumpRelease?.()}
                onLostPointerCapture={() => onJumpRelease?.()}
                onContextMenu={(e) => e.preventDefault()}
                aria-label="Jump"
                style={{ WebkitTouchCallout: 'none' }}
                className="flex h-[84px] w-[92px] select-none touch-none flex-col items-center justify-center rounded-2xl border-2 border-purple-300/90 bg-gradient-to-b from-cyan-400 to-purple-600 font-display text-sm font-extrabold tracking-wide text-white shadow-2xl active:scale-95 sm:h-24 sm:w-28"
              >
                <ArrowUp className="h-8 w-8 stroke-[3] sm:h-9 sm:w-9" />
                JUMP
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Pause Modal */}
      {hud.mode === 'paused' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040718]/80 p-4">
          <div className="animate-pop-in w-full max-w-sm rounded-3xl border border-cyan-400/50 bg-[#0b1332] p-6 text-white shadow-2xl">
            <div className="mb-4 flex items-center gap-3">
              <img
                src={EARNOS_LOGO_PATH}
                alt="EarnOS"
                className="h-10 w-10 rounded-lg border border-cyan-400/45 bg-black object-contain"
                referrerPolicy="no-referrer"
              />
              <div>
                <h2 className="font-display text-xl font-extrabold">Paused</h2>
                <p className="text-xs font-semibold text-cyan-300">
                  Level {hud.worldIndex + 1} · {hud.worldName}
                </p>
              </div>
            </div>

            <div className="mb-5 space-y-2 rounded-2xl border border-cyan-400/20 bg-[#070e28] p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-200">
                  Coins ({hud.coins}/{hud.coinGoal})
                </span>
                <CheckCircle2
                  className={`h-4 w-4 ${
                    hud.missionsComplete.coins ? 'text-cyan-400' : 'text-slate-600'
                  }`}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-200">
                  Mystery Boxes ({hud.boxesHit}/{hud.boxGoal})
                </span>
                <CheckCircle2
                  className={`h-4 w-4 ${
                    hud.missionsComplete.boxes ? 'text-cyan-400' : 'text-slate-600'
                  }`}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-200">Defeat {hud.bossName}</span>
                <CheckCircle2
                  className={`h-4 w-4 ${
                    hud.missionsComplete.boss ? 'text-cyan-400' : 'text-slate-600'
                  }`}
                />
              </div>
            </div>

            <div className="mb-4 flex items-center justify-between rounded-2xl border border-purple-400/35 bg-[#070e28] px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-100">
                {hud.muted ? (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-cyan-300" />
                )}
                <span>Sound &amp; Voice</span>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                aria-pressed={!hud.muted}
                className={`rounded-xl px-3 py-1 text-xs font-extrabold transition-colors ${
                  hud.muted
                    ? 'border border-white/20 bg-slate-800 text-slate-300'
                    : 'border border-cyan-300/70 bg-cyan-500/20 text-cyan-200'
                }`}
              >
                {hud.muted ? 'OFF' : 'ON'}
              </button>
            </div>

            <div className="grid gap-2">
              <button
                type="button"
                onClick={onResume}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-purple-500 py-2.5 text-sm font-extrabold text-white shadow-lg"
              >
                <Play className="h-4 w-4 fill-current" />
                Resume
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-cyan-400/35 bg-[#121d46] py-2.5 text-sm font-bold text-white hover:bg-[#19285e]"
              >
                <RotateCcw className="h-4 w-4" />
                Restart Level
              </button>
              <button
                type="button"
                onClick={onOpenWorlds}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-purple-400/35 bg-[#121d46] py-2.5 text-sm font-bold text-cyan-200 hover:bg-[#19285e]"
              >
                <Map className="h-4 w-4" />
                Levels & Vault
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full rounded-xl py-2 text-xs font-semibold text-slate-400 hover:text-cyan-200"
              >
                Back to Title
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Modal */}
      {hud.mode === 'victory' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040718]/82 p-4">
          <div className="animate-pop-in w-full max-w-md rounded-3xl border border-cyan-400/60 bg-[#0b1332] p-6 text-center text-white shadow-2xl">
            <img
              src={EARNOS_LOGO_PATH}
              alt="EarnOS"
              className="mx-auto mb-3 h-14 w-14 rounded-xl border border-cyan-400/50 bg-black object-contain"
              referrerPolicy="no-referrer"
            />
            <h2 className="font-display text-2xl font-extrabold text-cyan-300">
              Level {hud.worldIndex + 1} Cleared!
            </h2>
            <p className="mt-1 text-sm font-semibold text-purple-200">{hud.worldName}</p>

            <div className="my-4 flex items-center justify-center gap-2">
              {[0, 1, 2].map((i) => (
                <Star
                  key={i}
                  className={`h-8 w-8 ${
                    i < hud.starsEarned ? 'fill-amber-400 text-amber-300' : 'text-slate-700'
                  }`}
                />
              ))}
            </div>

            <div className="mb-5 grid grid-cols-3 gap-2 rounded-2xl border border-cyan-400/20 bg-[#070e28] p-3 text-xs tabular-nums">
              <div>
                <div className="text-slate-400">Coins</div>
                <div className="mt-0.5 font-display text-base font-extrabold text-amber-300">
                  +{hud.coins}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Score</div>
                <div className="mt-0.5 font-display text-base font-extrabold text-white">
                  {hud.score}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Time</div>
                <div className="mt-0.5 font-display text-base font-extrabold text-cyan-300">
                  {formatTime(hud.elapsed)}
                </div>
              </div>
            </div>

            <div className="grid gap-2">
              {hasNextWorld && (
                <button
                  type="button"
                  onClick={onNextWorld}
                  className="w-full rounded-2xl bg-gradient-to-r from-cyan-400 to-purple-500 py-2.5 text-sm font-extrabold text-white shadow-lg"
                >
                  Next Level
                </button>
              )}
              <button
                type="button"
                onClick={onOpenWorlds}
                className="w-full rounded-2xl border border-purple-400/50 bg-[#1c1347] py-2.5 text-sm font-extrabold text-cyan-200 hover:bg-[#271b60]"
              >
                Levels & Reward Vault
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full rounded-2xl border border-cyan-400/30 bg-[#121d46] py-2.5 text-sm font-bold text-white hover:bg-[#19285e]"
              >
                Play Again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {hud.mode === 'gameover' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040718]/86 p-4">
          <div className="animate-pop-in w-full max-w-sm rounded-3xl border border-purple-400/60 bg-[#0b1332] p-6 text-center text-white shadow-2xl">
            <img
              src={EARNOS_LOGO_PATH}
              alt="EarnOS"
              className="mx-auto mb-3 h-12 w-12 rounded-xl border border-purple-400/45 bg-black object-contain"
              referrerPolicy="no-referrer"
            />
            <h2 className="font-display text-2xl font-extrabold text-rose-400">
              Game Over
            </h2>
            <p className="mt-1 text-xs font-medium text-slate-300">
              All 3 lives lost · Level {hud.worldIndex + 1} · {hud.worldName}
            </p>
            <div className="my-4 grid grid-cols-2 gap-2.5 rounded-2xl border border-cyan-400/25 bg-[#070e28] p-3 text-xs tabular-nums">
              <div>
                <div className="text-slate-400">Final Score</div>
                <div className="mt-0.5 font-display text-lg font-extrabold text-white">
                  {hud.score}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Coins Collected</div>
                <div className="mt-0.5 font-display text-lg font-extrabold text-amber-300">
                  {hud.coins}
                </div>
              </div>
            </div>
            <div className="grid gap-2">
              <button
                type="button"
                onClick={onRestart}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-purple-500 py-2.5 text-sm font-extrabold text-white shadow-lg"
              >
                <RotateCcw className="h-4 w-4" />
                Restart Level
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full rounded-2xl border border-cyan-400/45 bg-[#121d46] py-2.5 text-sm font-bold text-cyan-200 hover:bg-[#19285e]"
              >
                Return to Main Menu
              </button>
              <button
                type="button"
                onClick={onOpenWorlds}
                className="w-full rounded-xl py-2 text-xs font-semibold text-slate-400 hover:text-cyan-200"
              >
                Choose Another Level
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
