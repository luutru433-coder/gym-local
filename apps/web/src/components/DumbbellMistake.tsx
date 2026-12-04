import { useState } from "react";
import type { TechniqueMark } from "@gym/contracts";
import { frameUrl } from "../lib/exercise-visuals";

const overlays = {
  elbow: {
    wrong: { guide: "M34 70V43L13 49", vi: "Xòe ngang vai", en: "Elbows flared" },
    right: { guide: "M36 73V43L23 66", vi: "Khép về 45°", en: "Tuck toward 45°" }
  },
  wrist: {
    wrong: { guide: "M51 39V74L39 42", vi: "Cổ tay lệch khuỷu", en: "Wrist off-line" },
    right: { guide: "M51 41V74H61", vi: "Cẳng tay thẳng đứng", en: "Vertical forearm" }
  },
  hip: {
    wrong: { guide: "M57 54V59 M54 54H60 M54 59H60", vi: "Mông rời ghế", en: "Hips lifted" },
    right: { guide: "M52 59H66", vi: "Mông chạm ghế", en: "Hips on bench" }
  }
};

export function DumbbellMistake({ mark, tone, locale, label, fallback }: {
  mark?: TechniqueMark; tone: "wrong" | "right"; locale: "vi" | "en"; label: string; fallback: React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  const kind = mark?.at === "hip" ? "hip" : mark?.angle?.[0] === "along" ? "elbow" : mark?.angle?.[0] === "fwd" ? "wrist" : undefined;
  if (!kind || failed) return fallback;
  const overlay = overlays[kind][tone];
  return <div style={{position:"relative",overflow:"hidden",borderRadius:10,background:"#191919",color:"white"}}>
    <img src={frameUrl(`exercise-reference-photos/chest_press__dumbbell/mistakes/${kind}-${tone}.webp`)} alt={label} onError={() => setFailed(true)} width="480" height="480" style={{display:"block",width:"100%",height:"auto"}} />
    <svg aria-hidden="true" viewBox="0 0 100 100" style={{position:"absolute",inset:0,width:"100%",height:"100%"}}>
      <path d={overlay.guide} fill="none" stroke="#171717" strokeWidth="2" />
      <path d={overlay.guide} fill="none" stroke={tone === "wrong" ? "#ff9b82" : "#99f5ba"} strokeWidth="1" strokeDasharray={kind === "hip" ? undefined : "2 1"} />
    </svg>
    <span style={{position:"absolute",bottom:0,left:0,right:0,background:"rgba(14,17,16,.91)",padding:"3px 2px",textAlign:"center",fontSize:12}}>{overlay[locale]}</span>
  </div>;
}
