import { useEffect, useState } from "react";
import { Check, Crosshair, X } from "lucide-react";
import { loadExerciseTechnique, TECHNIQUE_REFERENCE_SOURCES, type TechniqueGuide } from "@gym/catalog/technique";
import { TechniqueFigure } from "./TechniqueFigure";

export default function ExerciseTechnique({ variantId, locale }: { variantId: string; locale: "vi" | "en" }) {
  const [technique, setTechnique] = useState<TechniqueGuide>();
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
  const status = {
    draft: vi ? "Bản nháp · Chưa được chuyên gia độc lập thẩm định" : "Draft · Not independently reviewed",
    reviewed: vi ? "Nội dung đã rà soát" : "Reviewed guidance",
    deprecated: vi ? "Hướng dẫn đã ngừng cập nhật" : "Retired guidance"
  }[technique.reviewStatus];
  return (
    <details className="technique-section" onToggle={(event) => {
      setExpanded(event.currentTarget.open);
      if (!event.currentTarget.open) setShowMistakes(false);
    }}>
      <summary><Crosshair size={19} />{vi ? "Kỹ thuật chi tiết" : "Technique detail"}</summary>
      {expanded && <>
      <section className="technique-references" aria-label={vi ? "Nguồn tham khảo kỹ thuật" : "Technique references"}>
        <p><strong>{status}</strong></p>
        <p>{vi ? "Gym Local tự viết hướng dẫn và điều chỉnh cho từng dụng cụ. Các nguồn dưới đây hỗ trợ nguyên tắc động tác; họ không viết hoặc phê duyệt nội dung này." : "Gym Local wrote and adapted this guide for the equipment shown. These references support the movement principles; they did not write or approve this guide."}</p>
        <h4>{vi ? "Nguồn tham khảo kỹ thuật" : "Technique references"}</h4>
        <ul>{technique.references.map((reference) => (
          <li key={reference.section}><a href={reference.url} target="_blank" rel="noreferrer">{TECHNIQUE_REFERENCE_SOURCES[reference.source].name} — {reference.section}</a></li>
        ))}</ul>
      </section>
      <div className="technique-steps" role="tablist" aria-label={vi ? "Các pha của động tác" : "Movement phases"}>
        {steps.map((item, index) => <button type="button" role="tab" key={index} aria-selected={index === active} className={index === active ? "technique-step technique-step--active" : "technique-step"} onClick={() => setActive(index)}><span>{index + 1}</span>{item.title[locale]}</button>)}
      </div>
      <div className="technique-panel">
        <TechniqueFigure key={active} figure={step.figure} locale={locale} label={step.title[locale]} marks={step.cues.flatMap((cue, index) => cue.at || cue.angle ? [{ ...cue, badge: index + 1 }] : [])} />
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
