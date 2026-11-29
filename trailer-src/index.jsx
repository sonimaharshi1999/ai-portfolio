import React from "react";
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,useVideoConfig,interpolate,spring,Easing} from "remotion";
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const Trailer=({title,category,description,tech})=>{
 const f=useCurrentFrame(),{fps,durationInFrames}=useVideoConfig();
 const chapter=Math.min(2,Math.floor(f/80)),local=f-chapter*80;
 const entry=spring({frame:local,fps,config:{damping:20,stiffness:105,mass:1}});
 const opacity=interpolate(local,[0,12,66,79],[0,1,1,0],{extrapolateLeft:"clamp",extrapolateRight:"clamp",easing:Easing.inOut(Easing.quad)});
 const hue=[195,35,185][chapter];
 const displayTitle=title.length>49?title.slice(0,46)+"...":title;
 const lines=[category.toUpperCase().replace(/-/g," "), "WHAT IT DOES", "ENGINEERING STACK"];
 const stars=Array.from({length:45},(_,i)=>({x:(i*179+29)%1280,y:(i*97+11)%720,s:i%3+1}));
 return <AbsoluteFill style={{background:"#050b15",color:"#f2f7ff",fontFamily:"Arial, sans-serif",overflow:"hidden"}}>
 <AbsoluteFill style={{background:`radial-gradient(ellipse at 78% 42%,hsl(${hue} 64% 18%),transparent 65%)`}}/>
 {stars.map((s,i)=><div key={i} style={{position:"absolute",left:s.x,top:(s.y+f*.12)%720,width:s.s,height:s.s,borderRadius:"100%",background:"#9bcce8",opacity:.2+(i%5)*.11}}/>)}
 <div style={{position:"absolute",right:80,top:90,width:480,height:480,borderRadius:"50%",border:"1px solid #6bdcff55",transform:`rotate(${f*.32}deg) scale(${1+f*.0004})`,boxShadow:"0 0 80px #6bdcff18"}}>
 <div style={{position:"absolute",inset:42,borderRadius:"50%",border:"2px dashed #6bdcff45"}}/>
 <div style={{position:"absolute",inset:100,borderRadius:"50%",background:"radial-gradient(circle at 42% 40%,#f7c181,#ac582e 6%,#06101e 10%,#03070f 55%,#6bdcff44 56%,transparent 65%)"}}/>
 <div style={{position:"absolute",left:"50%",top:0,width:12,height:12,background:"#e4b27a",borderRadius:"50%"}}/></div>
 <div style={{position:"absolute",left:64,right:64,top:42,display:"flex",justifyContent:"space-between",fontSize:17,letterSpacing:5,color:"#79dfff"}}><span>MS / ENGINEERING UNIVERSE</span><span>CASE FILE {String(chapter+1).padStart(2,"0")}</span></div>
 <div style={{position:"absolute",left:80,top:180,width:760,opacity,transform:`translateY(${(1-entry)*32}px)`}}>
 <div style={{fontSize:19,color:"#79dfff",letterSpacing:4,fontWeight:700,marginBottom:25}}>{lines[chapter]}</div>
 {chapter===0?<div style={{fontSize:76,lineHeight:1.03,fontWeight:900,letterSpacing:-3,maxWidth:780}}>{displayTitle}</div>:chapter===1?<div style={{fontSize:37,lineHeight:1.25,fontWeight:600,maxWidth:760}}>{description.length>195?description.slice(0,192)+"...":description}</div>:<><div style={{fontSize:46,fontWeight:900,marginBottom:26}}>BUILT TO EXPLORE.</div><div style={{display:"flex",flexWrap:"wrap",gap:12,maxWidth:730}}>{tech.slice(0,7).map((x,i)=><span key={i} style={{fontSize:22,padding:"10px 15px",background:"#11253b",border:"1px solid #5dbbdf50",borderRadius:8}}>{x}</span>)}</div></>}
 </div>
 <div style={{position:"absolute",left:80,right:80,bottom:60,height:2,background:"#ffffff22"}}><div style={{width:`${clamp(f/(durationInFrames-1),0,1)*100}%`,height:2,background:"#79dfff"}}/></div>
 <div style={{position:"absolute",left:80,bottom:23,fontSize:14,color:"#94a9be",letterSpacing:2}}>INDEPENDENT PORTFOLIO / NOVEMBER 2026</div>
 </AbsoluteFill>
};
registerRoot(()=> <Composition id="ProjectTrailer" component={Trailer} durationInFrames={240} fps={24} width={1280} height={720} defaultProps={{title:"InterviewGuruji",category:"real-time-ai",description:"AI interview coaching",tech:["AI","JavaScript"]}}/>);
