import React,{useEffect,useMemo,useRef} from "react";
import {Canvas,useFrame} from "@react-three/fiber";
import * as THREE from "three";
import {cinematicMotion} from "./motion-state";
type Props={onReady:()=>void;onFailure:()=>void};
function OrbitSystem(){
 const group=useRef<THREE.Group>(null);
 const satellite=useRef<THREE.Group>(null);
 const shader=useMemo(()=>new THREE.ShaderMaterial({
  uniforms:{uTime:{value:0}},
  vertexShader:"varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
  fragmentShader:`varying vec2 vUv; uniform float uTime;
  void main(){vec2 p=vUv*2.0-1.0;float r=length(p);float a=atan(p.y,p.x);
  float band=smoothstep(.34,.43,r)*(1.0-smoothstep(.76,1.0,r));
  float flow=.6+.4*sin(r*65.0+a*3.0-uTime*1.2);
  float glow=exp(-pow((r-.47)*12.0,2.0));
  vec3 c=mix(vec3(.08,.65,.95),vec3(1.0,.49,.13),smoothstep(.38,.66,r));
  gl_FragColor=vec4(c*(flow+glow*.8),band*(.32+flow*.65));}`,
  transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending
 }),[]);
 useEffect(()=>()=>shader.dispose(),[shader]);
 const points=useMemo(()=>{const a=new Float32Array(360);let seed=19;for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;a[i]=(seed/4294967296-.5)*11;}return a;},[]);
 useFrame((state,delta)=>{shader.uniforms.uTime.value+=Math.min(delta,.05);const travel=cinematicMotion.enabled?cinematicMotion.progress:0;state.camera.position.z=THREE.MathUtils.damp(state.camera.position.z,7.8-travel*1.2,3,delta);state.camera.position.x=THREE.MathUtils.damp(state.camera.position.x,travel*.38,3,delta);state.camera.lookAt(0,0,0);if(group.current){group.current.rotation.y=THREE.MathUtils.damp(group.current.rotation.y,state.pointer.x*.3,3,delta);group.current.rotation.x=THREE.MathUtils.damp(group.current.rotation.x,state.pointer.y*.2,3,delta);}if(satellite.current)satellite.current.rotation.z+=Math.min(delta,.05)*.22;});
 return <group ref={group} rotation={[.1,0,0]}>
  <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[points,3]}/></bufferGeometry><pointsMaterial color="#a7dfff" size={.025} transparent opacity={.6} sizeAttenuation/></points>
  <mesh><sphereGeometry args={[1.14,48,32]}/><meshBasicMaterial color="#02040a"/></mesh>
  <mesh scale={1.06}><sphereGeometry args={[1.14,48,32]}/><meshBasicMaterial color="#e99951" side={THREE.BackSide}/></mesh>
  <group rotation={[1.1,0,-.35]}>
   <mesh material={shader}><planeGeometry args={[6.8,6.8]}/></mesh>
   <mesh><torusGeometry args={[2.35,.013,8,96]}/><meshBasicMaterial color="#5ea9cd" transparent opacity={.45}/></mesh>
   <mesh><torusGeometry args={[2.8,.009,6,96]}/><meshBasicMaterial color="#73dcff" transparent opacity={.3}/></mesh>
   <group ref={satellite}><mesh position={[2.35,0,0]}><sphereGeometry args={[.075,16,12]}/><meshBasicMaterial color="#c3f6ff"/></mesh><mesh position={[-2.8,0,0]}><octahedronGeometry args={[.11]}/><meshBasicMaterial color="#f9c17c" wireframe/></mesh></group>
  </group>
 </group>
}
export default function UniverseScene({onReady,onFailure}:Props){
 const cleanup=useRef<()=>void>(()=>{});
 useEffect(()=>()=>cleanup.current(),[]);
 return <Canvas camera={{position:[0,0,7.8],fov:46}} dpr={[1,1.5]} gl={{alpha:true,antialias:false,powerPreference:"low-power"}} fallback={null} onCreated={({gl})=>{gl.setClearColor(0x000000,0);const el=gl.domElement;const lost=(ev:Event)=>{ev.preventDefault();onFailure()};el.addEventListener("webglcontextlost",lost);cleanup.current=()=>el.removeEventListener("webglcontextlost",lost);onReady();}}><OrbitSystem/></Canvas>
}
