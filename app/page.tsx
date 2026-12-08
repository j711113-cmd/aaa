"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Patient = { id: number; patient_name: string; guardian_name: string; guardian_phone: string; guardian_relation: string; address: string; care_start: string; care_end: string; care_notes: string; status: string };
type Slot = { weekday: number; start_time: string; end_time: string };
type Caregiver = { id: number; name: string; phone: string; address: string; certificate: string; experience: string; preferred_area: string; status: string; availability: Slot[] };
type Tab = "patients" | "caregivers";
const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
const emptyPatient = { patient_name: "", guardian_name: "", guardian_phone: "", guardian_relation: "", address: "", care_start: "", care_end: "", care_notes: "", status: "활성" };
const emptyCaregiver = { name: "", phone: "", address: "", certificate: "", experience: "", preferred_area: "", status: "활성" };

export default function Home() {
  const [tab, setTab] = useState<Tab>("patients");
  const [patients, setPatients] = useState<Patient[]>([]);
  const [caregivers, setCaregivers] = useState<Caregiver[]>([]);
  const [patientForm, setPatientForm] = useState(emptyPatient);
  const [caregiverForm, setCaregiverForm] = useState(emptyCaregiver);
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("18:00");
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const [p, c] = await Promise.all([fetch("/api/patients"), fetch("/api/caregivers")]);
    if (p.ok) setPatients(await p.json());
    if (c.ok) setCaregivers(await c.json());
  }, []);
  useEffect(() => { void load(); }, [load]);

  function resetForm() {
    setPatientForm(emptyPatient); setCaregiverForm(emptyCaregiver); setSelectedDays([]);
    setStartTime("09:00"); setEndTime("18:00"); setEditing(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice("");
    const isPatient = tab === "patients";
    const payload = isPatient ? patientForm : { ...caregiverForm, availability: selectedDays.map((weekday) => ({ weekday, start_time: startTime, end_time: endTime })) };
    try {
      const response = await fetch(`/api/${tab}${editing ? `/${editing}` : ""}`, {
        method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "저장에 실패했습니다.");
      setNotice(editing ? "정보를 수정했습니다." : "새 정보를 등록했습니다."); resetForm(); await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : "오류가 발생했습니다."); }
    finally { setBusy(false); }
  }

  function editPatient(item: Patient) {
    setTab("patients"); setEditing(item.id);
    setPatientForm({ patient_name: item.patient_name, guardian_name: item.guardian_name, guardian_phone: item.guardian_phone, guardian_relation: item.guardian_relation, address: item.address || "", care_start: item.care_start || "", care_end: item.care_end || "", care_notes: item.care_notes || "", status: item.status || "활성" });
  }
  function editCaregiver(item: Caregiver) {
    setTab("caregivers"); setEditing(item.id);
    setCaregiverForm({ name: item.name, phone: item.phone, address: item.address || "", certificate: item.certificate || "", experience: item.experience || "", preferred_area: item.preferred_area || "", status: item.status || "활성" });
    setSelectedDays(item.availability.map((slot) => slot.weekday));
    if (item.availability[0]) { setStartTime(item.availability[0].start_time); setEndTime(item.availability[0].end_time); }
  }
  async function remove(tabName: Tab, id: number) {
    if (!window.confirm("이 정보를 삭제할까요?")) return;
    const response = await fetch(`/api/${tabName}/${id}`, { method: "DELETE" });
    if (response.ok) { setNotice("정보를 삭제했습니다."); await load(); }
  }
  const field = (label: string, key: string, value: string, setter: (value: string) => void, type = "text", required = false) => (
    <label className="field" key={key}><span>{label}{required && <b> *</b>}</span><input type={type} value={value} required={required} onChange={(event) => setter(event.target.value)} /></label>
  );

  return <main className="shell">
    <header className="topbar"><a className="brand" href="#"><span className="brand-icon">돌</span><span>돌봄파트너<small>CARE MANAGEMENT</small></span></a><span className="admin-pill"><i /> 관리자</span></header>
    <section className="welcome"><div><p className="eyebrow">CARE OPERATIONS</p><h1>안녕하세요, 관리자님 <span>👋</span></h1><p className="subtitle">환자와 간병인 정보를 한곳에서 편리하게 관리하세요.</p></div><div className="date-card"><span>오늘 등록된 인원</span><strong>{patients.length + caregivers.length}<small>명</small></strong></div></section>
    <section className="stats"><article><span className="stat-icon violet">♡</span><div><small>등록 환자</small><strong>{patients.length}<em>명</em></strong></div></article><article><span className="stat-icon mint">✚</span><div><small>등록 간병인</small><strong>{caregivers.length}<em>명</em></strong></div></article><article><span className="stat-icon amber">◷</span><div><small>활동 중인 인원</small><strong>{patients.filter((x) => x.status === "활성").length + caregivers.filter((x) => x.status === "활성").length}<em>명</em></strong></div></article></section>
    <section className="workspace">
      <div className="tabs"><button className={tab === "patients" ? "active" : ""} onClick={() => { setTab("patients"); resetForm(); }}>환자·보호자 <span>{patients.length}</span></button><button className={tab === "caregivers" ? "active" : ""} onClick={() => { setTab("caregivers"); resetForm(); }}>간병인 <span>{caregivers.length}</span></button></div>
      <div className="content-grid">
        <section className="list-panel"><div className="panel-heading"><div><h2>{tab === "patients" ? "환자·보호자 목록" : "간병인 목록"}</h2><p>등록된 정보를 확인하고 관리하세요.</p></div><span className="count-badge">총 {tab === "patients" ? patients.length : caregivers.length}명</span></div>
          {tab === "patients" ? patients.length ? <div className="cards">{patients.map((p) => <article className="person-card" key={p.id}><div className="person-top"><span className="avatar patient-avatar">{p.patient_name.slice(0, 1)}</span><div className="person-title"><strong>{p.patient_name}</strong><span>{p.guardian_relation} · 보호자 {p.guardian_name}</span></div><span className={`status ${p.status === "활성" ? "on" : "off"}`}>{p.status}</span></div><div className="details"><span>☎ {p.guardian_phone}</span>{p.address && <span>⌖ {p.address}</span>}{p.care_start && <span>간병 시작 {p.care_start}</span>}{p.care_notes && <p>{p.care_notes}</p>}</div><div className="card-actions"><button onClick={() => editPatient(p)}>수정</button><button className="delete" onClick={() => void remove("patients", p.id)}>삭제</button></div></article>)}</div> : <div className="empty"><span>♡</span><strong>등록된 환자 정보가 없습니다</strong><p>오른쪽 입력란에서 첫 환자를 등록해 보세요.</p></div>
          : caregivers.length ? <div className="cards">{caregivers.map((c) => <article className="person-card" key={c.id}><div className="person-top"><span className="avatar caregiver-avatar">{c.name.slice(0, 1)}</span><div className="person-title"><strong>{c.name}</strong><span>{c.experience || "경력 미입력"}{c.certificate ? ` · ${c.certificate}` : ""}</span></div><span className={`status ${c.status === "활성" ? "on" : "off"}`}>{c.status}</span></div><div className="details"><span>☎ {c.phone}</span>{c.preferred_area && <span>⌖ 희망 지역: {c.preferred_area}</span>}{c.address && <span>주소: {c.address}</span>}<div className="availability">{c.availability.length ? c.availability.map((slot) => <span key={slot.weekday}>{weekdays[slot.weekday]} {slot.start_time}–{slot.end_time}</span>) : <span>가능 일정 미등록</span>}</div></div><div className="card-actions"><button onClick={() => editCaregiver(c)}>수정</button><button className="delete" onClick={() => void remove("caregivers", c.id)}>삭제</button></div></article>)}</div> : <div className="empty"><span>✚</span><strong>등록된 간병인 정보가 없습니다</strong><p>오른쪽 입력란에서 첫 간병인을 등록해 보세요.</p></div>}
        </section>
        <section className="form-panel"><div className="panel-heading"><div><h2>{editing ? "정보 수정" : tab === "patients" ? "환자 등록" : "간병인 등록"}</h2><p>필수 항목을 입력해 주세요.</p></div></div>
          <form onSubmit={submit}>
            {tab === "patients" ? <div className="form-fields">
              {field("환자 이름", "patient_name", patientForm.patient_name, (v) => setPatientForm({ ...patientForm, patient_name: v }), "text", true)}
              <div className="form-row">{field("보호자 이름", "guardian_name", patientForm.guardian_name, (v) => setPatientForm({ ...patientForm, guardian_name: v }), "text", true)}{field("관계", "guardian_relation", patientForm.guardian_relation, (v) => setPatientForm({ ...patientForm, guardian_relation: v }), "text", true)}</div>
              {field("보호자 연락처", "guardian_phone", patientForm.guardian_phone, (v) => setPatientForm({ ...patientForm, guardian_phone: v }), "tel", true)}
              {field("간병 장소 주소", "address", patientForm.address, (v) => setPatientForm({ ...patientForm, address: v }))}
              <div className="form-row">{field("간병 시작일", "care_start", patientForm.care_start, (v) => setPatientForm({ ...patientForm, care_start: v }), "date")}{field("종료일", "care_end", patientForm.care_end, (v) => setPatientForm({ ...patientForm, care_end: v }), "date")}</div>
              <label className="field"><span>돌봄 내용·특이사항</span><textarea rows={3} value={patientForm.care_notes} onChange={(e) => setPatientForm({ ...patientForm, care_notes: e.target.value })} placeholder="필요한 돌봄 내용이나 참고사항" /></label>
              <label className="field"><span>상태</span><select value={patientForm.status} onChange={(e) => setPatientForm({ ...patientForm, status: e.target.value })}><option>활성</option><option>종료</option></select></label>
            </div> : <div className="form-fields">
              {field("간병인 이름", "name", caregiverForm.name, (v) => setCaregiverForm({ ...caregiverForm, name: v }), "text", true)}
              {field("연락처", "phone", caregiverForm.phone, (v) => setCaregiverForm({ ...caregiverForm, phone: v }), "tel", true)}
              {field("주소", "address", caregiverForm.address, (v) => setCaregiverForm({ ...caregiverForm, address: v }))}
              <div className="form-row">{field("자격증", "certificate", caregiverForm.certificate, (v) => setCaregiverForm({ ...caregiverForm, certificate: v }))}{field("경력", "experience", caregiverForm.experience, (v) => setCaregiverForm({ ...caregiverForm, experience: v }))}</div>
              {field("희망 근무 지역", "preferred_area", caregiverForm.preferred_area, (v) => setCaregiverForm({ ...caregiverForm, preferred_area: v }))}
              <div className="field"><span>근무 가능 요일</span><div className="day-picker">{weekdays.map((day, index) => <button type="button" className={selectedDays.includes(index) ? "selected" : ""} key={day} onClick={() => setSelectedDays(selectedDays.includes(index) ? selectedDays.filter((d) => d !== index) : [...selectedDays, index])}>{day}</button>)}</div></div>
              <div className="form-row">{field("시작 시간", "start_time", startTime, setStartTime, "time")}{field("종료 시간", "end_time", endTime, setEndTime, "time")}</div>
              <label className="field"><span>상태</span><select value={caregiverForm.status} onChange={(e) => setCaregiverForm({ ...caregiverForm, status: e.target.value })}><option>활성</option><option>휴무</option><option>비활성</option></select></label>
            </div>}
            {notice && <p className="notice" role="status">{notice}</p>}
            <div className="form-buttons"><button type="submit" className="primary-button" disabled={busy}>{busy ? "저장 중..." : editing ? "수정 저장" : "등록하기"}</button>{editing && <button type="button" className="cancel-button" onClick={resetForm}>취소</button>}</div>
          </form>
        </section>
      </div>
    </section>
    <footer>돌봄파트너 <span>간병회사 운영 관리 프로그램</span></footer>
  </main>;
}
