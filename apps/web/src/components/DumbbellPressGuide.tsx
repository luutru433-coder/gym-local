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
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (index === stages.length - 1) setPlaying(false);
      else setIndex(index + 1);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [index, playing]);
  return <section aria-label={locale === "vi" ? "Hướng dẫn đẩy ngực với tạ đơn" : "Dumbbell press guide"}>
    <div style={{ position: "relative", background: "#18191a", color: "white" }}>
      <svg viewBox="0 0 400 300" role="img" aria-label={stage[locale][1]} style={{ display: "block", width: "100%" }}>
        <image href={frameUrl(assets[index].path)} width="400" height="300" />
        <defs><marker id={id} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="3" markerHeight="3" orient="auto"><path d="M0 0 L8 4 L0 8Z" fill="#9dfac6" /></marker></defs>
        <path d={stage.arrow} fill="none" stroke="#9dfac6" strokeWidth="3" markerEnd={`url(#${id})`} />
      </svg>
      <strong style={{ position: "absolute", top: 6, left: 6, padding: "3px 7px", borderRadius: 5, background: "#13251f" }}>{index + 1}/4 · {stage[locale][0]}</strong>
      <span style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "4px 8px", background: "rgba(10, 23, 18, .92)", lineHeight: 1.3 }}>{stage[locale][1]}</span>
    </div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 4, padding: 4 }}>
      {stages.map((item, i) => <button key={item.en[0]} type="button" style={{ flex: "1 1 auto", minHeight: 44 }} className={i === index ? "button button--primary" : "button"} aria-pressed={i === index} onClick={() => { setPlaying(false); setIndex(i); }}>{item[locale][0]}</button>)}
      <button type="button" style={{ minHeight: 44 }} className="button" onClick={() => { if (!playing && index === stages.length - 1) setIndex(0); setPlaying(!playing); }}>{playing ? (locale === "vi" ? "Tạm dừng" : "Pause") : (locale === "vi" ? "Phát" : "Play")}</button>
    </div>
  </section>;
}
