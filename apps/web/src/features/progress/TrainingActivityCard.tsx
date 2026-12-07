import { useState } from "react";
import type { WorkoutSession } from "@gym/contracts";
import { trainingConsistency, trainingYearCalendar } from "@gym/progress";
import { Button, Card, Field, SectionTitle } from "@gym/ui";
import { formatDate, formatNumber, localize } from "../../lib/i18n";
import "./TrainingActivityCard.css";

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function TrainingActivityCard({ sessions, daysPerWeek, locale, onOpenSession }: {
  sessions: WorkoutSession[]; daysPerWeek: number; locale: "vi" | "en"; onOpenSession: (id: string) => void;
}) {
  const today = dateKey(new Date());
  const [selectedDate, setSelectedDate] = useState(today);
  const year = Number(selectedDate.slice(0, 4));
  const currentYear = Number(today.slice(0, 4));
  const years = [...new Set([currentYear, ...sessions.filter((session) => session.finishedAt && new Date(session.finishedAt) <= new Date()).map((session) => new Date(session.finishedAt!).getFullYear())])].sort((a, b) => b - a);
  const days = trainingYearCalendar(sessions, year);
  const consistency = trainingConsistency(sessions, daysPerWeek);
  const trainedDays = days.filter((day) => day.sessions > 0).length;
  const selected = days.find((day) => day.date === selectedDate)!;
  const selectedSessions = sessions.filter((session) => session.finishedAt && new Date(session.finishedAt) <= new Date() && dateKey(new Date(session.finishedAt)) === selectedDate);
  const offset = (new Date(year, 0, 1, 12).getDay() || 7) - 1;
  const en = locale === "en";

  return <Card className="training-activity">
    <SectionTitle eyebrow={en ? "Consistency" : "Duy trì tập luyện"} title={en ? "Your training year" : "Một năm tập luyện"} />
    <dl className="training-activity__facts">
      <div><dt>{en ? "Training days in year" : "Ngày tập trong năm"}</dt><dd>{trainedDays}</dd></div>
      <div><dt>{en ? "Current weekly streak" : "Chuỗi tuần hiện tại"}</dt><dd>{consistency.currentWeeks}</dd></div>
      <div><dt>{en ? "Best weekly streak" : "Chuỗi tuần dài nhất"}</dt><dd>{consistency.bestWeeks}</dd></div>
    </dl>
    <p className="fine-print">{en ? `This week: ${consistency.trainedDaysThisWeek}/${consistency.target} training days. Streaks use all history and your current weekly goal. Rest days are welcome; the current week has time to finish.` : `Tuần này: ${consistency.trainedDaysThisWeek}/${consistency.target} ngày tập. Chuỗi tuần tính trên toàn bộ lịch sử theo mục tiêu hiện tại. Ngày nghỉ không ngắt chuỗi; tuần hiện tại vẫn còn thời gian hoàn thành.`}</p>
    <div className="training-activity__controls">
      <Field label={en ? "Activity year" : "Năm hoạt động"}><select value={year} onChange={(event) => setSelectedDate(Number(event.target.value) === currentYear ? today : `${event.target.value}-12-31`)}>{years.map((value) => <option key={value}>{value}</option>)}</select></Field>
      <Field label={en ? "Inspect a date" : "Xem theo ngày"}><input type="date" min={`${year}-01-01`} max={year === currentYear ? today : `${year}-12-31`} value={selectedDate} onChange={(event) => { if (event.target.validity.valid && /^\d{4}-\d{2}-\d{2}$/.test(event.target.value)) setSelectedDate(event.target.value); }} /></Field>
    </div>
    <div className="training-activity__scroll" role="img" aria-label={en ? `${year}: ${trainedDays} training days. Use Inspect a date for exact numbers.` : `${year}: ${trainedDays} ngày tập. Dùng Xem theo ngày để đọc số liệu cụ thể.`} tabIndex={0}>
      <div className="training-activity__months" aria-hidden="true">{Array.from({ length: 12 }, (_, month) => <span key={month} style={{ gridColumn: Math.floor(((Date.UTC(year, month, 1) - Date.UTC(year, 0, 1)) / 86_400_000 + offset) / 7) + 1 }}>{new Intl.DateTimeFormat(en ? "en-US" : "vi-VN", { month: "short" }).format(new Date(year, month, 1))}</span>)}</div>
      <div className="training-activity__heatmap" aria-hidden="true">
        {Array.from({ length: offset }, (_, index) => <i key={`offset-${index}`} />)}
        {days.map((day) => <span key={day.date} className={`training-activity__cell training-activity__cell--${day.sessions === 0 ? 0 : day.durationMinutes < 30 ? 1 : day.durationMinutes < 60 ? 2 : 3}`} title={`${day.date}: ${day.sessions} ${en ? "workouts" : "buổi"}, ${day.durationMinutes} min`}>{day.sessions > 0 ? "·" : ""}</span>)}
      </div>
    </div>
    <p className="fine-print">{en ? "Intensity: no workout · under 30 min · 30–59 min · 60+ min. A dot marks a training day." : "Màu đậm dần: không tập · dưới 30 phút · 30–59 phút · từ 60 phút. Dấu chấm là ngày có tập."}</p>
    <section className="training-activity__detail" aria-live="polite" aria-atomic="true">
      <h3>{formatDate(`${selectedDate}T12:00:00`, locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h3>
      <p>{en ? `${selected.sessions} ${selected.sessions === 1 ? "workout" : "workouts"} · ${selected.completedWorkingSets} working ${selected.completedWorkingSets === 1 ? "set" : "sets"} · ${selected.durationMinutes} min` : `${selected.sessions} buổi · ${selected.completedWorkingSets} set chính · ${selected.durationMinutes} phút`} · {formatNumber(selected.externalLoadVolumeKg, locale, 0)} kg·reps</p>
      {selectedSessions.length ? <ul>{selectedSessions.map((session) => <li key={session.id}><Button variant="ghost" size="sm" onClick={() => onOpenSession(session.id)}>{session.routineNameSnapshot ? localize(session.routineNameSnapshot, locale) : (en ? "Open workout" : "Mở buổi tập")}</Button></li>)}</ul> : <p className="fine-print">{en ? "No saved workouts on this date. Rest is part of training." : "Không có buổi tập đã lưu trong ngày này. Nghỉ ngơi cũng quan trọng."}</p>}
    </section>
  </Card>;
}
