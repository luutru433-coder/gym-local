import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { readRoutinePlan, type RoutinePlan } from "@gym/backup";
import { Button, Modal } from "@gym/ui";
import { localize } from "../../lib/i18n";
import { importRoutinePlan } from "./routinePlanActions";

export function RoutinePlanImport({ locale }: { locale: "vi" | "en" }) {
  const input = useRef<HTMLInputElement>(null);
  const [plan, setPlan] = useState<RoutinePlan>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const en = locale === "en";
  const readFile = async (file: File) => {
    setError(undefined); setNotice(undefined); setPending(true);
    try { setPlan(readRoutinePlan(await file.text())); }
    catch { setError(en ? "Cannot read this routine file. Choose a Gym Local routine JSON file, not a full backup." : "Không đọc được file lịch tập. Hãy chọn file JSON lịch tập Gym Local, không phải bản sao lưu đầy đủ."); }
    finally { setPending(false); }
  };
  const confirm = async () => {
    if (!plan) return;
    setError(undefined); setPending(true);
    try {
      await importRoutinePlan(plan);
      setNotice(en ? `Added ${plan.routines.length} routines. Existing data was kept.` : `Đã thêm ${plan.routines.length} lịch tập. Dữ liệu hiện có được giữ nguyên.`);
      setPlan(undefined);
    } catch { setError(en ? "Import failed. Nothing was added. Your existing data is unchanged; try again." : "Nhập thất bại. Chưa thêm dữ liệu nào. Dữ liệu cũ không thay đổi; hãy thử lại."); }
    finally { setPending(false); }
  };
  return <>
    <Button variant="secondary" disabled={pending} onClick={() => input.current?.click()}><Upload size={18} aria-hidden="true" />{en ? "Import routines" : "Nhập lịch từ file"}</Button>
    <input hidden ref={input} type="file" accept=".json,application/json" aria-label={en ? "Routine JSON file" : "File JSON lịch tập"} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void readFile(file); }} />
    {!plan && error ? <p className="routine-plan-message" role="alert">{error}</p> : null}
    {notice ? <p className="routine-plan-message" role="status">{notice}</p> : null}
    {plan ? <Modal open title={en ? "Add these routines?" : "Thêm các lịch tập này?"} onClose={() => { if (!pending) { setPlan(undefined); setError(undefined); } }}>
      <p>{en ? "Imports as new copies. Existing routines, workouts and body data will not be replaced." : "Nhập thành bản mới. Không thay thế lịch tập, buổi tập hay số đo hiện có."}</p>
      <p className="fine-print">{en ? "Custom exercise names receive a number if already in use. Fractional rep targets are rounded to whole reps." : "Tên bài tự tạo được thêm số nếu đã có. Mục tiêu rep thập phân được làm tròn thành số nguyên."}</p>
      <ul className="routine-plan-preview">{plan.routines.map((routine) => <li key={routine.id}><strong>{localize(routine.name, locale)}</strong><span>{routine.items.length} {en ? "exercises" : "động tác"} · {routine.items.reduce((total, item) => total + item.sets.length, 0)} sets</span></li>)}</ul>
      <p className="fine-print">{en ? `${plan.customVariants.length} custom exercises (text only). No photos, videos or workout history are imported.` : `${plan.customVariants.length} bài tập tự tạo (chỉ nội dung chữ). Không nhập ảnh, video hay lịch sử buổi tập.`}</p>
      {error ? <p role="alert">{error}</p> : null}
      <div className="modal-actions"><Button variant="ghost" disabled={pending} onClick={() => { setPlan(undefined); setError(undefined); }}>{en ? "Cancel" : "Hủy"}</Button><Button disabled={pending} onClick={() => void confirm()}>{pending ? (en ? "Adding…" : "Đang thêm…") : (en ? "Add routines" : "Thêm lịch tập")}</Button></div>
    </Modal> : null}
  </>;
}
