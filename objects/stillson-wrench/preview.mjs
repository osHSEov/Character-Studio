import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {writeFileSync,mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const browser=await chromium.launch({channel:'chromium'})
const time=2*Math.acos(1/3)/Math.PI
const save=(path,url)=>writeFileSync(path,Buffer.from(url.split(',')[1],'base64'))
mkdirSync('work/movie',{recursive:true})
mkdirSync('preview',{recursive:true})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:960}})
 page.on('pageerror',console.error)
 await page.goto(pathToFileURL('Viewer.html').href)
 await page.waitForSelector('body[data-ready=true]')
 const capture=(...args)=>page.evaluate(args=>window.capture(...args),args)
 if(!process.argv.includes('--video-only')){
   save('preview/Stillson.png',await capture(40,3200,2100,time))
   save('preview/Detail.png',await capture(90,2200,1350,time,0,true))
   const shots=[]
   for(const a of [40,0,180,90])shots.push(await capture(a,...(a===40?[1620,1090]:a===90?[1550,490]:[480,1560]),time))
   const sheet=await page.evaluate(async shots=>{
     const c=document.createElement('canvas')
     c.width=2880;c.height=1920
     const g=c.getContext('2d')
     g.fillStyle='#f7f6f3';g.fillRect(0,0,c.width,c.height)
     const label=(v,x,y,size,color='#272529',font='Arial')=>{
       g.fillStyle=color;g.font='bold '+size+'px '+font;g.fillText(v,x,y)
     }
     label('Stillson',90,136,92)
     label('ТРУБНЫЙ КЛЮЧ     /     450 ММ',2090,126,38,'#bf241e')
     g.fillStyle='#c9c6c0';g.fillRect(94,187,2688,2)
     const cells=[[48,190,660,1255,'01    ТРИ ЧЕТВЕРТИ'],[1690,204,1812,1810,'02    СПЕРЕДИ'],[2260,204,2415,1810,'03    СЗАДИ'],[74,1320,758,1810,'04    СБОКУ']]
     for(const [i,src] of shots.entries()){
       const img=new Image();img.src=src;await img.decode()
       const [x,y,l,b,text]=cells[i]
       g.save();g.shadowColor='#25120b44';g.shadowBlur=23;g.shadowOffsetY=20
       g.drawImage(img,x,y);g.restore()
       label(text,l,b,31,'#544e4b','monospace')
     }
     return c.toDataURL()
   },shots)
   save('preview/Turnaround.png',sheet)
 }
 if(!process.argv.includes('--still-only')){
   for(let i=0;i<240;i++){
    const frame=await page.evaluate(async ([i,t])=>{
      const img=new Image()
      img.src=window.capture(40,1620,1080,(t+i/30)%4,i*Math.PI/120)
      await img.decode()
      const c=document.createElement('canvas')
      c.width=1920;c.height=1080
      const g=c.getContext('2d')
      const grad=g.createRadialGradient(920,520,80,930,550,1180)
      grad.addColorStop(0,'#ffffff');grad.addColorStop(1,'#e8e6e1')
      g.fillStyle=grad;g.fillRect(0,0,1920,1080)
      g.save();g.shadowColor='#27181043';g.shadowBlur=28;g.shadowOffsetY=20;g.drawImage(img,150,0);g.restore()
      g.fillStyle='#232327';g.font='bold 58px Arial';g.fillText('Stillson',72,111)
      g.fillStyle='#bf201d';g.font='bold 23px monospace';g.fillText('PIPE WRENCH   /   450 MM',1510,1010)
      return c.toDataURL()
    },[i,time])
    save('work/movie/'+String(i).padStart(3,'0')+'.png',frame)
   }
   const res=spawnSync('ffmpeg',['-y','-loglevel','error','-framerate','30','-i','work/movie/%03d.png','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','preview/Turntable.mp4'],{stdio:'inherit'})
   if(res.status)throw Error('ffmpeg failed')
 }
}finally{await browser.close()}
