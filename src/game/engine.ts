import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import {
  buildBoss,
  buildCheckpoint,
  buildCoin,
  buildEnemy,
  buildHero,
  buildMysteryBox,
  buildPowerUpOrb,
  buildProp,
  buildSpringPad,
  buildVictoryPortal,
  createSharedModelAssets,
  HeroRig,
  SharedModelAssets,
} from './models';
import { createTextureBundle, getSharedEarnOSLogoImage, TextureBundle } from './textures';
import {
  BossConfig,
  EnemyDef,
  GameMode,
  HudSnapshot,
  MysteryReward,
  OUTFITS,
  OutfitConfig,
  OutfitId,
  PlatformDef,
  PowerUpType,
  WorldConfig,
  WorldId,
} from './types';
import {
  computePlatformOneWayFlags,
  HERO_COLLIDER,
  HeroPhysicsState,
  PhysicsBox,
  PhysicsPlatform,
  resolveHeroMotion,
  SolidWall,
} from './physics';
import {
  BOX_BOUNCE_DURATION,
  canCollectPowerUp,
  evalBoxBounce,
  POPPED_START_OFFSET_Y,
  resolveBoxReward,
  REWARD_META,
  shouldActivateMysteryBox,
  stepPoppedPowerUp,
} from './mysteryBox';
import {
  activateCheckpoint,
  applyFatalHit,
  createInitialLifeState,
  DEATH_ANIM_ENEMY_DURATION,
  DeathCause,
  LifeState,
  MAX_LIVES,
  resolveSafeRespawnPoint,
  tickLifeState,
} from './lives';
import { getWorldById, WORLDS } from './worlds';

interface RuntimePlatform {
  def: PlatformDef;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  dx: number;
  dy: number;
  dz: number;
  halfW: number;
  halfH: number;
  halfD: number;
  isOneWay: boolean;
  disappearState: 'solid' | 'shaking' | 'gone';
  disappearTimer: number;
  fadeMats: THREE.MeshStandardMaterial[];
}

interface RuntimeCoin {
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
  baseY: number;
  homeX: number;
  homeY: number;
  collected: boolean;
  collectAnim: number;
  phase: number;
  vx?: number;
  vy?: number;
  vz?: number;
  popped?: boolean;
}

interface RuntimeBox {
  id: string;
  group: THREE.Group;
  mesh: THREE.Mesh;
  trimTop: THREE.Mesh;
  trimBot: THREE.Mesh;
  usedMat: THREE.MeshStandardMaterial;
  usedTrimMat: THREE.MeshStandardMaterial;
  x: number;
  y: number;
  z: number;
  baseY: number;
  reward: MysteryReward;
  used: boolean;
  bounceT: number;
  bounceHasPower: boolean;
}

interface RuntimePowerUp {
  type: PowerUpType;
  group: THREE.Group;
  ring: THREE.Mesh;
  gem: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  baseY: number;
  collected: boolean;
  phase: number;
  fromBox: boolean;
  poppedAge: number;
  poppedPhase: 'rising' | 'hovering';
  canCollect: boolean;
}

interface RuntimeSpring {
  group: THREE.Group;
  cap: THREE.Group;
  x: number;
  y: number;
  z: number;
  power: number;
  compressT: number;
}

interface RuntimeEnemy {
  def: EnemyDef;
  group: THREE.Group;
  animPart: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  dir: number;
  alive: boolean;
  squashT: number;
  phase: number;
}

interface RuntimeSweeper {
  pivot: THREE.Group;
  x: number;
  y: number;
  z: number;
  length: number;
  speed: number;
  angle: number;
}

interface RuntimeCheckpoint {
  group: THREE.Group;
  flag: THREE.Group;
  beacon: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  reached: boolean;
  flagProgress: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  x: number;
  y: number;
  z: number;
  radius: number;
  maxRadius: number;
  speed: number;
  alive: boolean;
  harmless: boolean;
}

interface Particle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  gravity: number;
  alive: boolean;
}

interface BossRuntime {
  cfg: BossConfig;
  group: THREE.Group;
  head: THREE.Object3D;
  stunStars: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  x: number;
  y: number;
  z: number;
  vy: number;
  hp: number;
  maxHp: number;
  active: boolean;
  defeated: boolean;
  state: 'idle' | 'telegraph' | 'leap' | 'stunned' | 'hurt';
  timer: number;
  targetX: number;
  targetZ: number;
  hitFlash: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onVictory: (worldId: WorldId, coins: number, stars: number, elapsed: number, bossDefeated: boolean) => void;
  onGameOver: (worldId: WorldId, coins: number, score: number) => void;
}

const GRAVITY = 28.5;
const JUMP_VEL = 13.8;
const DOUBLE_JUMP_VEL = 14.2;
const BASE_SPEED = 11.2;
const SPRINT_SPEED = 14.8;
const BOOST_SPEED_MULT = 1.38;
const BOOST_JUMP_MULT = 1.18;
const HERO_RADIUS = HERO_COLLIDER.halfW;
const HERO_HEIGHT = HERO_COLLIDER.height;
const MAGNET_DURATION = 10.0;
const MAGNET_COOLDOWN = 8.0;
const MAGNET_OFF_COOLDOWN = 3.5;
const PARTICLE_POOL_SIZE = 48;
const RING_POOL_SIZE = 6;

const _v1 = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _dummyMat4 = new THREE.Matrix4();
const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class EarnOSEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  public sound: SoundEngine;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private worldGroup = new THREE.Group();
  private particleGroup = new THREE.Group();
  private ringGroup = new THREE.Group();
  private textures: TextureBundle | null = null;
  private sharedAssets: SharedModelAssets | null = null;
  private platformTexCache = new Map<string, THREE.CanvasTexture>();
  private envMap: THREE.Texture | null = null;
  private hero: HeroRig | null = null;
  private contactShadow: THREE.Mesh | null = null;
  private floatingPrisms: THREE.Mesh[] = [];

  private world: WorldConfig = WORLDS[0];
  private outfit: OutfitConfig = OUTFITS[0];
  private mode: GameMode = 'title';
  private minWorldX = -10;

  private platforms: RuntimePlatform[] = [];
  private coins: RuntimeCoin[] = [];
  private boxes: RuntimeBox[] = [];
  private powerUps: RuntimePowerUp[] = [];
  private springs: RuntimeSpring[] = [];
  private enemies: RuntimeEnemy[] = [];
  private sweepers: RuntimeSweeper[] = [];
  private checkpoints: RuntimeCheckpoint[] = [];
  private solidWalls: SolidWall[] = [];
  private physPlatsScratch: PhysicsPlatform[] = [];
  private physBoxesScratch: PhysicsBox[] = [];
  private camLookAhead = 3.6;
  private camLookX = 0;
  private camLookY = 1.85;
  private spinHubs: THREE.Object3D[] = [];
  private cloudGroup: THREE.Group | null = null;
  private portal: { group: THREE.Group; ringA: THREE.Mesh; ringB: THREE.Mesh; core: THREE.Mesh } | null = null;
  private boss: BossRuntime | null = null;
  private rings: ShockwaveRing[] = [];
  private ringCursor = 0;
  private particles: Particle[] = [];
  private particleCursor = 0;

  private sparkGeo = new THREE.OctahedronGeometry(0.14, 0);
  private particleMats = new Map<number, THREE.MeshBasicMaterial>();
  private ringGeo = new THREE.RingGeometry(0.86, 1.0, 28);

  // Hero physics state
  private px = 0;
  private py = 0;
  private pz = 4;
  private vx = 0;
  private vy = 0;
  private vz = 0;
  private yaw = Math.PI;
  private grounded = true;
  private groundPlatformId: string | null = null;
  private groundBoxId: string | null = null;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpsUsed = 0;
  private groundPoundState: 'none' | 'windup' | 'slam' = 'none';
  private groundPoundTimer = 0;
  private doubleJumpAnimTimer = 0;
  private landingAnimTimer = 0;
  private boostTrailTimer = 0;
  private squashX = 1;
  private squashY = 1;
  private walkPhase = 0;
  private blinkTimer = 2.4;
  private invulnTimer = 0;
  private hitStopTimer = 0;
  private respawnX = 0;
  private respawnY = 0.6;
  private respawnZ = 4;

  // Special EarnOS Power-Up Timers (Coin Magnet starts OFF by default)
  private shieldTimer = 0;
  private boostTimer = 0;
  private magnetTimer = 0;
  private magnetCooldown = 0;
  private superJumpTimer = 0;
  private damageRecoilTimer = 0;
  private coinPopTimer = 0;
  private powerBanner: { type: PowerUpType; label: string } | null = null;
  private powerBannerTimer = 0;

  // Camera state (heroic behind-the-back 3D Mario follow camera!)
  private camYaw = 0;
  private camPitch = 0.26;
  private camDistance = 11.4;
  private screenShake = 0;
  private draggingCam = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Gameplay counters
  private collectedCoins = 0;
  private boxesHit = 0;
  private enemiesDefeated = 0;
  private score = 0;
  private hp = MAX_LIVES;
  private maxHp = MAX_LIVES;
  private lifeState: LifeState = createInitialLifeState(-4, 0);
  private deathOriginY = 0;
  private elapsed = 0;
  private checkpointReached = false;
  private portalReady = false;
  private toastText = '';
  private toastTimer = 0;
  private worldTime = 0;

  // Input state (supports Desktop WASD + large Mobile Left/Right/Forward/Back/Jump buttons!)
  private keys = new Set<string>();
  private btnLeft = false;
  private btnRight = false;
  private btnForward = false;
  private btnBack = false;
  private autoRun = true;
  private joyX = 0;
  private joyY = 0;
  private touchDash = false;
  private isTouchDevice = false;

  // Loop management
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private lastHudPush = 0;

  constructor(
    container: HTMLElement,
    initialOutfitId: OutfitId,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.sound = new SoundEngine();
    this.isSoftwareGl = detectSoftwareGl();
    this.isTouchDevice =
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      window.innerWidth <= 900;
    this.outfit = OUTFITS.find((o) => o.id === initialOutfitId) ?? OUTFITS[0];

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    const maxDpr = this.isSoftwareGl ? 1 : this.isTouchDevice ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = this.isTouchDevice
      ? THREE.PCFShadowMap
      : THREE.PCFSoftShadowMap;

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    // Studio environment reflection map for bright glowing metallic/clearcoat finishes
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMap;
    pmrem.dispose();

    const isPortrait = h > w;
    this.camera = new THREE.PerspectiveCamera(isPortrait ? 58 : 52, w / h, 0.4, 300);

    // Dark futuristic 3-point neon lighting rig (overridden per world in loadWorld)
    this.hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x3b0764, 1.0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xd9f7ff, 2.35);
    this.keyLight.position.set(16, 34, 22);
    this.keyLight.castShadow = !this.isSoftwareGl;
    const shadowRes = this.isTouchDevice ? 512 : 1024;
    this.keyLight.shadow.mapSize.width = shadowRes;
    this.keyLight.shadow.mapSize.height = shadowRes;
    this.keyLight.shadow.camera.near = 4;
    this.keyLight.shadow.camera.far = 85;
    const d = 24;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0xa855f7, 1.45);
    this.rimLight.position.set(-16, 16, -28);
    this.scene.add(this.rimLight);

    this.scene.add(this.worldGroup);
    this.scene.add(this.particleGroup);
    this.scene.add(this.ringGroup);

    // Pre-allocate zero-allocation spark particle pool & shockwave ring pool
    this.initPools();

    this.bindEvents();
    this.loadWorld('shopping', 'title');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTime = performance.now();
    this.tick();
  }

  private initPools(): void {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.particleGroup.add(mesh);
      this.particles.push({
        mesh,
        mat,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        scale: 1,
        gravity: 14,
        alive: false,
      });
    }
    for (let i = 0; i < RING_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.ringGroup.add(mesh);
      this.rings.push({
        mesh,
        mat,
        x: 0,
        y: 0,
        z: 0,
        radius: 1,
        maxRadius: 4,
        speed: 8,
        alive: false,
        harmless: true,
      });
    }
  }

  private resetPools(): void {
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].alive = false;
      this.particles[i].mesh.visible = false;
    }
    for (let i = 0; i < this.rings.length; i++) {
      this.rings[i].alive = false;
      this.rings[i].mesh.visible = false;
    }
  }

  private spawnBurst(x: number, y: number, z: number, color: number, count = 6, speed = 5.2, gravity = 14): void {
    const budget = this.isTouchDevice ? Math.min(count, 8) : count;
    for (let i = 0; i < budget; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particles.length;
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.65);
      p.mat.color.setHex(color);
      p.vx = Math.cos(a) * spd;
      p.vy = (Math.random() * 0.65 + 0.35) * speed;
      p.vz = Math.sin(a) * spd * 0.45;
      p.life = 0;
      p.maxLife = 0.34 + Math.random() * 0.24;
      p.scale = 0.65 + Math.random() * 0.65;
      p.gravity = gravity;
      p.alive = true;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(p.scale);
      p.mesh.visible = true;
    }
  }

  private spawnRingWave(
    x: number,
    y: number,
    z: number,
    maxRadius = 11.5,
    speed = 7.2,
    color = 0xd946ef,
    harmless = false,
  ): void {
    const r = this.rings[this.ringCursor];
    this.ringCursor = (this.ringCursor + 1) % this.rings.length;
    r.mat.color.setHex(color);
    r.mat.opacity = 0.88;
    r.x = x;
    r.y = y + 0.14;
    r.z = z;
    r.radius = 1.2;
    r.maxRadius = maxRadius;
    r.speed = speed;
    r.alive = true;
    r.harmless = harmless;
    r.mesh.position.set(x, r.y, z);
    r.mesh.scale.set(1.2, 1.2, 1);
    r.mesh.visible = true;
  }

  private showToast(text: string, duration = 2.2): void {
    this.toastText = text;
    this.toastTimer = duration;
    this.pushHud(true);
  }

  private activatePower(type: PowerUpType): void {
    if (type === 'shield') {
      this.shieldTimer = 12.0;
      this.powerBanner = { type: 'shield', label: 'Invincibility Shield Active!' };
      this.sound.playShield();
      this.spawnRingWave(this.px, this.py + 0.9, this.pz, 2.2, 6.2, 0x00e5ff, true);
      this.spawnBurst(this.px, this.py + 1.1, this.pz, 0x00e5ff, 20, 6.5, 6);
    } else if (type === 'boost') {
      this.boostTimer = 10.0;
      this.powerBanner = { type: 'boost', label: 'Speed Boost Active!' };
      this.sound.playShield();
      this.spawnRingWave(this.px, this.py + 0.9, this.pz, 2.2, 6.2, 0xc084fc, true);
      this.spawnBurst(this.px, this.py + 1.0, this.pz, 0xc084fc, 20, 6.8, 5);
    } else if (type === 'magnet') {
      this.magnetTimer = MAGNET_DURATION;
      this.magnetCooldown = 0;
      this.powerBanner = { type: 'magnet', label: 'Coin Magnet Active!' };
      this.sound.playHeal();
      this.spawnRingWave(this.px, this.py + 0.9, this.pz, 2.2, 6.2, 0xfbbf24, true);
      this.spawnBurst(this.px, this.py + 1.0, this.pz, 0xfbbf24, 16, 6.0, 5);
    } else if (type === 'superjump') {
      this.superJumpTimer = 12.0;
      this.powerBanner = { type: 'superjump', label: 'Super Jump Active!' };
      this.sound.playSpring();
      this.squashX = 0.78;
      this.squashY = 1.32;
      this.spawnRingWave(this.px, this.py + 0.5, this.pz, 2.2, 6.2, 0x10b981, true);
      this.spawnBurst(this.px, this.py + 0.6, this.pz, 0x10b981, 16, 6.2, 5);
    }
    this.powerBannerTimer = 2.6;
    this.score += 100;
    this.pushHud(true);
  }

  public toggleMagnet(): void {
    this.sound.unlock();
    if (this.mode !== 'playing') return;
    if (this.magnetTimer > 0) {
      // Immediately disable Coin Magnet and stop all attraction
      this.magnetTimer = 0;
      this.magnetCooldown = MAGNET_OFF_COOLDOWN;
      if (this.powerBanner?.type === 'magnet') {
        this.powerBanner = null;
        this.powerBannerTimer = 0;
      }
      this.showToast('Coin Magnet Off', 1.2);
      this.sound.playUiClick();
      this.pushHud(true);
      return;
    }
    if (this.magnetCooldown > 0) {
      this.sound.playUiClick();
      this.showToast(`Magnet ready in ${Math.ceil(this.magnetCooldown)}s`, 1.1);
      return;
    }
    this.magnetTimer = MAGNET_DURATION;
    this.powerBanner = { type: 'magnet', label: 'Coin Magnet Active!' };
    this.powerBannerTimer = 2.0;
    this.sound.playHeal();
    this.spawnBurst(this.px, this.py + 1.0, this.pz, 0xfbbf24, 10, 5.8, 5);
    this.pushHud(true);
  }

  private clearGroup(grp: THREE.Group): void {
    const sharedGeos = this.sharedAssets?.geometries;
    const sharedMats = this.sharedAssets?.materials;
    const seenGeos = new Set<THREE.BufferGeometry>();
    const seenMats = new Set<THREE.Material>();

    grp.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        if (obj.geometry && (!sharedGeos || !sharedGeos.has(obj.geometry)) && !seenGeos.has(obj.geometry)) {
          seenGeos.add(obj.geometry);
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && (!sharedMats || !sharedMats.has(m)) && !seenMats.has(m)) {
            seenMats.add(m);
            m.dispose();
          }
        }
      }
    });
    while (grp.children.length > 0) {
      grp.remove(grp.children[0]);
    }
  }

  /**
   * Builds a colorful 3D Mario-style platform (grass/stone blocks, wooden plank bridges with rails,
   * golden bonus decks, translucent sky glass, and EarnOS-branded Boss Arena).
   */
  private buildNeonPlatformGroup(
    def: PlatformDef,
    topTex: THREE.CanvasTexture,
    sideTex: THREE.CanvasTexture,
  ): THREE.Group {
    const theme = this.world.theme;
    const grp = new THREE.Group();
    grp.position.set(def.x, def.y, def.z);

    let topMat: THREE.MeshStandardMaterial;
    let sideMat: THREE.MeshStandardMaterial;

    if (def.style === 'gold') {
      topMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0x92400e,
        emissiveIntensity: 0.35,
        roughness: 0.2,
        metalness: 0.8,
      });
      sideMat = new THREE.MeshStandardMaterial({
        color: 0x451a03,
        roughness: 0.32,
        metalness: 0.72,
      });
    } else if (def.style === 'bridge') {
      const brTex = this.getCachedPlatformTex('bridge', Math.max(1, Math.round(def.w / 4)), Math.max(1, Math.round(def.d / 4)));
      topMat = new THREE.MeshStandardMaterial({ map: brTex, roughness: 0.28, metalness: 0.65 });
      sideMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.34, metalness: 0.72 });
    } else if (def.style === 'glass') {
      topMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        roughness: 0.1,
        metalness: 0.4,
        transparent: true,
        opacity: 0.78,
      });
      sideMat = new THREE.MeshStandardMaterial({
        color: 0x0369a1,
        emissive: 0x00e5ff,
        emissiveIntensity: 0.28,
        roughness: 0.16,
        metalness: 0.5,
        transparent: true,
        opacity: 0.86,
      });
    } else if (def.disappear || def.style === 'disappear') {
      topMat = new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 0.55,
        roughness: 0.24,
        metalness: 0.45,
        transparent: true,
        opacity: 0.88,
      });
      sideMat = new THREE.MeshStandardMaterial({
        color: 0x701a75,
        emissive: 0xc026d3,
        emissiveIntensity: 0.4,
        roughness: 0.28,
        metalness: 0.55,
        transparent: true,
        opacity: 0.9,
      });
    } else if (def.style === 'accent') {
      topMat = new THREE.MeshStandardMaterial({
        map: topTex,
        color: 0x1e293b,
        emissive: theme.glowPurple,
        emissiveIntensity: 0.18,
        roughness: 0.24,
        metalness: 0.68,
      });
      sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.3, metalness: 0.72 });
    } else {
      topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.26, metalness: 0.64 });
      sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.34, metalness: 0.7 });
    }

    const core = new THREE.Mesh(
      new THREE.BoxGeometry(def.w, def.h, def.d),
      [sideMat, sideMat, topMat, sideMat, sideMat, sideMat],
    );
    core.castShadow = true;
    core.receiveShadow = true;
    grp.add(core);

    // Crisp glowing neon cyan & electric purple perimeter edge rails for commercial 3D pop
    const isHazard = Boolean(def.disappear || def.style === 'disappear');
    const railColor = isHazard ? 0xf43f5e : def.style === 'gold' ? 0xfbbf24 : theme.glowCyan;
    const underColor = isHazard ? 0xc026d3 : theme.glowPurple;
    const topRailMat = new THREE.MeshBasicMaterial({ color: railColor });
    const botRailMat = new THREE.MeshBasicMaterial({ color: underColor });

    const frontTopRail = new THREE.Mesh(new THREE.BoxGeometry(def.w + 0.08, 0.11, 0.12), topRailMat);
    frontTopRail.position.set(0, def.h / 2 - 0.055, def.d / 2 + 0.02);
    const frontBotRail = new THREE.Mesh(new THREE.BoxGeometry(def.w + 0.06, 0.09, 0.12), botRailMat);
    frontBotRail.position.set(0, -def.h / 2 + 0.045, def.d / 2 + 0.02);
    grp.add(frontTopRail, frontBotRail);

    // Recessed neon bevel accent kept strictly INSIDE the platform physics bounds [-def.h/2, +def.h/2]
    // so the visible 3D solid volume matches the collision box 1:1 (zero protruding under-hull clipping!)
    if (def.style !== 'arena' && def.style !== 'bridge' && !isHazard && def.h >= 1.2) {
      const innerBand = new THREE.Mesh(
        new THREE.BoxGeometry(def.w + 0.04, Math.min(0.24, def.h * 0.2), def.d + 0.04),
        new THREE.MeshStandardMaterial({ color: 0x090f24, roughness: 0.38, metalness: 0.78 }),
      );
      innerBand.position.y = -def.h / 2 + Math.min(0.12, def.h * 0.1);
      grp.add(innerBand);
    }

    // Sleek cyber stanchions along BACK edge of bridges (never blocks side camera)
    if (def.style === 'bridge') {
      const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.8 });
      const ropeMat = new THREE.MeshBasicMaterial({ color: theme.glowCyan });
      const postCount = Math.max(2, Math.floor(def.w / 3.5) + 1);
      const backZ = -def.d / 2 + 0.22;
      const postGeo = new THREE.CylinderGeometry(0.1, 0.12, 1.0, 6);
      for (let i = 0; i < postCount; i++) {
        const px = -def.w / 2 + 0.5 + (i / (postCount - 1)) * (def.w - 1.0);
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(px, def.h / 2 + 0.48, backZ);
        grp.add(post);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(def.w - 0.8, 0.1, 0.1), ropeMat);
      rail.position.set(0, def.h / 2 + 0.78, backZ);
      grp.add(rail);
    }

    // Gold corner caps aligned strictly flush with the physics top surface (def.h / 2)
    if (def.style === 'gold') {
      const trimMat = new THREE.MeshStandardMaterial({ color: 0xfff3bf, roughness: 0.28, metalness: 0.75 });
      const trim = new THREE.Mesh(new THREE.BoxGeometry(def.w + 0.12, 0.16, def.d + 0.12), trimMat);
      trim.position.y = def.h / 2 - 0.08;
      grp.add(trim);
    }

    if (def.style === 'arena') {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(this.world.boss.arenaRadius - 0.55, this.world.boss.arenaRadius, 48),
        new THREE.MeshBasicMaterial({
          color: theme.accentColor,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = def.h / 2 + 0.015;
      grp.add(ring);

      const medallion = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 6.8),
        new THREE.MeshBasicMaterial({
          map: this.textures!.logo,
          transparent: true,
          opacity: 0.94,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
      medallion.rotation.x = -Math.PI / 2;
      medallion.position.y = def.h / 2 + 0.01;
      grp.add(medallion);
    }

    return grp;
  }

  private getCachedPlatformTex(kind: 'top' | 'side' | 'bridge', rx: number, ry: number): THREE.CanvasTexture {
    const key = `${kind}:${rx}x${ry}`;
    const existing = this.platformTexCache.get(key);
    if (existing) return existing;
    const base =
      kind === 'top'
        ? this.textures!.platformTop
        : kind === 'side'
          ? this.textures!.platformSide
          : this.textures!.bridgeTop;
    const cloned = base.clone();
    cloned.wrapS = THREE.RepeatWrapping;
    cloned.wrapT = THREE.RepeatWrapping;
    cloned.repeat.set(rx, ry);
    cloned.needsUpdate = true;
    this.platformTexCache.set(key, cloned);
    return cloned;
  }

  public loadWorld(worldId: WorldId, targetMode: GameMode = 'playing'): void {
    this.world = getWorldById(worldId);
    this.mode = targetMode;

    this.clearGroup(this.worldGroup);
    this.sharedAssets?.dispose();
    this.sharedAssets = null;
    this.platformTexCache.forEach((t) => t.dispose());
    this.platformTexCache.clear();
    this.resetPools();

    this.textures?.dispose();
    const rawAniso = this.renderer.capabilities.getMaxAnisotropy();
    const cappedAniso = this.isTouchDevice ? Math.min(4, rawAniso) : Math.min(8, rawAniso);
    this.textures = createTextureBundle(this.world.theme, cappedAniso, getSharedEarnOSLogoImage());
    this.sharedAssets = createSharedModelAssets(this.textures);

    this.platforms = [];
    this.coins = [];
    this.boxes = [];
    this.powerUps = [];
    this.springs = [];
    this.enemies = [];
    this.sweepers = [];
    this.checkpoints = [];
    this.solidWalls = [];
    this.spinHubs = [];
    this.floatingPrisms = [];
    this.portal = null;
    this.boss = null;
    this.cloudGroup = null;

    // Precompute left clamp boundary once per level (instead of reduce() every frame)
    this.minWorldX =
      this.world.platforms.reduce((min, p) => Math.min(min, p.x - p.w / 2), this.world.spawn.x) + HERO_RADIUS;

    const theme = this.world.theme;

    this.scene.fog = new THREE.Fog(theme.fogColor, theme.fogNear, theme.fogFar);
    this.hemiLight.color.setHex(theme.hemiSky);
    this.hemiLight.groundColor.setHex(theme.hemiGround);
    this.hemiLight.intensity = theme.hemiIntensity;
    this.keyLight.color.setHex(theme.sunColor);
    this.keyLight.intensity = theme.sunIntensity;
    this.rimLight.color.setHex(theme.rimColor);
    this.rimLight.intensity = theme.rimIntensity;

    // Sky dome centered along the horizontal level span (lower segment count for mobile)
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(230, 16, 12),
      new THREE.MeshBasicMaterial({ map: this.textures.skyDome, side: THREE.BackSide, fog: false }),
    );
    sky.position.set(60, 0, -20);
    this.worldGroup.add(sky);

    // Horizon plane beneath the side-scrolling course
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(460, 220),
      new THREE.MeshStandardMaterial({
        color: theme.seaColor,
        emissive: theme.seaEmissive,
        emissiveIntensity: theme.groundKind === 'castle' ? 0.45 : 0.12,
        roughness: 0.3,
        metalness: 0.12,
      }),
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(60, -14, -30);
    this.worldGroup.add(sea);

    // Subtle glowing cyber horizon grid below the side-scrolling platforms
    const grid = new THREE.GridHelper(340, 36, theme.glowCyan, theme.glowPurple);
    grid.position.set(60, -13.8, -30);
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.22;
    });
    this.worldGroup.add(grid);

    // Dark futuristic skyline towers instanced (80 draw calls -> 5 draw calls!)
    const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0x0a1026,
      roughness: 0.36,
      metalness: 0.72,
    });
    const winCyanMat = new THREE.MeshBasicMaterial({ color: theme.glowCyan });
    const winPurpleMat = new THREE.MeshBasicMaterial({ color: theme.glowPurple });

    const towerCount = 16;
    const towerBodies = new THREE.InstancedMesh(unitBoxGeo, towerMat, towerCount);
    const trimsCyan = new THREE.InstancedMesh(unitBoxGeo, winCyanMat, 8);
    const trimsPurple = new THREE.InstancedMesh(unitBoxGeo, winPurpleMat, 8);
    const stripsCyan = new THREE.InstancedMesh(unitBoxGeo, winCyanMat, 24);
    const stripsPurple = new THREE.InstancedMesh(unitBoxGeo, winPurpleMat, 24);
    let cTrimIdx = 0;
    let pTrimIdx = 0;
    let cStripIdx = 0;
    let pStripIdx = 0;

    for (let i = 0; i < towerCount; i++) {
      const tx = -22 + i * 12;
      const tz = -26 - (i % 3) * 9;
      const tw = 4.6 + (i % 3) * 2.1;
      const th = 18 + (i % 5) * 6.5;

      _dummyPos.set(tx, -14 + th / 2, tz);
      _dummyScale.set(tw, th, tw * 0.85);
      _dummyMat4.compose(_dummyPos, _dummyQuat, _dummyScale);
      towerBodies.setMatrixAt(i, _dummyMat4);

      _dummyPos.set(tx, -14 + th + 0.1, tz);
      _dummyScale.set(tw + 0.18, 0.28, tw * 0.88);
      _dummyMat4.compose(_dummyPos, _dummyQuat, _dummyScale);
      if (i % 2 === 0) trimsCyan.setMatrixAt(cTrimIdx++, _dummyMat4);
      else trimsPurple.setMatrixAt(pTrimIdx++, _dummyMat4);

      for (let w = 0; w < 3; w++) {
        _dummyPos.set(tx, -4 + w * 4.2, tz + tw * 0.43);
        _dummyScale.set(tw * 0.7, 0.2, 0.1);
        _dummyMat4.compose(_dummyPos, _dummyQuat, _dummyScale);
        if (i % 2 === 0) stripsCyan.setMatrixAt(cStripIdx++, _dummyMat4);
        else stripsPurple.setMatrixAt(pStripIdx++, _dummyMat4);
      }
    }
    for (const im of [towerBodies, trimsCyan, trimsPurple, stripsCyan, stripsPurple]) {
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      this.worldGroup.add(im);
    }

    // Floating obsidian diamond monoliths in midground parallax (shared geometry & material)
    const monoGeo = new THREE.OctahedronGeometry(1.0, 0);
    const monoMat = new THREE.MeshStandardMaterial({
      color: 0x111936,
      roughness: 0.28,
      metalness: 0.8,
      emissive: theme.glowPurple,
      emissiveIntensity: 0.16,
    });
    for (let i = 0; i < 10; i++) {
      const baseScale = 1.5 + (i % 3) * 0.65;
      const mono = new THREE.Mesh(monoGeo, monoMat);
      mono.scale.set(0.75 * baseScale, 1.8 * baseScale, 0.75 * baseScale);
      mono.position.set(-8 + i * 16, 4.5 + (i % 4) * 2.8, -14 - (i % 2) * 5);
      this.worldGroup.add(mono);
      this.floatingPrisms.push(mono);
    }

    // Glowing atmospheric motes instanced (28 draw calls -> 2 draw calls!)
    const cloudGroup = new THREE.Group();
    const moteCyanMat = new THREE.MeshBasicMaterial({
      color: theme.glowCyan,
      transparent: true,
      opacity: 0.72,
    });
    const motePurpleMat = new THREE.MeshBasicMaterial({
      color: theme.glowPurple,
      transparent: true,
      opacity: 0.68,
    });
    const moteGeo = new THREE.OctahedronGeometry(0.22, 0);
    const motesCyan = new THREE.InstancedMesh(moteGeo, moteCyanMat, 14);
    const motesPurple = new THREE.InstancedMesh(moteGeo, motePurpleMat, 14);
    let cm = 0;
    let pm = 0;
    for (let i = 0; i < 28; i++) {
      const sc = 0.7 + (i % 3) * 0.4;
      _dummyPos.set(-14 + i * 6.4, 2 + ((i * 7) % 14), -7 - (i % 4) * 4.5);
      _dummyScale.setScalar(sc);
      _dummyMat4.compose(_dummyPos, _dummyQuat, _dummyScale);
      if (i % 2 === 0) motesCyan.setMatrixAt(cm++, _dummyMat4);
      else motesPurple.setMatrixAt(pm++, _dummyMat4);
    }
    motesCyan.instanceMatrix.needsUpdate = true;
    motesPurple.instanceMatrix.needsUpdate = true;
    motesCyan.computeBoundingSphere();
    motesPurple.computeBoundingSphere();
    cloudGroup.add(motesCyan, motesPurple);
    this.worldGroup.add(cloudGroup);
    this.cloudGroup = cloudGroup;

    // Compute true one-way flags from actual platform geometry (main-path & arena decks stay 100% solid!)
    const oneWayFlags = computePlatformOneWayFlags(this.world.platforms);

    // Build neon glowing platforms with cached repeat textures (ZERO texture leaks!)
    for (const def of this.world.platforms) {
      const topTex = this.getCachedPlatformTex('top', Math.max(1, Math.round(def.w / 4)), Math.max(1, Math.round(def.d / 4)));
      const sideTex = this.getCachedPlatformTex('side', Math.max(1, Math.round(def.w / 4)), Math.max(1, Math.round(def.h / 2)));

      const meshGroup = this.buildNeonPlatformGroup(def, topTex, sideTex);
      this.worldGroup.add(meshGroup);

      const fadeMats: THREE.MeshStandardMaterial[] = [];
      if (def.disappear || def.style === 'disappear') {
        meshGroup.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial && !fadeMats.includes(m)) {
                fadeMats.push(m);
              }
            }
          }
        });
      }

      this.platforms.push({
        def,
        mesh: meshGroup,
        x: def.x,
        y: def.y,
        z: def.z,
        prevX: def.x,
        prevY: def.y,
        prevZ: def.z,
        dx: 0,
        dy: 0,
        dz: 0,
        halfW: def.w / 2,
        halfH: def.h / 2,
        halfD: def.d / 2,
        isOneWay: oneWayFlags.get(def.id) ?? false,
        disappearState: 'solid',
        disappearTimer: 0,
        fadeMats,
      });
    }

    // Build EarnOS Coins (shared geometry/materials)
    this.world.coins.forEach((c, i) => {
      const grp = buildCoin(this.sharedAssets!);
      grp.position.set(c.x, c.y, 0);
      this.worldGroup.add(grp);
      this.coins.push({
        group: grp,
        x: c.x,
        y: c.y,
        z: 0,
        baseY: c.y,
        homeX: c.x,
        homeY: c.y,
        collected: false,
        collectAnim: 0,
        phase: i * 0.45,
      });
    });

    // Build Mystery Boxes (shared geometry/materials)
    for (const b of this.world.boxes) {
      const built = buildMysteryBox(this.sharedAssets!);
      built.group.position.set(b.x, b.y, b.z);
      this.worldGroup.add(built.group);
      this.boxes.push({
        id: b.id,
        group: built.group,
        mesh: built.mesh,
        trimTop: built.trimTop,
        trimBot: built.trimBot,
        usedMat: built.usedMat,
        usedTrimMat: built.usedTrimMat,
        x: b.x,
        y: b.y,
        z: b.z,
        baseY: b.y,
        reward: b.reward,
        used: false,
        bounceT: 0,
        bounceHasPower: false,
      });
    }

    // Build floating EarnOS Power-Up Orbs (shared geometry/materials)
    this.world.powerUps.forEach((pu, i) => {
      const built = buildPowerUpOrb(pu.type, this.sharedAssets!);
      built.group.position.set(pu.x, pu.y, pu.z);
      this.worldGroup.add(built.group);
      this.powerUps.push({
        type: pu.type,
        group: built.group,
        ring: built.ring,
        gem: built.gem,
        x: pu.x,
        y: pu.y,
        z: pu.z,
        baseY: pu.y,
        collected: false,
        phase: i * 1.3,
        fromBox: false,
        poppedAge: 0,
        poppedPhase: 'hovering',
        canCollect: true,
      });
    });

    // Build Spring Pads
    for (const sp of this.world.springs) {
      const built = buildSpringPad(this.textures);
      built.group.position.set(sp.x, sp.y, sp.z);
      this.worldGroup.add(built.group);
      this.springs.push({
        group: built.group,
        cap: built.cap,
        x: sp.x,
        y: sp.y,
        z: sp.z,
        power: sp.power,
        compressT: 0,
      });
    }

    // Build Checkpoints
    for (const cp of this.world.checkpoints) {
      const built = buildCheckpoint(this.textures);
      built.group.position.set(cp.x, cp.y, cp.z);
      this.worldGroup.add(built.group);
      this.checkpoints.push({
        group: built.group,
        flag: built.flag,
        beacon: built.beacon,
        x: cp.x,
        y: cp.y,
        z: cp.z,
        reached: false,
        flagProgress: 0,
      });
    }

    // Build Enemies (shared geometry/materials)
    this.world.enemies.forEach((def, idx) => {
      const built = buildEnemy(def.type, this.sharedAssets!);
      built.group.position.set(def.x, def.y, def.z);
      this.worldGroup.add(built.group);
      this.enemies.push({
        def,
        group: built.group,
        animPart: built.animPart,
        x: def.x,
        y: def.y,
        z: def.z,
        dir: idx % 2 === 0 ? 1 : -1,
        alive: true,
        squashT: 0,
        phase: idx * 1.1,
      });
    });

    // Build Neon Sweeper Obstacles
    for (const sw of this.world.sweepers) {
      const pivot = new THREE.Group();
      pivot.position.set(sw.x, sw.y, sw.z);
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.5, 0.85, 12),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.7 }),
      );
      hub.rotation.x = Math.PI / 2;
      pivot.add(hub);
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, sw.length, 12),
        new THREE.MeshStandardMaterial({
          color: 0xef4444,
          roughness: 0.32,
          metalness: 0.15,
          emissive: 0x991b1b,
          emissiveIntensity: 0.35,
        }),
      );
      bar.rotation.z = Math.PI / 2;
      pivot.add(bar);
      for (const s of [-1, 1]) {
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 12, 10),
          new THREE.MeshStandardMaterial({
            color: 0xfacc15,
            roughness: 0.25,
            metalness: 0.55,
          }),
        );
        cap.position.x = s * (sw.length / 2);
        pivot.add(cap);
      }
      this.worldGroup.add(pivot);
      this.sweepers.push({
        pivot,
        x: sw.x,
        y: sw.y,
        z: sw.z,
        length: sw.length,
        speed: sw.speed,
        angle: sw.phase ?? 0,
      });
    }

    // Build Props & automatically generate SolidWall colliders from real Box3 bounds
    // for any building, pillar, arch, or large obstacle overlapping the playable lane.
    const SOLID_PROP_KINDS = new Set([
      'storefront',
      'billboard',
      'arch',
      'pillar',
      'turret',
      'windmill',
      'crystal',
      'tree',
      'palm',
      'bag',
      'lamp',
      'brazier',
    ]);
    this.world.props.forEach((p, idx) => {
      const obj = buildProp(p, theme, this.textures!);
      const hub = obj.getObjectByName('spinHub');
      if (hub) this.spinHubs.push(hub);
      this.worldGroup.add(obj);
      if (SOLID_PROP_KINDS.has(p.kind)) {
        obj.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(obj);
        if (box.max.z > -0.85 && box.min.z < 0.85 && box.max.x > box.min.x && box.max.y > box.min.y) {
          this.solidWalls.push({
            id: `prop-${p.kind}-${idx}`,
            minX: box.min.x,
            maxX: box.max.x,
            minY: box.min.y,
            maxY: box.max.y,
          });
        }
      }
    });

    // Build Victory Portal
    this.portal = buildVictoryPortal(this.textures);
    this.portal.group.position.set(this.world.portalPos.x, this.world.portalPos.y, this.world.portalPos.z);
    this.portal.group.visible = false;
    this.worldGroup.add(this.portal.group);

    // Build World Boss cleanly on z = 0 facing the player
    const builtBoss = buildBoss(this.world.boss, this.textures);
    builtBoss.group.position.set(
      this.world.boss.arenaCenter.x + 3.5,
      this.world.boss.arenaCenter.y,
      0,
    );
    this.worldGroup.add(builtBoss.group);
    this.boss = {
      cfg: this.world.boss,
      group: builtBoss.group,
      head: builtBoss.head,
      stunStars: builtBoss.stunStars,
      bodyMat: builtBoss.bodyMat,
      x: this.world.boss.arenaCenter.x + 3.5,
      y: this.world.boss.arenaCenter.y,
      z: 0,
      vy: 0,
      hp: this.world.boss.maxHp,
      maxHp: this.world.boss.maxHp,
      active: false,
      defeated: false,
      state: 'idle',
      timer: 1.4,
      targetX: this.world.boss.arenaCenter.x,
      targetZ: 0,
      hitFlash: 0,
    };

    // Build Hero Rig
    this.hero = buildHero(this.textures, this.outfit);
    this.worldGroup.add(this.hero.root);

    // Soft glowing contact shadow
    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 1.85),
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.78,
      }),
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.worldGroup.add(this.contactShadow);

    // Reset state flush on spawn plaza facing RIGHT (+X) for side-scrolling!
    this.clearInputs();
    this.px = this.world.spawn.x;
    this.py = this.world.spawn.y;
    this.pz = 0;
    this.respawnX = this.px;
    this.respawnY = this.py;
    this.respawnZ = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.yaw = Math.PI / 2;
    this.camYaw = 0;
    this.camPitch = 0.16;
    const spawnPlat = this.platforms.find((p) => Math.abs(this.px - p.x) <= p.halfW && Math.abs(this.py - (p.y + p.halfH)) < 0.25) ?? null;
    if (spawnPlat) this.py = spawnPlat.y + spawnPlat.halfH;
    this.grounded = Boolean(spawnPlat);
    this.groundPlatformId = spawnPlat?.def.id ?? null;
    this.groundBoxId = null;
    this.jumpsUsed = 0;
    this.coyoteTimer = 0.14;
    this.jumpBufferTimer = 0;
    this.groundPoundState = 'none';
    this.groundPoundTimer = 0;
    this.doubleJumpAnimTimer = 0;
    this.landingAnimTimer = 0;
    this.boostTrailTimer = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.invulnTimer = 0;
    this.shieldTimer = 0;
    this.boostTimer = 0;
    this.magnetTimer = 0;
    this.magnetCooldown = 0;
    this.superJumpTimer = 0;
    this.damageRecoilTimer = 0;
    this.coinPopTimer = 0;
    this.powerBanner = null;
    this.powerBannerTimer = 0;
    this.hitStopTimer = 0;
    this.screenShake = 0;
    this.collectedCoins = 0;
    this.boxesHit = 0;
    this.enemiesDefeated = 0;
    this.score = 0;
    this.lifeState = createInitialLifeState(this.px, this.py);
    this.hp = this.lifeState.lives;
    this.maxHp = this.lifeState.maxLives;
    this.invulnTimer = 0;
    this.deathOriginY = this.py;
    this.elapsed = 0;
    this.checkpointReached = false;
    this.portalReady = false;
    this.autoRun = false;
    this.toastText = '';
    this.toastTimer = 0;

    this.hero.root.position.set(this.px, this.py, 0);
    this.hero.root.rotation.y = this.yaw;
    this.hero.root.visible = true;
    this.hero.bodyPivot.rotation.set(0, 0, 0);
    this.hero.bodyPivot.scale.set(1, 1, 1);
    this.hero.shieldMesh.visible = false;
    this.hero.shieldMesh.scale.setScalar(1);
    this.snapCameraToHero();

    if (targetMode === 'playing') {
      this.sound.unlock();
      this.sound.startMusic(this.world.index);
      this.showToast(`Level ${this.world.index + 1} · ${this.world.name}`, 2.1);
    } else {
      this.sound.stopMusic();
    }

    this.pushHud(true);
  }

  public setOutfit(outfitId: OutfitId): void {
    this.outfit = OUTFITS.find((o) => o.id === outfitId) ?? OUTFITS[0];
    this.hero?.applyOutfit(this.outfit);
  }

  public startPlay(worldId?: WorldId): void {
    this.sound.unlock();
    this.sound.playUiClick();
    if (worldId && worldId !== this.world.id) {
      this.loadWorld(worldId, 'playing');
    } else if (this.mode === 'title') {
      this.clearInputs();
      this.mode = 'playing';
      this.py = this.world.spawn.y;
      this.vy = 0;
      const spawnPlat = this.platforms.find((p) => Math.abs(this.px - p.x) <= p.halfW && Math.abs(this.py - (p.y + p.halfH)) < 0.25) ?? null;
      if (spawnPlat) this.py = spawnPlat.y + spawnPlat.halfH;
      this.grounded = Boolean(spawnPlat);
      this.groundPlatformId = spawnPlat?.def.id ?? null;
      this.groundBoxId = null;
      this.yaw = Math.PI / 2;
      this.camYaw = 0;
      this.snapCameraToHero();
      this.sound.startMusic(this.world.index);
      this.showToast(`Level ${this.world.index + 1} · ${this.world.name}`, 2.1);
      this.pushHud(true);
    } else {
      this.loadWorld(this.world.id, 'playing');
    }
  }

  public setPaused(paused: boolean): void {
    if (this.mode !== 'playing' && this.mode !== 'paused') return;
    if (paused) this.clearInputs();
    this.mode = paused ? 'paused' : 'playing';
    this.sound.playUiClick();
    this.pushHud(true);
  }

  public returnToTitle(): void {
    this.sound.stopMusic();
    this.loadWorld(this.world.id, 'title');
  }

  public toggleMute(): boolean {
    this.sound.unlock();
    const m = this.sound.toggleMute();
    this.pushHud(true);
    return m;
  }

  public toggleAutoRun(): boolean {
    this.autoRun = !this.autoRun;
    this.sound.playUiClick();
    this.pushHud(true);
    return this.autoRun;
  }

  // Mobile / Touch Input Controls
  public setMoveButton(dir: 'left' | 'right' | 'forward' | 'back', active: boolean): void {
    if (dir === 'left') this.btnLeft = active;
    if (dir === 'right') this.btnRight = active;
    if (dir === 'forward') this.btnForward = active;
    if (dir === 'back') this.btnBack = active;
  }

  public setJoystick(x: number, y: number): void {
    this.joyX = THREE.MathUtils.clamp(x, -1, 1);
    this.joyY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public clearInputs(): void {
    this.keys.clear();
    this.btnLeft = false;
    this.btnRight = false;
    this.btnForward = false;
    this.btnBack = false;
    this.joyX = 0;
    this.joyY = 0;
    this.touchDash = false;
    this.jumpBufferTimer = 0;
  }

  private getSideCamDistance(): number {
    const aspect = this.camera.aspect || 1;
    if (aspect < 0.72) return 24.5;
    if (aspect < 0.92) return 21.5;
    return 18.2;
  }

  private snapCameraToHero(): void {
    const isPortrait = (this.camera.aspect || 1) < 0.88;
    const sideDist = this.getSideCamDistance();
    const lookAheadX = isPortrait ? 2.2 : 3.6;
    const camHeight = isPortrait ? 3.8 : 3.2;
    this.camLookAhead = lookAheadX;
    this.camLookX = this.px + lookAheadX;
    this.camLookY = Math.max(0.8, this.py + 1.85);
    this.camera.position.set(this.px + lookAheadX, Math.max(2.0, this.py + camHeight), sideDist);
    this.camera.lookAt(this.camLookX, this.camLookY, 0);
  }

  public triggerJump(): void {
    this.sound.unlock();
    if (this.mode !== 'playing' || this.lifeState.phase !== 'alive') return;
    this.jumpBufferTimer = 0.18;
  }

  public releaseJump(): void {
    if (this.mode !== 'playing') return;
    // Only soften the first jump gently; NEVER cut double-jump height on quick mobile taps
    if (this.jumpsUsed === 1 && this.vy > 7.2 && this.groundPoundState === 'none') {
      this.vy *= 0.85;
    }
  }

  public triggerPound(): void {
    this.sound.unlock();
    if (this.mode !== 'playing' || this.lifeState.phase !== 'alive') return;
    if (!this.grounded && this.groundPoundState === 'none') {
      this.groundPoundState = 'windup';
      this.groundPoundTimer = 0.12;
      this.doubleJumpAnimTimer = 0;
      this.vx = 0;
      this.vz = 0;
      this.vy = 2;
      this.sound.playJump(false);
    }
  }

  public setTouchDash(active: boolean): void {
    this.touchDash = active;
  }

  private onWindowBlur = (): void => {
    this.clearInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) this.clearInputs();
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextMenu = (e: Event): void => {
    e.preventDefault();
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.fov = h > w ? 64 : 56;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.isTouchDevice =
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      w <= 900;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    this.sound.unlock();
    if (code === 'Escape' || code === 'KeyP') {
      if (this.mode === 'playing') this.setPaused(true);
      else if (this.mode === 'paused') this.setPaused(false);
      return;
    }
    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }
    const isJumpKey = code === 'Space' || code === 'ArrowUp' || code === 'KeyW';
    if (!this.keys.has(code) && isJumpKey && this.mode === 'playing') {
      this.sound.unlock();
      this.jumpBufferTimer = 0.18;
    }
    if (!this.keys.has(code) && (code === 'KeyC' || code === 'ControlLeft') && this.mode === 'playing') {
      this.triggerPound();
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    const isJumpKey = e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW';
    if (isJumpKey && this.jumpsUsed === 1 && this.vy > 7.2 && this.groundPoundState === 'none') {
      this.vy *= 0.85;
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    void e;
    // Fixed side-view camera: dragging is disabled so the angle always stays at the side
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.draggingCam || this.mode !== 'playing') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.0065;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045, 0.16, 0.78);
  };

  private onPointerUp = (): void => {
    this.draggingCam = false;
  };

  private damageHero(knockX = 0, knockZ = 0, cause: DeathCause = 'enemy'): void {
    void knockZ;
    if (this.mode !== 'playing') return;
    const outcome = applyFatalHit(this.lifeState, cause, this.shieldTimer > 0);
    if (outcome.action === 'ignored') return;

    if (outcome.action === 'shield_break') {
      this.shieldTimer = 0;
      if (this.powerBanner?.type === 'shield') {
        this.powerBanner = null;
        this.powerBannerTimer = 0;
      }
      this.invulnTimer = this.lifeState.invulnTimer;
      this.groundPoundState = 'none';
      this.doubleJumpAnimTimer = 0;
      this.vy = 8.2;
      this.vx = knockX * 6;
      this.vz = 0;
      this.sound.playStomp();
      this.spawnBurst(this.px, this.py + 1.0, this.pz, 0x00e5ff, 18, 6.8);
      this.showToast('Shield Blocked!', 1.5);
      this.pushHud(true);
      return;
    }

    // Life lost: begin short death animation before respawning at checkpoint or showing Game Over
    this.hp = this.lifeState.lives;
    this.clearInputs();
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.groundPoundState = 'none';
    this.doubleJumpAnimTimer = 0;
    this.deathOriginY = this.py;
    this.screenShake = 0.36;
    this.sound.playHurt();
    this.spawnRingWave(this.px, this.py + 0.9, this.pz, 2.4, 7.2, 0xf43f5e, true);
    this.spawnBurst(this.px, this.py + 1.0, this.pz, 0xf43f5e, 18, 6.8, 5);
    if (this.hero) this.hero.shieldMesh.visible = false;
    if (this.hp <= 0) {
      this.showToast('No lives remaining!', 1.2);
    } else {
      this.showToast(
        this.hp === 1 ? '1 life left!' : `${this.hp} lives left!`,
        1.4,
      );
    }
    this.pushHud(true);
  }

  private respawnHero(): void {
    // Restore disappearing platforms FIRST so safe respawn check sees all solid platforms
    for (const p of this.platforms) {
      if (p.def.disappear || p.def.style === 'disappear') {
        p.disappearState = 'solid';
        p.disappearTimer = 0;
        p.mesh.visible = true;
        p.mesh.scale.setScalar(1);
        for (const m of p.fadeMats) m.opacity = 0.9;
      }
    }

    const safe = resolveSafeRespawnPoint(
      this.lifeState.checkpointX,
      this.lifeState.checkpointY,
      this.platforms.map((p) => ({
        x: p.x,
        y: p.y,
        halfW: p.halfW,
        halfH: p.halfH,
        isGone: p.disappearState === 'gone',
      })),
    );
    this.px = safe.x;
    this.py = safe.y;
    this.pz = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.yaw = Math.PI / 2;
    this.grounded = safe.grounded;
    this.groundPlatformId = safe.platformIndex >= 0 ? this.platforms[safe.platformIndex].def.id : null;
    this.groundBoxId = null;
    this.jumpsUsed = 0;
    this.coyoteTimer = 0.14;
    this.jumpBufferTimer = 0;
    this.groundPoundState = 'none';
    this.groundPoundTimer = 0;
    this.doubleJumpAnimTimer = 0;
    this.damageRecoilTimer = 0;
    this.landingAnimTimer = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.invulnTimer = this.lifeState.invulnTimer;
    this.clearInputs();

    if (this.hero) {
      this.hero.root.visible = true;
      this.hero.root.position.set(this.px, this.py, 0);
      this.hero.root.rotation.set(0, this.yaw, 0);
      this.hero.bodyPivot.position.set(0, 0, 0);
      this.hero.bodyPivot.rotation.set(0, 0, 0);
      this.hero.bodyPivot.scale.set(1, 1, 1);
    }
    this.spawnRingWave(this.px, this.py + 0.35, 0, 2.2, 6.2, 0x00e5ff, true);
    this.showToast(
      this.lifeState.checkpointActivated ? 'Respawned at Checkpoint!' : 'Respawned at Start!',
      1.5,
    );
    this.pushHud(true);
  }

  private updatePlatforms(dt: number): void {
    for (const p of this.platforms) {
      p.prevX = p.x;
      p.prevY = p.y;
      p.prevZ = p.z;
      if (p.def.move) {
        const m = p.def.move;
        const offset = Math.sin(this.worldTime * m.speed + (m.phase ?? 0)) * m.amp;
        if (m.axis === 'x') p.x = p.def.x + offset;
        if (m.axis === 'y') p.y = p.def.y + offset;
        if (m.axis === 'z') p.z = p.def.z + offset;
      } else if (p.def.orbit) {
        const o = p.def.orbit;
        const a = this.worldTime * o.speed + (o.phase ?? 0);
        p.x = p.def.x + Math.cos(a) * o.radius * 0.85;
        p.y = p.def.y + Math.sin(a) * o.radius * 0.55;
        p.z = 0;
      }
      p.dx = p.x - p.prevX;
      p.dy = p.y - p.prevY;
      p.dz = p.z - p.prevZ;

      let shakeX = 0;
      if (p.def.disappear || p.def.style === 'disappear') {
        if (p.disappearState === 'shaking') {
          p.disappearTimer += dt;
          shakeX = Math.sin(this.worldTime * 48) * 0.14;
          const fade = Math.max(0.18, 1 - p.disappearTimer / 1.15);
          for (const m of p.fadeMats) m.opacity = fade;
          if (p.disappearTimer >= 1.15) {
            p.disappearState = 'gone';
            p.disappearTimer = 0;
            p.mesh.visible = false;
            this.spawnBurst(p.x, p.y + p.halfH, p.z, 0xfb7185, 8, 3.8);
          }
        } else if (p.disappearState === 'gone') {
          p.disappearTimer += dt;
          if (p.disappearTimer >= 2.1) {
            p.disappearState = 'solid';
            p.disappearTimer = 0;
            p.mesh.visible = true;
            p.mesh.scale.setScalar(1);
            for (const m of p.fadeMats) m.opacity = 0.25;
          }
        } else {
          p.mesh.scale.setScalar(1);
          for (const m of p.fadeMats) {
            m.opacity = THREE.MathUtils.damp(m.opacity, 0.9, 10, dt);
          }
        }
      }

      p.mesh.position.set(p.x + shakeX, p.y, p.z);
    }
  }

  private triggerBoxReward(b: RuntimeBox, fromBelow = true): void {
    // Only hitting from underneath activates a Mystery Box, and strictly once per box
    if (!shouldActivateMysteryBox(fromBelow, b.used)) {
      b.bounceT = BOX_BOUNCE_DURATION * 0.65;
      b.bounceHasPower = false;
      this.sound.playBoxHit(false);
      return;
    }

    b.used = true;
    b.bounceT = BOX_BOUNCE_DURATION;
    b.bounceHasPower = true;
    // Transform body AND glowing top/bottom trims into spent obsidian appearance
    b.mesh.material = b.usedMat;
    b.trimTop.material = b.usedTrimMat;
    b.trimBot.material = b.usedTrimMat;
    this.boxesHit++;
    this.score += 150;

    // Randomly pick one of the 5 requested Mystery Box rewards
    const reward = resolveBoxReward(b.reward);
    const meta = REWARD_META[reward];

    // Play energetic fanfare + game-announcer "EarnOS!" voice ONLY on successful activation
    this.sound.playBoxHit(true);
    this.sound.speakEarnOS();

    // Expanding shockwave energy rings & glowing particle burst
    this.spawnRingWave(b.x, b.baseY + 0.72, b.z, 2.8, 9.2, meta.colorHex, true);
    this.spawnRingWave(b.x, b.baseY, b.z, 2.4, 7.6, 0x00e5ff, false);
    this.spawnBurst(b.x, b.baseY + 0.85, b.z, meta.colorHex, 20, 7.2, 6);
    this.spawnBurst(b.x, b.baseY + 0.55, b.z, 0xc084fc, 10, 5.4, 5);
    this.screenShake = Math.max(this.screenShake, 0.16);

    if (reward === 'coins') {
      for (let i = 0; i < 4; i++) {
        const grp = buildCoin(this.sharedAssets!);
        grp.position.set(b.x, b.baseY + 0.9, 0);
        this.worldGroup.add(grp);
        const spread = (i - 1.5) * 1.9;
        this.coins.push({
          group: grp,
          x: b.x,
          y: b.baseY + 1.0,
          z: 0,
          baseY: b.baseY + 1.25,
          homeX: b.x + spread * 0.5,
          homeY: b.baseY + 1.25,
          collected: false,
          collectAnim: 0,
          phase: i * 0.7,
          vx: spread,
          vy: 9.2 + (i === 1 || i === 2 ? 1.1 : 0),
          vz: 0,
          popped: true,
        });
      }
      this.showToast(meta.toast, 1.9);
    } else {
      // Spawn a real glowing power-up orb that pops out and floats briefly above the box
      const built = buildPowerUpOrb(reward, this.sharedAssets!);
      const startY = b.baseY + POPPED_START_OFFSET_Y;
      built.group.position.set(b.x, startY, b.z);
      built.group.scale.setScalar(0.35);
      this.worldGroup.add(built.group);
      this.powerUps.push({
        type: reward,
        group: built.group,
        ring: built.ring,
        gem: built.gem,
        x: b.x,
        y: startY,
        z: b.z,
        baseY: b.baseY,
        collected: false,
        phase: Math.random() * Math.PI * 2,
        fromBox: true,
        poppedAge: 0,
        poppedPhase: 'rising',
        canCollect: false,
      });
      this.showToast(meta.toast, 2.2);
    }
    this.pushHud(true);
  }

  private updateBoss(dt: number): void {
    const boss = this.boss;
    if (!boss || boss.defeated) return;

    const ac = boss.cfg.arenaCenter;
    const distToPlayer = Math.hypot(this.px - ac.x, this.pz - ac.z);

    if (!boss.active && distToPlayer < boss.cfg.arenaRadius + 1.8) {
      boss.active = true;
      boss.timer = 1.1;
      this.autoRun = false; // Give players full 360° circle-strafing inside Boss Arenas!
      this.showToast(`Boss: ${boss.cfg.name}!`, 2.6);
      this.pushHud(true);
    }

    if (!boss.active) {
      boss.group.position.set(boss.x, boss.y + Math.sin(this.worldTime * 2.5) * 0.25, boss.z);
      boss.group.rotation.y = Math.atan2(this.px - boss.x, this.pz - boss.z);
      return;
    }

    if (boss.hitFlash > 0) {
      boss.hitFlash = Math.max(0, boss.hitFlash - dt);
      if (boss.hitFlash > 0) {
        boss.bodyMat.emissive.setHex(0xffffff);
        boss.bodyMat.emissiveIntensity = 0.65;
      } else if (boss.state !== 'telegraph') {
        boss.bodyMat.emissive.setHex(0x000000);
        boss.bodyMat.emissiveIntensity = 0;
      }
    }

    const phase2 = boss.hp <= Math.ceil(boss.maxHp / 2);
    boss.timer -= dt;
    boss.stunStars.visible = boss.state === 'stunned';
    if (boss.state === 'stunned') {
      boss.stunStars.rotation.y += dt * 4.5;
    }

    if (boss.state !== 'stunned') {
      boss.group.rotation.y = Math.atan2(this.px - boss.x, this.pz - boss.z);
    }

    switch (boss.state) {
      case 'idle':
        boss.bodyMat.emissive.setHex(0x000000);
        boss.bodyMat.emissiveIntensity = 0;
        boss.group.position.set(boss.x, boss.y + Math.sin(this.worldTime * 4) * 0.14, boss.z);
        if (boss.timer <= 0) {
          boss.state = 'telegraph';
          boss.timer = phase2 ? 0.55 : 0.78;
          boss.targetX = THREE.MathUtils.clamp(this.px, ac.x - boss.cfg.arenaRadius + 3.2, ac.x + boss.cfg.arenaRadius - 3.2);
          boss.targetZ = 0;
        }
        break;

      case 'telegraph': {
        const sq = 0.75 + Math.sin(this.worldTime * 30) * 0.05;
        boss.group.scale.set(1.16, sq, 1.16);
        boss.bodyMat.emissive.setHex(0x00e5ff);
        boss.bodyMat.emissiveIntensity = 0.35;
        if (boss.timer <= 0) {
          boss.group.scale.set(0.92, 1.18, 0.92);
          boss.bodyMat.emissive.setHex(0x000000);
          boss.bodyMat.emissiveIntensity = 0;
          boss.state = 'leap';
          boss.vy = phase2 ? 15.8 : 14.0;
          boss.timer = 1.6;
        }
        break;
      }

      case 'leap':
        boss.vy -= GRAVITY * 0.85 * dt;
        boss.y += boss.vy * dt;
        boss.x = THREE.MathUtils.lerp(boss.x, boss.targetX, Math.min(1, dt * (phase2 ? 3.5 : 2.5)));
        boss.z = 0;
        if (boss.y <= ac.y && boss.vy <= 0) {
          boss.y = ac.y;
          boss.vy = 0;
          boss.group.scale.set(1.25, 0.72, 1.25);
          this.screenShake = 0.52;
          this.sound.playBossSlam();
          this.spawnRingWave(boss.x, ac.y, boss.z, boss.cfg.arenaRadius + 1.5, phase2 ? 9.4 : 7.2, 0xd946ef, false);
          this.spawnBurst(boss.x, ac.y + 0.4, boss.z, 0x00e5ff, 18, 7.2);
          boss.state = 'stunned';
          boss.timer = phase2 ? 3.6 : 4.5;
        }
        break;

      case 'stunned':
        boss.bodyMat.emissive.setHex(0x000000);
        boss.bodyMat.emissiveIntensity = 0;
        boss.group.scale.set(
          THREE.MathUtils.damp(boss.group.scale.x, 1, 7, dt),
          THREE.MathUtils.damp(boss.group.scale.y, 0.88, 7, dt),
          THREE.MathUtils.damp(boss.group.scale.z, 1, 7, dt),
        );
        boss.head.rotation.z = Math.sin(this.worldTime * 11) * 0.16;
        if (boss.timer <= 0) {
          boss.head.rotation.z = 0;
          boss.group.scale.set(1, 1, 1);
          boss.state = 'idle';
          boss.timer = phase2 ? 0.65 : 1.05;
        }
        break;

      case 'hurt':
        boss.group.scale.set(1.22, 0.65, 1.22);
        if (boss.timer <= 0) {
          boss.bodyMat.emissive.setHex(0x000000);
          boss.bodyMat.emissiveIntensity = 0;
          boss.group.scale.set(1, 1, 1);
          boss.head.rotation.z = 0;
          boss.state = 'idle';
          boss.timer = 0.9;
        }
        break;
    }

    boss.group.position.set(boss.x, boss.y, boss.z);

    const hDist = Math.abs(this.px - boss.x);
    const dyHero = this.py - boss.y;
    const isStomp =
      hDist < 2.35 &&
      dyHero >= (this.groundPoundState === 'slam' ? 1.2 : 1.85) &&
      dyHero <= 5.2 &&
      this.vy <= 1.2;

    if (isStomp) {
      if (boss.state === 'stunned') {
        boss.hp = Math.max(0, boss.hp - 1);
        boss.hitFlash = 0.35;
        this.vy = 13.5;
        this.grounded = false;
        this.groundPlatformId = null;
        this.groundBoxId = null;
        this.jumpsUsed = 1;
        this.groundPoundState = 'none';
        this.doubleJumpAnimTimer = 0;
        this.hitStopTimer = 0.08;
        this.screenShake = 0.45;
        this.score += 350;
        this.sound.playBossHit();
        this.spawnBurst(boss.x, boss.y + 3.4, boss.z, 0x00e5ff, 24, 8.2);
        if (boss.hp <= 0) {
          this.defeatBoss(boss);
        } else {
          boss.state = 'hurt';
          boss.timer = 0.85;
          this.showToast(`Direct Hit! ${boss.hp} HP left`, 1.6);
        }
        this.pushHud(true);
      } else {
        this.vy = 11.5;
        this.grounded = false;
        this.groundPlatformId = null;
        this.groundBoxId = null;
        this.jumpsUsed = 1;
        this.groundPoundState = 'none';
        this.sound.playBoxHit(false);
        this.showToast('Jump the ring, then stomp when dizzy!', 1.8);
      }
    } else if (hDist < 2.05 && dyHero < 1.85 && dyHero > -0.8 && boss.state !== 'stunned' && boss.state !== 'hurt') {
      const knockDir = this.px >= boss.x ? 1 : -1;
      this.damageHero(knockDir, 0);
    }
  }

  private defeatBoss(boss: BossRuntime): void {
    boss.defeated = true;
    boss.active = false;
    boss.group.visible = false;
    this.score += 1000;
    this.screenShake = 0.65;
    this.sound.playVictory();
    this.spawnBurst(boss.x, boss.y + 2.2, boss.z, 0xfacc15, 30, 9.5);
    this.spawnBurst(boss.x, boss.y + 2.6, boss.z, 0x38bdf8, 26, 8.5);
    this.spawnBurst(boss.x, boss.y + 2.2, boss.z, 0xfbbf24, 22, 8.0);

    for (let i = 0; i < 6; i++) {
      const grp = buildCoin(this.sharedAssets!);
      const spreadX = ((i - 2.5) / 2.5) * 4.8;
      grp.position.set(boss.x, boss.y + 2.2, 0);
      this.worldGroup.add(grp);
      this.coins.push({
        group: grp,
        x: boss.x,
        y: boss.y + 2.2,
        z: 0,
        baseY: boss.y + 1.2,
        homeX: boss.x,
        homeY: boss.y + 1.2,
        collected: false,
        collectAnim: 0,
        phase: i,
        vx: spreadX,
        vy: 9.2 + (i % 2) * 0.9,
        vz: 0,
        popped: true,
      });
    }

    if (this.portal) {
      this.portal.group.visible = true;
      this.portalReady = true;
    }
    this.showToast(`${boss.cfg.name} defeated! Enter Portal!`, 3.6);
    this.pushHud(true);
  }

  private stepSimulation(dt: number): void {
    this.worldTime += dt;

    // Spin geometric floating prisms, windmills, clouds, portal
    for (let i = 0; i < this.floatingPrisms.length; i++) {
      const pr = this.floatingPrisms[i];
      pr.rotation.x += dt * (0.35 + (i % 3) * 0.14);
      pr.rotation.y += dt * (0.5 + (i % 2) * 0.18);
    }
    for (const hub of this.spinHubs) {
      hub.rotation.z += dt * 1.4;
    }
    if (this.cloudGroup) {
      this.cloudGroup.position.x = Math.sin(this.worldTime * 0.14) * 1.4;
      this.cloudGroup.position.y = Math.cos(this.worldTime * 0.22) * 0.28;
    }
    if (this.portal && this.portal.group.visible) {
      this.portal.ringA.rotation.z += dt * 1.6;
      this.portal.ringB.rotation.z -= dt * 2.2;
      this.portal.core.rotation.z += dt * 0.5;
    }

    // Coin spin, fixed idle bob, and short pop-shrink removal animation
    for (const c of this.coins) {
      if (c.collected) {
        if (c.collectAnim > 0) {
          c.collectAnim = Math.max(0, c.collectAnim - dt);
          c.y += dt * 3.8;
          const s = Math.max(0.01, c.collectAnim / 0.22);
          c.group.position.set(c.x, c.y, c.z);
          c.group.scale.setScalar(s);
          c.group.rotation.y += dt * 16;
          if (c.collectAnim <= 0) {
            c.group.visible = false;
            this.worldGroup.remove(c.group);
          }
        }
        continue;
      }
      if (c.popped && c.vx !== undefined && c.vy !== undefined && c.vz !== undefined) {
        c.vy -= 22 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.z = 0;
        if (c.y <= c.baseY && c.vy < 0) {
          c.y = c.baseY;
          c.vy = 0;
          c.vx *= 0.4;
          c.vz = 0;
          if (Math.abs(c.vx) < 0.2) c.popped = false;
        }
      } else {
        c.y = c.baseY + Math.sin(this.worldTime * 3.1 + c.phase) * 0.16;
      }
      c.group.position.set(c.x, c.y, c.z);
      c.group.rotation.y += dt * 2.7;
    }

    // Power-Up orb idle & Mystery Box pop-out animations
    for (const pu of this.powerUps) {
      if (pu.collected) continue;
      if (pu.fromBox) {
        const next = stepPoppedPowerUp(
          {
            age: pu.poppedAge,
            phase: pu.poppedPhase,
            y: pu.y,
            scale: pu.group.scale.x,
            canCollect: pu.canCollect,
          },
          pu.baseY,
          pu.phase,
          this.worldTime,
          dt,
        );
        pu.poppedAge = next.age;
        pu.poppedPhase = next.phase;
        pu.y = next.y;
        pu.canCollect = next.canCollect;
        pu.group.scale.setScalar(next.scale);
        pu.group.position.set(pu.x, pu.y, pu.z);
        pu.group.rotation.y += dt * (pu.poppedPhase === 'rising' ? 5.8 : 2.3);
        pu.ring.rotation.z += dt * (pu.poppedPhase === 'rising' ? 6.5 : 3.4);
      } else {
        pu.y = pu.baseY + Math.sin(this.worldTime * 3.2 + pu.phase) * 0.22;
        pu.group.position.set(pu.x, pu.y, pu.z);
        pu.group.rotation.y += dt * 1.8;
        pu.ring.rotation.z += dt * 2.8;
      }
    }

    // Side-view Title Screen Showcase framing Hopper facing right + upcoming 3D platforms!
    if (this.mode === 'title') {
      this.updatePlatforms(dt);
      const sway = Math.sin(this.worldTime * 0.35) * 0.9;
      this.camera.position.set(this.px + 6.5 + sway, 3.8, 17.5);
      this.camera.lookAt(this.px + 5.8, 1.5, 0);
      if (this.hero) {
        this.hero.root.position.set(this.px, 0, 0);
        this.hero.root.rotation.y = Math.PI * 0.36 + Math.sin(this.worldTime * 0.6) * 0.14;
        this.hero.bodyPivot.position.y = Math.abs(Math.sin(this.worldTime * 2.8)) * 0.035;
        this.hero.armL.rotation.x = Math.sin(this.worldTime * 2.2) * 0.12 - 0.12;
        this.hero.armR.rotation.x = -Math.sin(this.worldTime * 2.2) * 0.12 - 0.12;
        this.hero.heartBadge.scale.setScalar(1 + Math.sin(this.worldTime * 3.6) * 0.045);
      }
      if (this.contactShadow) {
        this.contactShadow.visible = true;
        this.contactShadow.position.set(this.px, 0.015, 0);
        this.contactShadow.scale.setScalar(1.0);
      }
      this.updateParticles(dt);
      return;
    }

    if (this.mode !== 'playing') {
      this.updateParticles(dt);
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    // Handle active death animation / respawn / Game Over transitions cleanly
    if (this.lifeState.phase === 'dying') {
      this.updatePlatforms(dt);
      const tick = tickLifeState(this.lifeState, dt);
      if (this.hero) {
        if (this.lifeState.deathCause === 'pit') {
          this.hero.root.visible = false;
        } else {
          const p = 1 - Math.max(0, this.lifeState.deathTimer / DEATH_ANIM_ENEMY_DURATION);
          const hopY = Math.sin(p * Math.PI) * 2.1;
          this.hero.root.visible = true;
          this.hero.root.position.set(this.px, this.deathOriginY + hopY, this.pz);
          this.hero.bodyPivot.rotation.x = p * -1.45;
          this.hero.bodyPivot.rotation.z = Math.sin(p * Math.PI * 3) * 0.25;
          const sc = Math.max(0.2, 1 - p * 0.72);
          this.hero.bodyPivot.scale.setScalar(sc);
          this.hero.setFlash(Math.floor(p * 10) % 2 === 0);
        }
      }
      this.updateParticles(dt);
      if (tick.event === 'gameover') {
        this.mode = 'gameover';
        this.clearInputs();
        if (this.hero) {
          this.hero.shieldMesh.visible = false;
          this.hero.setFlash(false);
        }
        this.sound.stopMusic();
        this.callbacks.onGameOver(this.world.id, this.collectedCoins, this.score);
        this.pushHud(true);
      } else if (tick.event === 'respawn') {
        this.respawnHero();
      }
      return;
    }

    this.elapsed += dt;
    tickLifeState(this.lifeState, dt);
    this.invulnTimer = this.lifeState.invulnTimer;
    if (this.damageRecoilTimer > 0) this.damageRecoilTimer = Math.max(0, this.damageRecoilTimer - dt);
    if (this.coinPopTimer > 0) this.coinPopTimer = Math.max(0, this.coinPopTimer - dt);

    let powerExpired = false;
    if (this.shieldTimer > 0) {
      this.shieldTimer = Math.max(0, this.shieldTimer - dt);
      if (this.shieldTimer === 0) powerExpired = true;
    }
    if (this.boostTimer > 0) {
      this.boostTimer = Math.max(0, this.boostTimer - dt);
      if (this.boostTimer === 0) powerExpired = true;
    }
    if (this.magnetTimer > 0) {
      this.magnetTimer = Math.max(0, this.magnetTimer - dt);
      if (this.magnetTimer === 0) {
        this.magnetCooldown = MAGNET_COOLDOWN;
        powerExpired = true;
      }
    } else if (this.magnetCooldown > 0) {
      const prevSec = Math.ceil(this.magnetCooldown);
      this.magnetCooldown = Math.max(0, this.magnetCooldown - dt);
      if (Math.ceil(this.magnetCooldown) !== prevSec) powerExpired = true;
    }
    if (this.superJumpTimer > 0) {
      this.superJumpTimer = Math.max(0, this.superJumpTimer - dt);
      if (this.superJumpTimer === 0) powerExpired = true;
    }
    if (powerExpired) {
      this.pushHud(true);
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastText = '';
    }
    if (this.powerBannerTimer > 0) {
      this.powerBannerTimer -= dt;
      if (this.powerBannerTimer <= 0) this.powerBanner = null;
    }

    this.updatePlatforms(dt);

    // Pure Left-to-Right 3D side-scrolling movement locked strictly on z = 0
    let inX = this.joyX;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.btnLeft) inX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.btnRight) inX += 1;

    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchDash;
    const speedMult = this.boostTimer > 0 ? BOOST_SPEED_MULT : 1.0;
    const jumpMult = this.superJumpTimer > 0 ? 1.42 : this.boostTimer > 0 ? BOOST_JUMP_MULT : 1.0;
    const maxSpeed = (sprinting ? SPRINT_SPEED : BASE_SPEED) * speedMult;

    let moveX = 0;
    if (Math.abs(inX) > 0.08 && this.groundPoundState === 'none') {
      const clampedX = THREE.MathUtils.clamp(inX, -1, 1);
      moveX = clampedX * maxSpeed;
      const targetYaw = clampedX > 0 ? Math.PI / 2 : -Math.PI / 2;
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * (1 - Math.exp(-18 * dt));
    }

    const reversing = moveX !== 0 && this.vx !== 0 && Math.sign(moveX) !== Math.sign(this.vx);
    const accel = this.grounded
      ? reversing
        ? 40
        : moveX === 0
          ? 34
          : 30
      : reversing
        ? 26
        : moveX === 0
          ? 12
          : 22;
    this.vx = THREE.MathUtils.damp(this.vx, moveX, accel, dt);
    if (moveX === 0 && Math.abs(this.vx) < 0.08) this.vx = 0;
    this.vz = 0;

    if (this.grounded) {
      this.coyoteTimer = 0.16;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      if (this.coyoteTimer > 0 && this.groundPoundState === 'none') {
        this.vy = JUMP_VEL * jumpMult;
        this.grounded = false;
        this.groundPlatformId = null;
        this.groundBoxId = null;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.jumpsUsed = 1;
        this.squashX = 0.8;
        this.squashY = 1.28;
        this.sound.playJump(false);
        this.spawnBurst(this.px, this.py + 0.1, this.pz, 0x00e5ff, 6, 3.0, 4);
      } else if (this.jumpsUsed === 0 && this.groundPoundState === 'none') {
        // Walked off a ledge past coyote time: give a clean first jump so double jump remains available
        this.vy = JUMP_VEL * jumpMult;
        this.groundPlatformId = null;
        this.groundBoxId = null;
        this.jumpBufferTimer = 0;
        this.jumpsUsed = 1;
        this.squashX = 0.8;
        this.squashY = 1.28;
        this.sound.playJump(false);
        this.spawnBurst(this.px, this.py + 0.1, this.pz, 0x00e5ff, 6, 3.0, 4);
      } else if (this.jumpsUsed < 2 && this.groundPoundState === 'none') {
        this.vy = DOUBLE_JUMP_VEL * jumpMult;
        this.groundPlatformId = null;
        this.groundBoxId = null;
        this.jumpBufferTimer = 0;
        this.jumpsUsed = 2;
        this.doubleJumpAnimTimer = 0.34;
        this.squashX = 0.8;
        this.squashY = 1.26;
        this.sound.playJump(true);
        // Clean harmless horizontal neon cyan air-ring boost under feet (NO character spin, NO self-damage!)
        this.spawnRingWave(this.px, this.py + 0.15, this.pz, 2.2, 8.5, 0x00e5ff, true);
        this.spawnBurst(this.px, this.py + 0.15, this.pz, 0x00e5ff, 10, 4.6, 4);
        this.spawnBurst(this.px, this.py + 0.15, this.pz, 0xc084fc, 8, 3.8, 3);
      }
    }

    if (this.groundPoundState === 'windup') {
      this.groundPoundTimer -= dt;
      this.vy = 1.5;
      if (this.groundPoundTimer <= 0) {
        this.groundPoundState = 'slam';
        this.vy = -26;
      }
    } else {
      this.vy -= GRAVITY * dt;
    }

    // Smooth Mario-style Mystery Box bounce + squash-and-stretch (strictly aligned at baseY when idle)
    for (const b of this.boxes) {
      if (b.bounceT > 0) {
        b.bounceT = Math.max(0, b.bounceT - dt);
        const pose = evalBoxBounce(b.bounceT, b.bounceHasPower);
        b.group.position.y = b.baseY + pose.offsetY;
        b.group.scale.set(pose.scaleXZ, pose.scaleY, pose.scaleXZ);
      } else {
        b.group.position.y = b.baseY;
        b.group.scale.set(1, 1, 1);
      }
    }

    // Run authoritative continuous swept 3D collider resolution (shared with automated tests)
    const physState: HeroPhysicsState = {
      x: this.px,
      y: this.py,
      vx: this.vx,
      vy: this.vy,
      grounded: this.grounded,
      groundPlatformId: this.groundPlatformId,
      groundBoxId: this.groundBoxId,
      jumpsUsed: this.jumpsUsed,
      doubleJumpAnimTimer: this.doubleJumpAnimTimer,
      groundPoundState: this.groundPoundState,
    };
    // Reuse pre-allocated scratch arrays so 60 FPS Android physics generates zero GC churn
    const platCount = this.platforms.length;
    this.physPlatsScratch.length = platCount;
    for (let i = 0; i < platCount; i++) {
      const p = this.platforms[i];
      let slot = this.physPlatsScratch[i];
      if (!slot) {
        slot = {
          id: p.def.id,
          x: p.x,
          y: p.y,
          prevX: p.prevX,
          prevY: p.prevY,
          dx: p.dx,
          dy: p.dy,
          halfW: p.halfW,
          halfH: p.halfH,
          isOneWay: p.isOneWay,
          isGone: p.disappearState === 'gone',
        };
        this.physPlatsScratch[i] = slot;
      } else {
        slot.id = p.def.id;
        slot.x = p.x;
        slot.y = p.y;
        slot.prevX = p.prevX;
        slot.prevY = p.prevY;
        slot.dx = p.dx;
        slot.dy = p.dy;
        slot.halfW = p.halfW;
        slot.halfH = p.halfH;
        slot.isOneWay = p.isOneWay;
        slot.isGone = p.disappearState === 'gone';
      }
    }
    const boxCount = this.boxes.length;
    this.physBoxesScratch.length = boxCount;
    for (let i = 0; i < boxCount; i++) {
      const b = this.boxes[i];
      let slot = this.physBoxesScratch[i];
      if (!slot) {
        slot = { id: b.id, x: b.x, baseY: b.baseY };
        this.physBoxesScratch[i] = slot;
      } else {
        slot.id = b.id;
        slot.x = b.x;
        slot.baseY = b.baseY;
      }
    }

    const motion = resolveHeroMotion(
      physState,
      this.physPlatsScratch,
      this.physBoxesScratch,
      dt,
      this.minWorldX,
      this.solidWalls,
    );
    this.px = physState.x;
    this.py = physState.y;
    this.pz = 0;
    this.vx = physState.vx;
    this.vy = physState.vy;
    this.grounded = physState.grounded;
    this.groundPlatformId = physState.groundPlatformId;
    this.groundBoxId = physState.groundBoxId;
    this.jumpsUsed = physState.jumpsUsed;
    this.doubleJumpAnimTimer = physState.doubleJumpAnimTimer;
    this.groundPoundState = physState.groundPoundState;
    const shadowY = motion.shadowY;

    if (motion.groundPoundLanded) {
      this.squashX = 1.26;
      this.squashY = 0.76;
      this.landingAnimTimer = 0.14;
      this.sound.playGroundPound();
      this.spawnBurst(this.px, this.py + 0.1, this.pz, 0x00e5ff, 8, 5.5);
    } else if (motion.freshLanding) {
      this.squashX = 1.2;
      this.squashY = 0.8;
      this.landingAnimTimer = 0.12;
      this.sound.playLand();
    }
    if (motion.ceilingBonk) {
      this.sound.playBoxHit(false);
    }
    if (motion.landedOnPlatformId) {
      const landedPlat = this.platforms.find((p) => p.def.id === motion.landedOnPlatformId);
      if (
        landedPlat &&
        (landedPlat.def.disappear || landedPlat.def.style === 'disappear') &&
        landedPlat.disappearState === 'solid'
      ) {
        landedPlat.disappearState = 'shaking';
        landedPlat.disappearTimer = 0;
      }
    }
    if (motion.groundPoundBoxId) {
      // Ground pounding from above bounces off cleanly WITHOUT activating the Mystery Box
      const box = this.boxes.find((b) => b.id === motion.groundPoundBoxId);
      if (box) {
        box.bounceT = BOX_BOUNCE_DURATION * 0.55;
        box.bounceHasPower = false;
        this.sound.playBoxHit(false);
      }
    }
    if (motion.hitBoxFromBelowId) {
      const box = this.boxes.find((b) => b.id === motion.hitBoxFromBelowId);
      if (box) this.triggerBoxReward(box, true);
    }

    // Power-Up Orb collection (includes both world orbs and popped Mystery Box orbs)
    for (const pu of this.powerUps) {
      if (pu.collected) continue;
      if (canCollectPowerUp(this.px, this.py, this.pz, pu.x, pu.y, pu.z, pu.canCollect)) {
        pu.collected = true;
        pu.group.visible = false;
        this.worldGroup.remove(pu.group);
        this.activatePower(pu.type);
      }
    }

    // Spring Pads
    for (const sp of this.springs) {
      if (sp.compressT > 0) {
        sp.compressT = Math.max(0, sp.compressT - dt);
        sp.cap.position.y = 0.48 - Math.sin((sp.compressT / 0.28) * Math.PI) * 0.24;
      }
      if (Math.abs(this.px - sp.x) < 1.25 && Math.abs(this.py - sp.y) < 1.0 && this.vy <= 2) {
        this.vy = sp.power;
        this.grounded = false;
        this.groundPlatformId = null;
        this.groundBoxId = null;
        this.jumpsUsed = 1;
        this.doubleJumpAnimTimer = 0;
        this.groundPoundState = 'none';
        sp.compressT = 0.28;
        this.squashX = 0.72;
        this.squashY = 1.42;
        this.sound.playSpring();
        this.spawnBurst(sp.x, sp.y + 0.5, sp.z, 0x00e5ff, 12, 5.5);
      }
    }

    // Coins: ZERO automatic pull when Magnet is OFF (touch-only collection).
    // When Coin Magnet button or orb is ON, nearby coins smoothly fly straight to Hopper.
    const magnetActive = this.magnetTimer > 0;
    const magnetRange = magnetActive ? 9.5 : 0;
    const pullSpeed = Math.max(22, Math.abs(this.vx) + 14);
    for (const c of this.coins) {
      if (c.collected) continue;
      const targetX = this.px;
      const targetY = this.py + 0.9;
      const dx = targetX - c.x;
      const dy = targetY - c.y;
      const dz = this.pz - c.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const canPull = !c.popped || (c.vy !== undefined && c.vy <= 0);
      if (magnetActive && distSq < magnetRange * magnetRange && canPull && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        c.popped = false;
        const step = Math.min(dist, pullSpeed * dt);
        c.x += (dx / dist) * step;
        c.y += (dy / dist) * step;
        c.z = 0;
        c.baseY = c.y;
        c.group.position.set(c.x, c.y, c.z);
      }
      const pdx = targetX - c.x;
      const pdy = targetY - c.y;
      const pdz = this.pz - c.z;
      if (pdx * pdx + pdy * pdy + pdz * pdz < 1.25 * 1.25) {
        c.collected = true;
        c.collectAnim = 0.22;
        this.collectedCoins++;
        this.score += 50;
        this.coinPopTimer = 0.16;
        this.squashX = 0.94;
        this.squashY = 1.09;
        this.sound.playCoin();
        this.spawnBurst(c.x, c.y, c.z, 0xfacc15, 4, 3.8, 6);
        this.pushHud(true);
      }
    }

    // Checkpoints
    for (const cp of this.checkpoints) {
      if (cp.reached && cp.flagProgress < 1) {
        cp.flagProgress = Math.min(1, cp.flagProgress + dt * 2.2);
        cp.flag.position.y = 1.5 + cp.flagProgress * 1.95;
      }
      if (!cp.reached && Math.abs(this.px - cp.x) < 2.4 && Math.abs(this.py - cp.y) < 3.2) {
        cp.reached = true;
        this.checkpointReached = true;
        this.respawnX = cp.x;
        this.respawnY = cp.y;
        this.respawnZ = 0;
        activateCheckpoint(this.lifeState, cp.x, cp.y);
        const mat = cp.beacon.material as THREE.MeshStandardMaterial;
        mat.color.setHex(0x00e5ff);
        mat.emissive.setHex(0x00e5ff);
        mat.emissiveIntensity = 0.95;
        this.sound.playCheckpoint();
        this.spawnBurst(cp.x, cp.y + 2.6, cp.z, 0x00e5ff, 16, 5.5);
        this.showToast('Checkpoint Saved!', 2.0);
        this.pushHud(true);
      }
    }

    // Enemies (strictly edge-clamped & flush on moving platforms)
    for (const en of this.enemies) {
      if (!en.alive) {
        if (en.squashT > 0) {
          en.squashT -= dt;
          en.group.scale.y = Math.max(0.08, en.squashT / 0.25);
          if (en.squashT <= 0) en.group.visible = false;
        }
        continue;
      }
      const def = en.def;
      en.x += en.dir * def.speed * dt;
      if (Math.abs(en.x - def.x) >= def.patrolRange) {
        en.x = def.x + Math.sign(en.x - def.x) * def.patrolRange;
        en.dir *= -1;
      }
      if (def.type !== 'wisp') {
        // Keep ground enemies flush on their supporting platform (zero closure allocation!)
        let sup: RuntimePlatform | null = null;
        for (let pi = 0; pi < this.platforms.length; pi++) {
          const p = this.platforms[pi];
          if (
            p.disappearState !== 'gone' &&
            en.x >= p.x - p.halfW - 0.15 &&
            en.x <= p.x + p.halfW + 0.15 &&
            Math.abs(en.y - (p.y + p.halfH)) < 0.8
          ) {
            sup = p;
            break;
          }
        }
        if (sup) {
          en.y = sup.y + sup.halfH;
          const safeLeft = sup.x - sup.halfW + 0.75;
          const safeRight = sup.x + sup.halfW - 0.75;
          if (en.x < safeLeft) {
            en.x = safeLeft;
            en.dir = 1;
          } else if (en.x > safeRight) {
            en.x = safeRight;
            en.dir = -1;
          }
        }
      }
      const bobY =
        def.type === 'wisp'
          ? Math.sin(this.worldTime * 3.5 + en.phase) * 0.42
          : Math.abs(Math.sin(this.worldTime * 6 + en.phase)) * 0.1;
      en.group.position.set(en.x, en.y + bobY, 0);
      en.group.rotation.y = en.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      if (def.type !== 'cart') en.animPart.rotation.y += dt * 4.5;

      const distH = Math.abs(this.px - en.x);
      const dy = this.py - (en.y + bobY);
      if (distH < 1.1 && dy > -0.45 && dy < 1.65) {
        if ((this.vy <= 0.6 && dy > 0.32) || this.groundPoundState === 'slam') {
          en.alive = false;
          en.squashT = 0.25;
          this.enemiesDefeated++;
          this.score += 120;
          this.vy = 11.2;
          this.grounded = false;
          this.groundPlatformId = null;
          this.groundBoxId = null;
          this.jumpsUsed = 1;
          this.doubleJumpAnimTimer = 0;
          this.groundPoundState = 'none';
          this.hitStopTimer = 0.045;
          this.sound.playStomp();
          this.spawnBurst(en.x, en.y + 0.8, en.z, 0xd946ef, 12, 5.4);
          this.pushHud(true);
        } else {
          const knockDir = this.px >= en.x ? 1 : -1;
          this.damageHero(knockDir, 0);
        }
      }
    }

    // Mario-style XY Spinning Firebars facing the side camera
    for (const sw of this.sweepers) {
      sw.angle += sw.speed * dt;
      sw.pivot.rotation.z = sw.angle;
      const dx = this.px - sw.x;
      const dy = this.py + HERO_HEIGHT * 0.5 - sw.y;
      const cosA = Math.cos(sw.angle);
      const sinA = Math.sin(sw.angle);
      const along = dx * cosA + dy * sinA;
      const perp = -dx * sinA + dy * cosA;
      if (Math.abs(along) < sw.length * 0.5 && Math.abs(perp) < 0.62) {
        const knockDir = dx >= 0 ? 1 : -1;
        this.damageHero(knockDir, 0);
      }
    }

    this.updateBoss(dt);

    // Expanding Boss Shockwaves & harmless jump rings (pooled — zero alloc/dispose per frame!)
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (!r.alive) continue;
      r.radius += r.speed * dt;
      r.mesh.scale.set(r.radius, r.radius, 1);
      const fade = Math.max(0, 1 - r.radius / r.maxRadius);
      r.mat.opacity = fade * 0.88;
      if (r.radius >= r.maxRadius) {
        r.alive = false;
        r.mesh.visible = false;
        continue;
      }
      if (!r.harmless) {
        const distR = Math.hypot(this.px - r.x, this.pz - r.z);
        if (Math.abs(distR - r.radius) < 0.58 && this.py < r.y + 0.82) {
          const knockDir = this.px >= r.x ? 1 : -1;
          this.damageHero(knockDir, 0);
        }
      }
    }

    // Victory Portal Entry
    if (this.portal && this.portal.group.visible) {
      const pd = Math.hypot(
        this.px - this.world.portalPos.x,
        this.py + 0.8 - (this.world.portalPos.y + 2.2),
        this.pz - this.world.portalPos.z,
      );
      if (pd < 2.75) {
        this.mode = 'victory';
        this.clearInputs();
        if (this.hero) this.hero.shieldMesh.visible = false;
        this.sound.stopMusic();
        this.sound.playVictory();
        const stars =
          (this.collectedCoins >= this.world.coinGoal ? 1 : 0) +
          (this.boxesHit >= this.world.boxGoal ? 1 : 0) +
          (this.boss?.defeated ? 1 : 0);
        this.callbacks.onVictory(
          this.world.id,
          this.collectedCoins,
          Math.max(1, stars),
          this.elapsed,
          Boolean(this.boss?.defeated),
        );
        this.pushHud(true);
        return;
      }
    }

    if (this.py < -12) this.damageHero(0, 0, 'pit');

    this.updateHeroVisuals(dt, shadowY);
    this.updateParticles(dt);

    // Fixed Side-View 3D Camera (smooth damped tracking, NO camera shake, guarded projection updates!)
    const isPortrait = (this.camera.aspect || 1) < 0.88;
    const baseFov = isPortrait ? 58 : 52;
    const fovTarget = (sprinting || this.boostTimer > 0) && Math.abs(this.vx) > 9 ? baseFov + 2.5 : baseFov;
    const nextFov = THREE.MathUtils.damp(this.camera.fov, fovTarget, 6, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.01) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    this.keyLight.position.set(this.px + 12, this.py + 30, 24);
    this.keyLight.target.position.set(this.px, this.py, 0);

    const baseSideDist = this.getSideCamDistance();
    const sideDist = this.boss?.active ? baseSideDist + 3.2 : baseSideDist;
    const maxLookAhead = isPortrait ? 2.1 : 3.6;
    const desiredLookAhead = this.boss?.active
      ? 0
      : Math.abs(this.vx) > 0.8
        ? Math.sign(this.vx) * maxLookAhead
        : this.camLookAhead;
    this.camLookAhead = THREE.MathUtils.damp(this.camLookAhead, desiredLookAhead, 3.8, dt);
    const camHeight = isPortrait ? 3.8 : 3.2;

    _camDesired.set(this.px + this.camLookAhead, Math.max(2.0, this.py + camHeight), sideDist);
    let targetX = this.px + this.camLookAhead;
    let targetY = Math.max(0.8, this.py + 1.85);
    if (this.boss?.active) {
      _camDesired.x = THREE.MathUtils.lerp(this.px, this.boss.cfg.arenaCenter.x, 0.62);
      targetX = THREE.MathUtils.lerp(this.px, this.boss.cfg.arenaCenter.x, 0.68);
      targetY = this.boss.cfg.arenaCenter.y + 1.8;
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 8.2, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 7.2, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 8.0, dt);
    this.camLookX = THREE.MathUtils.damp(this.camLookX, targetX, 9.0, dt);
    this.camLookY = THREE.MathUtils.damp(this.camLookY, targetY, 7.8, dt);
    _camTarget.set(this.camLookX, this.camLookY, 0);
    this.camera.lookAt(_camTarget);

    this.pushHud(false);
  }

  private updateHeroVisuals(dt: number, shadowY: number): void {
    if (!this.hero) return;
    const speed = Math.hypot(this.vx, this.vz);
    this.hero.root.position.set(this.px, this.py, this.pz);
    this.hero.root.rotation.y = this.yaw;

    // Clamp squash/stretch subtly so Hopper stays crisp inside the collider bounds (zero ceiling stretch!)
    const clampedSX = THREE.MathUtils.clamp(this.squashX, 0.86, 1.18);
    const clampedSY = THREE.MathUtils.clamp(this.squashY, 0.84, 1.14);
    this.squashX = THREE.MathUtils.damp(this.squashX, 1, 12, dt);
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 12, dt);
    this.hero.bodyPivot.scale.set(clampedSX, clampedSY, clampedSX);

    if (this.doubleJumpAnimTimer > 0) {
      this.doubleJumpAnimTimer = Math.max(0, this.doubleJumpAnimTimer - dt);
    }
    if (this.landingAnimTimer > 0) {
      this.landingAnimTimer = Math.max(0, this.landingAnimTimer - dt);
    }

    // Keep character ALWAYS upright & properly aligned (NO unwanted spinning during double jump!)
    if (this.damageRecoilTimer > 0) {
      this.hero.bodyPivot.rotation.x = THREE.MathUtils.damp(
        this.hero.bodyPivot.rotation.x,
        -0.06 * (this.damageRecoilTimer / 0.42),
        16,
        dt,
      );
      this.hero.bodyPivot.rotation.z = 0;
    } else if (this.groundPoundState === 'slam') {
      this.hero.bodyPivot.rotation.x = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.x, 0.06, 16, dt);
      this.hero.bodyPivot.rotation.z = 0;
    } else if (!this.grounded && this.vy < -2.2) {
      this.hero.bodyPivot.rotation.x = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.x, -0.03, 12, dt);
      this.hero.bodyPivot.rotation.z = 0;
    } else {
      const targetLean = this.grounded
        ? Math.min(0.06, speed * 0.005)
        : this.doubleJumpAnimTimer > 0
          ? 0.02
          : 0.03;
      this.hero.bodyPivot.rotation.x = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.x, targetLean, 14, dt);
      this.hero.bodyPivot.rotation.z = 0;
    }

    if (this.coinPopTimer > 0) {
      this.hero.heartBadge.scale.setScalar(1.16);
    } else {
      this.hero.heartBadge.scale.setScalar(1 + Math.sin(this.worldTime * 3.6) * 0.035);
    }

    // Smoothly damped transitions across running, jumping, double jump, falling, landing, and idle.
    // Foot soles NEVER dip beneath y = 0, and limb swings stay inside HERO_COLLIDER.halfW.
    if (this.landingAnimTimer > 0 && this.grounded) {
      const kneeBend = Math.sin((this.landingAnimTimer / 0.12) * Math.PI);
      this.hero.legL.rotation.x = THREE.MathUtils.damp(this.hero.legL.rotation.x, 0, 22, dt);
      this.hero.legR.rotation.x = THREE.MathUtils.damp(this.hero.legR.rotation.x, 0, 22, dt);
      this.hero.armL.rotation.x = THREE.MathUtils.damp(this.hero.armL.rotation.x, 0.35 * kneeBend, 20, dt);
      this.hero.armR.rotation.x = THREE.MathUtils.damp(this.hero.armR.rotation.x, 0.35 * kneeBend, 20, dt);
      this.hero.bodyPivot.position.y = 0;
    } else if (this.grounded && speed > 0.6) {
      this.walkPhase += dt * speed * 1.4;
      const swing = Math.sin(this.walkPhase) * Math.min(0.52, speed * 0.048);
      const bob = Math.abs(Math.sin(this.walkPhase)) * 0.08;
      this.hero.legL.rotation.x = THREE.MathUtils.damp(this.hero.legL.rotation.x, swing, 18, dt);
      this.hero.legR.rotation.x = THREE.MathUtils.damp(this.hero.legR.rotation.x, -swing, 18, dt);
      this.hero.armL.rotation.x = THREE.MathUtils.damp(this.hero.armL.rotation.x, -swing * 0.82, 18, dt);
      this.hero.armR.rotation.x = THREE.MathUtils.damp(this.hero.armR.rotation.x, swing * 0.82, 18, dt);
      this.hero.bodyPivot.position.y = THREE.MathUtils.damp(this.hero.bodyPivot.position.y, bob, 16, dt);
      if (this.boostTimer > 0) {
        this.boostTrailTimer -= dt;
        if (this.boostTrailTimer <= 0) {
          this.boostTrailTimer = 0.09;
          this.spawnBurst(this.px, this.py + 0.4, this.pz, 0xc084fc, 1, 2.0, 2);
        }
      }
    } else if (!this.grounded) {
      if (this.doubleJumpAnimTimer > 0) {
        // Crisp upright Mario-style second-jump tuck & lift pose (zero spin, stays inside wall collider)
        this.hero.legL.rotation.x = THREE.MathUtils.damp(this.hero.legL.rotation.x, -0.46, 16, dt);
        this.hero.legR.rotation.x = THREE.MathUtils.damp(this.hero.legR.rotation.x, 0.32, 16, dt);
        this.hero.armL.rotation.x = THREE.MathUtils.damp(this.hero.armL.rotation.x, -0.8, 16, dt);
        this.hero.armR.rotation.x = THREE.MathUtils.damp(this.hero.armR.rotation.x, -0.7, 16, dt);
      } else if (this.vy < -1.5) {
        // Smooth falling descent pose
        this.hero.legL.rotation.x = THREE.MathUtils.damp(this.hero.legL.rotation.x, -0.18, 11, dt);
        this.hero.legR.rotation.x = THREE.MathUtils.damp(this.hero.legR.rotation.x, 0.22, 11, dt);
        this.hero.armL.rotation.x = THREE.MathUtils.damp(this.hero.armL.rotation.x, -0.62, 11, dt);
        this.hero.armR.rotation.x = THREE.MathUtils.damp(this.hero.armR.rotation.x, -0.62, 11, dt);
      } else {
        // First jump rise pose (stays inside wall collider)
        this.hero.legL.rotation.x = THREE.MathUtils.damp(this.hero.legL.rotation.x, -0.38, 13, dt);
        this.hero.legR.rotation.x = THREE.MathUtils.damp(this.hero.legR.rotation.x, 0.3, 13, dt);
        this.hero.armL.rotation.x = THREE.MathUtils.damp(this.hero.armL.rotation.x, -0.78, 13, dt);
        this.hero.armR.rotation.x = THREE.MathUtils.damp(this.hero.armR.rotation.x, -0.68, 13, dt);
      }
      this.hero.bodyPivot.position.y = THREE.MathUtils.damp(this.hero.bodyPivot.position.y, 0, 14, dt);
    } else {
      this.hero.legL.rotation.x = THREE.MathUtils.damp(this.hero.legL.rotation.x, 0, 14, dt);
      this.hero.legR.rotation.x = THREE.MathUtils.damp(this.hero.legR.rotation.x, 0, 14, dt);
      this.hero.armL.rotation.x = THREE.MathUtils.damp(this.hero.armL.rotation.x, 0, 14, dt);
      this.hero.armR.rotation.x = THREE.MathUtils.damp(this.hero.armR.rotation.x, 0, 14, dt);
      this.hero.bodyPivot.position.y = THREE.MathUtils.damp(this.hero.bodyPivot.position.y, 0, 14, dt);
    }

    // Universal analytic sole-floor clamp: BOTH grounded and airborne poses lift bodyPivot
    // just enough so rotated/scaled sneaker soles NEVER drop beneath y = this.py (Box3.min.y >= 0.0000!).
    {
      const leanX = this.hero.bodyPivot.rotation.x;
      const cosB = Math.cos(leanX);
      const sinB = Math.sin(leanX);
      const hipY = 0.56;
      let lowestY = 0;
      for (const legRot of [this.hero.legL.rotation.x, this.hero.legR.rotation.x]) {
        const cosL = Math.cos(legRot);
        const sinL = Math.sin(legRot);
        // Full sneaker sole & rounded toe extent relative to hip pivot
        for (const lz of [-0.16, 0.32]) {
          const ly = (hipY + (-0.56 * cosL - lz * sinL)) * clampedSY;
          const lrz = (-0.56 * sinL + lz * cosL) * clampedSX;
          const worldLocalY = ly * cosB - lrz * sinB;
          if (worldLocalY < lowestY) lowestY = worldLocalY;
        }
      }
      if (lowestY < 0 && this.hero.bodyPivot.position.y < -lowestY) {
        this.hero.bodyPivot.position.y = -lowestY;
      }
    }

    this.blinkTimer -= dt;
    const lidRot = this.blinkTimer < 0.11 && this.blinkTimer > 0 ? 0.1 : -0.9;
    this.hero.eyeLidL.rotation.x = lidRot;
    this.hero.eyeLidR.rotation.x = lidRot;
    if (this.blinkTimer <= 0) this.blinkTimer = 2.6 + Math.random() * 2.2;

    // Never hide/disappear character during invulnerability; flash subtle emissive glow instead
    this.hero.root.visible = true;
    this.hero.setFlash(this.invulnTimer > 0 && Math.floor(this.invulnTimer * 12) % 2 === 0);
    const anyPower =
      this.shieldTimer > 0 ||
      this.boostTimer > 0 ||
      this.magnetTimer > 0 ||
      this.superJumpTimer > 0;
    this.hero.shieldMesh.visible = this.mode === 'playing' && anyPower;
    if (this.hero.shieldMesh.visible) {
      const mat = this.hero.shieldMesh.material as THREE.MeshBasicMaterial;
      let rem = 0;
      if (this.shieldTimer > 0) {
        mat.color.setHex(0x00e5ff);
        rem = this.shieldTimer;
      } else if (this.superJumpTimer > 0) {
        mat.color.setHex(0x10b981);
        rem = this.superJumpTimer;
      } else if (this.boostTimer > 0) {
        mat.color.setHex(0xc084fc);
        rem = this.boostTimer;
      } else {
        mat.color.setHex(0xfbbf24);
        rem = this.magnetTimer;
      }
      if (rem < 2.2) {
        mat.opacity = 0.14 + Math.abs(Math.sin(this.worldTime * 14)) * 0.22;
      } else {
        mat.opacity = 0.26;
      }
      this.hero.shieldMesh.rotation.y += dt * 2.2;
    } else {
      const mat = this.hero.shieldMesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.26;
      this.hero.shieldMesh.scale.setScalar(1);
    }

    if (this.contactShadow) {
      if (shadowY > -500) {
        this.contactShadow.visible = true;
        const heightAbove = Math.max(0, this.py - shadowY);
        const s = THREE.MathUtils.clamp(1.0 - heightAbove * 0.08, 0.35, 1.0);
        this.contactShadow.position.set(this.px, shadowY + 0.015, this.pz);
        this.contactShadow.scale.setScalar(s);
      } else {
        this.contactShadow.visible = false;
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.alive) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.alive = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 5;
      p.mesh.rotation.y += dt * 6;
      const t = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.01, p.scale * t));
    }
  }

  private pushHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 95) return;
    this.lastHudPush = now;
    const bossHp = this.boss ? this.boss.hp : 0;
    const bossDefeated = Boolean(this.boss?.defeated);
    const coinsDone = this.collectedCoins >= this.world.coinGoal;
    const boxesDone = this.boxesHit >= this.world.boxGoal;

    // Pick highest-priority active power timer for the below-HUD bar
    let activePower: PowerUpType | null = null;
    let powerTimer = 0;
    let powerMaxTimer = 12;
    if (this.shieldTimer > 0) {
      activePower = 'shield';
      powerTimer = this.shieldTimer;
      powerMaxTimer = 12;
    } else if (this.superJumpTimer > 0) {
      activePower = 'superjump';
      powerTimer = this.superJumpTimer;
      powerMaxTimer = 12;
    } else if (this.boostTimer > 0) {
      activePower = 'boost';
      powerTimer = this.boostTimer;
      powerMaxTimer = 10;
    } else if (this.magnetTimer > 0) {
      activePower = 'magnet';
      powerTimer = this.magnetTimer;
      powerMaxTimer = MAGNET_DURATION;
    }

    this.callbacks.onHudUpdate({
      mode: this.mode,
      worldId: this.world.id,
      worldIndex: this.world.index,
      worldName: this.world.name,
      coins: this.collectedCoins,
      coinGoal: this.world.coinGoal,
      boxesHit: this.boxesHit,
      boxGoal: this.world.boxGoal,
      enemiesDefeated: this.enemiesDefeated,
      score: this.score,
      hp: this.hp,
      maxHp: this.maxHp,
      shieldTimer: this.shieldTimer,
      boostTimer: this.boostTimer,
      magnetTimer: this.magnetTimer,
      magnetCooldown: this.magnetCooldown,
      superJumpTimer: this.superJumpTimer,
      activePower,
      powerTimer,
      powerMaxTimer,
      elapsed: this.elapsed,
      checkpointReached: this.checkpointReached,
      bossActive: Boolean(this.boss?.active),
      bossName: this.world.boss.name,
      bossHp,
      bossMaxHp: this.world.boss.maxHp,
      bossStunned: this.boss?.state === 'stunned',
      bossDefeated,
      portalReady: this.portalReady,
      muted: this.sound.muted,
      isTouchDevice: this.isTouchDevice,
      autoRun: this.autoRun,
      toastText: this.toastText,
      powerBanner: this.powerBanner,
      starsEarned: (coinsDone ? 1 : 0) + (boxesDone ? 1 : 0) + (bossDefeated ? 1 : 0),
      missionsComplete: { coins: coinsDone, boxes: boxesDone, boss: bossDefeated },
      doubleJumpReady: this.jumpsUsed < 2,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(rawDt, 0.05);

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);

    this.sound.dispose();
    this.clearGroup(this.worldGroup);
    this.sharedAssets?.dispose();
    this.sharedAssets = null;
    this.platformTexCache.forEach((t) => t.dispose());
    this.platformTexCache.clear();
    this.textures?.dispose();
    this.envMap?.dispose();
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].mat.dispose();
    }
    for (let i = 0; i < this.rings.length; i++) {
      this.rings[i].mat.dispose();
    }
    this.sparkGeo.dispose();
    this.ringGeo.dispose();
    this.particleMats.forEach((m) => m.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
