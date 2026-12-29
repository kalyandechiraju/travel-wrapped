import { chromium } from 'playwright-core'
import { resolve } from 'node:path'

const [file='output/sample.mp4',trips] = process.argv.slice(2)
const browser = await chromium.launch({ channel:'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-networking','--disable-dev-shm-usage',
  '--renderer-process-limit=1','--num-raster-threads=2'
]})
try {
  const page=await browser.newPage({viewport:{width:1400,height:940}})
  page.on('console',m=>console.log(m.text()))
  page.on('pageerror',e=>console.error(e))
  page.on('request',r=>{ if(!r.url().startsWith('http://127.0.0.1')&&!r.url().startsWith('blob:')) throw Error('Unexpected request '+r.url()) })
  await page.goto('http://127.0.0.1:'+(process.env.PORT||4173))
  await page.waitForSelector('button:enabled')
  if(trips) await page.locator('#trip').fill(trips)
  const download=page.waitForEvent('download',{timeout:1800000})
  await page.getByText('Export MP4').click()
  await (await download).saveAs(resolve(file))
  console.log('Saved',file)
} finally {
  await browser.close()
}
