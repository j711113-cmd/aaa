import { NextResponse } from "next/server";
import db from "@/lib/database";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const start = searchParams.get("start") || "";
  const end = searchParams.get("end") || "";
  if (start && end) {
    return NextResponse.json(db.prepare(`
      SELECT a.*, p.patient_name, c.name AS caregiver_name
      FROM assignments a
      JOIN patients p ON p.id = a.patient_id
      JOIN caregivers c ON c.id = a.caregiver_id
      WHERE a.work_date >= ? AND a.work_date <= ?
      ORDER BY a.work_date, a.start_time
    `).all(start, end));
  }
  return NextResponse.json(db.prepare(`
    SELECT a.*, p.patient_name, c.name AS caregiver_name
    FROM assignments a
    JOIN patients p ON p.id = a.patient_id
    JOIN caregivers c ON c.id = a.caregiver_id
    ORDER BY a.work_date DESC, a.start_time
  `).all());
}

export async function POST(request: Request) {
  const body = await request.json();
  const required = ["patient_id", "caregiver_id", "work_date", "start_time", "end_time"] as const;
  if (required.some((key) => body[key] === undefined || body[key] === null || body[key] === "")) {
    return NextResponse.json({ error: "환자, 간병인, 날짜, 시간은 필수입니다." }, { status: 400 });
  }
  if (body.end_time <= body.start_time) {
    return NextResponse.json({ error: "종료 시간은 시작 시간보다 늦어야 합니다." }, { status: 400 });
  }

  const patient = db.prepare("SELECT id, status FROM patients WHERE id = ?").get(body.patient_id);
  const caregiver = db.prepare("SELECT id, status FROM caregivers WHERE id = ?").get(body.caregiver_id);
  if (!patient) return NextResponse.json({ error: "환자를 찾을 수 없습니다." }, { status: 404 });
  if (!caregiver) return NextResponse.json({ error: "간병인을 찾을 수 없습니다." }, { status: 404 });

  const conflict = db.prepare(`
    SELECT id FROM assignments
    WHERE caregiver_id = ? AND work_date = ? AND status != '취소'
      AND start_time < ? AND end_time > ?
  `).get(body.caregiver_id, body.work_date, body.end_time, body.start_time);
  if (conflict) return NextResponse.json({ error: "이미 해당 시간에 배정된 간병인입니다." }, { status: 409 });

  const result = db.prepare(`INSERT INTO assignments
    (patient_id, caregiver_id, work_date, start_time, end_time, work_type, memo, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(body.patient_id, body.caregiver_id, body.work_date, body.start_time, body.end_time,
    body.work_type || "주간", body.memo || "", body.status || "예정");

  return NextResponse.json(db.prepare(`SELECT a.*, p.patient_name, c.name AS caregiver_name
    FROM assignments a JOIN patients p ON p.id=a.patient_id JOIN caregivers c ON c.id=a.caregiver_id
    WHERE a.id=?`).get(result.lastInsertRowid), { status: 201 });
}
