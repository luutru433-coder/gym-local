import { useEffect, useId, useState } from "react";
import type { ExerciseTechnique } from "@gym/contracts";
import { blendPose, measureAngle, resolvePose, shownAngle } from "@gym/catalog/technique";
import type { Point } from "@gym/catalog/technique";
import { frameUrl } from "../lib/exercise-visuals";

// Pixel-space bind pose for the original 720 × 538 oblique render. Every mask
// samples that same texture, including the hands already gripping the weights.
const arms = [
  {
    shoulder: [336, 210], elbow: [344, 148], wrist: [351, 59],
    upper: "M314 215 Q317 181 325 155 Q328 143 342 140 Q357 138 361 153 Q366 180 357 216 Q338 228 314 215Z",
    fore: "M326 151 Q323 128 331 99 L339 58 Q350 50 359 61 Q363 100 367 121 Q369 144 356 155 Q337 166 326 151Z",
    grip: "M289 24 L299 14 322 15 333 26 337 31 Q350 20 363 30 L371 14 391 13 399 24 398 54 390 65 367 65 362 55 Q357 68 339 65 L335 57 326 69 299 70 289 58Z",
    projection: 1.04
  },
  {
    shoulder: [219, 246], elbow: [222, 157], wrist: [221, 65],
    upper: "M202 252 Q194 221 201 192 L204 162 Q205 148 219 147 Q236 144 242 158 Q249 193 244 226 Q242 249 234 259 Q214 268 202 252Z",
    fore: "M203 164 Q193 141 200 108 L208 64 Q220 53 231 63 Q233 89 241 119 Q248 147 234 165 Q220 175 203 164Z",
    grip: "M161 30 L174 12 199 12 211 22 216 28 Q231 16 244 29 L247 13 258 10 272 16 273 54 262 68 239 69 232 59 Q226 72 210 70 L205 61 198 71 174 73 162 63Z",
    projection: .74
  }
] satisfies { shoulder: Point; elbow: Point; wrist: Point; upper: string; fore: string; grip: string; projection: number }[];

function skin(a: Point, b: Point, joint: Point, end: Point) {
  const dx=b[0]-a[0], dy=b[1]-a[1], bind=Math.hypot(dx,dy);
  const x=dx/bind, y=dy/bind, vx=(end[0]-joint[0])/bind, vy=(end[1]-joint[1])/bind;
  const stretch=Math.hypot(vx,vy);
  const m=vx*x+vy*y/stretch, n=vy*x-vx*y/stretch;
  const o=vx*y-vy*x/stretch, p=vy*y+vx*x/stretch;
  return `matrix(${m} ${n} ${o} ${p} ${joint[0]-m*a[0]-o*a[1]} ${joint[1]-n*a[0]-p*a[1]})`;
}

const duration = 6400;
export function DumbbellRig({ path, technique, locale }: { path: string; technique: ExerciseTechnique; locale: "vi" | "en" }) {
  const prefix=useId().replaceAll(":","");
  const [time,setTime]=useState(0);
  const [playing,setPlaying]=useState(false);
  useEffect(()=>{
    if(!playing)return;
    let frame=0, previous=0;
    const tick=(now:number)=>{
      const elapsed=previous ? Math.min(now-previous,100) : 0;
      previous=now;setTime(t=>(t+elapsed)%duration);frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[playing]);
  const lower=time<2700, bottom=time>=2700 && time<3600, press=time>=3600 && time<5900;
  const phase=lower?technique.phases[0]:bottom?technique.phases[1]:press?technique.phases[2]:technique.setup;
  const raw=lower?1-time/2700:bottom?0:press?(time-3600)/2300:1;
  const progress=raw*raw*(3-2*raw);
  // Use the catalog's complete side-view press for both halves of the rep;
  // lowering traverses the same pose track in reverse without a camera cut.
  const track=technique.phases[2].figure;
  const joints=resolvePose(blendPose(track.poses[0],track.poses[track.poses.length-1],progress),track.view);
  const flex=shownAngle(measureAngle(joints,["shoulder","elbow","wrist"]));
  const original=resolvePose(track.poses[track.poses.length-1],track.view);
  const rig=arms.map(arm=>{
    const project=(a:Point,b:Point,from:Point,to:Point,bind:Point):Point=>{
      const length=Math.hypot(to[0]-from[0],to[1]-from[1]);
      const scale=length/Math.hypot(bind[0],bind[1]);
      return [to[0]+((b[0]-a[0])-bind[0])*scale*arm.projection,to[1]+((b[1]-a[1])-bind[1])*scale];
    };
    const elbow=project(joints.shoulder,joints.elbow,arm.shoulder,arm.elbow,[original.elbow[0]-original.shoulder[0],original.elbow[1]-original.shoulder[1]]);
    const fore=project(joints.elbow,joints.wrist,arm.elbow,arm.wrist,[original.wrist[0]-original.elbow[0],original.wrist[1]-original.elbow[1]]);
    const wrist:Point=[fore[0]+elbow[0]-arm.elbow[0],fore[1]+elbow[1]-arm.elbow[1]];
    return {...arm,e:elbow,w:wrist};
  });
  const near=rig[1], vi=locale==="vi", cue=phase.cues[0].text[locale];
  const translate=(a:Point,b:Point)=>`translate(${b[0]-a[0]} ${b[1]-a[1]})`;
  const ray=(a:Point,b:Point,r:number):Point=>{
    const d=Math.hypot(b[0]-a[0],b[1]-a[1]);return [a[0]+r*(b[0]-a[0])/d,a[1]+r*(b[1]-a[1])/d];
  };
  const reference:Point=bottom ? [near.e[0]+65,near.e[1]] : near.shoulder;
  const start=ray(near.e,reference,25),end=ray(near.e,near.w,25);
  const angle=bottom ? shownAngle(measureAngle(joints,["fwd","elbow","wrist"])) : flex;
  const sweep=(start[0]-near.e[0])*(end[1]-near.e[1])-(start[1]-near.e[1])*(end[0]-near.e[0])>0?1:0;
  const angleLabel=bottom?(vi?"Cẳng tay / sàn":"Forearm / floor"):(vi?"Góc khuỷu":"Elbow angle");
  return <section aria-label={vi?"Chuyển động với tạ đơn":"Dumbbell press motion"}>
    <svg viewBox="0 0 720 538" style={{display:"block",width:"100%"}} role="img" aria-label={phase.title[locale]} data-rig-phase={phase.title.en}>
      <defs>
        <image id={prefix+"art"} href={frameUrl(path)} width="720" height="538" />
        {rig.map((arm,i)=>["upper","fore","grip"].map(key=><clipPath key={i+key} id={prefix+i+key}><path d={arm[key as "upper"|"fore"|"grip"]}/></clipPath>))}
        <linearGradient id={prefix+"wall"} x2="0" y2="1"><stop stopColor="#1e1e1e"/><stop offset="1" stopColor="#252525"/></linearGradient>
        <marker id={prefix+"arrow"} orient="auto" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="3" markerHeight="3"><path d="M0 0L8 4 0 8Z" fill="#83f4bd"/></marker>
      </defs>
      <use href={"#"+prefix+"art"}/>
      <path fill={`url(#${prefix}wall)`} d="M154 4H405V205L362 216Q342 204 316 205Q274 205 244 220Q222 211 199 213L154 211Z"/>
      {rig.map((arm,i)=><g key={i}>
        {([["upper",skin(arm.shoulder,arm.elbow,arm.shoulder,arm.e)],["fore",skin(arm.elbow,arm.wrist,arm.e,arm.w)],["grip",translate(arm.wrist,arm.w)]] as const).map(([key,transform])=><g key={key} transform={transform}><use href={"#"+prefix+"art"} clipPath={`url(#${prefix+i+key})`}/></g>)}
      </g>)}
      <g stroke="#8afac4" fill="none" strokeWidth="3">
        <path d={`M${reference} L${near.e} L${near.w}`} opacity=".6" strokeDasharray="5 6"/>
        <path d={`M${start} A25 25 0 0 ${sweep} ${end}`}/>
        <circle cx={near.e[0]} cy={near.e[1]} r="5" fill="#174330"/>
        <path d={`M${near.w[0]+62} ${near.w[1]+12} l${lower?8:-8} ${lower?37:-37}`} markerEnd={`url(#${prefix}arrow)`}/>
      </g>
      <text x={near.e[0]+16} y={near.e[1]+24} fill="white" stroke="#14241b" strokeWidth="5" paintOrder="stroke" fontSize="22">{angle}°</text>
      <text x="18" y="36" fill="white" stroke="#14241b" strokeWidth="5" paintOrder="stroke" fontSize="22">{angleLabel}</text>
    </svg>
    <p style={{margin:"0",padding:8}}><b>{phase.title[locale]}</b> · {cue}</p>
    <div style={{display:"flex",alignItems:"center",gap:8,padding:6}}>
      <button type="button" className="button button--primary" onClick={()=>setPlaying(!playing)}>{playing?(vi?"Tạm dừng":"Pause"):(vi?"Phát chuyển động":"Play movement")}</button>
      <input aria-label={vi?"Vị trí trong lần đẩy":"Repetition position"} type="range" min="0" max={duration-1} value={Math.round(time)} onChange={e=>{setPlaying(false);setTime(Number(e.target.value));}} style={{minWidth:0,flex:1}}/>
    </div>
  </section>;
}
