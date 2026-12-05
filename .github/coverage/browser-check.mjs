import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const files=new Map([
 ['/',['index.html','text/html']],
 ['/style.css',['style.css','text/css']],
 ['/engine.js',['engine.js','text/javascript']],
 ['/game.js',['game.js','text/javascript']]
]);
const server=createServer(async (request,response)=>{
 const file=files.get(request.url);
 if(!file){response.writeHead(404).end();return;}
 try{response.writeHead(200,{'content-type':file[1]});response.end(await readFile(file[0]));}
 catch{response.destroy();}
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined});
 const context=await browser.newContext();
 await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>{
   Object.defineProperty(window,'AudioContext',{value:undefined});
 });
 await page.clock.install({time:new Date('2026-12-05T20:00:00Z')});
 await page.goto(origin);
 const state=()=>page.evaluate(async()=>{const {observe}=await import('/game.js');return observe();});
 assert.equal((await state()).phase,'ready');
 await page.locator('#sound').click();
 assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true');
 await page.locator('#track').selectOption('2');
 await page.locator('#mode').selectOption('rivals');
 await page.locator('#start').click();
 assert.equal(await page.locator('#overlay').isVisible(),false);
 assert.equal((await state()).track,2);
 assert.equal((await state()).rivals,true);
 await page.keyboard.down('z');
 await page.keyboard.down('ArrowUp');
 await page.clock.runFor(600);
 const racing=await state();
 assert.equal(await page.locator('canvas').evaluate(canvas=>canvas.getContext('2d').getImageData(20,390,1,1).data[3]),255);
 assert.ok(racing.speed>15,'Throttle must advance speed');
 assert.ok(racing.lane<1,'Up changes lane');
 await page.keyboard.up('ArrowUp');
 await page.keyboard.up('z');
 await page.clock.runFor(300);
 assert.ok((await state()).speed<racing.speed,'Release must coast');
 assert.deepEqual(errors,[]);
 await writeFile('browser.json',JSON.stringify(await page.evaluate(()=>globalThis.__coverage__)));
 console.log('Chromium verifies a real canvas race, track/mode selection, steering, and coasting on key release without the audio API.');
}finally{
 try{if(browser)await browser.close();}
 finally{await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
}
