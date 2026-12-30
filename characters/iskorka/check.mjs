import assert from 'node:assert/strict'
import { Companion } from './src/companion.ts'
for (const level of [0, 1, 2, 3, 4]) {
  const pet = new Companion()
  pet.level = level
  pet.coins = Array.from({ length: 18 }, () => ({ x: 2, z: 0, value: 2 }))
  let bank = 0
  pet.deposit = (_, value) => (bank += value)
  assert.ok(pet.command({ x: 2, z: 0 }))
  assert.ok(!pet.command())
  for (let i = 0; i < 600; i++) pet.update(1 / 60, false)
  assert.equal(pet.remaining, level ? 1 : 10)
  assert.equal(bank, level ? 34 : 0)
  if (level) assert.equal(pet.mood, 'guide')
}
const pet = new Companion()
pet.coins = [
  { x: 1, z: 1 },
  { x: 1, z: 1 },
]
pet.command({ x: 1, z: 1 })
for (let i = 0; i < 120; i++) pet.update(1 / 60, false)
assert.equal(pet.remaining, 1)
console.log('OK')
