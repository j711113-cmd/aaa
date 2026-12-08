import { NextResponse } from "next/server";
import db from "@/lib/database";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Context) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  const body = await request.json();
  if (typeof body.name !== "string" || !body.name.trim() || typeof body.phone !== "string" || !body.phone.trim()) {
    return NextResponse.json({ error: "간병인 이름과 연락처를 입력해 주세요." }, { status: 400 });
  }
  const update = db.transaction(() => {
    const result = db.prepare(`UPDATE caregivers SET name=@name, phone=@phone, address=@address, certificate=@certificate,
      experience=@experience, preferred_area=@preferred_area, status=@status WHERE id=@id`).run({
      ...body, id, address: body.address ?? "", certificate: body.certificate ?? "", experience: body.experience ?? "",
      preferred_area: body.preferred_area ?? "", status: body.status ?? "활성",
    });
    if (!result.changes) return false;
    db.prepare("DELETE FROM availability WHERE caregiver_id = ?").run(id);
    const insert = db.prepare("INSERT INTO availability (caregiver_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?)");
    for (const slot of Array.isArray(body.availability) ? body.availability : []) {
      const weekday = Number(slot.weekday);
      if (weekday >= 0 && weekday <= 6) insert.run(id, weekday, String(slot.start_time || "09:00"), String(slot.end_time || "18:00"));
    }
    return true;
  });
  if (!update()) return NextResponse.json({ error: "간병인 정보를 찾을 수 없습니다." }, { status: 404 });
  const row = db.prepare(`SELECT c.*, COALESCE((SELECT json_group_array(json_object('weekday', a.weekday, 'start_time', a.start_time, 'end_time', a.end_time)) FROM availability a WHERE a.caregiver_id=c.id), '[]') AS availability FROM caregivers c WHERE c.id=?`).get(id) as { availability: string } & Record<string, unknown>;
  return NextResponse.json({ ...row, availability: JSON.parse(row.availability) });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  const result = db.prepare("DELETE FROM caregivers WHERE id = ?").run(Number(id));
  if (!result.changes) return NextResponse.json({ error: "간병인 정보를 찾을 수 없습니다." }, { status: 404 });
  return NextResponse.json({ success: true });
}
