import { NextResponse } from "next/server";
import db from "@/lib/database";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Context) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  const body = await request.json();
  if (body.end_time <= body.start_time) {
    return NextResponse.json({ error: "종료 시간은 시작 시간보다 늦어야 합니다." }, { status: 400 });
  }
  const conflict = db.prepare(`
    SELECT id FROM assignments
    WHERE caregiver_id = ? AND work_date = ? AND id != ? AND status != '취소'
      AND start_time < ? AND end_time > ?
  `).get(body.caregiver_id, body.work_date, id, body.end_time, body.start_time);
  if (conflict) return NextResponse.json({ error: "이미 해당 시간에 배정된 간병인입니다." }, { status: 409 });

  const result = db.prepare(`UPDATE assignments SET patient_id=?, caregiver_id=?, work_date=?, start_time=?, end_time=?,
    work_type=?, memo=?, status=? WHERE id=?`).run(body.patient_id, body.caregiver_id, body.work_date,
    body.start_time, body.end_time, body.work_type || "주간", body.memo || "", body.status || "예정", id);
  if (!result.changes) return NextResponse.json({ error: "배정 정보를 찾을 수 없습니다." }, { status: 404 });
  return NextResponse.json(db.prepare(`SELECT a.*, p.patient_name, c.name AS caregiver_name
    FROM assignments a JOIN patients p ON p.id=a.patient_id JOIN caregivers c ON c.id=a.caregiver_id
    WHERE a.id=?`).get(id));
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  const result = db.prepare("DELETE FROM assignments WHERE id = ?").run(Number(id));
  if (!result.changes) return NextResponse.json({ error: "배정 정보를 찾을 수 없습니다." }, { status: 404 });
  return NextResponse.json({ success: true });
}
