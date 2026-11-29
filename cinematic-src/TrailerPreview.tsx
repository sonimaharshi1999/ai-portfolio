import React,{useState} from "react";
const trailers:Record<string,string>={"InterviewGuruji":"interviewguruji.mp4"};
export function hasTrailer(title:string){return Object.prototype.hasOwnProperty.call(trailers,title)}
export function TrailerPreview({title}:{title:string}){
 const [playing,setPlaying]=useState(false),[failed,setFailed]=useState(false);
 if(!hasTrailer(title))return null;
 return <div className="trailer-preview"><div className="eyebrow">FEATURED / PROJECT TRAILER</div>{failed?<p role="status">Trailer unavailable. The project description and repository remain available.</p>:playing?<video controls autoPlay muted playsInline preload="none" aria-label={title+" cinematic trailer"} onError={()=>setFailed(true)}><source src={"./trailers/"+trailers[title]} type="video/mp4"/></video>:<button className="trailer-play" onClick={()=>setPlaying(true)}><span aria-hidden="true">▶</span><span>Play cinematic trailer<br/><small>10 seconds · silent motion graphics</small></span></button>}<p className="trailer-note">Visual overview generated from the project profile, not a recording of the product.</p></div>
}
