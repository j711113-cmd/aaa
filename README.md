# 돌봄파트너 간병회사 프로그램

Next.js와 SQLite 기반의 간병 관리 프로그램입니다.

## 개발 실행

```bash
npm install
npm run db:migrate
npm run dev
```

## Windows 단일 실행 파일 만들기

Windows 64비트 환경에서 실행합니다.

```bash
npm install
npm run dist:x64
```

빌드가 완료되면 `dist/돌봄파트너-0.1.0.exe`가 생성됩니다. 이 파일은 포터블 방식의 단일 EXE로 실행되며, 데이터는 Windows 사용자 폴더의 앱 데이터에 저장됩니다.
