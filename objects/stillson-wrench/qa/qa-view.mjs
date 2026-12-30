import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
mkdirSync('work',{recursive:true})
const browser=await chromium.launch({channel:'chromium'})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1024,height:900}})
 const errors=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await page.goto(pathToFileURL('Viewer.html').href)
 await page.waitForSelector('body[data-ready=true]')
 console.log(browser.version(),await page.evaluate(()=>{
  const gl=document.querySelector('canvas').getContext('webgl2')
  return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER)
 }))
 const shot=async name=>{
   await page.waitForTimeout(120)
   await page.screenshot({path:'work/'+name+'.png'})
 }
 for(const angle of [0,180,270,90,40]){
   await page.click('[data-angle="'+angle+'"]')
   await shot('view-'+angle)
 }
 await page.click('#wire')
 await shot('wire')
 await page.click('#material')
 const states=[]
 for(const u of [0,500,1000]){
   await page.locator('input').fill(String(u))
   await shot('jaw-'+u)
   const m=await page.evaluate(()=>window.mechanism())
   assert.ok(Math.abs(m[2][0]-(-379-48*u/1000)*.45/637)<.00005)
   assert.ok(Math.abs(m[3][0]+266.5*.45/637)<.00005)
   states.push(m)
 }
 assert.ok(Math.abs(states[0][3][3]-states[1][3][3])>.1)
 await page.selectOption('#speed','1.5')
 for(const [name,end] of [['Close',0],['Open',1000]]){
   await page.selectOption('#clip',name)
   await page.waitForSelector('#play[aria-pressed=false]',{timeout:12000})
   assert.equal(await page.locator('input').inputValue(),String(end))
 }
 await page.selectOption('#clip','AdjustmentLoop')
 await page.waitForTimeout(420)
 await page.click('#play')
 assert.equal(await page.getAttribute('#play','aria-pressed'),'false')
 const before=await page.locator('canvas').screenshot()
 await page.click('#rotate')
 await page.waitForTimeout(350)
 await page.click('#rotate')
 assert.notDeepEqual(await page.locator('canvas').screenshot(),before)
 await page.mouse.move(480,400)
 await page.mouse.down()
 await page.mouse.move(580,445,{steps:5})
 await page.mouse.up()
 await page.mouse.wheel(0,-120)
 await page.mouse.down({button:'right'})
 await page.mouse.move(530,420,{steps:5})
 await page.mouse.up({button:'right'})
 const downloaded=page.waitForEvent('download')
 await page.click('#photo')
 await (await downloaded).saveAs('work/snap.png')
 await page.setViewportSize({width:390,height:844})
 await page.click('[data-angle="40"]')
 await shot('mobile')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
