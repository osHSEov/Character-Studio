import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const buffer=readFileSync('assets/model.glb')
assert.equal(buffer.toString('ascii',0,4),'glTF')
assert.equal(buffer.readUInt32LE(4),2)
assert.equal(buffer.length,buffer.readUInt32LE(8))
const data=JSON.parse(buffer.toString('utf8',20,20+buffer.readUInt32LE(12)))
assert.ok(data.meshes.length)
for (const ref of [...(data.images||[]),...(data.buffers||[])])assert.ok(!ref.uri||ref.uri.startsWith('data:'),'Embed all resources in the GLB')
console.log('glTF 2.0', data.meshes.length,'meshes', (data.animations||[]).map(clip=>clip.name))
