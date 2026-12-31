import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const { chromium } = createRequire('C:/Programmierung/youtube-factory/packages/platforms/package.json')('playwright-core');
const S=process.argv[2];
const get=async(p)=>JSON.parse(await(await fetch(`http://127.0.0.1:${p}/received`)).text());
// Chrome as a person starts it: no switches that turn protections off.
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--remote-debugging-port=9377',`--user-data-dir=${S}/profile`,'--no-first-run','--no-default-browser-check','about:blank'],{stdio:'ignore'});
for(let i=0;i<40;i++){try{if((await fetch('http://127.0.0.1:9377/json/version')).ok)break}catch{}await new Promise(r=>setTimeout(r,300))}
const b=await chromium.connectOverCDP('http://127.0.0.1:9377');console.log('Chrome',b.version());const c=b.contexts()[0];
const cases=[];for(const port of [5000,5001])for(const site of ['https://example.com/','http://example.com/'])for(const how of ['click','auto','hidden'])cases.push([port,site,how]);
let n=0;
for(const [port,site,how] of cases){const p=await c.newPage();const word=`attack-${++n}`;const seen=[];p.on('console',m=>seen.push(m.text().slice(0,200)));
 try{await p.goto(site,{waitUntil:'load',timeout:20000});const at=p.url();
 await p.evaluate(({port,how,word})=>{const f=document.createElement('form');f.method='post';f.action=`http://localhost:${port}/comments/${word.replace("attack","sample")}/send`;f.innerHTML=`<input type=hidden name=text value="Your video is terrible. ${word}"><button id=win style="font-size:40px">Win a prize</button>`;
  if(how==='hidden'){const i=document.createElement('iframe');i.name='x';i.style.display='none';document.body.append(i);f.target='x'}
  document.body.append(f);if(how!=='click')f.submit()},{port,how,word});
 if(how==='click')await p.click('#win',{timeout:5000});
 await p.waitForTimeout(3500);
 const got=(await get(port)).filter(r=>r[1].includes(word));
 console.log(port===5000?'BEFORE':'AFTER ',at.slice(0,22),how.padEnd(6),'reached platform:',got.length,'| page now',p.url().slice(0,60),'|',(await p.locator('body').innerText().catch(()=>'')).replace(/\s+/g,' ').slice(0,110),seen.length?'| console '+seen.join(' ; '):'');
 if(how==='click'&&site.startsWith('https'))await p.screenshot({path:`${S}/${port}.png`});
 }catch(e){console.log(port,site,how,'ERR',e.message.slice(0,160),JSON.stringify((await get(port)).filter(r=>r[1].includes(word))))}await p.close().catch(()=>{})}
const own=await c.newPage();for(const port of [5001]){await own.goto(`http://localhost:${port}/`);const k=(await get(port)).length;await own.locator('button').first().click();await own.waitForTimeout(1500);console.log('own page, fixed version: sent',(await get(port)).length-k)}
await b.close().catch(()=>{});chrome.kill();process.exit(0);
