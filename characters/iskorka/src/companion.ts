export type Position = { x: number; z: number }
export type Coin = Position & { taken?: boolean; value?: number }
export type Mood = 'follow' | 'hunt' | 'guide' | 'play' | 'sniff' | 'nap' | 'haul'
export type Action = 'chirp' | 'send' | 'dive' | 'sold' | 'miss' | 'nibble'
export const distance = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.z - b.z)
const STEP = 1 / 60,
  DASH = 7
export class Companion {
  dragon = { x: 0, z: 0 }
  player = { x: 2, z: 3 }
  yaw = 0
  started = true
  combo = 0
  mood: Mood = 'follow'
  target = -1
  coins: Coin[] = []
  interests: Position[] = []
  drops: Position[] = [{ x: 0, z: 0 }]
  level: 0 | 1 | 2 | 3 | 4 = 0
  playerSpeed = 3.6
  space = Infinity
  drakeLoad = { count: 0, value: 0 }
  cooldown = 0
  private order: Position | null = null
  private active = 0
  private gathering = 0
  private time = 0
  private idle = 0
  private pathTime = 0
  private playUntil = 0
  private seek: Position = { x: 0, z: 0 }
  private accumulator = 0
  event: (action: Action) => void = () => {}
  pickup: (id: number, actor: 'keeper' | 'drake') => void = () => {}
  deposit: (count: number, value: number, at: Position) => void = () => {}
  walkable: (point: Position, radius: number) => boolean = () => true
  walk = (p: Position, aim: Position, step: number, stop: number) => {
    const length = distance(p, aim)
    if (length <= stop) return length
    const k = Math.min(step, length - stop) / length
    p.x += (aim.x - p.x) * k
    p.z += (aim.z - p.z) * k
    return distance(p, aim)
  }
  get stage() {
    return [0, 1, 1, 2, 2][this.level]
  }
  get capacity() {
    return [0, 25, 80, 240, 650][this.level]
  }
  get remaining() {
    return this.coins.reduce((n, c) => n + Number(!c.taken), 0)
  }
  get detecting() {
    return this.remaining > 0 && this.remaining <= Math.max(60, this.coins.length * 0.012)
  }
  coin(id: number) {
    return this.coins[id]
  }
  private has(id: number) {
    return !this.coins[id] || this.coins[id].taken
  }
  private within(p: Position, r: number) {
    return this.coins
      .map((c, id) => ({ id, d: distance(c, p) }))
      .filter((c) => !this.has(c.id) && c.d <= r)
      .sort((a, b) => a.d - b.d)
  }
  private nearest(p: Position, r = Infinity) {
    return this.within(p, r)[0]?.id ?? -1
  }
  private claim(id: number, actor: 'drake' | 'keeper') {
    if (this.has(id) || this.remaining <= 1) return false
    if (actor === 'drake') {
      this.drakeLoad.count++
      this.drakeLoad.value += this.coin(id).value ?? 1
    } else this.space--
    this.coin(id).taken = true
    if (actor === 'drake') this.event('nibble')
    this.pickup(id, actor)
    return true
  }
  private closestDrop(p: Position) {
    return this.drops.reduce((a, b) => (distance(a, p) < distance(b, p) ? a : b))
  }
  private curiosity() {
    return this.interests
      .filter((p) => distance(p, this.player) > 0.8 && distance(p, this.player) < 8)
      .sort((a, b) => distance(a, this.player) - distance(b, this.player))[0]
  }
  update(dt: number, idle: boolean) {
    this.accumulator += Math.max(0, Math.min(0.1, dt))
    while (this.accumulator >= STEP) {
      this.accumulator -= STEP
      this.time += STEP
      this.idle = idle ? this.idle + STEP : 0
      this.active = Math.max(0, this.active - STEP)
      this.cooldown = Math.max(0, this.cooldown - STEP)
      if (this.has(this.target)) this.target = -1
      this.companion()
    }
  }
  command(aim?: Position | null) {
    if (this.remaining <= 1 || this.cooldown > 0) return false
    const from = aim ?? { x: this.player.x - Math.sin(this.yaw) * 4, z: this.player.z - Math.cos(this.yaw) * 4 }
    const id = this.nearest(from, 4)
    if (id < 0) {
      this.event('miss')
      return false
    }
    this.started = true
    this.order = this.coin(id)
    this.target = id
    this.active = 5
    this.cooldown = DASH
    this.event('send')
    return true
  }
  private companion() {
    const d = this.dragon
    const load = this.drakeLoad
    const room = this.capacity
    const last = this.remaining === 1
    if (this.order) {
      this.mood = 'hunt'
      const left = this.walk(d, this.order, 9.5 * STEP, 0.3)
      if (left > 0.7 && this.active > 0) return
      const spot = this.order
      this.order = null
      this.active = 0
      // The leap ends in the pile. Without a harness she brings a mouthful straight to the bag.
      const found = this.within(spot, 3)
      const n = Math.min(
        found.length,
        room ? room - load.count : Math.min(8, this.space),
        room ? Math.ceil(room * 0.5) : 8,
      )
      for (let i = 0; i < n; i++) this.claim(found[i].id, room ? 'drake' : 'keeper')
      this.event('dive')
      return
    }
    if ((last && !load.count) || (!room && this.detecting)) {
      this.mood = 'guide'
      if (this.target < 0 || this.has(this.target)) this.target = this.nearest(this.player)
      const coin = this.coin(this.target)
      const away = distance(coin, this.player)
      // Behind the coin, so she neither hides it nor blocks the way.
      const behind = {
        x: coin.x + ((coin.x - this.player.x) / away) * 1.1,
        z: coin.z + ((coin.z - this.player.z) / away) * 1.1,
      }
      const near = away < 6 && away > 0.9 && this.walkable(behind, 0.35)
      if (near) this.walk(d, behind, 4 * STEP, 0.25)
      else if (away > 0.9) this.walk(d, coin, 6 * STEP, 0.9)
      return
    }
    const full = load.count >= room || (load.count > 0 && this.remaining <= 1)
    if (room && (full || this.mood === 'haul')) {
      this.mood = 'haul'
      const drop = this.closestDrop(d)
      if (this.walk(d, drop, (5 + this.level * 0.8) * STEP, 1.5) <= 1.7) {
        if (load.count) {
          this.deposit(load.count, load.value, drop)
          load.count = load.value = 0
          this.event('sold')
        }
        this.mood = 'follow'
      }
      return
    }
    if (room && this.remaining > 1) {
      this.mood = 'hunt'
      if (this.target < 0 || this.has(this.target)) this.target = this.nearest(d)
      const left = this.target < 0 ? 9 : this.walk(d, this.coin(this.target), (4.4 + this.level * 0.5) * STEP, 0.4)
      if (left > 1) return
      this.gathering = Math.min(room, this.gathering + (room / 5) * STEP)
      while (this.gathering >= 1 && load.count < room) {
        this.gathering -= 1
        const id = this.nearest(d, 1.5)
        if (id < 0 || !this.claim(id, 'drake')) break
      }
      return
    }
    this.target = -1
    // Walk ahead on the side, where the keeper can see her.
    const side =
      -Math.sin(this.yaw) * (d.z - this.player.z) + Math.cos(this.yaw) * (d.x - this.player.x) >= 0 ? 1 : -1
    const follow = {
      x: this.player.x - Math.sin(this.yaw) * 2.7 + Math.cos(this.yaw) * side * 1.9,
      z: this.player.z - Math.cos(this.yaw) * 2.7 - Math.sin(this.yaw) * side * 1.9,
    }
    if (this.time >= this.pathTime) {
      const restless = this.idle > 1.8 && this.idle < 9
      const find = this.curiosity()
      if (find && (restless || this.idle === 0)) {
        this.seek = find
        this.mood = 'sniff'
        this.playUntil = this.time + 3
        this.event('chirp')
      } else if (restless) {
        this.seek = { x: d.x + Math.sin(this.time * 2.4), z: d.z + Math.cos(this.time * 2.4) }
        this.mood = 'play'
        this.playUntil = this.time + 1.9
        this.event('chirp')
      }
      this.pathTime = this.time + (this.idle ? 4.2 : 12)
    }
    const exploring = this.time < this.playUntil
    if (!exploring) this.mood = this.idle > 12 ? 'nap' : 'follow'
    const aim = exploring ? this.seek : follow
    const far = distance(aim, d)
    // Hysteresis: small turns of the head do not send her running around.
    if (exploring || far > 1.6 || distance(d, this.player) < 1.2)
      this.walk(d, aim, Math.min(this.playerSpeed + 3, Math.max(1.4, far * 2.6)) * STEP, exploring ? 0.62 : 0.2)
  }
}
