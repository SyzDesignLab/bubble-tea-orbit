// Executable independent BT-001.1 viewport regression. Local only; no deployment.
// npm ci; node scripts/bt0011-viewport.mjs
// Optional env: BT0011_PROJECT, BT0011_URL, BT0011_ARTIFACTS, CHROMIUM_EXECUTABLE,
// CHROMIUM_ARGS, BT0011_BUNDLED_CHROMIUM (absolute package directory), BT0011_CASE.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const project = path.resolve(process.env.BT0011_PROJECT ?? fileURLToPath(new URL('..',import.meta.url)));
const require = createRequire(path.join(project,'package.json'));
const {chromium} = require('playwright-core');
const out = path.resolve(process.env.BT0011_ARTIFACTS ?? path.join(project,'artifacts','bt0011'));
await mkdir(out,{recursive:true});
const cases = [
 [320,568,true], [360,640,true], [390,844,true], [430,932,true],
 [844,390,true], [768,1024,true], [1280,720,false], [1920,1080,false],
].filter(([w,h])=>!process.env.BT0011_CASE||process.env.BT0011_CASE===w+'x'+h);
assert(cases.length > 0,'BT0011_CASE selected no test');
const baseUrl=process.env.BT0011_URL ?? 'http://127.0.0.1:5186';
let vite;
let viteOutput='';
if(!process.env.BT0011_URL){
  vite=spawn(process.execPath,[path.join(path.dirname(require.resolve('vite/package.json')),'bin','vite.js'),'--host','127.0.0.1','--port','5186','--strictPort'],{cwd:project,stdio:['ignore','pipe','pipe']});
  vite.stdout.on('data',x=>viteOutput+=String(x));
  vite.stderr.on('data',x=>viteOutput+=String(x));
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let bundled;
if(process.env.BT0011_BUNDLED_CHROMIUM){
  const requireBundle=createRequire(path.join(path.resolve(process.env.BT0011_BUNDLED_CHROMIUM),'package.json'));
  bundled=requireBundle('@sparticuz/chromium');
  bundled=bundled.default ?? bundled;
}
const executablePath=process.env.CHROMIUM_EXECUTABLE ?? (bundled?await bundled.executablePath():undefined);
const args=process.env.CHROMIUM_ARGS?JSON.parse(process.env.CHROMIUM_ARGS):bundled?.args??[];
const results=[];
const reference={};
let failed=0;
const near=(a,b,t=0.8)=>Math.abs(a-b)<=t;
const contains=(outer,inner,t=0.8)=>inner.left>=outer.left-t&&inner.top>=outer.top-t&&inner.right<=outer.right+t&&inner.bottom<=outer.bottom+t;
const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
const selectorsGame=['.top-area','.board-area','.action-area','.brand','.top-stats','.order-section','[data-testid="ring-board"]','.board-caption','.rotate-controls','.refill-panel','.port-controls','[data-testid="make"]','[data-testid="notice"]','.freshness-legend','[data-testid="rotate-ccw"]','[data-testid="rotate-cw"]','[data-testid="select-tea"]','[data-testid="select-flavor"]','[data-testid="select-topping"]','[data-testid="refill"]','[data-testid="port-0"]','[data-testid="port-2"]','[data-testid="port-4"]'];
const selectorsSettlement=['.settlement-heading','.settlement-total','.settlement-metrics','[data-testid="restart"]'];
function geometry(page,phase){
  return page.evaluate(({phase,selectors})=>{
    const r=e=>{const {left,top,right,bottom,width,height}=e.getBoundingClientRect(); return {left,top,right,bottom,width,height};};
    const stage=document.querySelector('[data-testid="fixed-stage"]');
    const scene=document.querySelector('[data-testid="'+phase+'"]');
    if(!stage||!scene) throw Error('fixed stage or scene missing');
    const scrollBefore=[scrollX,scrollY];
    window.scrollTo(2000,2000);
    const scrollAfter=[scrollX,scrollY];
    window.scrollTo(0,0);
    const found=Object.fromEntries(selectors.map(key=>{
      const e=scene.querySelector(key);
      if(!e) throw Error('mandatory geometry element missing: '+key);
      return [key,r(e)];
    }));
    const buttons=[...scene.querySelectorAll('button')].map(e=>{
      const b=r(e);const hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
      return {id:e.dataset.testid||e.textContent,box:b,hit:e===hit||e.contains(hit),visible:getComputedStyle(e).visibility==='visible'&&getComputedStyle(e).display!=='none',textOverflow:e.scrollWidth-e.clientWidth};
    });
    const doc=document.documentElement;
    return {stage:r(stage),scene:r(scene),logical:[stage.offsetWidth,stage.offsetHeight],viewport:[innerWidth,innerHeight],scrollBefore,scrollAfter,scrollExtent:[doc.scrollWidth,doc.scrollHeight,document.body.scrollWidth,document.body.scrollHeight],found,buttons,stageClient:[stage.clientWidth,stage.clientHeight],stageScroll:[stage.scrollWidth,stage.scrollHeight],sceneClient:[scene.clientWidth,scene.clientHeight],sceneScroll:[scene.scrollWidth,scene.scrollHeight]};
  },{phase,selectors:phase==='game'?selectorsGame:selectorsSettlement});
}
function validate(g,w,h,phase,compare=true){
  assert.deepEqual(g.logical,[360,640],phase+' logical stage');
  assert.deepEqual(g.viewport,[w,h],phase+' actual viewport');
  const scale=Math.min(w/360,h/640);
  assert(near(g.stage.width,360*scale)&&near(g.stage.height,640*scale),JSON.stringify({phase,stage:g.stage,scale}));
  assert(near(g.stage.left,(w-g.stage.width)/2)&&near(g.stage.top,(h-g.stage.height)/2),phase+' stage center');
  assert(contains({left:0,top:0,right:w,bottom:h},g.stage),phase+' stage inside viewport');
  assert(contains(g.stage,g.scene),phase+' scene inside stage');
  assert.deepEqual(g.scrollBefore,[0,0],phase+' initial scroll');
  assert.deepEqual(g.scrollAfter,[0,0],phase+' attempted scroll');
  assert(g.scrollExtent[0]<=w+1&&g.scrollExtent[1]<=h+1&&g.scrollExtent[2]<=w+1&&g.scrollExtent[3]<=h+1,JSON.stringify({phase,pageOverflow:g.scrollExtent,viewport:g.viewport}));
  assert(g.stageScroll[0]<=g.stageClient[0]+1&&g.stageScroll[1]<=g.stageClient[1]+1&&g.sceneScroll[0]<=g.sceneClient[0]+1&&g.sceneScroll[1]<=g.sceneClient[1]+1,JSON.stringify({phase,stageClient:g.stageClient,stageScroll:g.stageScroll,sceneClient:g.sceneClient,sceneScroll:g.sceneScroll}));
  for(const [id,b] of Object.entries(g.found)){
    assert(b.width>0&&b.height>0&&contains(g.stage,b),JSON.stringify({phase,id,box:b,stage:g.stage}));
  }
  for(const b of g.buttons){
    assert(b.visible&&b.box.width>0&&b.box.height>0&&contains(g.stage,b.box)&&b.hit,JSON.stringify({phase,button:b,stage:g.stage}));
    assert(b.textOverflow<=1,phase+' button horizontally overflows content '+b.id);
  }
  // Independent regions and actionable buttons must not occupy one another's hit area.
  const regions=(phase==='game'?['.top-area','.board-area','.action-area']:selectorsSettlement).map(id=>({id,box:g.found[id]}));
  for(let i=0;i<regions.length;++i)for(let j=i+1;j<regions.length;++j) assert(overlap(regions[i].box,regions[j].box)<=1,JSON.stringify({phase,overlap:[regions[i].id,regions[j].id]}));
  for(let i=0;i<g.buttons.length;++i)for(let j=i+1;j<g.buttons.length;++j)assert(overlap(g.buttons[i].box,g.buttons[j].box)<=1,JSON.stringify({phase,overlap:[g.buttons[i].id,g.buttons[j].id]}));
  if(compare){
    const normalized=Object.fromEntries(Object.entries(g.found).map(([k,b])=>[k,[(b.left-g.stage.left)/scale,(b.top-g.stage.top)/scale,b.width/scale,b.height/scale]]));
    if(!reference[phase]) reference[phase]=normalized;
    else for(const [k,v] of Object.entries(normalized)) assert(v.every((n,i)=>near(n,reference[phase][k][i],1.5)),JSON.stringify({phase,control:k,expected:reference[phase][k],got:v}));
  }
  return {width:g.stage.width,height:g.stage.height,x:g.stage.left,y:g.stage.top,scale,logical:g.logical,controlCount:g.buttons.length,overflow:g.scrollExtent,relativeGeometry:compare};
}
async function runCase([width,height,touch]){
  const name=width+'x'+height;
  const browser=await chromium.launch({executablePath,args,headless:true});
  let page;
  const errors=[];
  try{
    page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch});
    page.on('pageerror',e=>errors.push(e.message));
    const get=id=>page.getByTestId(id);
    const number=async id=>parseInt(await get(id).innerText(),10);
    // Browser-backed physical clicks/taps; assertions run after rendered changes, no force clicks.
    const activate=async id=>{
      if(touch){await get(id).tap();await page.waitForTimeout(75);}
      else await get(id).click();
    };
    const init=async()=>{await page.goto(baseUrl); await get('game').waitFor(); await page.waitForTimeout(100); assert.equal(await number('cash'),226);assert.equal(await number('turns'),40);};
    await init();
    const initial=validate(await geometry(page,'game'),width,height,'game');
    assert.equal(await page.locator('.ring-slot').count(),18);
    assert.equal(await get('order').count(),3);
    await page.screenshot({path:path.join(out,name+'-initial.png')});
    const geomVariants=[];
    // Use fresh initial state to prove economy/crafting/refill path exactly.
    for(const id of [0,2,4]){await activate('port-'+id);assert.equal(await get('port-'+id).getAttribute('aria-pressed'),'true');}
    await activate('make');assert.equal(await number('cash'),331);assert.equal(await number('turns'),39);
    assert.equal(await get('slot-tea-0').getAttribute('data-freshness'),'0');
    geomVariants.push(validate(await geometry(page,'game'),width,height,'game',false));
    await activate('refill');assert.equal(await number('cash'),326);assert.equal(await number('turns'),38);
    assert.equal(await get('slot-tea-0').getAttribute('data-freshness'),'12');
    geomVariants.push(validate(await geometry(page,'game'),width,height,'game',false));
    // A new round validates physical gesture and button inverse without disturbing initial recipes.
    await init();
    const box=await get('ring-board').boundingBox();
    const point=(r,a)=>({x:box.x+box.width*(200+r*Math.sin(a*Math.PI/180))/400,y:box.y+box.height*(200-r*Math.cos(a*Math.PI/180))/400});
    const from=point(150,0), to=point(150,60), short=point(150,8);
    const interpolate=(a,b,k)=>({x:a.x+(b.x-a.x)*k/12,y:a.y+(b.y-a.y)*k/12});
    const cdp=touch?await page.context().newCDPSession(page):undefined;
    async function gesture(target,cancel=false){
      if(cdp){
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
        for(let k=1;k<=12;k++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[interpolate(from,target,k)]});await page.waitForTimeout(18);}
        await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});
      }else{
        await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(target.x,target.y,{steps:12});
        if(cancel) await page.keyboard.press('Escape');
        await page.mouse.up();
      }
      await page.waitForTimeout(100);
    }
    // For mouse cancel, Escape may require focus within SVG because its key handler bubbles.
    if(!touch) await get('slot-tea-0').focus();
    await gesture(to,true);assert.equal(await number('turns'),40,'cancel gesture consumed a turn');
    await gesture(short);assert.equal(await number('turns'),40,'short gesture consumed a turn');
    await gesture(to);assert.equal(await number('turns'),39,'one valid physical drag must consume exactly 1');
    assert.equal(await get('slot-tea-0').getAttribute('data-ingredient'),'greenTea');
    await activate('rotate-ccw'); assert.equal(await number('turns'),38);assert.equal(await get('slot-tea-0').getAttribute('data-ingredient'),'blackTea');
    if(cdp)await cdp.detach();
    // Remaining clicks use actual browser mouse activation on each screen; touch click/tap already verified.
    // Avoid zero-interval synthetic CDP touch click suppression and keep test execution bounded.
    for(let i=0;i<38;i++)await get('rotate-cw').click();
    await get('settlement').waitFor();
    assert.equal(await number('settlement-cash'),226);assert.equal(await number('settlement-net'),-74);
    const settlement=validate(await geometry(page,'settlement'),width,height,'settlement');
    await page.screenshot({path:path.join(out,name+'-settlement.png')});
    await activate('restart');assert.equal(await number('cash'),226);assert.equal(await number('turns'),40);
    validate(await geometry(page,'game'),width,height,'game');
    assert.deepEqual(errors,[]);
    return {name,touch,initial,settlement,geomVariants,flows:'make 331/39; refill 326/38; cancel/short 40; drag 39; inverse button 38; 40-turn settlement 226/-74; restart 226/40',status:'pass'};
  }catch(e){
    if(page)await page.screenshot({path:path.join(out,name+'-failure.png')}).catch(()=>{});
    throw e;
  }finally{await browser.close();}
}
try{
  for(let i=0;i<100;i++){
    try{const r=await fetch(baseUrl);if(r.ok)break;}catch{}
    if(i===99)throw Error('Vite not reachable: '+viteOutput);
    await sleep(100);
  }
  for(const c of cases){
    const name=c[0]+'x'+c[1];
    try{const result=await runCase(c);results.push(result);console.log(name+' PASS '+JSON.stringify({stage:result.initial,settlement:result.settlement,flows:result.flows}));}
    catch(e){failed++;results.push({name,status:'fail',error:e.stack||String(e)});console.error(name+' FAIL '+e.message);}
    await writeFile(path.join(out,'viewport-results.json'),JSON.stringify({cases:results,reference},null,2));
  }
}finally{
  if(vite){vite.kill('SIGTERM');await writeFile(path.join(out,'vite.log'),viteOutput);}
}
console.log('Viewport checks: '+(results.length-failed)+'/'+results.length+' passed; screenshots '+out);
if(failed) process.exitCode=1;
