const fs=require("node:fs"),path=require("node:path");
console.log("BOOT"); const {bundle}=require("@remotion/bundler");
console.log("BUNDLER_LOADED"); const {selectComposition,renderMedia}=require("@remotion/renderer");
(async()=>{
 const root=__dirname,profile=JSON.parse(fs.readFileSync(path.join(root,"../docs/cinematic/profile.json"),"utf8"));
 const output=path.join(root,"../docs/cinematic/trailers");fs.mkdirSync(output,{recursive:true});
 const target=process.argv[2]||"InterviewGuruji";
 const p=profile.projects.find(x=>x.title===target);if(!p)throw Error("Project not found: "+target);
 const inputProps={title:p.title,category:p.category||"Engineering",description:p.description,tech:p.tech_stack||[]};
 const slug=p.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 const browserExecutable=process.env.REMOTION_BROWSER||"C:/Program Files/Google/Chrome/Application/chrome.exe";
 console.log("BUNDLE_START"); const serveUrl=await bundle({entryPoint:path.join(root,"index.jsx")});
 console.log("BUNDLED");
 const composition=await selectComposition({serveUrl,id:"ProjectTrailer",inputProps,browserExecutable,timeoutInMilliseconds:60000});
 console.log("COMPOSITION",composition.durationInFrames,composition.fps);
 const outputLocation=path.join(output,slug+".mp4");
 await renderMedia({composition,serveUrl,inputProps,codec:"h264",outputLocation,browserExecutable,timeoutInMilliseconds:60000,concurrency:2,crf:23,onProgress:({renderedFrames})=>{if(renderedFrames%48===0)console.log("FRAMES",renderedFrames)}});
 console.log("RENDER_DONE",slug,fs.statSync(outputLocation).size);
})().catch(e=>{console.error(e);process.exitCode=1});
