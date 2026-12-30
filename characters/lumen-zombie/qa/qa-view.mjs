import {chromium,webkit} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const file=pathToFileURL(resolve(process.argv[2]||'Zombie.html')).href
const target=process.argv[3]||'chromium'
const browser=target==='webkit'? await webkit.launch():await chromium.launch({channel:target})
try{
const p=await browser.newPage({viewport:{width:1180,height:808},offline:true,acceptDownloads:true})
let errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()!=='log')console.log(m.text().slice(0,200))})
p.on('request',req=>{if(!req.url().startsWith('file:')&&!req.url().startsWith('data:'))errors.push(req.url().slice(0,100))})
p.setDefaultTimeout(7500)
await p.goto(file)
await p.locator('#clips button').first().waitFor()
await p.waitForTimeout(300)
await p.screenshot({path:'work/view.png'})
await p.locator('#play').click()
let stamp=await p.locator('#stamp').innerText()
await p.waitForTimeout(350)
assert.equal(await p.locator('#stamp').innerText(),stamp)
for(let i=0;i<6;i++){
 await p.locator('#clips button').nth(i).click()
 await p.waitForTimeout(220)
 console.log(await p.locator('#clips [aria-pressed=true]').innerText(),await p.locator('#stamp').innerText())
}
await p.getByRole('slider').fill('410')
await p.locator('#speed').click()
for(const selector of ['#views','#looks'])for(const button of await p.locator(selector+' button').all())await button.click()
await p.locator('#looks button').first().click()
await p.locator('#views button').nth(1).click()
await p.locator('#spin').click()
await p.mouse.move(580,310);await p.mouse.down();await p.mouse.move(685,321,{steps:5});await p.mouse.up()
assert.equal(await p.locator('#spin').getAttribute('aria-pressed'),'false')
const download=p.waitForEvent('download')
await p.locator('#photo').click()
await (await download).saveAs('work/alpha.png')
await p.locator('#views button').nth(1).click()
await p.setViewportSize({width:390,height:844})
await p.locator('#clips button').nth(0).click()
await p.waitForTimeout(400)
await p.screenshot({path:'work/phone.png'})
assert.deepEqual(errors,[])
console.log(target,browser.version(),'offline OK')
}finally{await browser.close()}
