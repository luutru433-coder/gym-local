import { lazy, Suspense, useEffect, useId, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { ExerciseAnimation as ExerciseAnimationContent, MuscleGroup } from "@gym/contracts";
import { BackArtwork, FrontArtwork } from "./BodyArtwork";
import { frameUrl, muscleLabels } from "../lib/exercise-visuals";

const ExercisePackImage = lazy(() => import("./ExercisePackImage"));

const bodyRegions: Record<MuscleGroup, string[]> = {
  chest: ["chest"],
  back: ["lats", "middle back", "traps", "lower back"],
  shoulders: ["shoulders"],
  biceps: ["biceps"],
  triceps: ["triceps"],
  quadriceps: ["quadriceps"],
  hamstrings: ["hamstrings"],
  glutes: ["glutes"],
  calves: ["calves"],
  core: ["abdominals", "obliques"],
  forearms: ["forearms"],
  full_body: ["chest", "lats", "middle back", "traps", "lower back", "shoulders", "biceps", "triceps", "quadriceps", "hamstrings", "glutes", "calves", "abdominals", "obliques", "forearms"]
};

const regionsFor = (muscles: MuscleGroup[]) => [...new Set(muscles.flatMap((muscle) => bodyRegions[muscle]))];

export function MuscleMap({ primaryMuscles, secondaryMuscles, title }: { primaryMuscles: MuscleGroup[]; secondaryMuscles: MuscleGroup[]; title: string }) {
  const idPrefix = `muscle-map-${useId().replaceAll(":", "")}`;
  const primary = regionsFor(primaryMuscles);
  const secondary = regionsFor(secondaryMuscles).filter((region) => !primary.includes(region));
  return (
    <svg className="muscle-map" viewBox="0 0 1320.92 1206.46" fill="none" role="img" aria-label={title}>
      <FrontArtwork idPrefix={idPrefix} primaryMuscles={primary} secondaryMuscles={secondary} />
      <g transform="translate(660.46 0)"><BackArtwork idPrefix={idPrefix} primaryMuscles={primary} secondaryMuscles={secondary} /></g>
    </svg>
  );
}

function prefersReducedMotion() {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ExerciseAnimation({ animation, variantId = animation?.variantId, exerciseName = "", primaryMuscles, secondaryMuscles, locale, compact = false }: {
  animation?: ExerciseAnimationContent;
  variantId?: string;
  exerciseName?: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  locale: "vi" | "en";
  compact?: boolean;
}) {
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [step, setStep] = useState(0);
  const [hasPackImage, setHasPackImage] = useState(false);
  const [showMuscles, setShowMuscles] = useState(false);
  const vi = locale === "vi";
  // Never show a different setup as a substitute, even if a caller passes one.
  const demo = animation?.match === "exact" && animation.variantId === variantId ? animation : undefined;
  const frames = !hasPackImage ? demo?.frames ?? [] : [];
  const sequence = frames.length > 2 ? [...frames.keys(), ...[...frames.keys()].slice(1, -1).reverse()] : [...frames.keys()];
  const activeFrame = sequence.length ? sequence[step % sequence.length] : 0;
  const frameDuration = demo?.frameDurationMs;

  useEffect(() => {
    if (!playing || sequence.length < 2 || !frameDuration) return;
    const timer = window.setInterval(() => setStep((current) => current + 1), frameDuration);
    return () => window.clearInterval(timer);
  }, [frameDuration, playing, sequence.length]);

  const names = (muscles: MuscleGroup[]) => muscles.map((muscle) => muscleLabels[muscle][locale]).join(", ");
  const muscleTitle = `${vi ? "Cơ chính" : "Primary"}: ${names(primaryMuscles)}${secondaryMuscles.length ? `; ${vi ? "cơ phụ" : "secondary"}: ${names(secondaryMuscles)}` : ""}`;

  return (
    <div className={compact ? "exercise-animation exercise-animation--compact" : "exercise-animation"}>
      {variantId && <Suspense fallback={null}><ExercisePackImage key={variantId} variantId={variantId} exerciseName={exerciseName || demo?.shownExercise[locale] || ""} locale={locale} onImageAvailabilityChange={setHasPackImage} /></Suspense>}
      {frames.length > 0 && demo ? <figure className="exercise-animation__demo">
        <div className="exercise-animation__figure" data-testid="exercise-animation" data-frame={activeFrame + 1} data-playing={playing}>
          {frames.map((frame, index) => <img key={frame} src={frameUrl(frame)} alt={index === 0 ? `${vi ? "Minh họa" : "Illustration"}: ${demo.shownExercise[locale]}` : ""} className={index === activeFrame ? "is-active" : ""} draggable={false} />)}
          {frames.length > 1 && <button type="button" className="exercise-animation__toggle" onClick={() => setPlaying((current) => !current)} aria-label={playing ? (vi ? "Tạm dừng hoạt ảnh" : "Pause animation") : (vi ? "Phát hoạt ảnh" : "Play animation")}>
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>}
          {frames.length > 1 && <div className="exercise-animation__dots" aria-hidden="true">{frames.map((frame, index) => <span key={frame} className={index === activeFrame ? "is-active" : ""} />)}</div>}
        </div>
        <figcaption>
          <span>{frames.length === 1 ? (vi ? "Tư thế giữ offline" : "Offline hold position") : (vi ? "Hoạt ảnh offline · đúng dụng cụ" : "Offline animation · matching equipment")}</span>
          <strong>{demo.shownExercise[locale]}</strong>
          <small>{vi ? "Hình vẽ: Bryl Lim / Everkinetic, CC BY-SA 4.0" : "Artwork: Bryl Lim / Everkinetic, CC BY-SA 4.0"}</small>
        </figcaption>
      </figure> : !hasPackImage && <p className="exercise-animation__unavailable">{vi ? "Chưa có minh họa phù hợp cho biến thể này. Xem hướng dẫn chữ bên dưới." : "No matching illustration for this variation yet. Follow the written instructions below."}</p>}
      <details className="exercise-animation__muscle-details" onToggle={(event) => setShowMuscles(event.currentTarget.open)}>
        <summary>{vi ? "Nhóm cơ tác động" : "Muscles worked"} · {names(primaryMuscles)}</summary>
        {showMuscles && <div className="exercise-animation__muscles">
          <MuscleMap primaryMuscles={primaryMuscles} secondaryMuscles={secondaryMuscles} title={muscleTitle} />
          <ul>
            <li><i className="legend legend--primary" />{names(primaryMuscles)}</li>
            {secondaryMuscles.length ? <li><i className="legend legend--secondary" />{names(secondaryMuscles)}</li> : null}
          </ul>
        </div>}
      </details>
    </div>
  );
}
