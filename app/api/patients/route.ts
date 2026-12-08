import { NextResponse } from "next/server";
import db from "@/lib/database";

export const runtime = "nodejs";

export async function GET() {
  const patients = db.prepare("SELECT * FROM patients ORDER BY created_at DESC, id DESC").all();
  return NextResponse.json(patients);
}

export async function POST(request: Request) {
  const body = await request.json();
  const required = ["patient_name", "guardian_name", "guardian_phone", "guardian_relation"] as const;
  if (required.some((key) => typeof body[key] !== "string" || !body[key].trim())) {
    return NextResponse.json({ error: "환자 이름과 보호자 정보를 입력해 주세요." }, { status: 400 });
  }
  const result = db.prepare(`INSERT INTO patients
    (patient_name, guardian_name, guardian_phone, guardian_relation, address, care_start, care_end, care_notes, status)
    VALUES (@patient_name, @guardian_name, @guardian_phone, @guardian_relation, @address, @care_start, @care_end, @care_notes, @status)`)
    .run({ ...body, address: body.address ?? "", care_start: body.care_start ?? "", care_end: body.care_end ?? "", care_notes: body.care_notes ?? "", status: body.status ?? "활성" });
  return NextResponse.json(db.prepare("SELECT * FROM patients WHERE id = ?").get(result.lastInsertRowid), { status: 201 });
}
