import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "돌봄파트너 | 간병 관리",
  description: "환자·보호자와 간병인 정보를 관리하는 간병회사 운영 프로그램",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}
