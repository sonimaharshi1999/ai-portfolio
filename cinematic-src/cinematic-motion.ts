import {useEffect} from "react";
import {cinematicMotion} from "./motion-state";

export function useCinematicMotion(){
 useEffect(()=>{
  const preference=window.matchMedia("(min-width: 900px) and (prefers-reduced-motion: no-preference)");
  let disposed=false,loading=false,cleanup:(()=>void)|undefined;
  const setup=async()=>{
   if(!preference.matches||loading||cleanup||disposed)return;
   loading=true;
   try{
    const [{default:gsap},{ScrollTrigger}]=await Promise.all([import("gsap"),import("gsap/ScrollTrigger")]);
    if(disposed)return;
    gsap.registerPlugin(ScrollTrigger);
    const media=gsap.matchMedia();
    media.add(preference.media,()=>{
     const hero=document.querySelector<HTMLElement>(".hero");
     if(!hero)return;
     cinematicMotion.enabled=true;
     const timeline=gsap.timeline({scrollTrigger:{
      trigger:hero,start:"top top",end:"bottom top",scrub:.6,
      onUpdate:self=>{cinematicMotion.progress=self.progress},
     }});
     timeline.to(".hero-content",{y:72,scale:.96,ease:"none"},0)
      .to(".stars",{y:48,ease:"none"},0)
      .to(".universe-stage",{xPercent:6,scale:1.1,ease:"none"},0)
      .to(".hero-caption",{y:-20,opacity:.25,ease:"none"},0);
     const fallback=hero.querySelector(".planet");
     if(fallback)timeline.to(fallback,{x:50,ease:"none"},0);
     gsap.utils.toArray<HTMLElement>(".section").forEach(section=>{
      const headings=section.querySelectorAll(":scope > .eyebrow, :scope > h2");
      if(headings.length)gsap.from(headings,{y:22,opacity:.78,duration:.72,stagger:.12,ease:"power2.out",
       scrollTrigger:{trigger:section,start:"top 85%",once:true}});
     });
     let frame=0;
     const observer=new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>ScrollTrigger.refresh())});
     observer.observe(hero);
     const catalog=document.querySelector("#catalog");if(catalog)observer.observe(catalog);
     return()=>{observer.disconnect();cancelAnimationFrame(frame);cinematicMotion.enabled=false;cinematicMotion.progress=0;};
    });
    cleanup=()=>media.revert();
   }catch(error){console.warn("Cinematic scroll effects unavailable; using static layout.",error)}
   finally{loading=false}
  };
  preference.addEventListener("change",setup);
  void setup();
  return()=>{disposed=true;preference.removeEventListener("change",setup);cleanup?.();cinematicMotion.enabled=false;cinematicMotion.progress=0};
 },[]);
}
