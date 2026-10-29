import { test, expect, type Page } from '@playwright/test'
test.use({ serviceWorkers:'block' })
type State={focus:string;flying:boolean;simMs:number;spacecraft:{id:string;ready:boolean;setting:'ground'|'space';destination:string}|null;gpu:{geometries:number;textures:number}}
const state=(p:Page):Promise<State>=>p.evaluate(()=>(window as unknown as{atlas:{state():State}}).atlas.state())
async function start(page:Page){
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'&&/Shader|WebGL|GL_INVALID/.test(m.text()))errors.push(m.text())})
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.route('**/trek.nasa.gov/**',r=>r.abort());await page.route('**/services.swpc.noaa.gov/**',r=>r.abort())
 await page.goto('/#sun');await expect.poll(async()=>(await state(page)).flying).toBe(false)
 await page.evaluate(()=>(window as unknown as{atlas:{pause():void}}).atlas.pause())
 return errors
}
async function ready(page:Page,id:string){await expect.poll(async()=>{const m=(await state(page)).spacecraft;return m?.id===id&&m.ready}).toBe(true)}
async function search(page:Page,term:string,id:string){await page.locator('#search').fill(term);await expect(page.locator(`[data-collection-id="${id}"]`)).toBeVisible();await page.locator(`[data-collection-id="${id}"]`).click();await ready(page,id)}
test('Observatory search distinguishes SPHEREx from SPHERE and preserves the atlas',async({page})=>{
 const errors=await start(page),before=await state(page)
 await search(page,'spherex','spherex')
 expect((await state(page)).spacecraft?.setting).toBe('space')
 await expect(page.locator('#mission-title')).toHaveText('SPHEREx')
 await expect(page.locator('#mission-details')).toContainText('102')
 await page.screenshot({path:'/tmp/antrosphere-observatory-spherex.png'})
 await page.keyboard.press('Escape');await expect(page.locator('#search')).toBeFocused()
 await search(page,'sphere','sphere')
 expect((await state(page)).spacecraft?.setting).toBe('ground')
 await expect(page.locator('#mission-summary')).toContainText('VLT')
 await expect(page.locator('#mission-agency')).toContainText('Paranal')
 await expect(page.locator('#mission-source')).toHaveAttribute('href',/eso\.org/)
 await page.screenshot({path:'/tmp/antrosphere-observatory-sphere.png'})
 await page.locator('#mission-exit').click()
 const after=await state(page);expect(after.focus).toBe(before.focus);expect(after.simMs).toBe(before.simMs)
 expect(after.gpu.geometries).toBeLessThanOrEqual(before.gpu.geometries+2);expect(errors).toEqual([])
})
test('Ground map locations open the matching observatory model',async({page})=>{
 const errors=await start(page)
 await page.locator('#search').fill('Very Large Telescope')
 await page.locator('#results li').filter({has:page.locator('span',{hasText:/^Very Large Telescope$/})}).click()
 await expect.poll(async()=>(await state(page)).focus).toBe('earth')
 await expect.poll(async()=>(await state(page)).flying).toBe(false)
 await page.locator('#info-missions').click();await ready(page,'vlt')
 expect((await state(page)).spacecraft?.setting).toBe('ground')
 await expect(page.locator('#mission-destination')).toHaveValue('ground-observatories')
 await page.screenshot({path:'/tmp/antrosphere-observatory-vlt.png'})
 await page.locator('#mission-exit').click();expect(errors).toEqual([])
})
test('Space and ground observatory filters remain usable on a Lite phone',async({page})=>{
 await page.setViewportSize({width:390,height:844});const errors=await start(page)
 await page.locator('#info-missions').click()
 await page.locator('#mission-destination').selectOption('space-observatories')
 await page.locator('#mission-picker').selectOption('spherex');await ready(page,'spherex')
 await page.locator('#mission-destination').selectOption('ground-observatories')
 await page.locator('#mission-type').selectOption('instrument');await ready(page,'sphere')
 await expect(page.locator('#mission-picker option')).toHaveCount(1)
 for(const[width,height]of[[390,844],[320,600],[667,375]]){
  await page.setViewportSize({width,height})
  for(const id of['mission-picker','mission-type','mission-reset','mission-exit'])await expect(page.locator('#'+id)).toBeInViewport()
  expect(await page.locator('#spacecraft-missions').evaluate(el=>el.scrollWidth<=innerWidth)).toBe(true)
  await page.screenshot({path:`/tmp/antrosphere-observatory-phone-${width}.png`})
 }
 await page.locator('#mission-exit').click();expect(errors).toEqual([])
})
