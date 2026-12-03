import { DumbbellRig } from "./DumbbellRig";
import type { ExerciseTechnique } from "@gym/contracts";
import { loadExerciseTechnique } from "@gym/catalog/technique";
import { useEffect, useId, useState } from "react";
import { frameUrl } from "../lib/exercise-visuals";

const stages = [
  { vi: ["Đặt tạ", "Tựa đầu mỗi tạ lên một bên đùi."], en: ["Set up", "Rest one end of each dumbbell on a thigh."], arrow: "M265 113 Q246 127 216 145" },
  { vi: ["Ngả lưng", "Nâng đùi hỗ trợ đưa tạ vào vị trí khi ngả lưng."], en: ["Tip back", "Use your thighs to guide the weights as you recline."], arrow: "M247 144 Q238 103 213 92" },
  { vi: ["Hạ tạ", "Đặt chân vững. Hạ tạ hai bên ngực, khuỷu chếch về hông."], en: ["Lower", "Plant your feet. Lower beside your chest with elbows angled toward your hips."], arrow: "M147 81 Q136 92 130 115" },
  { vi: ["Đẩy lên", "Đẩy hai tạ lên trên vai, giữ cổ tay thẳng."], en: ["Press", "Press both weights over your shoulders with straight wrists."], arrow: "M173 95 L173 42" }
];

export function DumbbellPressGuide({ assets, locale }: { assets: { path: string }[]; locale: "vi" | "en" }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const id = useId().replaceAll(":", "");
  const stage = stages[index];
  const [technique, setTechnique] = useState<ExerciseTechnique>();
  const [cueIndex, setCueIndex] = useState(0);
  useEffect(() => {
    let mounted = true;
    void loadExerciseTechnique("chest_press__dumbbell").then((data) => { if (mounted) setTechnique(data); });
    return () => { mounted = false; };
  }, []);
  // The seated and reclining frames precede the catalog technique's lying setup.
  const phase = index === 2 ? technique?.phases[0] : index === 3 ? technique?.phases[2] : undefined;
  const cue = phase?.cues[cueIndex];
  const tip = cue?.text[locale] ?? stage[locale][1];
  const anchors = index === 2 ? [[133, 124], [258, 96], [242, 67]] : [[119, 20], [124, 76], [131, 125]];
  const anchor = anchors[cueIndex];
  const changeStage = (next: number) => { setCueIndex(0); setIndex(next); };
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (index === stages.length - 1) setPlaying(false);
      else changeStage(index + 1);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [index, playing]);
  return <section aria-label={locale === "vi" ? "Hướng dẫn đẩy ngực với tạ đơn" : "Dumbbell press guide"}>
    {technique && <DumbbellRig path={assets[3].path} technique={technique} locale={locale} />}
    <details><summary>{locale === "vi" ? "Xem từng tư thế" : "View individual poses"}</summary>
    <div style={{ position: "relative", background: "#18191a", color: "white" }}>
      <svg viewBox="0 0 400 300" role="img" aria-label={tip} style={{ display: "block", width: "100%" }}>
        <image href={frameUrl(assets[index].path)} width="400" height="300" />
        <defs><marker id={id} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="3" markerHeight="3" orient="auto"><path d="M0 0 L8 4 L0 8Z" fill="#9dfac6" /></marker></defs>
        <path d={stage.arrow} fill="none" stroke="#9dfac6" strokeWidth="3" markerEnd={`url(#${id})`} />
        {cue && anchor && <g aria-hidden="true">
          <circle cx={anchor[0]} cy={anchor[1]} r="7" stroke="white" strokeWidth="1.4" fill="#184332" />
          <text x={anchor[0]} y={anchor[1]+3} fontSize="9" textAnchor="middle" fill="white">{cueIndex+1}</text>
        </g>}
      </svg>
      <strong style={{ position: "absolute", top: 6, left: 6, padding: "3px 7px", borderRadius: 5, background: "#13251f" }}>{index + 1}/4 · {stage[locale][0]}</strong>
      <span style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "4px 8px", background: "rgba(10, 23, 18, .92)", lineHeight: 1.3 }}>{tip}</span>
    </div>
    {phase && <div className="technique-steps" aria-label={locale === "vi" ? "Mẹo trên hình" : "On-image cues"}>
      {phase.cues.map((item, i) => <button key={item.text.en} type="button" aria-pressed={i === cueIndex} className={i === cueIndex ? "technique-step technique-step--active" : "technique-step"} onClick={() => { setPlaying(false); setCueIndex(i); }}>{locale === "vi" ? "Mẹo" : "Cue"} {i + 1}</button>)}
    </div>}
    <div style={{ display: "flex", flexWrap: "wrap", gap: 4, padding: 4 }}>
      {stages.map((item, i) => <button key={item.en[0]} type="button" style={{ flex: "1 1 auto", minHeight: 44 }} className={i === index ? "button button--primary" : "button"} aria-pressed={i === index} onClick={() => { setPlaying(false); changeStage(i); }}>{item[locale][0]}</button>)}
      <button type="button" style={{ minHeight: 44 }} className="button" onClick={() => { if (!playing && index === stages.length - 1) changeStage(0); setPlaying(!playing); }}>{playing ? (locale === "vi" ? "Tạm dừng" : "Pause") : (locale === "vi" ? "Phát" : "Play")}</button>
    </div>
    </details>
  </section>;
}
