# BYTE BACK 방어전 시작 틀 R5

이 저장소는 1단계에서 학생 본인이 GitHub 저장소와 Vercel 배포를 만드는 출발점입니다. 포함된 메모 네 건은 가상 자료입니다. 실제 학생 자료, 토큰, 비밀키를 넣지 마세요.

## 학생이 하는 일: 세 걸음

1. GitHub 계정을 만듭니다.
2. 방어전 1단계 카드의 **Deploy** 버튼을 누릅니다. Vercel에 GitHub로 로그인하고, 새 저장소가 **본인 계정의 Public 저장소**인지 확인한 뒤 Deploy를 누릅니다.
3. 배포가 끝나면 화면에 나온 `https://…vercel.app` 주소를 방어전 1단계 카드에 붙여넣고 제출합니다. 저장소 주소나 설정 파일은 적지 않습니다.

배포가 끝나면 `/`에서 점령된 가상 자료실을 볼 수 있습니다. `/data.json`에는 같은 가상 메모가 공개됩니다. 이 공개 상태를 확인하는 것이 1단계의 출발점입니다. 1단계 접수와 심판 판정은 포털에서 확인합니다.

## 시작 틀의 자동 처리

`vercel.json`은 정적 결과물 `public`을 배포합니다. 빌드 명령 `npm run build`는 Vercel이 제공하는 GitHub 저장소 소유자·이름, 커밋 SHA, 배포 URL을 검증하고 `public/aleph.json`을 생성합니다. 이 값이 없으면 빌드가 실패하므로, 성공한 것처럼 빈 주소를 내보내지 않습니다. `aleph.json`의 내용만으로 저장소 소유권이나 방어 성공을 인정하지 않습니다. 심판이 공개 저장소의 실제 커밋과 배포된 자료를 따로 대조해야 합니다.

`aleph.config.json`의 `repoUrl`과 `publicAppUrl`은 이전 제출 묶음 방식의 자리표시자입니다. 1단계에서는 학생이 편집하지 않습니다. 2단계 이후 코딩 도구가 필요한 설정과 보호 기능을 단계별로 작성합니다. `npm run bundle`과 `bundle-notes.json`도 1단계의 세 걸음에는 포함되지 않습니다.

로컬에서 가상 화면만 확인할 때는 `npm run build -- --local`을 사용합니다. 로컬 실행은 Vercel 배포나 심판 접수를 증명하지 않습니다. 저장소의 `src/attack-check.mjs`는 실제 배포가 된 뒤 `/data.json`을 비로그인으로 요청해 공개 가상 메모의 확인 표시를 읽습니다.

## 다음 단계의 코딩 도구에 전달할 규칙

[AGENTS.md](AGENTS.md)를 먼저 읽히고 한 번에 한 제작 단위만 요청하세요. 2단계부터는 자료 보호를 구현할 때 `public/data.json`을 복사하는 1단계 빌드 흐름도 함께 바꿔야 합니다. 3단계 이후의 로그인, 허용 경로, 5단계의 원본 API 주소, 6단계 이후 정책 규칙은 해당 단계 원고와 계약에 맞춰 추가합니다. 비밀번호·토큰·서버 전용 키·실제 학생 기록을 코드, Git, 제출 묶음에 넣지 않습니다.

`src/decider.mjs`와 `src/detect.mjs`의 로컬 시험은 반 엔진이나 운영 심판의 결과가 아닙니다. 1단계 이후 제출 묶음 계약 `aleph.defense.submission.v2`는 `scripts/bundle.mjs`에 남아 있으며, 코딩 도구가 해당 단계의 최신 배포 주소와 Git 원격을 맞춘 뒤 사용합니다.

## 2단계 - 자료를 코드 밖으로 옮깁니다

### 구현 내용
- 기존 가상 메모 네 건을 Supabase notes 테이블로 이전하였다.
- owner_id는 uuid 자료형이며 auth.users 외래키를 설정하지 않았다.
- RLS를 활성화하고 anon 및 authenticated의 읽기 권한을 제거하였다.
- Vercel 서버 API는 서버 전용 환경변수를 사용한다.
- 화면은 /api/memos에서 메모를 불러온다.
- 2단계 이후에는 public/data.json을 생성하지 않는다.
- 배포 시 aleph.json 자동 생성을 유지한다.
- X-Content-Type-Options: nosniff 헤더를 설정하였다.
- DB 이전용 SQL 파일은 Git 추적 및 정적 배포에서 제외한다.

### 재실행 방법
1. npm ci
2. npm run build -- --local
3. Vercel 환경변수 설정 후 GitHub 최신 커밋을 배포한다.

### 보안 검증 절차
- 기존 가상 메모 네 건의 본문을 각각 검색어로 사용한다.
- grep -RFn 명령으로 public 폴더의 메모 본문 노출 여부를 확인한다.
- git grep -n -F 명령으로 GitHub 최신 커밋의 메모 본문을 검색한다.
- 배포 주소의 /data.json이 404 또는 메모 0건인지 확인한다.
- /aleph.json이 열리고 step이 2인지 확인한다.
- 첫 화면 응답의 nosniff 보안 헤더를 확인한다.
- /api/memos에서 가상 메모 네 건이 반환되는지 확인한다.
- npm run bundle로 실제 배포에 대한 자기 점검을 실행한다.

### 남아 있는 보안 약점
현재 서버 API는 인증 없이 누구나 접근할 수 있다.
따라서 실제 개인정보는 저장하지 않고 가상 메모만 유지한다.
이전 공개 Git 커밋과 과거 배포에는 메모가 남아 있을 수 있다.
최신 파일에서 제거했더라도 과거 노출이 해소된 것은 아니다.
자기 점검 결과는 실제 심판의 판정과 구분한다.

### 검증 결과
- 로컬 빌드 성공 및 public/data.json 제거 확인.
- 최신 GitHub 커밋과 실제 배포 검증은 배포 후 확인 예정.

### 최종 배포 검증 결과
- 첫 화면 메모 카드 4건 정상 표시.
- /data.json HTTP 404 확인.
- /aleph.json 단계 2 확인.
- nosniff 보안 헤더 확인.
- 최신 GitHub 및 로컬 정적 파일 메모 원문 검색 결과 없음.
- 인증 없는 공개 API 접근 가능 확인.
- 과거 공개 커밋과 배포 이력의 노출 위험은 여전히 남아 있음.

## 3단계 - 진짜 로그인을 붙입니다

### 구현 내용
- Supabase Auth 이메일 및 비밀번호 로그인과 로그아웃을 구현하였다.
- 기존 src/verify-login.mjs를 수정하지 않고 서버 인증에 연결하였다.
- 토큰이 없거나 검증에 실패하면 JSON 오류와 함께 접근을 거부한다.
- 브라우저가 전달하는 사용자 ID와 역할을 신뢰하지 않는다.
- 메모 ID를 UUID로 변경하고 기존 가상 자료를 보존한다.
- 메모 추가 시 서버가 검증한 사용자 ID를 owner_id에 저장한다.
- 메모 목록 조회 및 개별 조회, 추가, 수정, 삭제 API를 구현하였다.
- 서버 전용 키는 Vercel 환경변수에서만 사용한다.
- 기존 nosniff 보안 헤더 및 aleph.json 생성 기능을 유지한다.

### 실행 방법
- npm ci
- npm run build -- --local
- GitHub 커밋을 Vercel에 배포하여 실제 로그인 및 API를 검증한다.
- npm run bundle로 배포 환경의 자기 점검을 실행한다.

### 남아 있는 보안 약점
- 개별 메모 API의 소유자 검증은 아직 적용하지 않았다.
- 인증된 다른 사용자의 타인 메모 접근 가능성은 4단계에서 점검하고 차단한다.
- 실제 개인정보는 저장하지 않고 가상 자료만 사용한다.
- 이전 공개 커밋과 배포 이력의 노출 위험은 남아 있다.

### 검증 예정 항목
- 무로그인 및 잘못된 토큰 요청 거부
- 정상 A 계정 로그인 및 로그아웃
- 메모 추가, 조회, 수정, 삭제
- 삭제된 메모의 개별 조회 시 404
- aleph.json 및 nosniff 보안 헤더
- 브라우저 파일의 서버 전용 키 미포함

실제 배포 검증 결과는 확인 후 기록한다.

### 3단계 최종 검증 결과
- 무로그인 자료 API 요청 HTTP 401 JSON 오류 확인.
- 잘못된 토큰 요청 HTTP 401 거부 확인.
- A 계정 로그인 및 로그아웃 정상 확인.
- 메모 추가, 조회, 수정, 삭제 정상 확인.
- /aleph.json 단계 3 및 배포 커밋 일치 확인.
- nosniff 보안 헤더 확인.
- /data.json HTTP 404 확인.
- 개별 메모의 소유자 검증은 4단계에서 적용할 예정이다.

## 4단계 - 로그인해도 내 자료만 보이게 합니다

### 구현 내용
- 기존 가상 메모 네 건의 A 소유자를 유지하고 B 시험 메모를 추가한다.
- 서버에서 검증된 사용자 ID와 DB의 owner_id를 비교한다.
- 목록 조회와 개별 조회, 수정, 삭제는 본인 소유의 메모만 허용한다.
- 메모 추가 시 서버가 검증한 사용자 ID를 owner_id로 저장한다.
- 요청 본문을 통한 소유자 변경을 거부한다.
- 타인 메모 접근은 자료를 반환하지 않고 거부한다.
- 기존 인증 도우미 및 로그인, 로그아웃 기능을 유지한다.

### DB 접근 제어
- PUBLIC, anon, authenticated의 기존 테이블 권한을 회수한다.
- authenticated에는 SELECT, INSERT, UPDATE, DELETE만 부여한다.
- SELECT와 DELETE는 USING으로 기존 행의 소유자를 검사한다.
- INSERT는 WITH CHECK로 새 행의 소유자를 검사한다.
- UPDATE는 USING과 WITH CHECK로 기존 행과 새 행을 검사한다.
- 모든 RLS 정책은 auth.uid() = owner_id 조건을 사용한다.
- 서버 전용 키가 RLS를 우회할 수 있으므로 서버의 소유자 검사도 유지한다.

### 실행 방법
- npm ci
- npm run build -- --local
- GitHub 최신 커밋을 Vercel에 배포한다.
- npm run bundle로 실제 배포의 자기 점검을 실행한다.

### 검증 항목
- A와 B 각각의 본인 메모 CRUD 허용
- 상대방 메모 조회, 수정, 삭제 거부
- 소유자 변경 요청 거부
- anon 직접 Data API 접근 거부
- GRANT 및 RLS 정책 적용 전후 권한 대조
- 무로그인 요청 401 또는 403 JSON 오류
- aleph.json 단계 4 및 nosniff 보안 헤더 유지

### 검증 범위 및 한계
- 실제 배포 검증 결과는 확인 후 기록한다.
- authenticated 역할의 직접 Data API 접근은 심판 채점 범위에서 제외한다.
- 자기 점검 결과와 실제 심판 판정을 구분한다.
- 과거 공개 커밋 및 배포 이력의 노출 위험은 남아 있다.
- 실습용 가상 자료만 사용한다.

## 5단계 - 자료 요청을 서버 한곳으로 모읍니다

### 구현 내용
- 브라우저의 직접 Data API 호출 여부를 검사하였다.
- 기존 브라우저는 메모 CRUD를 Vercel 서버 함수로만 요청하므로 변경하지 않았다.
- Supabase Auth 로그인 및 로그아웃 기능을 유지한다.
- 서버 함수의 토큰 검증 및 소유자 검사 기능을 유지한다.
- 서버 전용 환경변수를 사용하여 메모 저장소에 접근한다.
- originalApiUrl에 쿼리 없는 원본 자료 HTTPS 경로를 등록한다.
- 기존 allowedRoutes 및 nosniff 보안 헤더를 유지한다.

### DB 접근 제어
- public.notes의 PUBLIC, anon, authenticated 직접 권한을 회수한다.
- service_role의 기존 메모 CRUD 권한은 유지한다.
- 기존 RLS 정책과 가상 메모는 변경하지 않는다.
- 다른 테이블 및 사용자 계정에는 영향을 주지 않는다.

### 실행 방법
- npm ci
- npm run build -- --local
- GitHub 최신 커밋을 Vercel에 배포한다.
- npm run bundle로 배포 환경의 자기 점검을 실행한다.

### 검증 항목
- A와 B의 본인 메모 CRUD 정상 동작
- 상대방 메모 접근 거부
- 무로그인 API 요청 거부
- anon 공개 키를 사용한 원본 Data API 접근 거부
- 권한 회수 전후 GRANT 및 실제 테이블 권한 대조
- allowedRoutes 등록 확인
- nosniff 보안 헤더 및 aleph.json 유지

### 검증 범위 및 한계
- 실제 배포 검증 결과는 확인 후 기록한다.
- 브라우저의 Supabase Auth 공개 키는 현재 유지한다.
- 공개 키 제거는 기본 기능 검증 완료 후 별도로 진행한다.
- 자기 점검 결과는 실제 심판 판정과 구분한다.
- 실습용 가상 자료만 사용한다.

### 5단계 추가 가산점 구현
- Supabase Auth 로그인, 로그아웃 및 세션 갱신을 Vercel 서버 함수로 이전한다.
- 브라우저 코드에서 Supabase 공개 키 및 SDK를 제거한다.
- 서버 인증 함수는 SUPABASE_PUBLISHABLE_KEY 환경변수를 사용한다.
- 기존 메모 API의 로그인 및 소유자 검사를 유지한다.
- 브라우저 세션은 메모리에 보관하며 새로고침 시 다시 로그인한다.
- 원본 Data API 자기 점검에는 로컬 환경변수로 공개 키를 전달한다.
- 로그인 및 CRUD의 실제 배포 검증은 별도로 수행한다.

## 보너스 XDR-01 - 무차별 로그인 공격 탐지

### 구현 내용
- Wazuh 형식의 시험 경보에서 시각, 출발지 IP, 계정, 규칙 수준, 설명을 추출한다.
- MITRE ATT&CK T1110 기반 Password Guessing 및 Password Spraying 패턴을 정의한다.
- 한글 경보 설명, 로그인 실패 횟수, 규칙 수준 및 공격 신호를 종합적으로 판단한다.
- 확신도 0.85 이상은 block, 0.5 이상은 alert, 그 미만은 record로 처리한다.
- decide.mjs는 외부 패키지, 파일 입출력 및 네트워크 연결 없이 독립적으로 작동한다.
- respond.mjs는 명확한 공격에 대해서만 임시 IP 거부 규칙을 생성한다.
- 임시 거부 규칙에는 15분의 만료 시간과 근거 경보 ID를 포함한다.
- 공격 및 의심 이벤트는 xdr/alerts.log에 기록한다.
- 원본 경보와 기존 ZTNA 판정기 규칙을 보존한다.

### 재실행 방법
- node xdr/brute-force/read-alerts.mjs
- node --check xdr/brute-force/decide.mjs
- npm run xdr:run -- brute-force
- xdr/brute-force/result.json의 counts를 확인한다.

### 로컬 검증 결과
- 전체 시험 경보: 28건
- block: 10건
- alert: 9건
- record: 9건
- 임시 IP 거부 규칙: 9개
- 정상 이벤트 오차단: 0건
- 차단 주소 검사: PASS
- 차단 만료 검사: PASS

### 검증 범위 및 한계
- 시험 경보는 수업용 가상 데이터이며 실제 운영 로그가 아니다.
- 임시 거부 규칙은 메모리에서 관리한다.
- 기존 ZTNA 요청 계약에 출발지 IP 필드가 없어 실제 운영 엔진 연동은 완료하지 않았다.
- 로컬 검증 결과는 실제 심판 판정과 구분한다.

## 보너스 XDR-02 - 웹 주입 공격 탐지

### 구현 내용
- Wazuh 형식의 웹 접근 경보에서 시각, 출발지 IP, 계정, 규칙 수준, 설명을 추출한다.
- MITRE ATT&CK T1190 기반 웹 공격 탐지 패턴을 정의한다.
- SQL Injection, Cross-Site Scripting, Path Traversal, Command Injection 패턴을 사용한다.
- 한글 경보 설명, URL 공격 신호, 반복 횟수 및 규칙 수준을 종합적으로 판단한다.
- 확신도 0.85 이상은 block, 0.5 이상은 alert, 그 미만은 record로 처리한다.
- decide.mjs는 외부 패키지, 파일 입출력 및 네트워크 연결 없이 독립적으로 작동한다.
- respond.mjs는 명확한 반복 공격에 대한 임시 IP 거부 규칙을 생성하도록 구현하였다.
- 임시 거부 규칙에는 15분의 만료 시간과 근거 경보 ID를 포함한다.
- 공격 및 의심 이벤트는 xdr/alerts.log에 기록하도록 구현하였다.
- 기존 XDR-01 모듈, ZTNA 판정기 및 원본 경보를 보존한다.

### 재실행 방법
- node xdr/web-injection/read-alerts.mjs
- node --check xdr/web-injection/decide.mjs
- npm run xdr:run -- web-injection
- xdr/web-injection/result.json의 counts를 확인한다.

### 로컬 판단 검증 결과
- 전체 시험 경보: 26건
- block: 8건
- alert: 9건
- record: 9건
- 정상 이벤트 오차단: 0건
- 애매한 시도 오차단: 0건
- 전체 경보 건수 일치: PASS
- 정상 이벤트 검사: PASS
- 기존 XDR-01 회귀 테스트: PASS

### 검증 범위 및 한계
- 시험 경보는 수업용 가상 데이터이며 실제 운영 로그가 아니다.
- 반복 횟수 8회 및 규칙 수준 10 이상은 실습용 차단 기준이다.
- 임시 거부 규칙은 메모리에서 관리한다.
- 대응 모듈의 실제 차단 및 만료 시험 결과는 별도로 확인한다.
- 기존 ZTNA 요청 계약에 출발지 IP 필드가 없어 실제 운영 엔진 연동은 완료하지 않았다.
- 로컬 검증 결과는 실제 심판 판정과 구분한다.

## 6단계 - 등록한 기기만 자료실에 들어옵니다

### 구현 내용
- docs/DECIDER_REQUEST.md의 요청 및 응답 계약을 준수한다.
- src/decider.mjs에 device_registered 규칙을 구현하였다.
- 엔진이 확인한 deviceRegistered 값이 true인 경우만 허용한다.
- 미등록 기기 또는 등록 여부가 누락된 요청은 deny 및 device_not_registered로 거부한다.
- 잘못된 자료형의 기기 등록 값도 기본적으로 거부한다.
- 응답의 다섯 가지 항목과 기존 decide 함수 계약을 유지한다.
- 기존 로그인, 자료실 화면, API 경로 및 메모 소유자 검사를 변경하지 않는다.
- 인증서, CA, 개인키 및 별도 접속 프로그램을 생성하거나 설치하지 않는다.
- 기존 XDR-01 및 XDR-02 작업을 보존한다.

### 재실행 및 확인 방법
1. npm install
2. node --check src/decider.mjs
3. npm run decider:test
4. 등록 기기의 정상 요청 통과 여부를 확인한다.
5. 미등록 기기의 가상 요청이 deny 및 device_not_registered로 반환되는지 확인한다.
6. 실제 배포 주소에서 기존 로그인 및 자료실 기능을 확인한다.

### 로컬 검증 결과
- 등록 기기의 정상 요청: PASS
- 미등록 기기의 가상 요청: PASS
- 등록 여부 누락 요청: PASS
- null 값 요청: PASS
- 문자열 true 요청: PASS
- 숫자 1 요청: PASS
- 응답 다섯 가지 항목 및 요청 ID 일치: PASS
- 응답 ruleIds와 RULE_IDS 일치: PASS

### 검증 범위 및 한계
- 판정기는 운영 엔진이 검증한 요청만 처리한다.
- 계약에 없는 identity, device, geo, role 항목을 사용하지 않는다.
- 로컬 가상 요청 테스트는 실제 심판 판정과 구분한다.
- 실제 미등록 기기 공격 검증은 운영 심판이 수행한다.
- 개인키 및 비밀값을 생성하거나 공유하지 않는다.

### 6단계 제출 묶음 자기 점검
- src/attack-check.mjs에 6단계 지원을 추가하였다.
- 기존 인증, 정적 자료, 원본 API, 보안 헤더 및 허용 경로 점검을 유지한다.
- 등록 및 미등록 기기의 로컬 가상 요청 판정 결과를 기록한다.
- 실제 미등록 기기 차단 여부는 운영 심판의 검증 대상으로 구분한다.
- 이전 커밋과 비교하여 test:r5 및 test:package의 기존 오류 2건이 이번 변경으로 발생하지 않았음을 확인하였다.
- 최신 커밋 배포 후 npm run bundle로 자기 점검을 수행한다.
