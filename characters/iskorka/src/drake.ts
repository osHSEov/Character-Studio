import * as T from 'three'
import { distance, type Companion as Game } from './companion.ts'
const clamp = (v:number, a:number, b:number) => Math.max(a, Math.min(b,v))

type Bones = Record<string, T.Object3D>
type Ground = (x: number, z: number) => number
export const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
const bell = (t: number) => Math.sin(clamp(t, 0, 1) * Math.PI)
const smooth = (a: number, b: number, t: number) => {
  const k = clamp((t - a) / (b - a), 0, 1)
  return k * k * (3 - 2 * k)
}
/** Critically damped follow with a little overshoot for ears, wings and head. */
class Spring {
  value = 0
  speed = 0
  private stiffness: number
  private damping: number
  constructor(stiffness: number, damping: number) {
    this.stiffness = stiffness
    this.damping = damping
  }
  step(goal: number, dt: number) {
    const n = Math.ceil(dt / 0.012)
    for (let i = 0; i < n; i++) {
      const h = dt / n
      this.speed += ((goal - this.value) * this.stiffness - this.speed * this.damping) * h
      this.value += this.speed * h
    }
    return this.value
  }
}
type Leg = {
  upper: T.Object3D
  lower: T.Object3D
  foot: T.Object3D
  front: boolean
  /** Phase of the diagonal trot and of the bounding gallop. */
  trot: number
  bound: number
  home: T.Vector3
  planted: T.Vector3
  from: T.Vector3
  now: T.Vector3
  swing: number
  restUpper: T.Vector3
  restLower: T.Vector3
}
const A = new T.Vector3(),
  B = new T.Vector3(),
  C = new T.Vector3(),
  D = new T.Vector3()
const Q = new T.Quaternion(),
  P = new T.Quaternion()
const UP = new T.Vector3(0, 1, 0)

export type DrakeHooks = {
  step: (p: T.Vector3) => void
  splash: (p: T.Vector3, n: number) => void
  sneeze: (p: T.Vector3) => void
}

/**
 * The hatchling's body. The simulation decides where it is, this decides how it gets there:
 * planted feet with two-bone IK, lagging tail, sprung ears and wings, and a small set of moods.
 */
export class Drake {
  root = new T.Group()
  mouth = new T.Vector3()
  facing = -0.93
  grown = 0
  private body: T.Object3D
  private bones: Bones = {}
  private legs: Leg[] = []
  private hooks: DrakeHooks
  private coin: T.Mesh
  private t = 0
  private phase = 0
  private last = new T.Vector2()
  private velocity = new T.Vector2()
  private speed = 0
  private height = 0
  private rise = 0
  private tail = Array.from({ length: 7 }, () => -0.93)
  private tailLift = Array.from({ length: 7 }, () => 0)
  private earL = new Spring(150, 11)
  private earR = new Spring(130, 10)
  private wing = new Spring(70, 9)
  private headYaw = new Spring(90, 15)
  private headPitch = new Spring(95, 14)
  private squash = new Spring(210, 13)
  private lean = new Spring(80, 13)
  private pitch = new Spring(80, 13)
  // One-shot gestures count up in seconds, negative means inactive.
  private leap = -1
  private plunge = -1
  private cheerTime = -1
  private sneezeTime = -1
  private bellTime = -1
  /** A quick chomp after she picks up coins herself. */
  private nibbleTime = -1
  private nextBlink = -1
  private blink = 2
  private blinkTime = -1
  private flick = 1.4
  private flickTime = -1
  private flickSide = 1
  private glance = 3
  private glanceTime = -1
  private sleep = 0
  private low = 0
  private nextSneeze = 24
  private fresh = true

  constructor(model: T.Object3D, material: T.Material, coin: T.Mesh, hooks: DrakeHooks) {
    this.hooks = hooks
    this.body = model
    this.root.add(model)
    this.coin = coin
    coin.visible = false
    model.traverse((o) => {
      if ((o as T.Bone).isBone) this.bones[o.name] = o
      if (o instanceof T.SkinnedMesh) {
        o.material = material
        o.frustumCulled = false
      }
    })
    this.root.updateMatrixWorld(true)
    for (const [limb, side, trot, bound] of [
      ['arm', 'L', 0, 0],
      ['arm', 'R', 0.5, 0.1],
      ['leg', 'L', 0.5, 0.5],
      ['leg', 'R', 0, 0.6],
    ] as const) {
      const [upper, lower, foot] = ['A', 'B', 'C'].map((k) => this.bones[limb + k + side])
      const home = foot.getWorldPosition(new T.Vector3())
      this.legs.push({
        upper,
        lower,
        foot,
        front: limb === 'arm',
        trot,
        bound,
        home,
        planted: home.clone(),
        from: home.clone(),
        now: home.clone(),
        swing: 1,
        restUpper: lower.position.clone(),
        restLower: foot.position.clone(),
      })
    }
  }
  setMaterial(material: T.Material) {
    this.body.traverse((o) => {
      if (o instanceof T.SkinnedMesh) o.material = material
    })
  }
  /** Forget planted feet and momentum after a journey to another chamber. */
  place() {
    this.fresh = true
  }
  send() {
    this.leap = 0
    this.plunge = -1
  }
  dive() {
    this.plunge = 0
    this.leap = -1
  }
  chirp() {
    this.glanceTime = 0
    this.squash.speed += 1.4
  }
  cheer() {
    this.cheerTime = 0
  }
  sneeze() {
    if (this.sneezeTime < 0) this.sneezeTime = 0
  }
  ringBell() {
    this.bellTime = 0
  }
  /** Coins taken by her own mouth. Rate-limited by the gesture's length. */
  nibble() {
    if (this.nibbleTime >= 0 || this.plunge >= 0) return
    this.nibbleTime = 0
    this.squash.speed += 0.9
  }
  private advance(dt: number) {
    const go = (t: number, end: number) => (t < 0 ? -1 : t + dt > end ? -1 : t + dt)
    // Landing: the body takes the weight before it settles.
    if (this.leap >= 0 && this.leap + dt > 0.62) this.squash.speed -= 2.6
    this.leap = go(this.leap, 0.62)
    this.nibbleTime = go(this.nibbleTime, 0.36)
    this.plunge = go(this.plunge, 0.95)
    this.cheerTime = go(this.cheerTime, 1.15)
    const before = this.sneezeTime
    this.sneezeTime = go(this.sneezeTime, 1.05)
    if (before >= 0 && before < 0.62 && this.sneezeTime >= 0.62) this.hooks.sneeze(this.mouth)
    this.bellTime = go(this.bellTime, 3.4)
    this.glanceTime = go(this.glanceTime, 1.5)
    this.blinkTime = go(this.blinkTime, 0.17)
    this.flickTime = go(this.flickTime, 0.34)
    if ((this.blink -= dt) < 0) {
      this.blink = 1.6 + ((this.t * 7.3) % 3.4)
      this.blinkTime = 0
      // Now and then a second, quicker blink follows.
      if ((this.t * 3.7) % 1 < 0.28) this.nextBlink = 0.24
    }
    if (this.nextBlink >= 0 && (this.nextBlink -= dt) < 0) {
      this.nextBlink = -1
      this.blinkTime = 0
    }
    if ((this.flick -= dt) < 0) {
      this.flick = 1.2 + ((this.t * 5.1) % 4)
      this.flickTime = 0
      this.flickSide = -this.flickSide
    }
  }

  update(dt: number, game: Game, ground: Ground, reduced: boolean, bellAt: T.Vector3 | null) {
    const { bones } = this
    const d = game.dragon
    const set = (name: string, x: number, y = 0, z = 0) => bones[name].rotation.set(x, y, z)
    this.t += dt
    const t = this.t
    const calm = reduced ? 0.35 : 1
    if (dt > 0) this.advance(dt)
    if (this.fresh) {
      this.last.set(d.x, d.z)
      this.velocity.set(0, 0)
      this.facing = Math.atan2(game.player.x - d.x, game.player.z - d.z)
      this.tail.fill(this.facing)
      this.height = ground(d.x, d.z)
    }
    const step = Math.max(dt, 1e-4)
    const ease = (rate: number) => 1 - Math.exp(-dt * rate)
    const vx = clamp((d.x - this.last.x) / step, -12, 12),
      vz = clamp((d.z - this.last.y) / step, -12, 12)
    this.last.set(d.x, d.z)
    this.velocity.x += (vx - this.velocity.x) * ease(14)
    this.velocity.y += (vz - this.velocity.y) * ease(14)
    const before = this.speed
    this.speed = this.velocity.length()
    const { speed } = this
    const moving = smooth(0.25, 1.1, speed)
    const run = smooth(4.2, 7, speed)

    // --- Where is it looking?
    const guiding = game.mood === 'guide' && game.target >= 0
    const goal = game.target >= 0 ? game.coin(game.target) : null
    const waiting = game.remaining === 1 && !!goal && distance(d, goal) < 1.4
    const old = this.facing
    // At rest it turns to the keeper, so the face is visible.
    const friend = game.player
    if (speed > 0.3) this.facing = turn(this.facing, Math.atan2(this.velocity.x, this.velocity.y), ease(11))
    else if (waiting) this.facing = turn(this.facing, Math.atan2(game.player.x - d.x, game.player.z - d.z), ease(4))
    else if (game.started && game.mood !== 'nap')
      this.facing = turn(this.facing, Math.atan2(friend.x - d.x, friend.z - d.z), ease(1.5))
    const yawRate = clamp(Math.atan2(Math.sin(this.facing - old), Math.cos(this.facing - old)) / step, -9, 9)

    // While guiding it runs ahead and checks that the keeper follows.
    if ((this.glance -= dt) < 0) {
      this.glance = guiding ? 2.1 : 5.5
      this.glanceTime = 0
    }
    const eyesOnPlayer = waiting || this.glanceTime >= 0 || (!moving && !goal)
    const watch =
      game.mood === 'sniff' || game.mood === 'play'
        ? this.seekPoint(game)
        : eyesOnPlayer || !goal
          ? friend
          : goal
    const bearing = Math.atan2(watch.x - d.x, watch.z - d.z)
    const toYaw = clamp(Math.atan2(Math.sin(bearing - this.facing), Math.cos(bearing - this.facing)), -1.15, 1.15)

    const napping = game.mood === 'nap' || (!game.started && t > 16)
    this.sleep += ((napping && !this.active && moving < 0.05 ? 1 : 0) - this.sleep) * ease(napping ? 1.1 : 6)
    const { sleep } = this
    const sniff = game.mood === 'sniff' && moving < 0.6 ? 1 : 0
    const play = game.mood === 'play' && moving < 0.5 ? 1 : 0
    if (game.started && !sleep && (this.nextSneeze -= dt * (1 + game.combo * 0.02)) < 0) {
      this.nextSneeze = 34 + ((t * 11) % 22)
      this.sneeze()
    }

    // --- Vertical motion: leap, plunge into the pile, celebrate.
    const floor = ground(d.x, d.z)
    this.rise += ((floor - this.height) / step - this.rise) * ease(9)
    this.height += (floor - this.height) * ease(16)
    const leap = this.leap >= 0 ? this.leap / 0.62 : -1
    const plunge = this.plunge >= 0 ? this.plunge / 0.95 : -1
    const cheer = this.cheerTime >= 0 ? this.cheerTime / 1.15 : -1
    let lift = 0,
      nose = 0,
      crouch = 0
    if (leap >= 0) {
      // Short anticipation, then the arc.
      crouch += bell(leap / 0.24) * 0.13 * (leap < 0.24 ? 1 : 0)
      lift += bell((leap - 0.16) / 0.84) * 0.95 * calm
      nose += leap > 0.2 ? -0.5 * Math.cos((leap - 0.2) * 3.6) : 0.2
    }
    if (plunge >= 0) {
      lift -= bell(plunge / 0.62) * 0.46 * (plunge < 0.62 ? 1 : 0) * calm
      lift += bell((plunge - 0.5) / 0.5) * 0.34 * calm * (plunge > 0.5 ? 1 : 0)
      nose += (plunge < 0.5 ? 1.05 * bell(plunge / 0.5 + 0.1) : -0.4 * bell((plunge - 0.5) * 2)) * calm
      if (this.plunge - dt < 0.09 && this.plunge >= 0.09) {
        this.hooks.splash(this.root.position, 16)
        this.squash.speed -= 2.4
      }
    }
    if (cheer >= 0) {
      crouch += cheer < 0.16 ? bell(cheer / 0.16) * 0.12 : 0
      const hop = clamp((cheer - 0.14) / 0.56, 0, 1)
      lift += bell(hop) * 0.85 * calm
      if (cheer > 0.7 && this.cheerTime - dt <= 0.7 * 1.15) this.squash.speed -= 3.2
    }
    if (this.bellTime >= 0 && bellAt) {
      // Fly up, strike, and float back beside the keeper.
      const b = this.bellTime
      const out = smooth(0.1, 1.25, b) * (1 - smooth(1.9, 3.3, b))
      lift += out * (bellAt.y - this.height) + bell(b / 3.4) * 0.5
      this.root.userData.reach = out
    } else this.root.userData.reach = 0
    const airborne = lift > 0.12 || this.bellTime >= 0
    const accel = clamp((this.speed - before) / step, -26, 26)
    const squash = this.squash.step(clamp(-crouch * 1.6 + lift * 0.05, -0.28, 0.2), dt) * calm
    const gallop = Math.sin(this.phase * Math.PI * 2) * run * moving
    this.low +=
      (sleep * 0.185 + sniff * 0.05 + play * 0.07 + (waiting ? 0.1 : 0) + crouch * 0.5 - this.low) * ease(9)
    const reach = this.root.userData.reach as number
    const bx = bellAt && reach ? bellAt.x : d.x,
      bz = bellAt && reach ? bellAt.z + 1.35 : d.z
    this.root.position.set(d.x + (bx - d.x) * reach, this.height + 0.045, d.z + (bz - d.z) * reach)
    const twirl = cheer >= 0 ? smooth(0.14, 0.72, cheer) * Math.PI * 2 * calm : 0
    this.root.rotation.set(0, this.facing + twirl, 0)
    const size = 1.12 + this.grown * 0.1
    this.root.scale.setScalar(size)
    const trunk = bones.root
    trunk.position.y =
      lift / size -
      this.low +
      Math.abs(Math.sin(this.phase * Math.PI * 2)) * 0.035 * moving * (1 - run) * calm +
      gallop * 0.055 * calm +
      Math.sin(t * 2.1) * 0.006
    trunk.scale.set(1 - squash * 0.45, 1 + squash, 1 - squash * 0.45)
    const slope = clamp(
      (ground(d.x - Math.sin(this.facing) * 0.4, d.z - Math.cos(this.facing) * 0.4) -
        ground(d.x + Math.sin(this.facing) * 0.4, d.z + Math.cos(this.facing) * 0.4)) /
        0.8,
      -0.5,
      0.5,
    )
    const pitch = this.pitch.step(nose + slope * 0.7 - clamp(accel * 0.012, -0.2, 0.2) + gallop * 0.12, dt)
    const bank = this.lean.step(clamp(-yawRate * speed * 0.011, -0.36, 0.36), dt)
    trunk.rotation.set(pitch * calm, 0, bank * calm)

    // --- Spine, breathing and the weight of each stride.
    const breath = Math.sin(t * (sleep > 0.5 ? 1.5 : 2.7 + moving * 3))
    const sway = Math.sin(this.phase * Math.PI * 2) * moving * (1 - run)
    set('hips', -gallop * 0.16 + play * 0.1, sway * 0.07, -sway * 0.045)
    set(
      'chest',
      gallop * 0.22 + play * 0.26 + sniff * 0.12 + sleep * 0.06,
      -sway * 0.09 + clamp(yawRate * 0.035, -0.22, 0.22) + sleep * 0.3,
      sway * 0.04,
    )
    const swell = 1 + breath * (0.014 + sleep * 0.014)
    bones.chest.scale.set(swell, swell, 1)
    // Hips wiggle before a pounce.
    if (play) bones.hips.rotation.y += Math.sin(t * 13) * 0.13 * calm
    if (leap >= 0 && leap < 0.25) bones.hips.rotation.y += Math.sin(t * 40) * 0.09

    // --- Head: leads the turn, sniffs, sneezes, sleeps.
    const inhale = this.sneezeTime >= 0 ? smooth(0, 0.55, this.sneezeTime) * (this.sneezeTime < 0.62 ? 1 : 0) : 0
    const achoo = this.sneezeTime >= 0.62 ? bell((this.sneezeTime - 0.6) / 0.36) : 0
    const headYaw = this.headYaw.step(
      toYaw * (1 - sleep) * (airborne ? 0.3 : 0.92) + sleep * 0.45 + Math.sin(t * 0.83) * 0.1 * (1 - moving),
      dt,
    )
    const headPitch = this.headPitch.step(
      sniff * (0.5 + Math.sin(t * 15) * 0.05) +
        play * 0.1 +
        sleep * 0.12 -
        inhale * 0.5 +
        achoo * 0.75 +
        gallop * 0.1 -
        (waiting ? 0.16 : 0) -
        (eyesOnPlayer && !sleep ? 0.12 : 0) -
        pitch * 0.45 +
        sway * 0.02,
      dt,
    )
    set('neck', headPitch * 0.42 + sleep * 0.34 + sniff * 0.25, headYaw * 0.4, 0)
    const tilt = this.glanceTime >= 0 ? bell(this.glanceTime / 1.5) * 0.26 * this.flickSide : 0
    set('head', headPitch * 0.62 - sleep * 0.3, headYaw * 0.6, (tilt + Math.sin(t * 0.61) * 0.05 + sleep * 0.22) * calm)
    const pant = moving * (0.05 + 0.05 * Math.sin(t * 9)) + (leap > 0.2 ? 0.3 : 0)
    const joy = cheer >= 0 ? 0.36 : 0
    const chomp = this.nibbleTime >= 0 ? bell(this.nibbleTime / 0.36) : 0
    set('jaw', Math.max(pant, joy, chomp * 0.32 * (1 - smooth(0.45, 0.6, this.nibbleTime / 0.36)), inhale * 0.42, achoo * 0.6, plunge >= 0 ? 0.4 : 0, sleep * 0.04 * (1 + breath)))

    // --- Face. Lids also carry expression: wide when alert, soft when content.
    const blink = this.blinkTime >= 0 ? bell(this.blinkTime / 0.17) : 0
    const shut = Math.max(sleep, blink, inhale ** 3, achoo, cheer > 0.2 && cheer < 0.85 ? 0.72 : 0)
    const soft = waiting ? 0.2 : sniff * 0.12
    const lid = -1.2 + clamp(shut + soft, 0, 1) * 1.45
    set('lidL', lid)
    set('lidR', lid)
    const gaze = clamp(toYaw - headYaw, -0.5, 0.5)
    const down = sniff * 0.22 + (goal && !eyesOnPlayer ? 0.12 : -0.05)
    set('eyeL', down, gaze * 0.6)
    set('eyeR', down, gaze * 0.6)
    // Eyes widen a little with delight and surprise.
    const wide = 1 + 0.07 * Math.max(cheer >= 0 ? bell(cheer) : 0, chomp, this.glanceTime >= 0 ? bell(this.glanceTime / 1.5) * 0.6 : 0, inhale * 0.5) * calm
    bones.eyeL.scale.setScalar(wide)
    bones.eyeR.scale.setScalar(wide)

    // --- Ears: sprung to the head's motion, perked by interest, flat in a dash.
    const alert =
      (game.mood === 'sniff' || guiding || this.glanceTime >= 0 ? 0.24 : 0) + chomp * 0.3 - sleep * 0.62 - run * 0.3
    const shake = plunge > 0.55 ? Math.sin(t * 46) * 0.35 * (1 - plunge) * 2 * calm : 0
    const earBase = alert - this.rise * 0.05 - achoo * 0.7 + inhale * 0.25 - lift * 0.1
    const twitch = this.flickTime >= 0 ? bell(this.flickTime / 0.34) * 0.5 : 0
    const left = this.earL.step(earBase - this.headYaw.speed * 0.07, dt) + (this.flickSide < 0 ? -twitch : 0)
    const right = this.earR.step(earBase + this.headYaw.speed * 0.07, dt) + (this.flickSide > 0 ? -twitch : 0)
    const back = -0.15 - run * 0.5 - sleep * 0.2
    set('earL', back * 0.5, -back * 0.9, -left - 0.05 + shake)
    set('earR', back * 0.5, back * 0.9, right + 0.05 + shake)
    set('earTipL', back * 0.4, 0, -left * 0.8 - this.earL.speed * 0.02)
    set('earTipR', back * 0.4, 0, right * 0.8 + this.earR.speed * 0.02)

    // --- Wings: folded on the walk, half open for balance, beating in the air.
    const beat = airborne || cheer >= 0
    const open = this.wing.step(
      beat ? 1 : clamp(moving * 0.16 + run * 0.42 + Math.abs(bank) * 0.9 + achoo * 0.6 + play * 0.2, 0, 0.8),
      dt,
    )
    const flap = beat ? Math.sin(t * 19) * 0.62 : Math.sin(t * 2.7) * 0.025 + gallop * 0.12
    for (const [side, s] of [
      ['L', -1],
      ['R', 1],
    ] as const) {
      const fold = 1 - open
      set('wing' + side, 0.1 * fold, s * (0.72 * fold - 0.25 * open), s * (flap - 0.12 * fold + open * 0.22))
      // Outer segments trail the stroke, so the membrane whips instead of moving as one plate.
      const lagMid = beat ? Math.sin(t * 19 - 0.55) * 0.62 : flap
      const lagTip = beat ? Math.sin(t * 19 - 1.1) * 0.62 : flap
      set('wingMid' + side, -0.18 * fold, s * (0.62 * fold - 0.12 * open), s * (lagMid * 0.5 - 0.75 * fold))
      set('wingTip' + side, 0.12 * fold, s * (0.5 * fold), s * (lagTip * 0.38 + 0.55 * fold))
      const span = 0.86 + this.grown * 0.2
      bones['wing' + side].scale.setScalar(span)
    }
    bones.horns.scale.setScalar(0.5 + this.grown * 0.34)

    // --- Tail: every joint chases the one before it.
    const wag = (cheer >= 0 ? 0.5 : play ? 0.42 : waiting ? 0.2 : 0.13 * (1 - sleep) + chomp * 0.2) * calm
    const pace = cheer >= 0 || play ? 11 : 2.6
    for (let i = 0; i < 7; i++) {
      const lead = i ? this.tail[i - 1] : this.facing
      this.tail[i] = turn(this.tail[i], lead, ease(15 - i * 0.9))
      const parent = i ? this.tail[i - 1] : this.facing
      const lag = clamp(Math.atan2(Math.sin(this.tail[i] - parent), Math.cos(this.tail[i] - parent)), -0.6, 0.6)
      this.tailLift[i] += (clamp(-this.rise * 0.06 + lift * 0.1, -0.22, 0.22) - this.tailLift[i]) * ease(10 - i)
      set(
        'tail' + i,
        this.tailLift[i] - 0.03 + (i > 3 ? -0.05 : 0.05) * (1 - sleep) + Math.sin(t * 1.9 - i * 0.6) * 0.03 - gallop * 0.06,
        lag + Math.sin(t * pace - i * 0.62) * wag * (0.45 + i * 0.12) + sleep * 0.42,
      )
    }
    this.root.updateMatrixWorld(true)
    this.walk(dt, ground, airborne, moving, run)
    bones.jaw.getWorldPosition(this.mouth)
    this.toy(game, ground, play)
    this.fresh = false
  }
  private get active() {
    return this.leap >= 0 || this.plunge >= 0 || this.cheerTime >= 0 || this.bellTime >= 0
  }
  private seekPoint(game: Game) {
    let best = game.player as { x: number; z: number },
      near = 5
    if (game.mood === 'sniff') {
      for (const p of game.interests) {
        const far = distance(p, game.dragon)
        if (far < near) {
          near = far
          best = p
        }
      }
    } else if (this.coin.visible) best = this.coin.position
    return best
  }
  /** Its own copper token. It is never part of the count. */
  private toy(game: Game, ground: Ground, play: number) {
    const on = game.mood === 'play'
    this.coin.visible = on
    if (!on) return
    const a = this.facing + Math.sin(this.t * 2.1) * 0.5
    const r = 0.95 + 0.22 * Math.sin(this.t * 3.3) * (1 - play)
    const x = this.root.position.x + Math.sin(a) * r,
      z = this.root.position.z + Math.cos(a) * r
    this.coin.position.set(x, ground(x, z) + 0.2, z)
    this.coin.rotation.set(Math.PI / 2, 0, this.t * 7)
    this.coin.rotation.order = 'YXZ'
    this.coin.rotation.y = a + Math.PI / 2
  }
  private walk(dt: number, ground: Ground, airborne: boolean, moving: number, run: number) {
    const duty = 0.62 - run * 0.2
    const stride = 0.5 + this.speed * 0.2
    this.phase = (this.phase + (dt * this.speed) / stride) % 1
    const sin = Math.sin(this.facing),
      cos = Math.cos(this.facing)
    const size = this.root.scale.x
    for (const leg of this.legs) {
      // Neutral foothold under the hip, in hall space.
      const hx = leg.home.x * size,
        hz = leg.home.z * size
      A.set(this.root.position.x + hx * cos + hz * sin, 0, this.root.position.z - hx * sin + hz * cos)
      const phase = (this.phase + leg.trot * (1 - run) + leg.bound * run) % 1
      if (this.fresh) {
        leg.planted.copy(A)
        leg.now.copy(A).setY(ground(A.x, A.z))
        leg.swing = 1
      }
      if (airborne) {
        // Tucked, trailing a little.
        const tuck = leg.front ? 0.12 : -0.14
        B.set(A.x + sin * tuck, this.root.position.y + 0.14 * size + this.bones.root.position.y * size, A.z + cos * tuck)
        leg.now.lerp(B, 1 - Math.exp(-dt * 22))
        leg.planted.copy(A)
        leg.swing = 1
      } else {
        const drift = Math.hypot(leg.planted.x - A.x, leg.planted.z - A.z)
        const should = moving > 0.1 ? phase > duty : drift > 0.14
        if (leg.swing >= 1 && (should || drift > 0.5)) {
          leg.swing = 0
          leg.from.copy(leg.now)
        }
        if (leg.swing < 1) {
          const time = moving > 0.1 ? ((1 - duty) * stride) / Math.max(0.6, this.speed) : 0.2
          leg.swing = Math.min(1, leg.swing + dt / Math.max(0.07, time))
          const ahead = clamp((this.speed * duty * stride) / Math.max(0.8, this.speed) / 2, 0, 0.34) * moving
          const nx = this.speed ? this.velocity.x / this.speed : 0,
            nz = this.speed ? this.velocity.y / this.speed : 0
          leg.planted.set(A.x + nx * ahead, 0, A.z + nz * ahead)
          const e = smooth(0, 1, leg.swing)
          leg.now.x = leg.from.x + (leg.planted.x - leg.from.x) * e
          leg.now.z = leg.from.z + (leg.planted.z - leg.from.z) * e
          const y = ground(leg.now.x, leg.now.z) + 0.05
          leg.now.y = y + bell(leg.swing) * (0.09 + moving * 0.07 + run * 0.05)
          if (leg.swing >= 1 && moving > 0.2) this.hooks.step(leg.now)
        } else leg.now.y = ground(leg.now.x, leg.now.z) + 0.05
      }
      this.solve(leg, size)
    }
  }
  /** Two-bone IK. Elbows bend back, knees bend forward. */
  private solve(leg: Leg, size: number) {
    const { upper, lower, foot } = leg
    const parent = upper.parent!
    const l1 = leg.restUpper.length(),
      l2 = leg.restLower.length()
    // Ankle target in the parent's space.
    B.copy(leg.now)
    B.y += 0.05 * size
    parent.worldToLocal(B).sub(upper.position)
    const far = clamp(B.length(), 0.07, (l1 + l2) * 0.998)
    B.normalize()
    const bend = Math.acos(clamp((l1 * l1 + far * far - l2 * l2) / (2 * l1 * far), -1, 1))
    C.set(0, 0, leg.front ? -1 : 1)
    // Axis that swings the limb from the target line towards the pole.
    C.crossVectors(B, C).normalize()
    D.copy(B).applyAxisAngle(C, bend)
    A.copy(leg.restUpper).normalize()
    upper.quaternion.setFromUnitVectors(A, D)
    // Direction of the shin, brought into the thigh's frame.
    C.copy(B).multiplyScalar(far).addScaledVector(D, -l1).normalize()
    P.copy(upper.quaternion).invert()
    C.applyQuaternion(P)
    A.copy(leg.restLower).normalize()
    lower.quaternion.setFromUnitVectors(A, C)
    upper.updateMatrixWorld(true)
    // Paws stay level with the floor while planted and trail while swinging.
    lower.getWorldQuaternion(Q).invert()
    P.setFromAxisAngle(UP, this.facing)
    foot.quaternion.copy(Q).multiply(P)
    if (leg.swing < 1) foot.rotateX(bell(leg.swing) * 0.7)
    foot.updateMatrixWorld(true)
  }
}
