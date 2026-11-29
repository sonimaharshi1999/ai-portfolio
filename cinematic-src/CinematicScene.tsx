import React,{useEffect,useRef,useState,Suspense,lazy} from "react";
const UniverseScene=lazy(()=>import("./UniverseScene"));
class SceneBoundary extends React.Component<{children:React.ReactNode;onFailure:()=>void},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true}};componentDidCatch(){this.props.onFailure()}render(){return this.state.failed?null:this.props.children}}
export function CinematicScene(){
 const ref=useRef<HTMLDivElement>(null);
 const [eligible,setEligible]=useState(false),[visible,setVisible]=useState(true),[ready,setReady]=useState(false),[failed,setFailed]=useState(false);
 useEffect(()=>{const media=window.matchMedia("(min-width: 900px) and (prefers-reduced-motion: no-preference) and (pointer: fine)");const update=()=>{const mem=(navigator as Navigator&{deviceMemory?:number}).deviceMemory;setEligible(media.matches&&(mem===undefined||mem>=4)&&"WebGL2RenderingContext" in window)};update();media.addEventListener("change",update);return()=>media.removeEventListener("change",update)},[]);
 useEffect(()=>{const el=ref.current;if(!el)return;const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{rootMargin:"100px"});observer.observe(el);return()=>observer.disconnect()},[]);
 const enabled=eligible&&!failed&&visible;
 useEffect(()=>{if(!enabled)setReady(false)},[enabled]);
 const fail=()=>{setFailed(true);setReady(false)};
 return <><div ref={ref} className="universe-stage" aria-hidden="true">{enabled&&<SceneBoundary onFailure={fail}><Suspense fallback={null}><UniverseScene onReady={()=>setReady(true)} onFailure={fail}/></Suspense></SceneBoundary>}</div>{(!enabled||!ready)&&<div className="planet" aria-hidden="true"><div className="ring r1"/><div className="ring r2"/><div className="core"/></div>}<div className="scene-label" aria-hidden="true">{enabled&&ready?"ORBITAL SIMULATION / 3D":"ORBITAL SIMULATION / LITE"}</div></>
}
