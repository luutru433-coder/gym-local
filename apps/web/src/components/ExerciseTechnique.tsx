import { useEffect, useState } from "react";
import type { ExerciseTechnique as Technique } from "@gym/contracts";
import { Check, Crosshair, X } from "lucide-react";
import { loadExerciseTechnique } from "@gym/catalog/technique";
import { TechniqueFigure } from "./TechniqueFigure";

export default function ExerciseTechnique({ variantId, locale }: { variantId: string; locale: "vi" | "en" }) {
  const [technique, setTechnique] = useState<Technique>();
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [showMistakes, setShowMistakes] = useState(false);
  useEffect(() => {
    let current = true;
    void loadExerciseTechnique(variantId).then((loaded) => {
      if (current) setTechnique(loaded);
    });
    return () => {
      current = false;
    };
  }, [variantId]);
  if (!technique) return null;
  const steps = [technique.setup, ...technique.phases];
  const step = steps[Math.min(active, steps.length - 1)];
  const vi = locale === "vi";
  return (
    <details className="technique-section" onToggle={(event) => {
      setExpanded(event.currentTarget.open);
      if (!event.currentTarget.open) setShowMistakes(false);
    }}>
      <summary><Crosshair size={19} />{vi ? "Kỹ thuật chi tiết" : "Technique detail"}</summary>
      {expanded && <>
      <div className="technique-steps" role="tablist" aria-label={vi ? "Các pha của động tác" : "Movement phases"}>
        {steps.map((item, index) => <button type="button" role="tab" key={index} aria-selected={index === active} className={index === active ? "technique-step technique-step--active" : "technique-step"} onClick={() => setActive(index)}><span>{index + 1}</span>{item.title[locale]}</button>)}
      </div>
      <div className="technique-panel">
        <TechniqueFigure key={active} figure={step.figure} locale={locale} label={step.title[locale]} marks={step.cues.map((cue, index) => ({ ...cue, badge: index + 1 }))} />
        <ol className="technique-cues">{step.cues.map((cue, index) => <li key={index}><span>{index + 1}</span><p>{cue.text[locale]}</p></li>)}</ol>
      </div>
      <details onToggle={(event) => { event.stopPropagation(); setShowMistakes(event.currentTarget.open); }}>
      <summary>{vi ? "Lỗi thường gặp và cách sửa" : "Common mistakes and fixes"}</summary>
      {showMistakes && <div className="technique-mistakes">
        {technique.mistakes.map((mistake, index) => (
          <article key={index} className="technique-mistake">
            <h5>{mistake.title[locale]}</h5>
            <div className="technique-compare">
              {(["wrong", "right"] as const).map((tone) => {
                const wrong = tone === "wrong";
                const caption = wrong ? (vi ? "Sai" : "Wrong") : (vi ? "Đúng" : "Right");
                const label = caption + " · " + (wrong ? mistake.title[locale] : mistake.fix[locale]);
                const diagram = <TechniqueFigure figure={mistake[tone]} tone={tone} locale={locale} label={label} marks={mistake.mark ? [mistake.mark] : []} />;
                return <figure key={tone}>{diagram}<figcaption className={wrong ? "is-wrong" : "is-right"}>{wrong ? <X size={14} /> : <Check size={14} />}{caption}</figcaption></figure>;
              })}
            </div>
            <p><strong>{vi ? "Sửa:" : "Fix:"}</strong> {mistake.fix[locale]}</p>
          </article>
        ))}
      </div>}
      </details>
      </>}
    </details>
  );
}
