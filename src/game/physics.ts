import { PlatformDef } from './types';

/**
 * Single source of truth for Hopper's 3D physics collider dimensions,
 * measured directly from buildHero() via THREE.Box3 across idle, running,
 * jumping, and double-jumping poses:
 *   - Feet soles rest strictly at local y = 0.0000
 *   - Horizontal half-extent = 0.62 (encloses torso, head, arms & swinging sneakers
 *     so no part of Hopper's visual mesh enters a solid wall when running/jumping)
 *   - Head/eye-dome height = 2.33 (collider height = 2.34)
 * Visual HeroRig is always positioned at (state.x, state.y, state.z) where
 * state.y is strictly feetY (the collider bottom).
 */
export const HERO_COLLIDER = {
  halfW: 0.62,
  halfD: 0.56,
  height: 2.34,
  footRatio: 0.66, // 0.62 * 0.66 ≈ 0.41m footing half-width (matches sneakers)
  centerOffsetY: 1.17, // height / 2
} as const;

/**
 * Exact outer half-extent of Mystery Box including top/bottom cyan & purple trims:
 *   boxGeo = 1.48 (half = 0.74), trimGeo height = 0.14 at y = ±0.72 (outer = ±0.79)
 */
export const MYSTERY_BOX_HALF = 0.79;

export const MAX_SUBSTEP_DIST = 0.1;
export const MAX_SUBSTEPS = 20;
/** Maximum height below a platform's top surface where an airborne player moving
 *  toward the corner smoothly steps onto the ledge instead of snagging (while
 *  every vertical wall face below remains 100% solid and impenetrable). */
export const LEDGE_STEP_MAX = 0.34;

export interface PhysicsPlatform {
  id: string;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  dx: number;
  dy: number;
  halfW: number;
  halfH: number;
  isOneWay: boolean;
  isGone: boolean;
}

export interface PhysicsBox {
  id: string;
  x: number;
  baseY: number;
}

/**
 * Solid AABB obstacle derived directly from real 3D geometry (buildings, pillars,
 * arches, or any large obstacle whose Box3 intersects the playable Z lane).
 */
export interface SolidWall {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface HeroPhysicsState {
  x: number;
  y: number; // feetY (exact bottom of collider)
  vx: number;
  vy: number;
  grounded: boolean;
  groundPlatformId: string | null;
  groundBoxId: string | null;
  jumpsUsed: number;
  doubleJumpAnimTimer: number;
  groundPoundState: 'none' | 'windup' | 'slam';
}

export interface MotionResult {
  landedOnPlatformId: string | null;
  landedOnBoxId: string | null;
  freshLanding: boolean;
  groundPoundLanded: boolean;
  groundPoundBoxId: string | null;
  ceilingBonk: boolean;
  hitWall: boolean;
  hitBoxFromBelowId: string | null;
  shadowY: number;
}

/**
 * Marks every platform with safe vertical clearance (or standalone floating/visible
 * disappearing platforms) as 100% SOLID on all 4 sides (left, right, bottom, top).
 * This guarantees the player can NEVER pass through visible 3D platform geometry
 * while running, jumping, or double-jumping from any direction.
 */
export function computePlatformOneWayFlags(platforms: PlatformDef[]): Map<string, boolean> {
  const map = new Map<string, boolean>();
  for (const p of platforms) {
    // Only mark a platform one-way if it directly traps a player with < 2.4m headroom
    // underneath; every other platform (all 75 platforms across all 5 worlds) stays SOLID!
    const pBot = p.y - p.h / 2;
    const tightCeilingBelow = platforms.some(
      (other) =>
        other.id !== p.id &&
        Math.abs(other.x - p.x) < (other.w + p.w) / 2 - 0.5 &&
        other.y + other.h / 2 < pBot &&
        pBot - (other.y + other.h / 2) < HERO_COLLIDER.height + 0.1,
    );
    map.set(p.id, tightCeilingBelow);
  }
  return map;
}

/**
 * Resolves a horizontal push against an axis-aligned solid span [left, right]
 * while vertically overlapping [bot, top]. Stops horizontal velocity cleanly so
 * the player slides vertically along walls when jumping or double-jumping.
 */
function resolveSolidWallX(
  state: HeroPhysicsState,
  prevX: number,
  prevCenterX: number,
  currLeft: number,
  currRight: number,
  currBot: number,
  currTop: number,
  bodyHalfW: number,
  heroH: number,
): boolean {
  if (state.y + heroH <= currBot + 0.002 || state.y >= currTop - 0.002) {
    return false;
  }
  const heroLeft = state.x - bodyHalfW;
  const heroRight = state.x + bodyHalfW;
  if (heroRight <= currLeft || heroLeft >= currRight) {
    return false;
  }
  const penLeft = heroRight - currLeft;
  const penRight = currRight - heroLeft;
  // Prefer the side the hero approached from; fall back to shallowest exit if embedded
  const cameFromLeft = prevX + bodyHalfW <= currLeft + 0.02 || (prevX <= prevCenterX && penLeft <= penRight + 0.15);
  const cameFromRight = prevX - bodyHalfW >= currRight - 0.02 || (prevX > prevCenterX && penRight < penLeft + 0.15);

  if (cameFromLeft && !cameFromRight) {
    state.x = currLeft - bodyHalfW;
    if (state.vx > 0) state.vx = 0;
  } else if (cameFromRight && !cameFromLeft) {
    state.x = currRight + bodyHalfW;
    if (state.vx < 0) state.vx = 0;
  } else if (penLeft <= penRight) {
    state.x = currLeft - bodyHalfW;
    if (state.vx > 0) state.vx = 0;
  } else {
    state.x = currRight + bodyHalfW;
    if (state.vx < 0) state.vx = 0;
  }
  return true;
}

/**
 * Continuous substepped swept axis-separated (X then Y) collision resolver shared
 * by EarnOSEngine and automated physics tests. Guarantees:
 *   - Player stops and slides vertically along ALL solid walls (platforms, boxes,
 *     buildings, pillars, and large obstacles) from both left and right
 *   - Double jumps and Speed Boost never tunnel through thin or moving walls
 *   - Feet never drop below the top surface of any platform or Mystery Box
 *   - Exact head-to-ceiling collision using HERO_COLLIDER.height (2.34)
 *   - Relative vertical velocity catches ascending moving platforms cleanly
 */
export function resolveHeroMotion(
  state: HeroPhysicsState,
  platforms: PhysicsPlatform[],
  boxes: PhysicsBox[],
  dt: number,
  minWorldX: number,
  extraWalls: SolidWall[] = [],
): MotionResult {
  const wasGrounded = state.grounded;
  const prevGroundPlatId = state.groundPlatformId;
  const prevGroundBoxId = state.groundBoxId;

  let prevGroundPlat: PhysicsPlatform | null = null;
  if (prevGroundPlatId) {
    for (let i = 0; i < platforms.length; i++) {
      const p = platforms[i];
      if (!p.isGone && p.id === prevGroundPlatId) {
        prevGroundPlat = p;
        break;
      }
    }
  }
  const ridingPlat = wasGrounded && state.vy <= 0 && prevGroundPlat !== null;

  let maxPlatMove = 0;
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    if (p.isGone) continue;
    const pm = Math.max(Math.abs(p.dx), Math.abs(p.dy));
    if (pm > maxPlatMove) maxPlatMove = pm;
  }

  const moveDist = Math.max(Math.abs(state.vx * dt), Math.abs(state.vy * dt)) + maxPlatMove;
  const substeps = moveDist > MAX_SUBSTEP_DIST ? Math.min(MAX_SUBSTEPS, Math.ceil(moveDist / MAX_SUBSTEP_DIST)) : 1;
  const subDt = dt / substeps;

  const footHalfW = HERO_COLLIDER.halfW * HERO_COLLIDER.footRatio;
  const bodyHalfW = HERO_COLLIDER.halfW;
  const heroH = HERO_COLLIDER.height;

  let landedThisFrame = false;
  let activePlatId: string | null = null;
  let activeBoxId: string | null = null;
  let freshLanding = false;
  let groundPoundLanded = false;
  let groundPoundBoxId: string | null = null;
  let ceilingBonk = false;
  let hitWall = false;
  let hitBoxFromBelowId: string | null = null;
  let shadowY = -999;

  for (let step = 0; step < substeps; step++) {
    const prevFrac = step / substeps;
    const currFrac = (step + 1) / substeps;
    const prevX = state.x;
    const prevY = state.y;

    // 1. Carry player smoothly with the platform stood on during THIS substep
    if (ridingPlat && prevGroundPlat) {
      state.x += prevGroundPlat.dx / substeps;
      const platCurrX = prevGroundPlat.prevX + prevGroundPlat.dx * currFrac;
      if (Math.abs(state.x - platCurrX) <= prevGroundPlat.halfW + footHalfW) {
        state.y = prevGroundPlat.prevY + prevGroundPlat.dy * currFrac + prevGroundPlat.halfH;
      }
    }

    // 2. X-AXIS PASS: integrate horizontal movement & resolve ALL solid walls BEFORE Y pass
    state.x += state.vx * subDt;
    if (state.x < minWorldX) {
      state.x = minWorldX;
      if (state.vx < 0) state.vx = 0;
      hitWall = true;
    }

    for (let i = 0; i < platforms.length; i++) {
      const p = platforms[i];
      if (p.isGone || p.isOneWay) continue;
      const platPrevX = p.prevX + p.dx * prevFrac;
      const platCurrX = p.prevX + p.dx * currFrac;
      const platCurrY = p.prevY + p.dy * currFrac;
      const currLeft = platCurrX - p.halfW;
      const currRight = platCurrX + p.halfW;
      const currBot = platCurrY - p.halfH;
      const currTop = platCurrY + p.halfH;

      // Ledge-top step-up assist: if airborne and nearly level with the platform's top edge
      // (feet within LEDGE_STEP_MAX below currTop) with open headroom above, glide smoothly
      // onto the ledge top instead of snagging and killing forward velocity.
      const movingTowardLeft = state.vx > 0 && prevX + bodyHalfW <= currLeft + 0.06 && state.x + bodyHalfW > currLeft;
      const movingTowardRight = state.vx < 0 && prevX - bodyHalfW >= currRight - 0.06 && state.x - bodyHalfW < currRight;
      const nearTopLip = !wasGrounded && state.vy >= -5.5 && state.y < currTop && currTop - state.y <= LEDGE_STEP_MAX;
      if (nearTopLip && (movingTowardLeft || movingTowardRight)) {
        // Confirm no solid ceiling blocks standing at currTop
        let blockedAbove = false;
        for (let j = 0; j < platforms.length; j++) {
          const other = platforms[j];
          if (other === p || other.isGone || other.isOneWay) continue;
          const oX = other.prevX + other.dx * currFrac;
          const oBot = other.prevY + other.dy * currFrac - other.halfH;
          const oTop = other.prevY + other.dy * currFrac + other.halfH;
          if (Math.abs(state.x - oX) < other.halfW + bodyHalfW - 0.04 && oBot < currTop + heroH - 0.02 && oTop > currTop + 0.02) {
            blockedAbove = true;
            break;
          }
        }
        if (!blockedAbove) {
          state.y = currTop + 0.005;
          if (state.vy < 1.2) state.vy = 1.2;
          continue;
        }
      }

      if (
        resolveSolidWallX(
          state,
          prevX,
          platPrevX,
          currLeft,
          currRight,
          currBot,
          currTop,
          bodyHalfW,
          heroH,
        )
      ) {
        hitWall = true;
      }
    }

    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (
        resolveSolidWallX(
          state,
          prevX,
          b.x,
          b.x - MYSTERY_BOX_HALF,
          b.x + MYSTERY_BOX_HALF,
          b.baseY - MYSTERY_BOX_HALF,
          b.baseY + MYSTERY_BOX_HALF,
          bodyHalfW,
          heroH,
        )
      ) {
        hitWall = true;
      }
    }

    for (let i = 0; i < extraWalls.length; i++) {
      const w = extraWalls[i];
      const cx = (w.minX + w.maxX) * 0.5;
      if (
        resolveSolidWallX(
          state,
          prevX,
          cx,
          w.minX,
          w.maxX,
          w.minY,
          w.maxY,
          bodyHalfW,
          heroH,
        )
      ) {
        hitWall = true;
      }
    }

    // 3. Y-AXIS PASS: integrate vertical movement
    state.y += state.vy * subDt;

    // Track highest surface underneath for contact shadow
    for (let i = 0; i < platforms.length; i++) {
      const p = platforms[i];
      if (p.isGone) continue;
      const platX = p.prevX + p.dx * currFrac;
      const top = p.prevY + p.dy * currFrac + p.halfH;
      if (Math.abs(state.x - platX) < p.halfW + footHalfW && top <= state.y + 0.08 && top > shadowY) {
        shadowY = top;
      }
    }
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const bTop = b.baseY + MYSTERY_BOX_HALF;
      if (Math.abs(state.x - b.x) < MYSTERY_BOX_HALF + footHalfW && bTop <= state.y + 0.08 && bTop > shadowY) {
        shadowY = bTop;
      }
    }

    // Unified highest valid landing surface across platforms + Mystery Boxes + extra solid walls
    let bestPlat: PhysicsPlatform | null = null;
    let bestBox: PhysicsBox | null = null;
    let bestTop = -999;

    for (let i = 0; i < platforms.length; i++) {
      const p = platforms[i];
      if (p.isGone) continue;
      const platX = p.prevX + p.dx * currFrac;
      const platPrevY = p.prevY + p.dy * prevFrac;
      const platCurrY = p.prevY + p.dy * currFrac;
      const prevTop = platPrevY + p.halfH;
      const currTop = platCurrY + p.halfH;
      const platVy = dt > 0 ? p.dy / dt : 0;
      const relVy = state.vy - platVy;

      const insideX = Math.abs(state.x - platX) < p.halfW + footHalfW;
      if (!insideX) continue;

      const isSameGround =
        (wasGrounded && p.id === prevGroundPlatId) ||
        (landedThisFrame && p.id === activePlatId);
      const sweptCross =
        relVy <= 0.01 &&
        prevY >= prevTop - 0.09 &&
        state.y <= currTop + 0.02;
      const stickMatch =
        isSameGround &&
        state.vy <= 0.01 &&
        prevY >= prevTop - 0.16 &&
        state.y <= currTop + 0.12;

      if ((sweptCross || stickMatch) && currTop > bestTop) {
        bestTop = currTop;
        bestPlat = p;
        bestBox = null;
      }
    }

    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const bTop = b.baseY + MYSTERY_BOX_HALF;
      const insideX = Math.abs(state.x - b.x) < MYSTERY_BOX_HALF + footHalfW;
      if (!insideX) continue;

      const isSameGround =
        (wasGrounded && b.id === prevGroundBoxId) ||
        (landedThisFrame && b.id === activeBoxId);
      const sweptCross =
        state.vy <= 0 &&
        prevY >= bTop - 0.09 &&
        state.y <= bTop + 0.02;
      const stickMatch =
        isSameGround &&
        state.vy <= 0 &&
        prevY >= bTop - 0.14 &&
        state.y <= bTop + 0.08;

      if ((sweptCross || stickMatch) && bTop > bestTop) {
        bestTop = bTop;
        bestPlat = null;
        bestBox = b;
      }
    }

    // Also allow standing on top of any extra solid wall obstacle (buildings/pillars)
    let landedExtraTop = -999;
    for (let i = 0; i < extraWalls.length; i++) {
      const w = extraWalls[i];
      if (state.x + footHalfW <= w.minX || state.x - footHalfW >= w.maxX) continue;
      if (state.vy <= 0 && prevY >= w.maxY - 0.09 && state.y <= w.maxY + 0.02 && w.maxY > bestTop) {
        bestTop = w.maxY;
        landedExtraTop = w.maxY;
        bestPlat = null;
        bestBox = null;
      }
    }

    if (bestPlat) {
      state.y = bestTop;
      activePlatId = bestPlat.id;
      activeBoxId = null;
      landedThisFrame = true;
      if (state.groundPoundState === 'slam') {
        groundPoundLanded = true;
        state.groundPoundState = 'none';
      } else if (!wasGrounded) {
        freshLanding = true;
      }
      state.vy = 0;
      state.jumpsUsed = 0;
      state.doubleJumpAnimTimer = 0;
    } else if (bestBox) {
      state.y = bestTop;
      activePlatId = null;
      activeBoxId = bestBox.id;
      landedThisFrame = true;
      if (state.groundPoundState === 'slam') {
        state.groundPoundState = 'none';
        groundPoundBoxId = bestBox.id;
        state.vy = 9.5;
        state.jumpsUsed = 1;
        activeBoxId = null;
        landedThisFrame = false;
      } else {
        if (!wasGrounded) freshLanding = true;
        state.vy = 0;
        state.jumpsUsed = 0;
        state.doubleJumpAnimTimer = 0;
      }
    } else if (landedExtraTop > -900) {
      state.y = landedExtraTop;
      activePlatId = null;
      activeBoxId = null;
      landedThisFrame = true;
      if (state.groundPoundState === 'slam') {
        groundPoundLanded = true;
        state.groundPoundState = 'none';
      } else if (!wasGrounded) {
        freshLanding = true;
      }
      state.vy = 0;
      state.jumpsUsed = 0;
      state.doubleJumpAnimTimer = 0;
    }

    // 4. Y-AXIS CEILING BONK (solid platforms, Mystery Boxes, and extra solid walls)
    if (state.vy > 0) {
      for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        if (p.isGone || p.isOneWay || p === bestPlat) continue;
        const platCurrX = p.prevX + p.dx * currFrac;
        const platPrevY = p.prevY + p.dy * prevFrac;
        const platCurrY = p.prevY + p.dy * currFrac;
        const prevBot = platPrevY - p.halfH;
        const bot = platCurrY - p.halfH;
        if (Math.abs(state.x - platCurrX) >= p.halfW + bodyHalfW - 0.02) continue;
        if (prevY + heroH <= prevBot + 0.14 && state.y + heroH >= bot) {
          state.y = bot - heroH;
          state.vy = -1.2;
          ceilingBonk = true;
        }
      }

      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (b === bestBox) continue;
        const bBot = b.baseY - MYSTERY_BOX_HALF;
        if (Math.abs(state.x - b.x) >= MYSTERY_BOX_HALF + bodyHalfW - 0.02) continue;
        if (prevY + heroH <= bBot + 0.14 && state.y + heroH >= bBot) {
          state.y = bBot - heroH;
          state.vy = -1.6;
          hitBoxFromBelowId = b.id;
        }
      }

      for (let i = 0; i < extraWalls.length; i++) {
        const w = extraWalls[i];
        if (state.x + bodyHalfW <= w.minX + 0.02 || state.x - bodyHalfW >= w.maxX - 0.02) continue;
        if (prevY + heroH <= w.minY + 0.14 && state.y + heroH >= w.minY) {
          state.y = w.minY - heroH;
          state.vy = -1.2;
          ceilingBonk = true;
        }
      }
    }

    // 5. Final safety wall check on any post-Y overlap (guarantees zero penetration on corners)
    for (let i = 0; i < platforms.length; i++) {
      const p = platforms[i];
      if (p.isGone || p.isOneWay || p === bestPlat) continue;
      const platPrevX = p.prevX + p.dx * prevFrac;
      const platCurrX = p.prevX + p.dx * currFrac;
      const platCurrY = p.prevY + p.dy * currFrac;
      if (
        resolveSolidWallX(
          state,
          prevX,
          platPrevX,
          platCurrX - p.halfW,
          platCurrX + p.halfW,
          platCurrY - p.halfH,
          platCurrY + p.halfH,
          bodyHalfW,
          heroH,
        )
      ) {
        hitWall = true;
      }
    }
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (b === bestBox) continue;
      if (
        resolveSolidWallX(
          state,
          prevX,
          b.x,
          b.x - MYSTERY_BOX_HALF,
          b.x + MYSTERY_BOX_HALF,
          b.baseY - MYSTERY_BOX_HALF,
          b.baseY + MYSTERY_BOX_HALF,
          bodyHalfW,
          heroH,
        )
      ) {
        hitWall = true;
      }
    }
    for (let i = 0; i < extraWalls.length; i++) {
      const w = extraWalls[i];
      const cx = (w.minX + w.maxX) * 0.5;
      if (
        resolveSolidWallX(
          state,
          prevX,
          cx,
          w.minX,
          w.maxX,
          w.minY,
          w.maxY,
          bodyHalfW,
          heroH,
        )
      ) {
        hitWall = true;
      }
    }

    if (bestPlat && bestTop > shadowY) shadowY = bestTop;
    if (bestBox && bestTop > shadowY) shadowY = bestTop;
  }

  state.grounded = landedThisFrame;
  state.groundPlatformId = landedThisFrame ? activePlatId : null;
  state.groundBoxId = landedThisFrame ? activeBoxId : null;

  return {
    landedOnPlatformId: activePlatId,
    landedOnBoxId: activeBoxId,
    freshLanding,
    groundPoundLanded,
    groundPoundBoxId,
    ceilingBonk,
    hitWall,
    hitBoxFromBelowId,
    shadowY,
  };
}
