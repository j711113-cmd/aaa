import { NextResponse } from "next/server";
import db from "@/lib/database";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Context) {
  const { id } = await params;
  const body = await request.json();
  const required = ["patient_name", "guardian_name", "guardian_phone", "guardian_relation"] as const;
  if (required.some((key) => typeof body[key] !== "string" || !body[key].trim())) {
    return NextResponse.json({ error: "환자 이름과 보호자 정보를 입력해 주세요." }, { status: 400 });
  }
  const result = db.prepare(`UPDATE patients SET patient_name=@patient_name, guardian_name=@guardian_name,
    guardian_phone=@guardian_phone, guardian_relation=@guardian_relation, address=@address, care_start=@care_start,
    care_end=@care_end, care_notes=@care_notes, status=@status WHERE id=@id`).run({
    ...body, id: Number(id), address: body.address ?? "", care_start: body.care_start ?? "", care_end: body.care_end ?? "",
    care_notes: body.care_notes ?? "", status: body.status ?? "활성",
  });
  if (!result.changes) return NextResponse.json({ error: "환자 정보를 찾을 수 없습니다." }, { status: 404 });
  return NextResponse.json(db.prepare("SELECT * FROM patients WHERE id = ?").get(Number(id)));
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  const result = db.prepare("DELETE FROM patients WHERE id = ?").run(Number(id));
  if (!result.changes) return NextResponse.json({ error: "환자 정보를 찾을 수 없습니다." }, { status: 404 });
  return NextResponse.json({ success: true });
}
