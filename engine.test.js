import {test} from 'node:test';import assert from 'node:assert/strict';import {createGame,start,step,LENGTH,tracks} from './engine.js';
const run=(g,k,n)=>{for(let i=0;i<n;i++)step(g,k,.05)};
test('throttle accelerates and releasing slows',()=>{let g=createGame();start(g);run(g,{gas:true},20);assert.ok(g.speed>90);run(g,{},20);assert.equal(g.speed,0)});
test('turbo overheats and temporarily stops',()=>{let g=createGame();start(g);run(g,{turbo:true},101);assert.ok(g.overheat>0);assert.equal(g.speed,0)});
test('cooling strip reduces heat',()=>{let g=createGame();start(g);g.x=1040;g.lane=1;g.heat=60;step(g,{gas:true},.05);assert.ok(g.heat<59)});
test('lane steering is bounded',()=>{let g=createGame();start(g);run(g,{up:true},100);assert.equal(g.lane,0);run(g,{down:true},100);assert.equal(g.lane,3)});
test('bad landing crashes; level landing continues',()=>{let g=createGame();start(g);g.height=1;g.vy=-40;g.pitch=.6;step(g,{right:true},.05);assert.ok(g.crash>0);g=createGame();start(g);g.height=1;g.vy=-40;step(g,{},.05);assert.equal(g.crash,0)});
test('two laps finish the race',()=>{let g=createGame();start(g);g.x=LENGTH-1;g.speed=100;step(g,{gas:true},.05);assert.equal(g.lap,2);g.x=2*LENGTH-1;step(g,{gas:true},.05);assert.equal(g.phase,'finished')});

test('ramps, cooling strips and mud affect the rider on both laps',()=>{
 for(const type of ['ramp','cool','mud']) for(const lap of [0,1]) {
  const o=tracks[0].find(x=>x.type===type),g=createGame();start(g);g.lap=lap+1;g.lane=o.lane;g.speed=100;g.heat=60;
  g.x=o.x+lap*LENGTH-(type==='ramp'?2:0);step(g,{gas:true},.05);
  if(type==='ramp')assert.ok(g.height>0,`${type} lap ${lap+1}`);
  if(type==='cool')assert.ok(g.heat<58,`${type} lap ${lap+1}`);
  if(type==='mud')assert.ok(g.speed<101,`${type} lap ${lap+1}`);
 }
});

test('coasting airborne preserves altitude before a level landing; left pitches nose down',()=>{
 const g=createGame();start(g);g.height=20;g.vy=0;
 step(g,{left:true},.05);
 assert.ok(g.height>19&&g.height<20);
 assert.ok(g.pitch<0);
 assert.equal(g.crash,0);
 for(let i=0;i<25&&g.height>0;i++)step(g,{},.05);
 assert.equal(g.height,0);
 assert.equal(g.message,'NICE LANDING');
 assert.equal(g.pitch,0);
});

test('crash recovery holds the bike still until the recovery timer expires',()=>{
 const g=createGame();start(g);g.height=1;g.vy=-40;g.pitch=.6;
 step(g,{right:true},.05);
 assert.ok(g.crash>0);
 const {x,crash}=g;
 step(g,{gas:true,turbo:true},.05);
 assert.equal(g.x,x);
 assert.equal(g.speed,0);
 assert.ok(g.crash<crash);
 run(g,{},40);
 assert.equal(g.crash,0);
 step(g,{gas:true},.05);
 assert.equal(g.speed,5);
});

test('rival overlap needs the same lane and low altitude, and far rivals wrap',()=>{
 const g=createGame(0,true);start(g);
 const [close,far]=g.opponents;
 Object.assign(close,{x:99,lane:g.lane+1,speed:20});
 Object.assign(far,{x:LENGTH+499,lane:3,speed:80});
 g.x=100;step(g,{},.05);
 assert.equal(g.crash,0);
 assert.equal(far.x,503);
 close.lane=g.lane;
 g.height=25;step(g,{},.05);
 assert.equal(g.crash,0,'jumping high enough clears the rival');
 g.height=0;g.vy=0;
 step(g,{},.05);
 assert.equal(g.crash,1.8);
 assert.equal(g.message,'COLLISION!');
 assert.equal(close.x,157);
});
