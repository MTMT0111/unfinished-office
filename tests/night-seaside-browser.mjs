import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({channel:'msedge'});
const saveKey='unfinished-night-world-v1';

try {
  const page=await browser.newPage({viewport:{width:1280,height:760},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.clock.install();
  // This is a pre-expansion save at the new eastern exit. The trip itself uses the normal UI.
  await page.addInitScript(key=>{
    if(localStorage.getItem(key))return;
    localStorage.setItem(key,JSON.stringify({
      district:5,player:{x:8,y:3},ghost:{x:7,y:3},facing:'right',bridge:'south',
      dockLamps:[],kept:false,finished:false,tools:[],visited:[0,5],cleared:[],collected:[],
    }));
  },saveKey);
  await page.goto(process.env.NIGHT_BLOCK_URL || new URL('../public/night-block/index.html',import.meta.url).href);
  const street=page.locator('#street');
  async function checkPosition(id,x,y) {
    assert.equal(await street.getAttribute('data-district'),String(id));
    assert.equal(await street.getAttribute('data-player-x'),String(x));
    assert.equal(await street.getAttribute('data-player-y'),String(y));
  }
  async function clickCell(x,y) {
    const target=await street.evaluate((canvas,[x,y])=>{
      const d=window.NightWorld.districts[Number(canvas.dataset.district)];
      const [sx,sy]=window.NightArt.project(d,x,y);
      const box=canvas.getBoundingClientRect();
      return [box.x+sx*box.width/canvas.width,box.y+sy*box.height/canvas.height];
    },[x,y]);
    await page.mouse.click(...target);
    await page.clock.runFor(11000);
  }
  async function pin(id) {
    await page.locator('#open-atlas').click();
    await page.locator('.sector[data-district="'+id+'"]').click();
    assert(await page.locator('#open-atlas').evaluate(el=>el.classList.contains('navigating')));
  }
  await checkPosition(5,8,3);
  await pin(20);
  await clickCell(8,3);
  await checkPosition(20,0,3);
  assert(!await page.locator('#open-atlas').evaluate(el=>el.classList.contains('navigating')));
  await clickCell(0,3);await checkPosition(5,8,3);
  await clickCell(8,3);await checkPosition(20,0,3);

  await pin(29);
  for(const next of [21,22,23,29]){
    await clickCell(2,8);await checkPosition(next,2,0);
  }
  assert(!await page.locator('#open-atlas').evaluate(el=>el.classList.contains('navigating')));
  await pin(24);
  for(const next of [28,27,26,25,24]){
    await clickCell(0,3);await checkPosition(next,12,3);
  }
  await clickCell(12,2);await checkPosition(24,12,2);
  const beforeReload=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
  assert(beforeReload.collected.includes('24:12,2'));
  await page.reload();await checkPosition(24,12,2);
  assert.equal(await page.locator('#satchel .owned[aria-label^=纪念物]').count(),1);
  await page.locator('#open-atlas').click();
  for(let id=20;id<=29;id++)assert(await page.locator('.sector.visited[data-district="'+id+'"]').count());
  assert.deepEqual(errors,[]);
  console.log('Legacy save crossed the 5/20 boundary in both directions, walked all ten new districts by click, and retained the far-edge relic on reload.');
} finally {
  await browser.close();
}
