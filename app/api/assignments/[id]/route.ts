import { NextResponse } from "next/server";
import db from "@/lib/database";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request,{params}:Context) {
  const {id:rawId}=await params; const id=Number(rawId); const body=await request.json();
  if (body.end_time <= body.start_time) return NextResponse.json({error:"종료 시간은 시작 시간보다 늦어야 합니다."},{status:400});
  const current=db.prepare("SELECT * FROM assignments WHERE id=?").get(id) as {status:string}|undefined;
  if (!current) return NextResponse.json({error:"배정 정보를 찾을 수 없습니다."},{status:404});
  if (current.status==="취소"||current.status==="거절") return NextResponse.json({error:"취소 또는 거절된 배정은 수정할 수 없습니다."},{status:409});

  const conflict=db.prepare(`SELECT id FROM assignments WHERE caregiver_id=? AND work_date=? AND id!=? AND status NOT IN ('취소','거절') AND start_time<? AND end_time>?`).get(body.caregiver_id,body.work_date,id,body.end_time,body.start_time);
  if (conflict) return NextResponse.json({error:"이미 해당 시간에 배정된 간병인입니다."},{status:409});

  db.prepare(`UPDATE assignments SET patient_id=?,caregiver_id=?,work_date=?,start_time=?,end_time=?,work_type=?,memo=? WHERE id=?`).run(body.patient_id,body.caregiver_id,body.work_date,body.start_time,body.end_time,body.work_type||"주간",body.memo||"",id);
  return NextResponse.json(db.prepare(`SELECT a.*,p.patient_name,c.name AS caregiver_name FROM assignments a JOIN patients p ON p.id=a.patient_id JOIN caregivers c ON c.id=a.caregiver_id WHERE a.id=?`).get(id));
}

export async function PATCH(request: Request,{params}:Context) {
  const {id:rawId}=await params; const id=Number(rawId); const body=await request.json();
  const current=db.prepare("SELECT * FROM assignments WHERE id=?").get(id) as {status:string}|undefined;
  if (!current) return NextResponse.json({error:"배정 정보를 찾을 수 없습니다."},{status:404});
  if (body.action==="approve") {
    if (current.status!=="대기") return NextResponse.json({error:"대기 상태인 배정만 승인할 수 있습니다."},{status:409});
    db.prepare(`UPDATE assignments SET status='승인',approved_by=?,approved_at=CURRENT_TIMESTAMP,cancel_reason='',cancelled_at=NULL WHERE id=?`).run(body.approved_by||"관리자",id);
  } else if (body.action==="cancel") {
    if (current.status==="취소"||current.status==="거절") return NextResponse.json({error:"이미 취소 또는 거절된 배정입니다."},{status:409});
    if (body.status!=="취소"&&body.status!=="거절") return NextResponse.json({error:"취소 또는 거절 사유를 선택해 주세요."},{status:400});
    if (!String(body.reason||"").trim()) return NextResponse.json({error:"사유를 입력해 주세요."},{status:400});
    db.prepare(`UPDATE assignments SET status=?,cancel_reason=?,cancelled_at=CURRENT_TIMESTAMP WHERE id=?`).run(body.status,String(body.reason).trim(),id);
  } else return NextResponse.json({error:"지원하지 않는 작업입니다."},{status:400});
  return NextResponse.json(db.prepare(`SELECT a.*,p.patient_name,c.name AS caregiver_name FROM assignments a JOIN patients p ON p.id=a.patient_id JOIN caregivers c ON c.id=a.caregiver_id WHERE a.id=?`).get(id));
}

export async function DELETE(_request:Request,{params}:Context) {
  const {id}=await params;
  const result=db.prepare("DELETE FROM assignments WHERE id=?").run(Number(id));
  if (!result.changes) return NextResponse.json({error:"배정 정보를 찾을 수 없습니다."},{status:404});
  return NextResponse.json({success:true});
}
