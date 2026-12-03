import { useLayoutEffect, useRef, useState } from "react";
import type { TechniqueFigure } from "@gym/contracts";
import type { Joints, Point } from "@gym/catalog/technique";

type V = [number, number, number];
const ivory: V = [.88, .84, .76], chest: V = [.87, .39, .29], shorts: V = [.26, .31, .35], iron: V = [.29, .36, .41];
const silver: V = [.74, .8, .83];
const unit = (v: V): V => { const n = Math.hypot(...v) || 1; return [v[0]/n,v[1]/n,v[2]/n]; };
const cross = (a: V,b: V): V => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

function makeRenderer() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return;
  const program = gl.createProgram()!;
  const shader = (type: number, code: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s,code); gl.compileShader(s); gl.attachShader(program,s); gl.deleteShader(s);
  };
  shader(gl.VERTEX_SHADER, `attribute vec3 point, normal;
    uniform mat3 basis, lightingBasis; uniform vec3 center; uniform vec4 box; varying vec3 n;
    void main(){vec3 v=basis*point+center;gl_Position=vec4(2.0*(v.x-box.x)/box.z-1.0,1.0-2.0*(v.y-box.y)/box.w,-v.z/160.0,1.0);n=lightingBasis*normal;}`);
  shader(gl.FRAGMENT_SHADER,`precision mediump float; varying vec3 n;uniform vec3 color;
    void main(){vec3 N=normalize(n);float d=max(0.0,dot(N,normalize(vec3(-0.45,-0.65,0.9))));
    float h=pow(max(0.0,dot(N,normalize(vec3(-0.2,-0.35,1.0)))),24.0);
    gl_FragColor=vec4(color*(0.42+0.65*d)+vec3(0.15*h),1.0);}`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const loc = (name: string) => gl.getUniformLocation(program,name);
  const basis=loc("basis"), normals=loc("lightingBasis"), center=loc("center"), color=loc("color"), box=loc("box");
  const vertices: number[]=[];
  function spherePoint(i:number,j:number) {
    const lat=Math.PI*i/20, lon=2*Math.PI*j/32;
    const p=[Math.sin(lat)*Math.cos(lon),Math.cos(lat),Math.sin(lat)*Math.sin(lon)];
    vertices.push(...p,...p);
  }
  for(let i=0;i<20;i++) for(let j=0;j<32;j++) {
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) spherePoint(i+a,j+b);
  }
  const sphereCount=vertices.length/6;
  // Cylinder axis is local Y. Flat faces keep the hexagonal dumbbell heads recognizable.
  for(let j=0;j<6;j++) {
    const a=j*Math.PI/3,b=(j+1)*Math.PI/3,mid=(a+b)/2;
    for(const [angle,y] of [[a,-1],[a,1],[b,1],[a,-1],[b,1],[b,-1]])
      vertices.push(Math.cos(angle),y,Math.sin(angle),Math.cos(mid),0,Math.sin(mid));
    for(const y of [-1,1]) vertices.push(0,y,0,0,y,0, Math.cos(a),y,Math.sin(a),0,y,0, Math.cos(b),y,Math.sin(b),0,y,0);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  for(const [name,offset] of [["point",0],["normal",12]] as const) {
    const attr=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,3,gl.FLOAT,false,24,offset);
  }
  gl.enable(gl.DEPTH_TEST);
  return function render(target: HTMLCanvasElement, figure: TechniqueFigure, j: Joints) {
    if(gl.isContextLost()) return false;
    const bounds=figure.box ?? [0,0,200,170];
    const width=Math.max(320,Math.min(960,Math.round(target.clientWidth*(window.devicePixelRatio || 1))));
    const height=Math.round(width*bounds[3]/bounds[2]);
    if(canvas.width!==width || canvas.height!==height){canvas.width=width;canvas.height=height;}
    gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform4fv(box,bounds);
    const part=(at:V,axis:V,r:V,tint:V,hex=false) => {
      const y=unit(axis), x=unit(cross(y,Math.abs(y[2])>.9?[0,1,0]:[0,0,1])), z=cross(x,y);
      const axes=[x,y,z];
      gl.uniformMatrix3fv(basis,false,axes.flatMap((v,i)=>v.map(n=>n*r[i])));
      gl.uniformMatrix3fv(normals,false,axes.flatMap((v,i)=>v.map(n=>n/r[i])));
      gl.uniform3fv(center,at);gl.uniform3fv(color,tint);
      gl.drawArrays(gl.TRIANGLES,hex?sphereCount:0,hex?vertices.length/6-sphereCount:sphereCount);
    };
    const pt=(p:Point,z:number):V=>[p[0],p[1],z];
    const limb=(a:V,b:V,r:number,depth:number,tint:V) => {
      const axis:V=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
      part([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],axis,[r,Math.hypot(...axis)/2+r*.55,depth],tint);
    };
    const top=figure.view==="top";
    for(const [x,y,w,h] of figure.pads ?? []) part([x+w/2,y+h/2,-26],[0,1,0],[w/2,h/2,5],iron,true);
    limb(pt(j.hip,0),pt(j.shoulder,0),top?14:7.6,top?8:15,ivory);
    part(pt(j.hip,1),[0,1,0],top?[11,10,8]:[10,8,14],shorts);
    for(const sign of [-1,1]) {
      const suffix=top && sign<0?"2":"";
      const shoulder=j["shoulder"+(suffix||"1")], hip=j["hip"+(suffix||"1")];
      const elbow=j["elbow"+suffix],wrist=j["wrist"+suffix],knee=j["knee"+suffix],ankle=j["ankle"+suffix];
      const depth=top?3:sign*13;
      limb(pt(shoulder,depth),pt(elbow,depth+3),4.6,4.8,ivory);
      limb(pt(elbow,depth+3),pt(wrist,top?20:depth+5),3.7,3.8,ivory);
      part(pt(shoulder,depth),[0,1,0],[5.7,5.4,5.4],ivory);
      limb(pt(hip,top?0:sign*7),pt(knee,depth),6.1,5.9,ivory);
      limb(pt(knee,depth),pt(ankle,depth),4.1,4.2,ivory);
      limb(pt(ankle,depth),pt(j["toe"+suffix],depth),2.5,3.4,ivory);
      const pec:V=top?[j.shoulder[0]+sign*7,j.shoulder[1]+6,7]:[j.shoulder[0]+7,j.shoulder[1]-5,sign*6];
      part(pec,[0,1,0],top?[7.4,8,3.8]:[11,6.1,7.8],chest);
      const handZ=top?23:depth+5;
      part(pt(wrist,handZ),[0,1,0],[3.7,4.6,3.7],ivory);
      const axis:V=top?[1,0,.12]:[.22,-.08,1];
      part(pt(wrist,handZ),axis,[1.5,8,1.5],silver,true);
      const dir=unit(axis);
      for(const end of [-1,1]) part([wrist[0]+dir[0]*7*end,wrist[1]+dir[1]*7*end,handZ+dir[2]*7*end],axis,[5.6,2.5,5.6],iron,true);
    }
    limb(pt(j.shoulder,0),pt(j.head,0),4.4,4.6,ivory);
    part(pt(j.head,1),top?[0,1,0]:[1,0,0],[7.5,10,7.5],ivory);
    const ctx=target.getContext("2d"); if(!ctx)return false;
    if(target.width!==width || target.height!==height){target.width=width;target.height=height;}
    ctx.clearRect(0,0,width,height);ctx.drawImage(canvas,0,0);return true;
  };
}

let shared: ReturnType<typeof makeRenderer>;
export function TechniqueBody3D({ figure, joints, onUnavailable }: { figure: TechniqueFigure; joints: Joints; onUnavailable: () => void }) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const [size,setSize]=useState(0);
  useLayoutEffect(()=>{
    if(!canvas.current)return;
    const observer=new ResizeObserver(()=>setSize(canvas.current?.clientWidth ?? 0));observer.observe(canvas.current);
    return ()=>observer.disconnect();
  },[]);
  useLayoutEffect(()=>{
    shared ??= makeRenderer();
    if(!canvas.current || !shared?.(canvas.current,figure,joints)) onUnavailable();
  },[figure,joints,size,onUnavailable]);
  return <canvas ref={canvas} aria-hidden="true" style={{ display:"block", width:"100%",height:"100%" }} />;
}
