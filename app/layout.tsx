import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata={title:"돌봄파트너 | 간병 관리",description:"환자·보호자와 간병인 정보를 관리하는 간병회사 운영 프로그램"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ko"><body><nav className="care-site-nav"><a className="care-site-brand" href="/">돌봄파트너</a><div><a href="/">환자·간병인</a><a href="/assignments">간병 배정</a></div></nav>{children}</body></html>}
