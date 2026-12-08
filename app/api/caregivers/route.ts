import { NextResponse } from "next/server";
import db from "@/lib/database";

export const runtime = "nodejs";

const listCaregivers = db.prepare(`SELECT c.*, COALESCE(
  (SELECT json_group_array(json_object('weekday', a.weekday, 'start_time', a.start_time, 'end_time', a.end_time))
   FROM availability a WHERE a.caregiver_id = c.id), '[]') AS availability FROM caregivers c ORDER BY c.created_at DESC, c.id DESC`);

export async function GET() {
  const rows = listCaregivers.all() as Array<Record<string, unknown> & { availability: string }>;
  return NextResponse.json(rows.map((row) => ({ ...row, availability: JSON.parse(row.availability) })));
}

export async function POST(request: Request) {
  const body = await request.json();
  if (typeof body.name !== "string" || !body.name.trim() || typeof body.phone !== "string" || !body.phone.trim()) {
    return NextResponse.json({ error: "간병인 이름과 연락처를 입력해 주세요." }, { status: 400 });
  }
  const add = db.transaction(() => {
    const result = db.prepare(`INSERT INTO caregivers (name, phone, address, certificate, experience, preferred_area, status)
      VALUES (@name, @phone, @address, @certificate, @experience, @preferred_area, @status)`).run({
      ...body, address: body.address ?? "", certificate: body.certificate ?? "", experience: body.experience ?? "",
      preferred_area: body.preferred_area ?? "", status: body.status ?? "활성",
    });
    const id = Number(result.lastInsertRowid);
    const insertAvailability = db.prepare("INSERT INTO availability (caregiver_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?)");
    for (const slot of Array.isArray(body.availability) ? body.availability : []) {
      const weekday = Number(slot.weekday);
      if (weekday >= 0 && weekday <= 6) insertAvailability.run(id, weekday, String(slot.start_time || "09:00"), String(slot.end_time || "18:00"));
    }
    return id;
  });
  const id = add();
  return NextResponse.json((listCaregivers.all() as Array<Record<string, unknown> & { availability: string }>).map((row) => ({ ...row, availability: JSON.parse(row.availability) })).find((row) => row.id === id), { status: 201 });
}
