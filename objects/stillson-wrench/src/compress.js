// Each view in this Blender export contains one tightly packed accessor.
// Encode without pre-quantization so small chamfers survive the round trip.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {MeshoptEncoder} from 'meshoptimizer/encoder'
await MeshoptEncoder.ready
const path=process.argv[2]||'assets'
const original=readFileSync(path+'/model.glb')
const n=original.readUInt32LE(12)
const g=JSON.parse(original.toString('utf8',20,20+n))
const bin=original.subarray(28+n)
const ext='EXT_meshopt_compression'
const parts=[]
let offset=0
for(const [i,view] of g.bufferViews.entries()){
 const matches=g.accessors.filter(a=>a.bufferView===i)
 assert.equal(matches.length,1)
 const [a]=matches
 const mode=view.target===34963?'TRIANGLES':'ATTRIBUTES'
 const stride=view.byteLength/a.count
 assert.ok(Number.isInteger(stride)&&!a.byteOffset)
 const begin=view.byteOffset||0
 const src=bin.subarray(begin,begin+view.byteLength)
 const encoded=MeshoptEncoder.encodeGltfBuffer(src,a.count,stride,mode,0)
 const pad=(-encoded.length)&3
 parts.push(encoded,Buffer.alloc(pad))
 view.buffer=1
 view.extensions={[ext]:{buffer:0,byteOffset:offset,byteLength:encoded.length,byteStride:stride,count:a.count,mode}}
 offset+=encoded.length+pad
}
g.buffers=[{byteLength:offset},{byteLength:bin.length,extensions:{[ext]:{fallback:true}}}]
for(const key of ['extensionsUsed','extensionsRequired'])g[key]=[...new Set([...(g[key]||[]),ext])]
const json=Buffer.from(JSON.stringify(g))
const header=Buffer.alloc(20)
const bytes=Buffer.alloc(8)
const length=json.length+((-json.length)&3)
header.write('glTF')
header.writeUInt32LE(2,4)
header.writeUInt32LE(28+length+offset,8)
header.writeUInt32LE(length,12)
header.write('JSON',16)
bytes.writeUInt32LE(offset)
bytes.write('BIN\0',4)
writeFileSync(path+'/model-meshopt.glb',Buffer.concat([header,json,Buffer.alloc(length-json.length,32),bytes,...parts]))
