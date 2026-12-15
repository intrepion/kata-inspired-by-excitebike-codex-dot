import a from 'node:assert/strict';
import fs from 'node:fs';
const nodes=new Map(),frames=[],words=[],tones=[],paint=[];let now=100;
const ctx=new Proxy({fillText:s=>words.push(s),fillRect(){paint.push(this.fillStyle);}},{get:(t,k)=>t[k]??(()=>{})});
class N extends EventTarget{
 dataset={};attrs={};hidden=false;firstChild={textContent:''};
 setAttribute(k,v){this.attrs[k]=v}getContext(){return ctx}
 setPointerCapture(i){this.capture=i}click(){this.dispatchEvent(new Event('click'))}
}
const get=k=>{if(!nodes.has(k))nodes.set(k,new N);return nodes.get(k);};
const controls=['up','down','left','right','gas','turbo','ignored'].map(k=>{const b=get(k);b.dataset.key=k;return b;});
get('#track').value='0';get('#mode').value='solo';
const window=new EventTarget();
class AudioContext{
 currentTime=1;destination={};
 createOscillator(){const osc={frequency:{},connect:g=>g,start:()=>tones.push(osc.frequency.value),stop(){}};return osc;}
 createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}};}
}
Object.assign(globalThis,{window,AudioContext,HTMLElement:N,document:{querySelector:get,querySelectorAll:()=>controls},requestAnimationFrame:f=>frames.push(f)});
const {observe}=await import('./game.js');
const emit=(who,type,obj={})=>{const e=Object.assign(new Event(type,{cancelable:true}),obj);who.dispatchEvent(e);return e;};
const tick=(n=1,dt=25)=>{while(n--){now+=dt;a.equal(frames.length,1);words.length=0;paint.length=0;frames.shift()(now);}};
a.equal(emit(window,'keydown',{key:'z'}).defaultPrevented,false);
a.equal(emit(window,'keydown',{key:'Z'}).defaultPrevented,false,'the ready overlay suppresses mapped keys');tick();a.equal(observe().phase,'ready');
get('#track').value='2';get('#mode').value='rivals';get('#sound').click();a.equal(get('#sound').attrs['aria-pressed'],'true');
get('#start').click();a.equal(get('#overlay').hidden,true);a.equal(observe().track,2);a.equal(observe().rivals,true);a.deepEqual(tones,[180,180]);
emit(window,'keydown',{key:'Z'});emit(window,'keydown',{key:'ArrowUp'});tick(30);let race=observe();a.ok(race.speed>30);a.ok(race.lane<1);a.ok(words.includes('TRACK 03'));
emit(window,'keyup',{key:'ArrowUp'});emit(window,'blur');tick(10);a.ok(race.speed<65);
emit(get('turbo'),'pointerdown',{pointerId:7});a.equal(get('turbo').capture,7);tick(10);const hot=race.heat;a.ok(hot>0);
const coolBefore=race.heat;
emit(get('turbo'),'pointerup');tick();
a.ok(race.heat<coolBefore,'releasing touch turbo should cool the engine');
emit(get('turbo'),'pointerdown',{pointerId:7});tick(10);
race.heat=82;tick();a.ok(paint.includes('#ef6243'),'high temperature uses the warning color');
emit(get('turbo'),'pointercancel');tick(10);a.ok(race.heat<82);emit(get('turbo'),'lostpointercapture');
const before=race.time;tick(1,1000);a.ok(Math.abs(race.time-before-.05)<1e-9);
Object.assign(race,{x:3599,speed:100,lap:1});tick();a.equal(race.lap,2);a.ok(words.includes('LAP 2/2'));
Object.assign(race,{x:7199,speed:100});tick();a.equal(race.phase,'finished');a.equal(get('#overlay').hidden,false);a.equal(get('#panel-title').textContent,'QUALIFIED!');a.match(get('#panel-copy').innerHTML,/seconds/);
get('#sound').click();get('#mode').value='solo';get('#start').click();race=observe();a.equal(race.rivals,false);a.deepEqual(tones,[180,180]);
Object.assign(race,{x:7199,speed:100,lap:2,time:100});tick();tick();a.equal(get('#panel-title').textContent,'TRY AGAIN');
const workingQuery=document.querySelector;
document.querySelector=(selector)=>selector==='#game'?null:workingQuery(selector);
await a.rejects(import('./game.js?missing-canvas'), /Missing race element: #game/);
document.querySelector=(selector)=>selector==='#game'?{getContext:()=>null}:workingQuery(selector);
await a.rejects(import('./game.js?missing-context'), /2D canvas unavailable/);
document.querySelector=workingQuery;
fs.writeFileSync('app.json',JSON.stringify(globalThis.__coverage__));
console.log('Dirt Circuit actual UI control, timing cap, touch, audio, HUD and both finish outcomes verified');
