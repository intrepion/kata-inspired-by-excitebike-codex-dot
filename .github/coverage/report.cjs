const fs=require('node:fs'),p=require('node:path'),cp=require('node:child_process'),a=require('node:assert/strict'),ts=require('typescript'),{createInstrumenter}=require('istanbul-lib-instrument'),{createCoverageMap}=require('istanbul-lib-coverage');
const names=['engine.ts','game.ts'],all=createCoverageMap({}),maps={};
const root=p.join(__dirname,'..','..'),read=n=>fs.readFileSync(p.join(root,n));
const parent=fs.realpathSync(require('node:os').tmpdir());
const stage=fs.mkdtempSync(p.join(parent,'dirt-circuit-coverage-'));
try {
fs.mkdirSync(stage,{recursive:true});
const put=(n,v)=>fs.writeFileSync(p.join(stage,n),v);
put('package.json','{"type":"module"}');
put('engine.test.js',read('engine.test.js'));
for(const n of names){const i=createInstrumenter({esModules:true,parserPlugins:['typescript']});const j=i.instrumentSync(read(n).toString('utf8'),n);maps[n]=JSON.parse(JSON.stringify(i.lastFileCoverage()));all.addFileCoverage(maps[n]);put(n.replace(/\.ts$/,'.js'),ts.transpileModule(j,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText);}
put('suite.mjs',"import './engine.test.js';import fs from 'node:fs';process.on('exit',()=>fs.writeFileSync('suite.json',JSON.stringify(globalThis.__coverage__)));");
const output=cp.execFileSync(process.execPath,['suite.mjs'],{cwd:stage,timeout:10000,encoding:'utf8'});process.stdout.write(output.split(/\r?\n/).slice(-9).join('\n'));
const proof=JSON.parse(fs.readFileSync(p.join(stage,'suite.json'),'utf8'));a.deepEqual(Object.keys(proof),['engine.ts']);for(const [n,v] of Object.entries(proof))for(const k of ['statementMap','fnMap','branchMap'])a.deepEqual(v[k],maps[n][k]);all.merge(proof);
put('app-check.mjs',fs.readFileSync(p.join(__dirname,'app-check.mjs')));fs.appendFileSync(p.join(stage,'game.js'),'\nexport const observe=()=>g;\n');
process.stdout.write(cp.execFileSync(process.execPath,['app-check.mjs'],{cwd:stage,timeout:10000,encoding:'utf8'}));
const ui=JSON.parse(fs.readFileSync(p.join(stage,'app.json'),'utf8'));a.deepEqual(Object.keys(ui).sort(),names);for(const [n,v] of Object.entries(ui))for(const k of ['statementMap','fnMap','branchMap'])a.deepEqual(v[k],maps[n][k]);all.merge(ui);
if(process.env.DIRT_CIRCUIT_COVERAGE_BROWSER==='1'){
 for(const n of ['index.html','style.css'])put(n,read(n));
 process.stdout.write(cp.execFileSync(process.execPath,[p.join(__dirname,'browser-check.mjs')],{cwd:stage,timeout:45000,encoding:'utf8'}));
 const browser=JSON.parse(fs.readFileSync(p.join(stage,'browser.json'),'utf8'));
 a.deepEqual(Object.keys(browser).sort(),names);
 for(const [n,v] of Object.entries(browser))for(const k of ['statementMap','fnMap','branchMap'])a.deepEqual(v[k],maps[n][k]);
 all.merge(browser);
}
const {lines,branches}=all.getCoverageSummary().toJSON();const byFile=Object.fromEntries(all.files().map(n=>{const {lines,branches}=all.fileCoverageFor(n).toSummary().toJSON();return [n,{lines,branches}]}));fs.writeFileSync(p.join(__dirname,'coverage-report.json'),JSON.stringify({scope:names,lines,branches,byFile})+'\n');process.stdout.write(JSON.stringify({scope:names,lines,branches})+'\n');} finally {
 const resolved=fs.realpathSync(stage);
 a.equal(p.dirname(resolved),parent);
 a.match(p.basename(resolved),/^dirt-circuit-coverage-[A-Za-z0-9]+$/);
 fs.rmSync(resolved,{recursive:true,force:true});
}
