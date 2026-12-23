/**
 * Authoritative 3-life, death-animation, checkpoint, and respawn state machine
 * shared by EarnOSEngine and automated unit tests.
 */
export const MAX_LIVES = 3;
export const DEATH_ANIM_ENEMY_DURATION = 0.78;
export const DEATH_ANIM_PIT_DURATION = 0.42;
export const RESPAWN_INVULN_DURATION = 2.2;

export type LifePhase = 'alive' | 'dying' | 'gameover';
export type DeathCause = 'pit' | 'enemy' | 'hazard';

export interface LifeState {
  lives: number;
  maxLives: number;
  phase: LifePhase;
  deathTimer: number;
  deathCause: DeathCause | null;
  invulnTimer: number;
  checkpointX: number;
  checkpointY: number;
  checkpointActivated: boolean;
}

export function createInitialLifeState(spawnX: number, spawnY: number): LifeState {
  return {
    lives: MAX_LIVES,
    maxLives: MAX_LIVES,
    phase: 'alive',
    deathTimer: 0,
    deathCause: null,
    invulnTimer: 0,
    checkpointX: spawnX,
    checkpointY: spawnY,
    checkpointActivated: false,
  };
}

export interface HitOutcome {
  action: 'ignored' | 'shield_break' | 'life_lost';
  remainingLives: number;
}

/**
 * Processes damage or a pit fall against the 3-life state machine.
 * - Never deducts twice while already dying or in game over.
 * - Pit falls always bypass temporary invulnerability & shield.
 * - Non-pit hits break active shield before consuming a life.
 */
export function applyFatalHit(
  state: LifeState,
  cause: DeathCause,
  shieldActive: boolean,
): HitOutcome {
  if (state.phase !== 'alive') {
    return { action: 'ignored', remainingLives: state.lives };
  }
  if (cause !== 'pit' && state.invulnTimer > 0) {
    return { action: 'ignored', remainingLives: state.lives };
  }
  if (cause !== 'pit' && shieldActive) {
    state.invulnTimer = 1.1;
    return { action: 'shield_break', remainingLives: state.lives };
  }

  state.lives = Math.max(0, state.lives - 1);
  state.phase = 'dying';
  state.deathCause = cause;
  state.deathTimer = cause === 'pit' ? DEATH_ANIM_PIT_DURATION : DEATH_ANIM_ENEMY_DURATION;
  return { action: 'life_lost', remainingLives: state.lives };
}

export interface TickLifeOutcome {
  event: 'none' | 'respawn' | 'gameover';
}

/**
 * Advances death animation & temporary post-respawn invulnerability timers.
 * Emits `'respawn'` when lives remain, or `'gameover'` when all 3 lives are lost.
 */
export function tickLifeState(state: LifeState, dt: number): TickLifeOutcome {
  const stepDt = Math.max(0, dt);
  if (state.phase === 'dying') {
    state.deathTimer -= stepDt;
    if (state.deathTimer <= 0) {
      state.deathTimer = 0;
      if (state.lives <= 0) {
        state.phase = 'gameover';
        return { event: 'gameover' };
      }
      state.phase = 'alive';
      state.deathCause = null;
      state.invulnTimer = RESPAWN_INVULN_DURATION;
      return { event: 'respawn' };
    }
    return { event: 'none' };
  }
  if (state.invulnTimer > 0) {
    state.invulnTimer = Math.max(0, state.invulnTimer - stepDt);
  }
  return { event: 'none' };
}

/**
 * Saves the latest activated checkpoint without altering remaining lives.
 */
export function activateCheckpoint(state: LifeState, x: number, y: number): void {
  state.checkpointX = x;
  state.checkpointY = y;
  state.checkpointActivated = true;
}

export interface SafeSpawnSurface {
  x: number;
  y: number;
  halfW: number;
  halfH: number;
  isGone?: boolean;
}

/**
 * Computes a guaranteed safe respawn coordinate resting strictly on top of the
 * checkpoint/start platform (never embedded inside platform geometry).
 */
export function resolveSafeRespawnPoint(
  targetX: number,
  targetY: number,
  platforms: SafeSpawnSurface[],
): { x: number; y: number; grounded: boolean; platformIndex: number } {
  let bestIdx = -1;
  let bestTop = -999;
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    if (p.isGone) continue;
    const top = p.y + p.halfH;
    const insideX = Math.abs(targetX - p.x) <= Math.max(0.1, p.halfW - 0.55);
    if (insideX && Math.abs(targetY - top) < 1.25 && top > bestTop) {
      bestTop = top;
      bestIdx = i;
    }
  }
  if (bestIdx >= 0) {
    return { x: targetX, y: bestTop, grounded: true, platformIndex: bestIdx };
  }
  return { x: targetX, y: targetY + 0.25, grounded: false, platformIndex: -1 };
}
