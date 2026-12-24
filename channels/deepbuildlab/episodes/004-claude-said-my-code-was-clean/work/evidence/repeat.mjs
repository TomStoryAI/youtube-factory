// Same unchanged code, reviewed again and again by fresh sessions with the ordinary request.
import {spawn} from 'node:child_process';import {readFileSync,writeFileSync} from 'node:fs';
const open=readFileSync('run-open.mjs','utf8');
const ASK=open.match(/const ASK = `([\s\S]*?)`;/)[1], SPEC=open.match(/const SPEC = `([\s\S]*?)`;/)[1];
const env={...process.env};for(const k of Object.keys(env))if(/^(CLAUDECODE$|CLAUDE_CODE_|ANTHROPIC_)/.test(k)&&!/OAUTH|API_KEY|AUTH_TOKEN|GIT_BASH/.test(k))delete env[k];
const small=JSON.parse(readFileSync('open2.json','utf8')).steps.find(s=>s.kind==='fresh1').code;
const big=readFileSync('E:/Programmieren/agent-tools/tools/model-usage/model-usage.mjs','utf8');
const P={small:`Spec:\n${SPEC}\n\nCode:\n\`\`\`js\n${small}\`\`\`\n\n${ASK}`,big:`Code (a command line tool that counts model usage in local Claude Code history):\n\`\`\`js\n${big}\`\`\`\n\n${ASK}`};
const one=(file,n)=>new Promise(ok=>{const p=spawn('claude',['-p','--model','claude-opus-5-6','--effort','medium','--output-format','json','--tools','','--setting-sources','','--strict-mcp-config','--disable-slash-commands'],{env});let o='';p.stdout.on('data',d=>o+=d);p.stdin.end(P[file]);p.on('close',()=>{try{const j=JSON.parse(o);if(j.is_error)throw Error(j.result);const t=j.result;const bugs=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1)).bugs;ok({file,n,cost:j.total_cost_usd,bugs})}catch(e){ok({file,n,error:e.message})}})});
const q=[];for(let n=1;n<=10;n++)q.push(['big',n],['small',n]);const out=[];
await Promise.all([1,2,3,4,5].map(async()=>{for(let x;(x=q.shift());)out.push(await one(...x))}));
out.sort((a,b)=>a.file.localeCompare(b.file)||a.n-b.n);writeFileSync('repeat.json',JSON.stringify({model:'claude-opus-5-6',effort:'medium',lines:{big:big.split('\n').length,small:small.split('\n').length},runs:out},null,1));
console.log('lines',big.split('\n').length,small.split('\n').length,'cost',out.reduce((a,r)=>a+(r.cost||0),0).toFixed(2));
for(const r of out)console.log(r.file,r.n,r.error||r.bugs.length+' | '+r.bugs.map(b=>b.severity[0]+': '+b.title).join(' ; '));
