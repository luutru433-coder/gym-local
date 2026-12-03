import { DumbbellPressGuide } from "./DumbbellPressGuide";
import { lazy, Suspense, useEffect, useId, useState } from "react";
import { getExerciseReferencePhotos } from "@gym/catalog";
import { Pause, Play } from "lucide-react";
import type { ExerciseAnimation as ExerciseAnimationContent, MuscleGroup } from "@gym/contracts";
import { BackArtwork, FrontArtwork } from "./BodyArtwork";
import { frameUrl, muscleLabels } from "../lib/exercise-visuals";

const ExerciseTechnique = lazy(() => import("./ExerciseTechnique"));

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

function ChestPressOverhead({ path, band, locale }: { path: string; band: boolean; locale: "vi" | "en" }) {
  const vi = locale === "vi";
  const title = vi ? "Nhìn từ trên · Khi hạ tay" : "Overhead view · Lowered position";
  const elbow = vi ? "Khuỷu chếch về hông" : "Angle elbows toward hips";
  const target = band
    ? (vi ? "Tay cầm hai bên ngực" : "Handles beside chest")
    : (vi ? "Hạ thanh về giữa ngực" : "Lower bar to mid-chest");
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label={`${title}. ${elbow}. ${target}.`} style={{ display: "block", width: "100%", maxWidth: 680, margin: "0 auto" }}>
      <image href={frameUrl(path)} width="400" height="300" />
      <g fill="none" stroke="#08705a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M135 107 L84 197 M135 107 L135 199" strokeDasharray="4 4" />
        <path d="M135 142 Q124 142 118 137 M84 197 L61 226 L61 243" />
        <path d={band ? "M316 154 L344 111 L344 56" : "M206 161 L243 161 L306 77 L306 56"} />
      </g>
      <circle cx={band ? 316 : 206} cy={band ? 154 : 161} r="4" fill="#08705a" stroke="white" strokeWidth="1.4" />
      <g fill="#123c35">
        <rect x="6" y="243" width="198" height="31" rx="7" />
        <rect x="211" y="25" width="183" height="31" rx="7" />
      </g>
      <g fill="white" fontFamily="system-ui, sans-serif" fontSize="14" fontWeight="650" textAnchor="middle">
        <text x="105" y="263">{elbow}</text>
        <text x="302" y="45">{target}</text>
      </g>
    </svg>
  );
}

export function ExerciseAnimation({ animation, primaryMuscles, secondaryMuscles, locale, compact = false }: {
  animation?: ExerciseAnimationContent;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  locale: "vi" | "en";
  compact?: boolean;
}) {
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [step, setStep] = useState(0);
  const variantId = animation?.variantId;
  const [loadedPhotos, setLoadedPhotos] = useState<Awaited<ReturnType<typeof getExerciseReferencePhotos>>>();
  const photos = loadedPhotos?.variantId === variantId ? loadedPhotos : undefined;
  useEffect(() => {
    if (!variantId) return;
    let current = true;
    getExerciseReferencePhotos(variantId).then((result) => {
      if (current) setLoadedPhotos(result);
    }).catch(() => {
      if (current) setLoadedPhotos(undefined);
    });
    return () => { current = false; };
  }, [variantId]);
  const modelPreview = variantId === "chest_press__barbell" || variantId === "chest_press__resistance_band";
  const dumbbellGuide = variantId === "chest_press__dumbbell";
  const showLegacy = !dumbbellGuide && !modelPreview && !(variantId === "chest_press__cable" && animation?.match === "closest");
  const overhead = photos?.assets.find((asset) => "role" in asset && asset.role === "technique-overhead");
  const frames = modelPreview ? photos?.assets.filter((asset) => asset !== overhead).map((asset) => asset.path) ?? [] : showLegacy ? animation?.frames ?? [] : [];
  const frameDuration = modelPreview ? 1800 : animation?.frameDurationMs;
  // Start -> end -> back to start, so the loop reads as one repetition.
  const sequence = frames.length > 2 ? [...frames.keys(), ...[...frames.keys()].slice(1, -1).reverse()] : [...frames.keys()];
  const activeFrame = sequence.length ? sequence[step % sequence.length] : 0;

  useEffect(() => {
    if (!playing || sequence.length < 2 || !frameDuration) return undefined;
    const timer = window.setInterval(() => setStep((current) => current + 1), frameDuration);
    return () => window.clearInterval(timer);
  }, [frameDuration, playing, sequence.length]);

  const names = (muscles: MuscleGroup[]) => muscles.map((muscle) => muscleLabels[muscle][locale]).join(", ");
  const muscleTitle = `${locale === "vi" ? "Cơ chính" : "Primary"}: ${names(primaryMuscles)}${secondaryMuscles.length ? `; ${locale === "vi" ? "cơ phụ" : "secondary"}: ${names(secondaryMuscles)}` : ""}`;

  return (
    <figure className={compact ? "exercise-animation exercise-animation--compact" : "exercise-animation"}>
      {modelPreview && overhead && <ChestPressOverhead path={overhead.path} band={variantId === "chest_press__resistance_band"} locale={locale} />}
      {dumbbellGuide && <Suspense fallback={null}><ExerciseTechnique variantId="chest_press__dumbbell" locale={locale} /></Suspense>}
      {dumbbellGuide && photos && <details><summary>{locale === "vi" ? "Cách đưa tạ từ đùi vào vị trí" : "Getting the weights into position"}</summary><DumbbellPressGuide assets={photos.assets} locale={locale} /></details>}
      {photos && !dumbbellGuide && !modelPreview && (
        <figure className="exercise-reference-photos" style={{ margin: 0 }}>
          <div style={{ display: "flex", gap: 4 }}>
            {photos.assets.map((asset, index) => (
              <img key={asset.path} src={frameUrl(asset.path)} loading="lazy"
                style={{ width: 0, flex: 1, objectFit: "contain" }}
                alt={locale === "vi" ? `Tư thế minh hoạ ${index + 1}` : `Reference pose ${index + 1}`} />
            ))}
          </div>
          <figcaption>
            {photos.caption && <small>{photos.caption[locale]}</small>}
            <small>
              {photos.styleReference ? photos.source.attribution : <a href={photos.referencePage} target="_blank" rel="noreferrer">{photos.source.attribution}</a>}
              {" · "}<a href={photos.source.licenseUrl} target="_blank" rel="noreferrer">{photos.source.licenseId}</a>
              {photos.styleReference && <>{" · "}<a href={photos.referencePage} target="_blank" rel="noreferrer">{locale === "vi" ? "Ảnh mẫu phong cách" : "Style reference"}</a></>}
            </small>
          </figcaption>
        </figure>
      )}
      <div className="exercise-animation__stage">
        {animation && frames.length > 0 ? (
          <div className="exercise-animation__figure" data-testid="exercise-animation" style={modelPreview ? { aspectRatio: "800 / 594" } : undefined} data-frame={activeFrame + 1} data-playing={playing}>
            {frames.map((frame, index) => (
              <img key={frame} src={frameUrl(frame)} style={modelPreview ? { filter: "none", padding: 0 } : undefined} alt={modelPreview ? (index === activeFrame ? photos?.caption?.[locale] : "") : index === 0 ? `${locale === "vi" ? "Hoạt ảnh" : "Animation"}: ${animation.shownExercise[locale]}` : ""} className={index === activeFrame ? "is-active" : ""} draggable={false} />
            ))}
            <button type="button" className="exercise-animation__toggle" onClick={() => setPlaying((current) => !current)} aria-label={playing ? (locale === "vi" ? "Tạm dừng hoạt ảnh" : "Pause animation") : (locale === "vi" ? "Phát hoạt ảnh" : "Play animation")}>
              {playing ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <div className="exercise-animation__dots" aria-hidden="true">{frames.map((frame, index) => <span key={frame} className={index === activeFrame ? "is-active" : ""} />)}</div>
          </div>
        ) : null}
        <div className="exercise-animation__muscles">
          <MuscleMap primaryMuscles={primaryMuscles} secondaryMuscles={secondaryMuscles} title={muscleTitle} />
          <ul>
            <li><i className="legend legend--primary" />{names(primaryMuscles)}</li>
            {secondaryMuscles.length ? <li><i className="legend legend--secondary" />{names(secondaryMuscles)}</li> : null}
          </ul>
        </div>
      </div>
      {modelPreview && photos && <figcaption>
        <strong>{locale === "vi" ? "Mô hình 3D · Đẩy ngực ngang" : "3D guide · Flat chest press"}</strong>
        <span>{photos.caption?.[locale]}</span>
        <small>{photos.source.attribution} · <a href={photos.source.licenseUrl} target="_blank" rel="noreferrer">{photos.source.licenseId}</a></small>
      </figcaption>}
      {animation && showLegacy ? (
        <figcaption>
          <span>{locale === "vi" ? "Hoạt ảnh offline · có sẵn trong app" : "Offline animation · bundled in the app"}</span>
          {animation.match === "closest" ? <strong>{locale === "vi" ? `Minh hoạ gần nhất: ${animation.shownExercise[locale]}` : `Closest illustration: ${animation.shownExercise[locale]}`}</strong> : null}
          <small>{locale === "vi" ? "Hình vẽ: Bryl Lim / Everkinetic, CC BY-SA 4.0" : "Artwork: Bryl Lim / Everkinetic, CC BY-SA 4.0"}</small>
        </figcaption>
      ) : null}
    </figure>
  );
}
