import React,{useEffect,useRef} from "react";
import {Scene,Group,PerspectiveCamera,WebGLRenderer,ShaderMaterial,BufferGeometry,BufferAttribute,Points,PointsMaterial,Mesh,MeshBasicMaterial,SphereGeometry,PlaneGeometry,TorusGeometry,OctahedronGeometry,DoubleSide,BackSide,AdditiveBlending,MathUtils} from "three";
import {cinematicMotion} from "./motion-state";
type Props={onReady:()=>void;onFailure:()=>void};
export default function UniverseScene({onReady,onFailure}:Props){
 const host=useRef<HTMLDivElement>(null),callbacks=useRef({onReady,onFailure});
 callbacks.current={onReady,onFailure};
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let renderer:WebGLRenderer|undefined,observer:ResizeObserver|undefined,frame=0,disposed=false,previous=0;
  const scene=new Scene(),camera=new PerspectiveCamera(46,1,.1,100),group=new Group(),orbital=new Group(),satellite=new Group();
  const geometries=new Set<BufferGeometry>(),materials=new Set<MeshBasicMaterial|PointsMaterial|ShaderMaterial>();
  const pointer={x:0,y:0};
  const mesh=(parent:Group,geometry:BufferGeometry,material:MeshBasicMaterial|ShaderMaterial)=>{
   geometries.add(geometry);materials.add(material);const item=new Mesh(geometry,material);parent.add(item);return item;
  };
  const basic=(color:string,options:ConstructorParameters<typeof MeshBasicMaterial>[0]={})=>new MeshBasicMaterial({color,...options});
  const handlePointer=(ev:PointerEvent)=>{const r=el.getBoundingClientRect();pointer.x=((ev.clientX-r.left)/Math.max(r.width,1))*2-1;pointer.y=-(((ev.clientY-r.top)/Math.max(r.height,1))*2-1);};
  const resetPointer=()=>{pointer.x=0;pointer.y=0};
  const fail=()=>{if(!disposed)callbacks.current.onFailure()};
  const lost=(ev:Event)=>{ev.preventDefault();cancelAnimationFrame(frame);fail()};
  const resume=()=>{cancelAnimationFrame(frame);previous=0;if(!document.hidden&&!disposed)frame=requestAnimationFrame(tick)};
  const resize=()=>{if(!renderer||disposed)return;const width=Math.max(el.clientWidth,1),height=Math.max(el.clientHeight,1);camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(width,height,false);};
  let shader:ShaderMaterial;
  function tick(now:number){
   if(disposed||!renderer||document.hidden)return;
   const delta=previous?Math.min((now-previous)/1000,.05):0;previous=now;
   try{
    shader.uniforms.uTime.value+=delta;const travel=cinematicMotion.enabled?cinematicMotion.progress:0;
    camera.position.z=MathUtils.damp(camera.position.z,7.8-travel*1.2,3,delta);
    camera.position.x=MathUtils.damp(camera.position.x,travel*.38,3,delta);camera.lookAt(0,0,0);
    group.rotation.y=MathUtils.damp(group.rotation.y,pointer.x*.3,3,delta);
    group.rotation.x=MathUtils.damp(group.rotation.x,pointer.y*.2,3,delta);
    satellite.rotation.z+=delta*.22;renderer.render(scene,camera);
    frame=requestAnimationFrame(tick);
   }catch{fail()}
  }
  try{
   renderer=new WebGLRenderer({alpha:true,antialias:false,powerPreference:"low-power"});
   renderer.setClearColor(0x000000,0);renderer.domElement.setAttribute("aria-hidden","true");el.appendChild(renderer.domElement);
   renderer.domElement.addEventListener("webglcontextlost",lost);
   scene.add(group);group.rotation.x=.1;camera.position.set(0,0,7.8);camera.lookAt(0,0,0);
   const points=new Float32Array(360);let seed=19;for(let i=0;i<points.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;points[i]=(seed/4294967296-.5)*11;}
   const pg=new BufferGeometry();pg.setAttribute("position",new BufferAttribute(points,3));geometries.add(pg);
   const pm=new PointsMaterial({color:"#a7dfff",size:.025,transparent:true,opacity:.6,sizeAttenuation:true});materials.add(pm);group.add(new Points(pg,pm));
   mesh(group,new SphereGeometry(1.14,48,32),basic("#02040a"));
   mesh(group,new SphereGeometry(1.14,48,32),basic("#e99951",{side:BackSide})).scale.setScalar(1.06);
   group.add(orbital);orbital.rotation.set(1.1,0,-.35);
   shader=new ShaderMaterial({
    uniforms:{uTime:{value:0}},
    vertexShader:"varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader:`varying vec2 vUv; uniform float uTime;
    void main(){vec2 p=vUv*2.0-1.0;float r=length(p);float a=atan(p.y,p.x);
    float band=smoothstep(.34,.43,r)*(1.0-smoothstep(.76,1.0,r));
    float flow=.6+.4*sin(r*65.0+a*3.0-uTime*1.2);
    float glow=exp(-pow((r-.47)*12.0,2.0));
    vec3 c=mix(vec3(.08,.65,.95),vec3(1.0,.49,.13),smoothstep(.38,.66,r));
    gl_FragColor=vec4(c*(flow+glow*.8),band*(.32+flow*.65));}`,
    transparent:true,side:DoubleSide,depthWrite:false,blending:AdditiveBlending
   });
   mesh(orbital,new PlaneGeometry(6.8,6.8),shader);
   mesh(orbital,new TorusGeometry(2.35,.013,8,96),basic("#5ea9cd",{transparent:true,opacity:.45}));
   mesh(orbital,new TorusGeometry(2.8,.009,6,96),basic("#73dcff",{transparent:true,opacity:.3}));
   orbital.add(satellite);
   mesh(satellite,new SphereGeometry(.075,16,12),basic("#c3f6ff")).position.set(2.35,0,0);
   mesh(satellite,new OctahedronGeometry(.11),basic("#f9c17c",{wireframe:true})).position.set(-2.8,0,0);
   observer=new ResizeObserver(resize);observer.observe(el);resize();renderer.render(scene,camera);
   el.addEventListener("pointermove",handlePointer);el.addEventListener("pointerleave",resetPointer);document.addEventListener("visibilitychange",resume);
   callbacks.current.onReady();resume();
  }catch{fail()}
  return()=>{
   disposed=true;cancelAnimationFrame(frame);observer?.disconnect();
   el.removeEventListener("pointermove",handlePointer);el.removeEventListener("pointerleave",resetPointer);document.removeEventListener("visibilitychange",resume);
   for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
   if(renderer){renderer.domElement.removeEventListener("webglcontextlost",lost);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}
  };
 },[]);
 return <div ref={host} style={{width:"100%",height:"100%"}}/>;
}
