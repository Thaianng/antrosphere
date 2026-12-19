// Headless Chrome over the DevTools protocol (GPU on).
import {spawn} from 'node:child_process';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {tmpdir,homedir} from 'node:os';
import {readdirSync} from 'node:fs';
// Playwright prunes old browsers on install, so take the newest one rather than a pinned build.
const win=process.platform==='win32';
const newestChrome=()=>{const root=win?`${process.env.LOCALAPPDATA}/ms-playwright`:`${homedir()}/.cache/ms-playwright`;const v=readdirSync(root).filter(d=>/^chromium-\d+$/.test(d)).sort((a,b)=>+a.slice(9)-+b.slice(9)).pop();return win?`${root}/${v}/chrome-win64/chrome.exe`:`${root}/${v}/chrome-linux64/chrome`};
import {join} from 'node:path';
export const pause = ms => new Promise(resolve=>setTimeout(resolve,ms));
export async function connect(url){
 const ws=new WebSocket(url); await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
 let next=0; const pending=new Map();const events=[];
 ws.onmessage=event=>{const value=JSON.parse(event.data);if(value.id){const entry=pending.get(value.id);if(!entry)return;clearTimeout(entry.timer);pending.delete(value.id);value.error?entry.reject(Error(JSON.stringify(value.error))):entry.resolve(value.result)}else events.push(value)};
 return {events,send(method,params={},timeout=30000){return new Promise((resolve,reject)=>{const id=++next;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method))},timeout);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))})},close(){ws.close()}};
}
export async function launch(extra=[]){
 const profile=await mkdtemp(join(tmpdir(),'antrosphere-audit-'));
 const child=spawn(process.env.TT_CHROME??newestChrome(),['--no-sandbox','--disable-dev-shm-usage','--no-first-run','--no-default-browser-check','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0',`--user-data-dir=${profile}`,'--window-size=1920,1080',...extra,'about:blank'],{stdio:['ignore','ignore','pipe']});
 let stderr='';child.stderr.on('data',chunk=>stderr+=chunk.toString());
 let endpoint;const start=performance.now();while(performance.now()-start<15000){endpoint=stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/)?.[1];if(endpoint)break;if(child.exitCode!==null)throw Error('Browser exited: '+stderr.slice(-1800));await pause(100)}
 if(!endpoint){child.kill();throw Error('Missing endpoint: '+stderr.slice(-1800))}
 const browser=await connect(endpoint);const info=await browser.send('SystemInfo.getInfo');
 const targets=await browser.send('Target.getTargets');const id=targets.targetInfos.find(t=>t.type==='page').targetId;
 const list=await fetch(endpoint.replace(/^ws:/,'http:').replace(/\/devtools\/browser\/.*/, '/json/list')).then(r=>r.json());
 const page=await connect(list.find(t=>t.id===id).webSocketDebuggerUrl);
 await page.send('Runtime.enable');await page.send('Page.enable');
 const evaluate=async(expression,timeout=30000)=>{const r=await page.send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},timeout);if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 return {browser,page,evaluate,info,profile,async close(){page.close();try{await browser.send('Browser.close',{},2000)}catch{}browser.close();child.kill();await new Promise(r=>{if(child.exitCode!==null)return r();child.once('exit',r);setTimeout(r,5000)});await rm(profile,{recursive:true,force:true,maxRetries:10,retryDelay:200}).catch(()=>{})}};
}
