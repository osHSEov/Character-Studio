import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
mkdirSync('work',{recursive:true})
const browser=await chromium.launch({channel:'chromium'})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1024,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url())) errors.push(r.url())})
 await page.goto(pathToFileURL('Viewer.html').href)
 await page.locator('body[data-ready=true]').waitFor({timeout:12000})
 if(await page.locator('#play').isVisible()) await page.locator('#play').click()
 for(const angle of [0,40,90,180]){
  await page.locator('[data-angle="'+angle+'"]').click()
  await page.waitForTimeout(100)
  await page.screenshot({path:'work/view-'+angle+'.png'})
 }
 await page.locator('#wire').click()
 assert.deepEqual(errors,[])
}finally{await browser.close()}
