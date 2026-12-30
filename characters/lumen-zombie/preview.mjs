import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
mkdirSync('preview', { recursive: true })
const browser = await chromium.launch({ channel: 'chromium' })
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1600, height: 2000 } })
  page.on('pageerror', (err) => console.error(err.message))
  await page.goto(pathToFileURL(resolve('Zombie.html')).href + '#studio')
  await page.waitForFunction(() => window.studio != null, null, { timeout: 10000 })
  const bytes = (url) => Buffer.from(url.split(',')[1], 'base64')
  const cover = await page.evaluate(() => {
    window.studio('Idle', 0.38, 0.47, 0.036, 0.98, true)
    return document.querySelector('canvas').toDataURL()
  })
  writeFileSync('preview/Lumen.png', bytes(cover))
  async function size(width,height){
    await page.setViewportSize({width,height})
    await page.waitForFunction(([w,h])=>{
      const c=document.querySelector('canvas')
      return c.width===w && c.height===h
    },[width,height])
  }
  await size(980,1520)
  const sheet = await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const sheet = document.createElement('canvas')
    sheet.width = 2944
    sheet.height = 1520
    const ctx = sheet.getContext('2d')
    const bg = ctx.createLinearGradient(0, 0, 0, 1520)
    bg.addColorStop(0, '#fffcf4')
    bg.addColorStop(1, '#eee8ef')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 2944, 1520)
    ctx.fillStyle = '#271f2d'
    ctx.font = '900 94px Arial, sans-serif'
    ctx.fillText('LUMEN', 84, 121)
    ctx.font = 'bold 30px monospace'
    ctx.textAlign = 'right'
    ctx.fillText('Z—01    /    CHARACTER TURNAROUND', 2850, 108)
    ctx.fillRect(88, 168, 2768, 3)
    const views = [
      ['Idle', 0.38, 0.52, '3/4 VIEW'],
      ['', 0, 0, 'FRONT'],
      ['', 0, Math.PI / 2, 'SIDE'],
      ['', 0, Math.PI, 'BACK'],
    ]
    for (const [i, [name, t, yaw, label]] of views.entries()) {
      const x = 402 + i * 712
      window.studio(name, t, yaw, 0, 1, true)
      ctx.save()
      ctx.translate(x, 1318)
      ctx.scale(1, 0.125)
      const shadow = ctx.createRadialGradient(0, 0, 12, 0, 0, 320)
      shadow.addColorStop(0, '#30203257')
      shadow.addColorStop(1, '#43314700')
      ctx.fillStyle = shadow
      ctx.fillRect(-320, -320, 640, 640)
      ctx.restore()
      ctx.drawImage(canvas, x - 402, 152, 804, 1247)
      ctx.fillStyle = '#271f2d'
      ctx.beginPath()
      ctx.roundRect(x - 150, 1386, 300, 75, 18)
      ctx.fill()
      ctx.fillStyle = i === 0 ? '#d7ec75' : '#fffdf4'
      ctx.textAlign = 'center'
      ctx.font = 'bold 35px monospace'
      ctx.fillText(label, x, 1435)
    }
    return sheet.toDataURL()
  })
  writeFileSync('preview/Turnaround.png', bytes(sheet))
  if (!process.argv.includes('--stills')) {
    await size(1280,1280)
    const ff = spawn(
      'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '30',
        '-vcodec',
        'mjpeg',
        '-i',
        'pipe:0',
        '-an',
        '-vf',
        'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '16',
        '-movflags',
        '+faststart',
        'preview/Lumen.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
    const done = once(ff, 'close')
    try {
      for (let f = 0; f < 450; f++) {
        const frame = await page.evaluate((i) => {
          window.reel(i)
          return document.querySelector('canvas').toDataURL('image/jpeg', 0.97)
        }, f)
        if (!ff.stdin.write(bytes(frame))) await once(ff.stdin, 'drain')
      }
    } finally {
      ff.stdin.end()
    }
    assert.equal((await done)[0], 0)
    const result=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json','preview/Lumen.mp4']))
    const stream=result.streams[0]
    assert.deepEqual([stream.width,stream.height,stream.nb_frames],[1280,1280,'450'])
  }
} finally {
  await browser.close()
}
