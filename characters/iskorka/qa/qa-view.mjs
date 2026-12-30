import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { readFileSync } from 'node:fs'

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
await MeshoptDecoder.ready
for (const f of ['drake','drake-meshopt']) {
  const {scene} = await loader.parseAsync(Uint8Array.from(readFileSync('assets/'+f+'.glb')).buffer,'')
  const body = scene.getObjectByProperty('isSkinnedMesh', true)
  assert.equal(body.skeleton.bones.length,40)
  assert.equal(body.geometry.index.count/3,17194)
  assert.ok(body.geometry.getAttribute('color'))
}
mkdirSync('work',{recursive:true})
const browser=await chromium.launch({channel:'chromium'})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1180,height:808}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await page.goto(pathToFileURL('Iskorka.html').href)
 await page.waitForFunction(()=>document.querySelector('#state').textContent==='')
 await page.waitForTimeout(380)
 await page.screenshot({path:'work/view.png'})
 for(const name of ['Бег','Прыжок','Радость','Чих','Сон','Сумки','За монетами']){
   await page.getByRole('button',{name,exact:true}).click()
   await page.waitForTimeout(400)
 }
 await page.waitForFunction(()=>document.querySelector('#state').textContent.includes('Сдано 17'))
 await page.screenshot({path:'work/collection.png'})
 assert.deepEqual(errors,[])
 console.log('Искорка, 40 костей, 17194 треугольника, обе версии GLB, Chromium',browser.version(),await page.locator('#state').textContent())
} finally {await browser.close()}
