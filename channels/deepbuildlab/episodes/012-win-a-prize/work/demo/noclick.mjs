// The page itself submits the form while loading: no input, no script call from the test tool that could count as a user gesture.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const { chromium } = createRequire('C:/Programmierung/youtube-factory/packages/platforms/package.json')('playwright-core');
const S=process.argv[2];
const get=async(p)=>JSON.parse(await(await fetch(`http://127.0.0.1:${p}/received`)).text());
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--remote-debugging-port=9377',`--user-data-dir=${S}/profile2`,'--no-first-run','--no-default-browser-check','about:blank'],{stdio:'ignore'});
for(let i=0;i<40;i++){try{if((await fetch('http://127.0.0.1:9377/json/version')).ok)break}catch{}await new Promise(r=>setTimeout(r,300))}
const b=await chromium.connectOverCDP('http://127.0.0.1:9377');const c=b.contexts()[0];console.log('Chrome',b.version());
let n=0;for(const port of [5000,5001])for(const hidden of [false,true]){const p=await c.newPage();const id=++n;const log=[];
 p.on('console',m=>log.push(m.text().slice(0,260)));p.on('requestfailed',r=>log.push('FAILED '+r.url().slice(0,60)+' '+r.failure()?.errorText));
 await p.addInitScript(({port,hidden,id})=>{if(location.hostname!=='example.com'||top!==self)return;addEventListener('load',()=>{sessionStorage.gesture=String(navigator.userActivation.hasBeenActive);const f=document.createElement('form');f.method='post';f.action=`http://localhost:${port}/comments/sample-${id}/send`;f.innerHTML=`<input type=hidden name=text value="no click ${id}">`;if(hidden){const i=document.createElement('iframe');i.name='x';i.style.display='none';document.body.append(i);f.target='x'}document.body.append(f);console.log('user gesture before submit: '+navigator.userActivation.hasBeenActive);f.submit()})},{port,hidden,id});
 await p.goto('https://example.com/',{waitUntil:'commit'}).catch(()=>{});await p.waitForTimeout(5000);
 console.log(port===5000?'BEFORE':'AFTER',hidden?'hidden frame':'page opens',(await get(port)).filter(r=>r[1]===`no click ${id}`).length,p.url(),log.join(' ; '));await p.close()}
await b.close().catch(()=>{});chrome.kill();process.exit(0);
