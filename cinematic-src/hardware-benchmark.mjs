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
 browser=spawn("C:/Program Files/Google/Chrome/Application/chrome.exe",["--window-size=1440,900","--no-first-run","--no-default-browser-check","--disable-background-networking","--disable-component-update","--disable-sync","--remote-debugging-port=0","--user-data-dir="+profile,"--enable-gpu","--use-angle=d3d11","about:blank"],{stdio:"ignore"});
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

 const version=await fetch("http://127.0.0.1:"+port+"/json/version").then(r=>r.json());
 const bw=new WebSocket(version.webSocketDebuggerUrl);
 await new Promise((r,j)=>{bw.addEventListener("open",r,{once:true});bw.addEventListener("error",j,{once:true})});
 let bid=0;const bp=new Map();bw.addEventListener("message",e=>{const m=JSON.parse(e.data);if(bp.has(m.id)){const {r,j}=bp.get(m.id);bp.delete(m.id);m.error?j(Error(m.error.message)):r(m.result)}});
 const bc=(method,params={})=>new Promise((r,j)=>{const n=++bid;bp.set(n,{r,j});bw.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(bp.has(n)){bp.delete(n);j(Error("timeout "+method))}},15000).unref()});
 const gpu=await bc("SystemInfo.getInfo");console.log("GPU",JSON.stringify({devices:gpu.gpu.devices,featureStatus:gpu.gpu.featureStatus,glRenderer:gpu.gpu.auxAttributes?.glRenderer}));
 await until("document.querySelector('.scene-label')?.textContent.includes('3D')",30000);
 await sleep(1500);
 const adapter=await js("(()=>{const gl=document.querySelector('.universe-stage canvas').getContext('webgl2');const ext=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),vendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR),width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,visibility:document.visibilityState}})()");
 console.log("ADAPTER",JSON.stringify(adapter));
 const measure=()=>js("new Promise(resolve=>{const times=[];let start=0,last=0;function f(t){if(!start){start=t;last=t}else{times.push(t-last);last=t}if(t-start<5000){requestAnimationFrame(f);return}const s=[...times].sort((a,b)=>a-b);resolve({durationMs:t-start,frames:times.length,fps:times.length*1000/(t-start),medianMs:s[Math.floor(s.length*.5)],p95Ms:s[Math.floor(s.length*.95)],over33ms:times.filter(x=>x>33.34).length,heap:performance.memory?.usedJSHeapSize??null})}requestAnimationFrame(f)})");
 await cdp("Performance.enable");
 const procBefore=await bc("SystemInfo.getProcessInfo");
 const activeMetrics=await measure();
 const procAfter=await bc("SystemInfo.getProcessInfo");
 const activeHeap=await cdp("Performance.getMetrics");
 await screenshot("hardware-desktop");
 await cdp("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});await until("document.querySelector('.scene-label')?.textContent.includes('LITE')");
 await sleep(1000);const lite=await measure();const liteHeap=await cdp("Performance.getMetrics");
 const result={adapter,gpu:{devices:gpu.gpu.devices,featureStatus:gpu.gpu.featureStatus,glRenderer:gpu.gpu.auxAttributes?.glRenderer},active:activeMetrics,lite,activeHeap:activeHeap.metrics.filter(x=>/Heap|Nodes|Documents/.test(x.name)),liteHeap:liteHeap.metrics.filter(x=>/Heap|Nodes|Documents/.test(x.name)),processCpu:procAfter.processInfo.map(p=>({id:p.id,type:p.type,cpuDeltaSeconds:p.cpuTime-(procBefore.processInfo.find(x=>x.id===p.id)?.cpuTime??p.cpuTime)})),errors};
 fs.writeFileSync(path.join(out,"hardware-benchmark.json"),JSON.stringify(result,null,2));console.log("BENCHMARK",JSON.stringify(result));bw.close();ws.close();
}finally{if(browser)browser.kill();server.close();}
