import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export async function loadZombie(url: string) {
  const { scene, animations } = await new GLTFLoader().loadAsync(url)
  const mixer = new T.AnimationMixer(scene)
  const clips = new Map(animations.map((clip) => [clip.name, mixer.clipAction(clip)]))
  let active: T.AnimationAction | undefined
  function play(name: string, fade = 0.16, repeat = true) {
    const next = clips.get(name)
    if (!next) throw new Error('Clip missing: ' + name)
    if (active && active !== next) active.fadeOut(fade)
    next.reset().setLoop(repeat ? T.LoopRepeat : T.LoopOnce, repeat ? Infinity : 1)
    next.clampWhenFinished = !repeat
    if (active && active !== next) next.fadeIn(fade)
    next.play()
    active = next
    return next
  }
  return { scene, animations, mixer, play, update: (dt: number) => mixer.update(dt) }
}
