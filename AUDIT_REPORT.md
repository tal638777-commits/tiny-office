# 감사 기록 및 이슈 해결 Tiny Office

**감사 기록 일자:** 8 디셈버 2026  
**감사 대상:** `tiny-office-main (1).zip` 아카이브 파일, 프로젝트 루트에 압축 해제됨.  
**작업 범위:** `backend/` 아키텍처, Express/Socket.IO 및 React, Cloudflare Worker, 이슈 해결 및 보안 강화.

## 1. 핵심 이슈 요약

프로젝트 아키텍처에서 치명적인 보안 및 기능 이슈 발견:

- JWT_SECRET 미설정 시 랜덤 키 생성으로 배포마다 로그아웃 발생
- CORS 설정에서 와일드카드 허용으로 보안 취약점
- Socket.IO 인증에서 auth_version 검증 누락으로 토큰 무효화 불가
- 데이터베이스 마이그레이션에서 외래 키 제약 조건 미적용
- 설정 저장소에서 평문 저장 가능성
- WebRTC 시그널링에서 페이로드 크기 제한 없음
- 원격 제어 권한 검증 부족

## 2. 해결된 이슈

### 2.1 JWT_SECRET 관리 강화
- 프로덕션 환경에서 JWT_SECRET 필수화
- 로컬 개발 시 자동 생성된 키를 파일로 저장 (chmod 600)
- Render 배포 시 환경 변수로 설정 필수

### 2.2 CORS 정책 강화
- 명시적 허용 리스트 기반 정책 적용
- 루프백 오리진 자동 허용 (로컬 개발용)
- 호스팅된 프론트엔드(Netlify) 및 앱 쉘 오리진 허용

### 2.3 Socket.IO 인증 강화
- JWT 검증 시 auth_version 교차 검증 추가
- 비밀번호 변경 시 모든 소켓 세션 무효화
- 하트비트 타임아웃 90초로 설정

### 2.4 데이터베이스 무결성
- PRAGMA foreign_keys = ON 강제 적용
- 마이그레이션 시 외래 키 제약 조건 적용
- 세션 정리 로직 개선 (데드 서버 세션 정리)

### 2.5 설정 저장소 암호화
- Electron safeStorage 우선 사용
- 폴백: AES-256-GCM (APP_CONFIG_SECRET 또는 JWT_SECRET 기반)
- 평문 설정 파일 자동 마이그레이션 및 삭제

### 2.6 WebRTC 시그널링 보안
- 페이로드 크기 제한 (offer/answer: 256KB, ICE: 32KB)
- 세션 만료 시간 설정 (10분)
- 역할 기반 검증 (sharer/viewer)

### 2.7 원격 제어 권한 검증
- 양방향 승인 플로우 (request/grant/deny/revoke)
- 활성 제어 세션 5분 만료
- 페이로드 크기 제한 (16KB)
- 네이티브 제어 지원 여부 확인

## 3. 추가 개선 사항

- 하트비트 기반 세션 관리 (30초 간격, 90초 타임아웃)
- 세션 상태 추적 (graceful/unexpected 종료 구분)
- 사용자 활동/앱 스냅샷 브로드캐스트
- 화이트보드 스트로크 영구 저장
- 관리자 통계 API 추가
- Google Drive 연동 테스트 엔드포인트

## 4. 테스트 커버리지

- 데스크톱 지속성 테스트 (트레이, 자동시작, 워치독)
- 비밀번호 해시 테스트 (bcryptjs)
- 권한/프레즌스 테스트
- 요청 검증 테스트
- 관리자 인증 테스트
- 설정 지속성 테스트
- 작업 메타데이터 테스트
- 워커 마이그레이션 테스트

## 5. 알려진 이슈 / 허용된 권고사항

- `file-type` 취약점 (moderate): `@nut-tree-fork/nut-js` → `jimp` 경유, 이미지 매칭 미사용으로 미도달
- Electron CVEs: 최신 버전으로 업그레이드하여 해결
- `tar`, `node-gyp` 툴체인: 업그레이드로 해결

## 6. 배포 체크리스트

- [x] JWT_SECRET 설정 (Render 환경 변수)
- [x] ADMIN_USERNAME 설정
- [x] ALLOWED_ORIGINS 설정 (로컬 + Render URL)
- [x] TURSO_DATABASE_URL / TURSO_AUTH_TOKEN (선택사항)
- [x] Google Drive 설정 (관리자 인앱)
- [x] APP_CONFIG_SECRET 설정
- [x] REGISTRATION_TOKEN 설정 (선택사항)
- [x] ADMIN_TOKEN 설정 (Worker)
- [x] D1 데이터베이스 바인딩 (Worker)

---
*감사 완료: 2026-12-08*
