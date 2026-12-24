// Optional local E2E: start Vite in another terminal; CHROMIUM_EXECUTABLE may point to installed Chrome/Chromium.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const scenario=process.argv[2] ?? 'desktop';
const url=process.env.BT001_URL ?? 'http://127.0.0.1:5173';
const args=process.env.CHROMIUM_ARGS ? JSON.parse(process.env.CHROMIUM_ARGS) : [];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args,headless:true});
try {
if(scenario==='desktop'){
const errors=[];
const page=await browser.newPage({viewport:{width:1280,height:900}});
page.on('pageerror',e=>errors.push(e.message));
const get=name=>page.getByTestId(name);
const number=async name=>parseInt(await get(name).innerText(),10);
const reset=async()=>{await page.goto(url);await get('game').waitFor();};
await reset();
assert.equal(await number('cash'),226);assert.equal(await number('turns'),40);
assert.equal(await page.locator('.ring-slot').count(),18);assert.equal(await get('order').count(),3);

for(const id of [0,2,4]) await get('port-'+id).click();
await get('make').click();
assert.equal(await number('cash'),331);assert.equal(await number('turns'),39);assert.equal(await get('order').count(),3);
assert.equal(await get('slot-tea-0').getAttribute('data-freshness'),'0');
assert.equal(await get('slot-topping-2').getAttribute('data-freshness'),'');
await get('refill').click();assert.equal(await number('cash'),326);assert.equal(await number('turns'),38);assert.equal(await get('slot-tea-0').getAttribute('data-freshness'),'12');
await reset();
const box=await get('ring-board').boundingBox();
const point=(r,a)=>({x:box.x+box.width*(200+r*Math.sin(a*Math.PI/180))/400,y:box.y+box.height*(200-r*Math.cos(a*Math.PI/180))/400});
const a=point(150,0),b=point(150,60);
await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:10});await page.mouse.up();
assert.equal(await number('turns'),39);assert.equal(await get('slot-tea-0').getAttribute('data-ingredient'),'greenTea');
await get('rotate-ccw').click();assert.equal(await number('turns'),38);assert.equal(await get('slot-tea-0').getAttribute('data-ingredient'),'blackTea');
const c=point(150,8);
await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(c.x,c.y,{steps:3});await page.mouse.up();assert.equal(await number('turns'),38);
for(let i=0;i<38;i++)await get('rotate-cw').click();
await get('settlement').waitFor();assert.equal(await number('settlement-cash'),226);assert.equal(await number('settlement-net'),-74);
await get('restart').click();assert.equal(await number('turns'),40);assert.equal(await number('cash'),226);
assert.deepEqual(errors,[]);console.log('desktop pass: triple, refill, mouse rotation both directions, short drag, settlement and restart');

}else if(scenario==='mobile'){
const phone=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
await phone.goto(url);
await phone.getByTestId('game').waitFor();
for(const i of [0,2,4]){await phone.getByTestId('port-'+i).tap(); await phone.waitForFunction(i=>document.querySelector('[data-testid=port-'+i+']').getAttribute('aria-pressed')==='true',i);}
await phone.getByTestId('make').tap();await phone.waitForFunction(()=>document.querySelector('[data-testid=cash]').textContent==='331');
assert.match(await phone.getByTestId('turns').innerText(),/^39/);
const sizing=await phone.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,height:innerHeight,scrollHeight:document.documentElement.scrollHeight,make:document.querySelector('[data-testid="make"]').getBoundingClientRect().toJSON()}));
assert.equal(sizing.scrollWidth,sizing.width);

console.log('mobile buttons PASS: triple 331/39, no horizontal overflow',JSON.stringify(sizing));

}else if(scenario==='mobile-gestures'){
const phone=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
await phone.goto(url);await phone.getByTestId('game').waitFor();
const box=await phone.getByTestId('ring-board').boundingBox();
const point=(r,a)=>({x:box.x+box.width*(200+r*Math.sin(a*Math.PI/180))/400,y:box.y+box.height*(200-r*Math.cos(a*Math.PI/180))/400});
const client=await phone.context().newCDPSession(phone);
async function swipe(cancel){
 const from=point(150,0),to=point(150,60);
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
 for(let k=1;k<=10;k++) {
  await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x+(to.x-from.x)*k/10,y:from.y+(to.y-from.y)*k/10}]});
  await phone.waitForTimeout(20);
 }
 await client.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});
 await phone.waitForTimeout(70);
}
await swipe(true);assert.match(await phone.getByTestId('turns').innerText(),/^40/);
await swipe(false);assert.match(await phone.getByTestId('turns').innerText(),/^39/);
await phone.getByTestId('rotate-ccw').tap();
await phone.waitForFunction(()=>document.querySelector('[data-testid=turns]').textContent.startsWith('38'),null,{timeout:5000});
console.log('paced mobile gestures PASS: cancel 40, swipe 39, tap 38');
}else { throw new Error('scenario must be desktop, mobile, or mobile-gestures'); }
} finally { await browser.close(); }
