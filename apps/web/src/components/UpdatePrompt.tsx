import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { observeActiveSession, runWhenWorkoutIdle } from "@gym/storage";
import { Button } from "@gym/ui";
import { useGymStore } from "../store/useGymStore";

export function UpdatePrompt() {
  const activeSession = useGymStore((state) => state.activeSession);
  const locale = useGymStore((state) => state.profile?.locale ?? "vi");
  const [needRefresh, setNeedRefresh] = useState(false);
  const [sharedSessionId, setSharedSessionId] = useState<string>();
  const [checkFailed, setCheckFailed] = useState(false);
  const [dismissedSessionId, setDismissedSessionId] = useState<string>();
  const registrationRef = useRef<ServiceWorkerRegistration | undefined>(undefined);
  const reloadOnControlRef = useRef(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const serviceWorker = navigator.serviceWorker;
    let registration: ServiceWorkerRegistration | undefined;
    let disposed = false;
    const onControllerChange = () => {
      if (reloadOnControlRef.current) window.location.reload();
    };
    const markUpdateReady = () => {
      setDismissedSessionId(undefined);
      setNeedRefresh(true);
    };
    const onUpdateFound = () => {
      const worker = registration?.installing;
      worker?.addEventListener("statechange", () => {
        if (worker.state === "installed" && serviceWorker.controller) markUpdateReady();
      });
    };
    serviceWorker.addEventListener("controllerchange", onControllerChange);
    void serviceWorker.ready.then((readyRegistration) => {
      if (disposed) return;
      registration = readyRegistration;
      registrationRef.current = readyRegistration;
      if (readyRegistration.waiting && serviceWorker.controller) markUpdateReady();
      readyRegistration.addEventListener("updatefound", onUpdateFound);
      void readyRegistration.update().catch(() => undefined);
    });
    return () => {
      disposed = true;
      serviceWorker.removeEventListener("controllerchange", onControllerChange);
      registration?.removeEventListener("updatefound", onUpdateFound);
    };
  }, []);

  useEffect(() => {
    if (!needRefresh) return;
    return observeActiveSession((session) => setSharedSessionId(session?.id), () => setCheckFailed(true));
  }, [needRefresh]);

  const activeSessionId = activeSession?.id ?? sharedSessionId;
  const hiddenForCurrentSession = Boolean(activeSessionId && dismissedSessionId === activeSessionId);
  if (!needRefresh || hiddenForCurrentSession) return null;

  const applyUpdate = async () => {
    if (useGymStore.getState().activeSession || reloadOnControlRef.current) return;
    try {
      const shared = await runWhenWorkoutIdle(() => {
        const waiting = registrationRef.current?.waiting;
        if (!waiting || useGymStore.getState().activeSession || reloadOnControlRef.current) return;
        waiting.postMessage({ type: "SKIP_WAITING" });
        reloadOnControlRef.current = true;
      });
      setSharedSessionId(shared?.id);
      setCheckFailed(false);
    } catch {
      setCheckFailed(true);
    }
  };

  return (
    <div className="update-toast" role="status">
      <span className="update-toast__icon"><RefreshCw size={20} /></span>
      <div>
        <strong>{locale === "vi" ? "Có phiên bản mới" : "A new version is ready"}</strong>
        <p>{activeSessionId
          ? (locale === "vi" ? "Bản cập nhật đang chờ để không làm gián đoạn buổi tập." : "The update is waiting so it will not interrupt your workout.")
          : checkFailed
            ? (locale === "vi" ? "Không thể kiểm tra buổi tập. Hãy thử cập nhật lại." : "Could not check for an active workout. Try updating again.")
            : (locale === "vi" ? "Cập nhật khi bạn sẵn sàng." : "Update when you are ready.")}</p>
      </div>
      {!activeSessionId ? <Button size="sm" onClick={() => void applyUpdate()}>{locale === "vi" ? "Cập nhật" : "Update"}</Button> : <Button size="sm" variant="ghost" onClick={() => setDismissedSessionId(activeSessionId)}>{locale === "vi" ? "Để sau" : "Later"}</Button>}
    </div>
  );
}
