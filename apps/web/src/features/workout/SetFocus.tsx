import { Bell, BellOff, Check, Minus, Play, Plus, Square, TimerReset } from "lucide-react";
import { useId, type CSSProperties } from "react";
import { clock } from "./clock";
import "./SetFocus.css";


export interface FocusNumber {
  /** Shown value; a string is a target range that has not been typed yet. */
  value: number | string;
  unit: string;
  label: string;
  step?: number;
  onStep?: (delta: number) => void;
  onValueChange?: (value: number) => void;
}

export interface FocusSet {
  weightKey: string;
  exerciseName: string;
  exercisePosition: string;
  setNumber: number;
  setCount: number;
  doneCount: number;
  targetLabel?: string;
  previousLabel?: string;
  /** Engine advice for this set: load × reps, expected reps left and why. */
  adviceLabel?: string;
  load?: FocusNumber;
  effort: FocusNumber;
}

export type FocusState =
  | { phase: "ready"; set: FocusSet }
  | { phase: "running"; set: FocusSet; elapsed: number; canEnd: boolean }
  | { phase: "rest"; remaining: number; total: number; overtime: number; done?: FocusSet & { workSeconds?: number; rir: FocusNumber }; next?: FocusSet }
  | { phase: "finished" };

export interface WeightDraft {
  text: string;
  status: "valid" | "pending" | "invalid";
}

interface WeightDraftControl {
  draft?: WeightDraft;
  onChange: (key: string, draft?: WeightDraft) => void;
}

interface Props {
  locale: "vi" | "en";
  state: FocusState;
  alertMuted: boolean;
  wakeLockSupported: boolean;
  lockScreenTimerEnabled: boolean;
  weightDraft: WeightDraftControl;
  startBlocked?: boolean;
  onStart: () => void;
  onEnd: () => void;
  onCancelSet: () => void;
  onFinish: () => void;
  onRest: (seconds?: number) => void;
  onRestartRest: () => void;
  onToggleAlert: () => void;
}

function stepButton(number: FocusNumber, vi: boolean, decrease: boolean, disabled?: boolean, compact?: boolean) {
  if (!number.onStep || !number.step) return null;
  const step = number.step;
  const delta = decrease ? -step : step;
  const Icon = decrease ? Minus : Plus;
  const action = vi ? (decrease ? "Giảm" : "Tăng") : (decrease ? "Decrease" : "Increase");
  const amount = compact ? number.label : `${vi ? "" : "by "}${step} ${number.unit}`;
  return <button type="button" disabled={disabled} aria-label={`${action} ${amount}`} onClick={() => number.onStep?.(delta)}>{compact ? <Icon size={15} /> : `${decrease ? "−" : "+"}${step}`}</button>;
}

function Stepper({ number, locale, disabled }: { number: FocusNumber; locale: "vi" | "en"; disabled?: boolean }) {
  if (!number.onStep || !number.step) return null;
  const vi = locale === "vi";
  return (
    <div className="focus-stepper">
      {stepButton(number, vi, true, disabled)}
      {stepButton(number, vi, false, disabled)}
    </div>
  );
}

const maxTypedWeightKg = 1000;

function parseWeight(text: string): number | undefined {
  const trimmed = text.trim();
  if (!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(trimmed)) return undefined;
  const weight = Number(trimmed.replace(",", "."));
  return weight <= maxTypedWeightKg ? weight : undefined;
}

function WeightInput({ weightKey, number, locale, weightDraft: { draft, onChange } }: { weightKey: string; number: FocusNumber; locale: "vi" | "en"; weightDraft: WeightDraftControl }) {
  const errorId = useId();
  const invalid = draft?.status === "invalid";
  const value = String(draft?.text ?? number.value);
  const vi = locale === "vi";

  const discard = () => onChange(weightKey);

  return (
    <>
      <input
        className="focus-weight-input"
        aria-label={vi ? `Khối lượng (${number.label})` : `Weight (${number.label})`}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        inputMode="decimal"
        enterKeyHint="done"
        style={{ "--weight-chars": Math.max(2, value.length) } as CSSProperties}
        value={value}
        onChange={(event) => {
          const text = event.currentTarget.value;
          onChange(weightKey, { text, status: parseWeight(text) !== undefined ? "valid" : invalid ? "invalid" : "pending" });
        }}
        onBlur={() => {
          if (draft === undefined) return;
          const weight = parseWeight(draft.text);
          if (weight === undefined) {
            onChange(weightKey, { text: draft.text, status: "invalid" });
          } else {
            discard();
            number.onValueChange?.(weight);
          }
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Escape" && draft !== undefined) {
            event.preventDefault();
            discard();
          } else if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
      />
      {invalid ? (
        <span className="focus-weight-feedback">
          <span role="alert" id={errorId}>{vi ? "Nhập số từ 0 đến 1.000, không kèm đơn vị." : "Enter 0 to 1,000 without units."}</span>
          <button type="button" className="focus-link" onClick={discard}>{vi ? "Hủy sửa mức tạ" : "Discard weight edit"}</button>
        </span>
      ) : null}
    </>
  );
}

function Numbers({ set, locale, small, weightDraft }: { set: FocusSet; locale: "vi" | "en"; small?: boolean; weightDraft: WeightDraftControl }) {
  return (
    <div className={small ? "focus-numbers focus-numbers--small" : "focus-numbers"}>
      {set.load ? (
        <>
          <div className="focus-number focus-number--load"><WeightInput key={set.weightKey} weightKey={set.weightKey} number={set.load} locale={locale} weightDraft={weightDraft} /><small>{set.load.label}</small><Stepper number={set.load} locale={locale} disabled={weightDraft.draft?.status === "invalid"} /></div>
          <span className="focus-numbers__times" aria-hidden="true">×</span>
        </>
      ) : null}
      <div className="focus-number"><b>{set.effort.value}</b><small>{set.effort.label}</small><Stepper number={set.effort} locale={locale} /></div>
    </div>
  );
}

function Heading({ set }: { set: FocusSet }) {
  return (
    <header className="focus-heading">
      <small>{set.exercisePosition}</small>
      <h2>{set.exerciseName}</h2>
      <div className="focus-segments" aria-hidden="true">
        {Array.from({ length: set.setCount }, (_, index) => (
          <i key={index} className={index < set.doneCount ? "is-done" : index === set.setNumber - 1 ? "is-current" : undefined} />
        ))}
      </div>
    </header>
  );
}

export function SetFocus({ locale, state, alertMuted, wakeLockSupported, lockScreenTimerEnabled, weightDraft, startBlocked, onStart, onEnd, onCancelSet, onFinish, onRest, onRestartRest, onToggleAlert }: Props) {
  const vi = locale === "vi";
  const invalidWeight = weightDraft.draft?.status === "invalid";
  const restDone = state.phase === "rest" && state.remaining === 0;
  const doneWeightKey = state.phase === "rest" ? state.done?.weightKey : undefined;
  const blockedWeightKey = startBlocked && state.phase === "rest" ? state.next?.weightKey : undefined;
  const blockedReasonId = useId();
  const headingSet = state.phase === "rest" ? (state.done ?? state.next) : state.phase === "finished" ? undefined : state.set;

  let action: { label: string; detail?: string; onClick: () => void; tone: "start" | "end" | "ghost"; icon: "play" | "stop" | "check"; disabled?: boolean };
  if (state.phase === "running") {
    action = { label: vi ? "Kết thúc set" : "End set", onClick: onEnd, tone: "end", icon: "stop", disabled: !state.canEnd };
  } else if (state.phase === "ready") {
    action = { label: vi ? `Bắt đầu set ${state.set.setNumber}` : `Start set ${state.set.setNumber}`, onClick: onStart, tone: "start", icon: "play" };
  } else if (state.phase === "rest" && state.next) {
    action = {
      label: vi ? `Bắt đầu set ${state.next.setNumber}` : `Start set ${state.next.setNumber}`,
      detail: state.next.exerciseName === state.done?.exerciseName ? undefined : state.next.exerciseName,
      onClick: onStart,
      tone: restDone ? "start" : "ghost",
      icon: "play",
      disabled: startBlocked
    };
  } else {
    action = { label: vi ? "Kết thúc buổi tập" : "Finish workout", onClick: onFinish, tone: "start", icon: "check" };
  }

  const ringLength = 2 * Math.PI * 88;
  const dockReadout = state.phase === "running"
    ? { label: vi ? "Đang tập" : "Set time", value: clock(state.elapsed), tone: "run" }
    : state.phase === "rest"
      ? (restDone
        ? { label: vi ? "Hết giờ nghỉ" : "Rest over", value: `+${clock(state.overtime)}`, tone: "over" }
        : { label: vi ? "Nghỉ" : "Rest", value: clock(state.remaining), tone: "rest" })
      : undefined;

  return (
    <>
      <section className={`set-focus set-focus--${state.phase}${restDone ? " set-focus--rest-done" : ""}`} aria-label={vi ? "Set hiện tại" : "Current set"}>
        {headingSet ? <Heading set={headingSet} /> : null}

        {state.phase === "ready" || state.phase === "running" ? (
          <>
            {state.phase === "running" ? (
              <>
                <p className="focus-eyebrow focus-eyebrow--live"><span aria-hidden="true">●</span> {vi ? `Đang tập set ${state.set.setNumber}` : `Set ${state.set.setNumber} in progress`}</p>
                <div className="focus-stopwatch" role="timer" aria-label={`${vi ? "Thời gian set" : "Set time"}: ${state.elapsed} ${vi ? "giây" : "seconds"}`}>{clock(state.elapsed)}</div>
              </>
            ) : <p className="focus-eyebrow">Set {state.set.setNumber}{state.set.targetLabel ? ` · ${vi ? "mục tiêu" : "target"} ${state.set.targetLabel}` : ""}</p>}
            <Numbers set={state.set} locale={locale} weightDraft={weightDraft} small={state.phase === "running"} />
            {state.phase === "running" ? (
              <>
                {!state.canEnd ? <p className="focus-hint focus-hint--warn">{vi ? "Nhập số lần trước khi kết thúc set." : "Enter the reps before ending the set."}</p> : null}
                <button type="button" className="focus-link" disabled={invalidWeight} onClick={onCancelSet}>{vi ? "Chưa tập, huỷ bấm giờ" : "Not started yet, cancel timing"}</button>
              </>
            ) : (
              <>
                {state.set.previousLabel ? <p className="focus-hint">{vi ? "Lần trước" : "Last time"} <b>{state.set.previousLabel}</b></p> : null}
                {state.set.adviceLabel ? <p className="focus-hint">{vi ? "Gợi ý hôm nay" : "Today's suggestion"} <b>{state.set.adviceLabel}</b></p> : null}
              </>
            )}
          </>
        ) : null}

        {state.phase === "rest" ? (
          <div className="focus-rest" role="region" aria-label={vi ? "Bộ đếm thời gian nghỉ" : "Rest timer controls"}>
            <p className="focus-eyebrow">{restDone
              ? (vi ? "Hết giờ nghỉ" : "Rest is over")
              : (vi ? "Đang nghỉ" : "Resting")}{state.done?.workSeconds !== undefined ? ` · ${vi ? `set ${state.done.setNumber} xong trong` : `set ${state.done.setNumber} took`} ${clock(state.done.workSeconds)}` : ""}</p>
            <div className="focus-ring">
              <svg viewBox="0 0 200 200" aria-hidden="true">
                <circle className="focus-ring__track" cx="100" cy="100" r="88" />
                <circle className="focus-ring__value" cx="100" cy="100" r="88" strokeDasharray={ringLength} strokeDashoffset={ringLength * (1 - (state.total > 0 ? Math.min(1, state.remaining / state.total) : 0))} />
              </svg>
              <div role="timer" aria-label={`${vi ? "Thời gian nghỉ còn lại" : "Rest time remaining"}: ${state.remaining} ${vi ? "giây" : "seconds"}`}>
                <strong>{restDone ? `+${clock(state.overtime)}` : clock(state.remaining)}</strong>
                <small>{restDone ? (vi ? "quá giờ nghỉ" : "over rest") : `/ ${clock(state.total)}`}</small>
              </div>
            </div>
            <div className="focus-rest__controls">
              <button type="button" aria-label={vi ? "Giảm 15 giây nghỉ" : "Remove 15 seconds of rest"} onClick={() => onRest(-15)}><Minus size={14} />15s</button>
              <button type="button" aria-label={vi ? "Thêm 15 giây nghỉ" : "Add 15 seconds of rest"} onClick={() => onRest(15)}><Plus size={14} />15s</button>
              <button type="button" aria-label={vi ? "Bắt đầu lại giờ nghỉ" : "Restart rest timer"} onClick={onRestartRest}><TimerReset size={16} /></button>
              <button type="button" aria-pressed={!alertMuted} aria-label={vi ? "Âm báo và rung khi hết giờ nghỉ" : "Sound and vibration when rest ends"} title={alertMuted ? (vi ? "Đang tắt âm báo" : "Alert is off") : (vi ? "Đang bật âm báo" : "Alert is on")} onClick={onToggleAlert}>{alertMuted ? <BellOff size={16} /> : <Bell size={16} />}</button>
              <button type="button" disabled={invalidWeight} onClick={() => onRest(undefined)}>{vi ? "Bỏ qua" : "Skip"}</button>
            </div>
            {state.next?.adviceLabel ? <p className="focus-hint">{vi ? `Gợi ý set ${state.next.setNumber}` : `Suggestion for set ${state.next.setNumber}`} <b>{state.next.adviceLabel}</b></p> : null}
            <p className="focus-note">{lockScreenTimerEnabled ? (vi
              ? "Trên màn hình khóa, bấm Tiếp để kết thúc hoặc bắt đầu set, bấm Trước để bỏ qua giờ nghỉ. Chuông có thể không kêu nếu iPhone dừng âm thanh nền."
              : "On the lock screen, use Next to end or start a set and Previous to skip rest. The bell may not sound if iPhone stops background audio.") : vi
              ? `Chuông chỉ kêu khi app đang mở trên màn hình và iPhone không gạt im lặng.${wakeLockSupported ? "" : " Máy này không giữ sáng màn hình được: hãy tăng thời gian tự khoá."}`
              : `The alert sounds only while the app is open on screen and the iPhone is not on silent.${wakeLockSupported ? "" : " This device cannot keep the screen awake: raise the auto-lock time."}`}</p>
            {state.done ? (
              <div className="focus-just-done" role="group" aria-label={vi ? `Sửa set ${state.done.setNumber} vừa tập` : `Correct set ${state.done.setNumber} just done`}>
                <small>{vi ? "Vừa tập, sửa nếu khác" : "Just done, correct if different"}</small>
                <div>
                  {[state.done.load, state.done.effort, state.done.rir].map((number) => {
                    if (!number) return null;
                    const disabled = invalidWeight && Boolean(number.onValueChange);
                    return (
                      <span className="focus-edit" key={number.label}>
                        {stepButton(number, vi, true, disabled, true)}
                        <b>{number.onValueChange && doneWeightKey ? <WeightInput key={doneWeightKey} weightKey={doneWeightKey} number={number} locale={locale} weightDraft={weightDraft} /> : number.value}<i>{number.label}</i></b>
                        {stepButton(number, vi, false, disabled, true)}
                      </span>
                    );
                  })}
                </div>
              </div>
            ) : null}
            <span className="sr-only" aria-live="assertive">{restDone ? (vi ? "Hết giờ nghỉ, sẵn sàng tập" : "Rest complete, ready") : ""}</span>
          </div>
        ) : null}

        {state.phase === "finished" ? (
          <div className="focus-finished">
            <Check size={34} aria-hidden="true" />
            <h2>{vi ? "Đã xong mọi set" : "Every set is done"}</h2>
            <p>{vi ? "Thêm set hoặc bài bên dưới, hoặc kết thúc buổi tập." : "Add a set or an exercise below, or finish the workout."}</p>
          </div>
        ) : null}
      </section>

      {restDone ? <div className="rest-flash" aria-hidden="true" /> : null}

      <div className={`set-dock set-dock--${action.tone}${blockedWeightKey ? " set-dock--blocked" : ""}`}>
        {blockedWeightKey ? (
          <div className="set-dock__draft">
            <span id={blockedReasonId}>{vi ? "Mức tạ của set tiếp theo chưa được lưu." : "The next set has an unsaved weight edit."}</span>
            <button type="button" className="focus-link" onClick={() => weightDraft.onChange(blockedWeightKey)}>{vi ? "Hủy sửa mức tạ" : "Discard weight edit"}</button>
          </div>
        ) : null}
        {dockReadout ? <div className={`set-dock__readout set-dock__readout--${dockReadout.tone}`} aria-hidden="true"><small>{dockReadout.label}</small><strong>{dockReadout.value}</strong></div> : null}
        <button type="button" className="set-dock__action" disabled={action.disabled || invalidWeight} aria-describedby={blockedWeightKey ? blockedReasonId : undefined} onClick={action.onClick}>
          {action.icon === "play" ? <Play size={18} fill="currentColor" aria-hidden="true" /> : action.icon === "stop" ? <Square size={16} fill="currentColor" aria-hidden="true" /> : <Check size={19} aria-hidden="true" />}
          <span>{action.label}{action.detail ? <small>{action.detail}</small> : null}</span>
        </button>
      </div>
    </>
  );
}
