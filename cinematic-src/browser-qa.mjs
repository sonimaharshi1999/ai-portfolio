import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import {spawn} from "node:child_process";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../docs");
const out=path.join(path.dirname(fileURLToPath(import.meta.url)),"qa-output");
fs.mkdirSync(out,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".json":"application/json",".mp4":"video/mp4",".svg":"image/svg+xml",".png":"image/png"};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,"http://localhost"),file=path.resolve(root,"."+decodeURIComponent(u.pathname)+(u.pathname.endsWith("/")?"index.html":""));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end("not found");return}
 const size=fs.statSync(file).size;res.setHeader("Content-Type",mime[path.extname(file)]||"application/octet-stream");res.setHeader("Accept-Ranges","bytes");
 const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||"");
 if(range){const a=Number(range[1]),b=Math.min(size-1,range[2]?Number(range[2]):size-1);if(a>b){res.writeHead(416);res.end();return}res.writeHead(206,{"Content-Range":"bytes "+a+"-"+b+"/"+size,"Content-Length":b-a+1});fs.createReadStream(file,{start:a,end:b}).pipe(res)}
 else{res.writeHead(200,{"Content-Length":size});fs.createReadStream(file).pipe(res)}
});
let browser;
const checks=[];
async function check(name,fn){try{const details=await fn();checks.push({name,pass:true,details});console.log("PASS",name,JSON.stringify(details??""));}catch(e){checks.push({name,pass:false,error:String(e)});console.log("FAIL",name,String(e));}}
try{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+server.address().port;
 const profile=fs.mkdtempSync(path.join(out,"chrome-profile-"));
 browser=spawn("C:/Program Files/Google/Chrome/Application/chrome.exe",["--headless=new","--no-first-run","--no-default-browser-check","--disable-background-networking","--disable-component-update","--disable-sync","--remote-debugging-port=0","--user-data-dir="+profile,"--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","about:blank"],{stdio:"ignore"});
 const active=path.join(profile,"DevToolsActivePort");
 for(let i=0;i<150&&!fs.existsSync(active);i++)await sleep(200);
 const port=fs.readFileSync(active,"utf8").split(/\r?\n/)[0];
 const tabs=await fetch("http://127.0.0.1:"+port+"/json/list").then(r=>r.json());
 const ws=new WebSocket(tabs.find(x=>x.type==="page").webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.addEventListener("open",r,{once:true});ws.addEventListener("error",j,{once:true})});
 let id=0;const pending=new Map(),errors=[],requests=[];
 ws.addEventListener("message",event=>{const m=JSON.parse(event.data);if(m.id&&pending.has(m.id)){const {r,j}=pending.get(m.id);pending.delete(m.id);m.error?j(Error(m.error.message)):r(m.result)}if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails.text+" "+(m.params.exceptionDetails.exception?.description||""));if(m.method==="Network.requestWillBeSent")requests.push(m.params.request.url);});
 function cdp(method,params={}){return new Promise((r,j)=>{const n=++id;pending.set(n,{r,j});ws.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(pending.has(n)){pending.delete(n);j(Error("CDP timeout "+method))}},45000).unref()})}
 const js=async expr=>{const v=await cdp("Runtime.evaluate",{expression:expr,returnByValue:true,awaitPromise:true});if(v.exceptionDetails)throw Error(v.exceptionDetails.exception?.description||v.exceptionDetails.text);return v.result.value};
 async function until(expr,ms=25000){const t=Date.now();while(Date.now()-t<ms){try{const x=await js("Boolean("+expr+")");if(x)return x}catch{}await sleep(200)}throw Error("Timed out: "+expr)}
 async function screenshot(name){const data=await cdp("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});fs.writeFileSync(path.join(out,name+".png"),Buffer.from(data.data,"base64"))}
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");
 await cdp("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});await cdp("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
 await cdp("Page.navigate",{url:base+"/cinematic/"});await until("document.querySelectorAll('.poster').length===66");
 await check("desktop catalog",async()=>{assert.equal(await js("document.querySelectorAll('.poster').length"),66);assert.equal(await js("document.documentElement.scrollWidth<=innerWidth"),true);return {cards:66,width:1440}});
 await check("desktop WebGL and GSAP",async()=>{await until("document.querySelector('.scene-label')?.textContent.includes('3D')",30000);await until("performance.getEntriesByType('resource').some(x=>x.name.includes('ScrollTrigger-'))");await screenshot("desktop");return await js("({scene:document.querySelector('.scene-label').textContent,canvases:document.querySelectorAll('canvas').length})")});
 await cdp("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]}); await until("document.querySelector('.scene-label')?.textContent.includes('LITE')"); const setInput="(sel,val)=>{const el=document.querySelector(sel);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,val);el.dispatchEvent(new Event('input',{bubbles:true}));}";
 await check("project search and reset",async()=>{await js("("+setInput+")('input[type=search]','InterviewGuruji')");await until("document.querySelectorAll('.poster').length===1");await js("("+setInput+")('input[type=search]','zzzz_not_found')");await until("document.querySelectorAll('.poster').length===0");await js("[...document.querySelectorAll('button')].find(x=>x.textContent==='Reset filters').click()");await until("document.querySelectorAll('.poster').length===66");return "1 match, 0 match, 66 restored"});
 await check("category filter",async()=>{const n=await js("(()=>{const s=document.querySelector('.controls select');s.value=s.options[1].value;s.dispatchEvent(new Event('change',{bubbles:true}));return s.value})()");await until("document.querySelectorAll('.poster').length<66");const count=await js("document.querySelectorAll('.poster').length");assert(count>0);await js("(()=>{const s=document.querySelector('.controls select');s.value='All';s.dispatchEvent(new Event('change',{bubbles:true}))})()");await until("document.querySelectorAll('.poster').length===66");return {category:n,count}});
 await check("case file and trailer playback",async()=>{await js("[...document.querySelectorAll('.poster')].find(x=>x.querySelector('h3').textContent==='InterviewGuruji').click()");await until("document.querySelector('dialog[open]')");assert.equal(await js("document.querySelector('#case-title').textContent"),"InterviewGuruji");await js("document.querySelector('.trailer-play').click()");await until("document.querySelector('video')?.readyState>=2");await until("document.querySelector('video').currentTime>0.1",20000);const video=await js("({duration:document.querySelector('video').duration,width:document.querySelector('video').videoWidth,height:document.querySelector('video').videoHeight})");assert.equal(video.width,1280);assert.equal(video.height,720);assert(Math.abs(video.duration-10)<.2);await screenshot("trailer");await cdp("Input.dispatchKeyEvent",{type:"keyDown",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});await cdp("Input.dispatchKeyEvent",{type:"keyUp",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});await until("!document.querySelector('dialog[open]')");return video});
 await check("command center",async()=>{await js("[...document.querySelectorAll('.command-presets button')].find(x=>x.textContent==='Portfolio stats').click()");await until("document.querySelector('.command-log').textContent.includes('66 projects')");await js("[...document.querySelectorAll('.command-presets button')].find(x=>x.textContent==='Tell me about InterviewGuruji').click()");await until("document.querySelector('.command-results button')");await js("document.querySelector('.command-results button').click()");await until("document.querySelector('#case-title')?.textContent==='InterviewGuruji'");await js("document.querySelector('dialog .close').click()");await until("!document.querySelector('dialog[open]')");await js("document.querySelector('#command').scrollIntoView()");await screenshot("command");return "stats and case-file navigation"});
 await check("desktop runtime exceptions",async()=>{assert.deepEqual(errors,[]);return errors.length});
 requests.length=0;errors.length=0;
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});await cdp("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"},{name:"pointer",value:"coarse"}]});await cdp("Page.navigate",{url:base+"/cinematic/?mobile=1"});await until("document.querySelectorAll('.poster').length===66");await sleep(1000);
 await check("mobile reduced motion fallback",async()=>{assert.equal(await js("document.querySelector('.scene-label').textContent.includes('LITE')"),true);assert.equal(await js("document.documentElement.scrollWidth<=innerWidth"),true);assert(!requests.some(x=>/UniverseScene-|ScrollTrigger-|gsap-/.test(x)));await screenshot("mobile");return {width:390,cards:66,heavyChunksRequested:0}});
 await check("mobile command navigation and errors",async()=>{await js("[...document.querySelectorAll('.command-presets button')].find(x=>x.textContent==='Resume').click()");await until("document.querySelector('.command-link')");assert.equal(await js("document.querySelector('.command-link').getAttribute('href')"),"../resume.html");assert.deepEqual(errors,[]);return "resume navigation present; no runtime exceptions"});
 ws.close();
}finally{if(browser)browser.kill();server.close();fs.writeFileSync(path.join(out,"report.json"),JSON.stringify(checks,null,2));console.log("SUMMARY",checks.filter(x=>x.pass).length+"/"+checks.length);if(checks.some(x=>!x.pass))process.exitCode=1;}
