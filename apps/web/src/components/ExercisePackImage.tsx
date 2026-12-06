import { useEffect, useMemo, useState } from "react";
import { ImagePlus, Search, X } from "lucide-react";
import { EXERCISEDB_CREDIT, storeExerciseDbGifs } from "@gym/media/online-gifs";
import { getExerciseImage, getExerciseImageBlob, linkExerciseImage, listExerciseImageLinks, listExerciseImages, type ExerciseImage } from "@gym/storage/exercise-images";

const MAX_RESULTS = 30;

function PickerThumb({ imageId, remoteUrl, alt, reduceMotion }: { imageId: string; remoteUrl?: string; alt: string; reduceMotion: boolean }) {
  const [url, setUrl] = useState<string | undefined>(remoteUrl);
  useEffect(() => {
    if (remoteUrl || reduceMotion) return;
    let created: string | undefined;
    let current = true;
    void getExerciseImageBlob(imageId).then((blob) => {
      if (!current || !blob) return;
      created = URL.createObjectURL(blob);
      setUrl(created);
    });
    return () => {
      current = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [imageId, remoteUrl, reduceMotion]);
  return url && !reduceMotion ? <img src={url} alt={alt} loading="lazy" onError={() => setUrl(undefined)} /> : <span className="pack-image-thumb-empty" />;
}

/** The owner's own imported image for this exercise, with a picker to choose or change it. Renders nothing without a pack. */
export default function ExercisePackImage({ variantId, exerciseName, locale, onImageAvailabilityChange }: { variantId: string; exerciseName: string; locale: "vi" | "en"; onImageAvailabilityChange?: (available: boolean) => void }) {
  const vi = locale === "vi";
  const [reduceMotion] = useState(() => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [imageEnabled, setImageEnabled] = useState(!reduceMotion);
  const [images, setImages] = useState<ExerciseImage[]>([]);
  const [shown, setShown] = useState<{ id: string; name: string; url: string; remote: boolean }>();
  const [missing, setMissing] = useState(false);
  const [picking, setPicking] = useState(false);
  const [query, setQuery] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    onImageAvailabilityChange?.(false);
  }, [variantId, version, onImageAvailabilityChange]);

  useEffect(() => {
    let current = true;
    void listExerciseImages().then((list) => { if (current) setImages(list); }).catch(() => undefined);
    return () => { current = false; };
  }, []);

  useEffect(() => {
    let created: string | undefined;
    let current = true;
    void Promise.all([getExerciseImage(variantId), listExerciseImageLinks()]).then(([image, links]) => {
      if (!current) return;
      setMissing(false);
      // Pack name matching is only a suggestion; only an explicit choice may
      // replace the equipment-matched demonstration.
      if (!image || !links.some((link) => link.variantId === variantId && link.manual)) return setShown(undefined);
      if (image.blob) created = URL.createObjectURL(image.blob);
      const url = created ?? image.remoteUrl;
      setShown(url ? { id: image.id, name: image.name, url, remote: !created } : undefined);
      // Keeps a linked GIF on the device once it has been opened online (no request when it is already saved).
      if (!created && image.remoteUrl) void storeExerciseDbGifs([image.remoteUrl]).catch(() => undefined);
    }).catch(() => undefined);
    return () => {
      current = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [variantId, version]);

  const results = useMemo(() => {
    const wanted = query.toLowerCase().split(/\s+/).filter(Boolean);
    return images.filter((image) => wanted.every((word) => image.name.includes(word))).slice(0, MAX_RESULTS);
  }, [images, query]);

  if (!images.length) return null;

  async function choose(imageId: string | undefined) {
    await linkExerciseImage(variantId, imageId);
    setPicking(false);
    setQuery("");
    setVersion((value) => value + 1);
  }

  return (
    <section className="pack-image">
      {shown ? (
        <figure>
          {!imageEnabled
            ? <p className="pack-image-missing">{vi ? "Hình đang ẩn để hạn chế chuyển động. Bạn có thể bật khi cần." : "Image hidden to limit motion. You can show it when needed."}</p>
            : missing
            ? <p className="pack-image-missing">{vi ? "Hình này chưa được lưu trên máy. Kết nối mạng rồi mở lại bài tập để tải." : "This image is not saved on the device yet. Go online and open the exercise again to load it."}</p>
            : <img src={shown.url} alt={`${exerciseName}: ${shown.name}`} onLoad={() => onImageAvailabilityChange?.(true)} onError={() => { setMissing(true); onImageAvailabilityChange?.(false); }} />}
          <figcaption>
            {shown.remote
              ? <span>{vi ? "Hình: ExerciseDB · " : "Image: ExerciseDB · "}<a href={EXERCISEDB_CREDIT.url} target="_blank" rel="noopener noreferrer">{EXERCISEDB_CREDIT.name}</a></span>
              : <span>{vi ? "Hình từ gói của bạn" : "From your image pack"}</span>}
            <strong>{shown.name}</strong>
          </figcaption>
        </figure>
      ) : null}
      <div className="pack-image-actions">
        {shown ? <button type="button" onClick={() => { setImageEnabled((value) => !value); onImageAvailabilityChange?.(false); }}>{imageEnabled ? (vi ? "Ẩn hình" : "Hide image") : (vi ? "Hiện hình" : "Show image")}</button> : null}
        <button type="button" onClick={() => setPicking((value) => !value)} aria-expanded={picking}><ImagePlus size={15} />{shown ? (vi ? "Đổi hình" : "Change image") : (vi ? "Chọn hình từ gói của bạn" : "Choose an image from your pack")}</button>
        {shown ? <button type="button" onClick={() => void choose(undefined)}><X size={15} />{vi ? "Bỏ hình" : "Remove image"}</button> : null}
      </div>
      {picking ? (
        <div className="pack-image-picker">
          <label><Search size={15} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={vi ? "Tìm theo tên hình, ví dụ: bench press" : "Search image names, e.g. bench press"} aria-label={vi ? "Tìm hình" : "Search images"} /></label>
          <ul>
            {results.map((image) => (
              <li key={image.id}><button type="button" className={image.id === shown?.id ? "is-current" : undefined} onClick={() => void choose(image.id)}><PickerThumb imageId={image.id} remoteUrl={image.remoteUrl} alt="" reduceMotion={reduceMotion} /><span>{image.name}</span></button></li>
            ))}
          </ul>
          {results.length === 0 ? <p>{vi ? "Không có hình nào khớp." : "No image matches."}</p> : null}
          {results.length === MAX_RESULTS ? <p>{vi ? `Đang hiện ${MAX_RESULTS} hình đầu; gõ thêm để thu hẹp.` : `Showing the first ${MAX_RESULTS}; type more to narrow down.`}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
