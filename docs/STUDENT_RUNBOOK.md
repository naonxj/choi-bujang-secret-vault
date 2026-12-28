# 케셰브(Keshev) 학생용 실행 설명서 및 시스템 구성도

- 작성 기준: 2026-12-28, 20단계 구현 커밋 `8d8123f8cfd0a7519df73c201bea6b7a665f54e4`.
- 프로젝트: [naonxj/choi-bujang-secret-vault](https://github.com/naonxj/choi-bujang-secret-vault), `main`.
- 이 문서는 21단계 학생 작성 문서이다. 기존 루트 README(1~12단계 자료실 실습)와 [on-client/README.md](../on-client/README.md)(제공 시작 틀)를 보존한다. 앱 코드·설정·의존성은 변경하지 않았다.
- 이전 화면 관찰, 소스 검토, 모의 검사와 21단계 학생 PC 재현 기록을 아래에서 구분한다. 2026-12-28 학생이 실제 PowerShell 명령 출력과 브라우저 화면을 제공하여 로컬 시작·종료·재실행을 확인했다(7장).

## 1. 목적, 기능 및 지원 환경

케셰브는 ZTNA · XDR 보안 Agent의 학습용 로컬 앱이다. 본인의 로그인·기기·세션 정보, 업무 앱 접근 판정, 최근 보안 기록 및 경보, 알림·진단, AI 참고 설명과 조치 상태, 승인된 공개 설치 패키지의 알려진 취약점 조회 결과를 표시한다. 학생 화면은 제공 서버가 전달한 결과를 해석·표시하며 접근 정책을 자체 결정하거나 실제 보안 조치를 집행하지 않는다.

| 항목 | 기준과 확인 범위 |
|---|---|
| 시작 틀 | `on-client/package.json`의 버전 **0.2.22** (원문 확인). 진단 응답의 `component: on-client`, `version: 0.1.0`은 서비스 버전이며 시작 틀 버전과 구분한다. |
| Node.js | 수업 기준 및 package engines: **24.19.0**. 제공 실행 도구는 22~24 메이저 버전을 허용한다. 21단계 학생 PC에서 `node -v`로 **v24.19.0**을 확인했다. `npm -v`는 **11.17.0**이다. 별도 모의 검사 환경의 Node.js v24.24.0을 학생 PC 버전으로 보고하지 않는다. |
| OS/셸 | Windows PC, PowerShell. 이전 Windows 브라우저에서 실행 화면을 관찰했다. PowerShell `$PSVersionTable.PSVersion` 출력은 **5.1.26100.10248**이다. Windows OS의 정확한 버전·빌드는 별도 명령으로 확인하지 않았다. macOS/Linux 및 다른 Node 버전에서 Windows 전용 실행 도구·PC 조회·native 연결은 검증하지 않았다. |
| 브라우저 | 기존 Windows Edge 화면에서 확인. 브라우저 정확한 버전·다른 브라우저 호환성은 미확인. |
| Git | 학생 PC `git --version` 출력: **2.56.1.windows.1**. 기존 같은 저장소의 main 커밋을 내려받아 실행한다. GitHub 열람 권한이 필요하다. |
| npm 의존성 | `on-client/package.json`에는 외부 npm 의존성·devDependencies가 없다. 앱 실행에 별도 npm 설치가 필요하지 않다. `on-client/package-lock.json`은 해당 기준 커밋에 없다. |
| 상위 프로젝트 | 루트 `package.json`과 `package-lock.json`은 앞 단계 자료실 프로젝트용이다. 루트 lockfileVersion=3, 직접 의존성의 잠금 버전은 `@supabase/supabase-js 2.117.2`, `jose 6.2.12`이다(커밋 원문에서 확인; 실제 node_modules 설치 확인 아님). 케셰브만 실행할 때 루트 npm 설치·빌드·Vercel 배포를 하지 않는다. |

공식 제공 문서: [시작·실행 안내](../on-client/docs/STUDENT_LAUNCH_GUIDE.md), [개발 계약](../on-client/docs/IMPLEMENTATION_CONTRACT.md), [연결 문제 해결](../on-client/docs/CONNECTION_TROUBLESHOOT.md). 시작 틀 README가 언급하는 `.env.example`은 기준 커밋의 `on-client/.env.example`에서 확인되지 않았다. 로컬에 설정 파일을 임의로 만들거나 실제 자격값을 채우지 않는다.

## 2. 프로젝트 위치 및 실행 절차

### 작업 폴더

기존 학생 PC의 Git 최상위 폴더는 `C:\Users\Administrator\choi-bujang-secret-vault`이고 앱 폴더는 그 아래 `on-client`이다. 다른 PC에서는 본인이 받은 저장소 위치로 바꾼다. PowerShell의 `$HOME`이 기존 사용자 폴더를 가리키는 환경을 예시로 사용한다.

```text
choi-bujang-secret-vault/                Git 최상위 (커밋·원문 준비)
├─ README.md                           앞 단계 자료실 프로젝트 기록
├─ package.json / package-lock.json    앞 단계 프로젝트 설정·잠금 파일
├─ docs/STUDENT_RUNBOOK.md              이 학생 설명서
└─ on-client/                          케셰브 실행 폴더
   ├─ README.md / package.json         제공 안내 및 앱 버전·실행 스크립트
   ├─ tools/start-alekov.ps1            제공 Windows 실행 도구
   ├─ public/index.html                제공 화면·버튼
   ├─ public/app.js                    제공 조회·입력 검증·학생 함수 연결
   ├─ public/vulnerabilities-view.mjs   제공 OSV 결과 정규화·표시
   ├─ src/server.mjs                   로컬 HTTP 서버
   ├─ src/engine.mjs                   원천 엔진/예제/미연결 처리
   ├─ src/engine/sdp-host.mjs           SDP 호스트 연결
   ├─ src/connection/manager.mjs        제공 AI 연결 관리
   ├─ src/ai/vault-service.mjs          제공 AI 게이트 연동
   ├─ src/actions/service.mjs           제공 조치 처리 서비스
   ├─ src/vulnerabilities/project-scan.mjs  제공 승인 패키지 조회
   ├─ student/engine-adapter.mjs        제공 어댑터 계약/등록 위치(변경 안 함)
   ├─ student/extension.mjs             학생 13~20단계 표시 함수 8개
   └─ docs/                            제공 안내·계약
```

### 처음 준비 / 기존 프로젝트 갱신

이미 저장소가 있는 학생은 새로 clone하지 않는다. 다른 사람이 새 위치에서 준비할 경우 열람 권한으로 `git clone https://github.com/naonxj/choi-bujang-secret-vault.git`를 수행한 뒤 받은 실제 경로에서 아래 절차를 적용한다. 제출 커밋 재현 시 포털의 40자리 커밋을 기준으로 삼고 기존 작업 폴더를 덮어쓰지 않는다. 새로운 위치에서 특정 커밋을 재현하는 작업은 아직 실행하지 않았다.

기존 앱을 실행 중인 PowerShell의 Ctrl+C로 해당 서버를 종료하고 새 PowerShell 창을 연다.

```powershell
Set-Location "$HOME\choi-bujang-secret-vault"
git status --short
```

변경 사항이 있으면 먼저 본인 작업인지 확인하여 보존한다. 작업 폴더가 깨끗할 때만 현재 main을 받아 커밋을 확인한다.

```powershell
git pull --ff-only origin main
git rev-parse HEAD
Set-Location .\on-client
```

수업용 Node.js 24.19.0을 준비한다. 설치되어 PATH에 등록된 환경이라면 별도 PATH 수정은 필요 없다. 기존 학생 PC에 아래 폴더로 받은 수업용 Node가 있을 때만 PATH를 추가한다. 파일이 없다면 공식 제공 Node 설치 안내를 따른다.

```powershell
if (Test-Path "$HOME\tools\node-v24.19.0-win-x64\node.exe") {
  $env:Path = "$HOME\tools\node-v24.19.0-win-x64;$env:Path"
}
node -v
npm -v
git --version
$PSVersionTable.PSVersion
Get-Location
npm run check
```

`npm run check`는 현재 앱의 package 스크립트에 따라 `node --check student/extension.mjs`만 수행한다. 오류 없이 종료하면 문법 검사를 마친 것이며 기능 테스트나 공식 판정은 아니다. 구문 오류가 있으면 실행 전 학생 파일을 확인한다.

### 기본 실행 / 정상 시작 / 종료

앱 폴더(on-client)의 **PowerShell**에서 실행한다.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1
```

제공 스크립트는 앱 경로, Node 버전, 포트를 점검하고 로컬 서버를 실행한다. 기본 native 계정 연결 준비는 제공 도구가 담당하며 로그인·AI 승인·모델 호출은 자동으로 하지 않는다. 실행 정책 옵션은 이번 프로세스에만 적용한다.

정상 시작 신호(제공 스크립트 원문 기준):

- `케셰브가 켜졌습니다. 브라우저에서 http://127.0.0.1:5189/ 을 여세요.`
- `서버가 응답한 것만 확인했습니다. AI 연결 상태는 화면에서 따로 확인해 주세요.`
- `끄려면 이 창에서 Ctrl+C 를 누르세요.`

브라우저 주소창에 **http://127.0.0.1:5189/** 를 쿼리 문자열 없이 직접 입력한다. 보호 현황, 업무 앱, 보안 기록 메뉴와 학생 표시 영역이 보이면 로컬 시작을 확인한 것이다. 기본 실행에서 보안 데이터의 연결 없음은 외부 연결의 성공을 뜻하지 않는다. 처음 실행 후 화면에 실제 연결되지 않은 결과를 정상 연결이라고 적지 않는다.

종료: 실행한 PowerShell 창에서 Ctrl+C를 누르고 주소가 더 이상 열리지 않는지 확인한다. 재실행: 같은 on-client 폴더에서 같은 명령을 다시 실행한다. 다른 프로그램이 포트를 사용 중이면 해당 프로그램은 종료하지 않고 제공 옵션 `-Port 5190`으로 켠 뒤 `http://127.0.0.1:5190/`을 연다. 이 대체 포트는 원문에서 확인했으나 학생 PC에서 사용 여부는 미확인이다.

예제 화면만 확인할 경우 기존 앱을 종료한 뒤 `powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1 -Demo`로 실행할 수 있다. 제공 package의 `npm run demo`도 예제 서버 실행이다. demo는 실제 SDP·AI 연결 결과가 아니다. `npm start`는 서버만 직접 시작하는 제공 스크립트로, native 계정 연결을 준비하지 않으므로 실제 AI 연결 확인에는 사용하지 않는다. 기존 계정 설정을 임의 변경하지 않는다.

## 3. 글로 쓴 시스템 구성도

```mermaid
flowchart TD
  B["브라우저: 보호 현황 · 업무 앱 · 보안 기록"]
  U["제공 UI: public/index.html · public/app.js"]
  X["학생 표시: student/extension.mjs"]
  S["로컬 앱 서버: src/server.mjs · 127.0.0.1:5189"]
  E["원천 연결: src/engine.mjs · student/engine-adapter.mjs · src/engine/sdp-host.mjs"]
  SDP["접근 제어(SDP/ZTNA) 및 XDR 원천 (운영자 연결 필요)"]
  N["제공 계정 연결: src/connection/manager.mjs"]
  A["제공 AI 서비스: src/ai/vault-service.mjs"]
  G["알레프게이트 / CLCO (수업용 AI)"]
  R["제공 조치 서비스: src/actions/service.mjs"]
  V["제공 패키지 스캐너: src/vulnerabilities/project-scan.mjs"]
  O["OSV: 승인된 공개 패키지의 정확한 버전"]
  B --> U
  U -->|"현재 요청"| S
  S -->|"검증된 응답"| U
  U -->|"snapshot / studentData"| X
  X -->|"DOM / textContent"| U
  S --> E
  E <-->|"운영자 설정이 있는 경우"| SDP
  S --> N
  S --> A
  N --> G
  A <-->|"앱 권한·모델 점검 / 사건 참고 설명"| G
  S --> R
  R -.->|"원천 조치 연결이 준비된 경우에만"| SDP
  S --> V
  V <-->|"설정 및 승인 목록이 있는 경우"| O
```

- 브라우저는 loopback의 로컬 앱 서버만 요청한다. 학생 함수는 브라우저 내부에서 제공 UI가 넘긴 현재 자료의 DOM을 반환한다. `public/app.js`의 `studentData`, `renderStudent`, `STUDENT_SLOTS`가 학생 함수와 제공 UI를 연결한다. 학생 함수는 외부 원천이나 AI 게이트를 직접 호출하지 않는다.
- 서버 응답은 `ok/data/meta` 또는 `ok:false/error/meta` 형태다. 연결·권한·스키마 확인 실패를 성공으로 바꾸지 않는다. 제공 UI의 요청 세대 관리가 취소·갱신 뒤 이전 응답을 폐기한다.
- 로그인·접속 판정·보안 기록은 SDP/XDR 원천 상태에 의존한다. 원천 연결이 없어도 로컬 UI가 켜질 수 있고 예제 데이터는 실측이 아니다. 내 PC 상태는 제공 서버의 로컬 PC 관찰이며 SDP 판정과 다르다.
- AI 앱 승인은 포털 확인 페이지를 통한 제공 native 연결이다. 브라우저에 키를 입력하거나 원본 서비스 자격을 복사하지 않는다. 모델 목록 점검과 사건 설명 호출은 서로 다르며 실제 사건 설명에는 현재 사건의 근거가 필요하다. Workbench 개발용 AI, 앱 내 CLCO AI, ALEPH 공식 과제 판정 AI는 별도 역할이다.
- 조치의 사람 확인·요청·접수·결과 재조회는 제공 코드가 담당한다. AI 제안 또는 ACK는 효과 확인이 아니다. 화면 취소는 이미 전달된 조치의 효과를 되돌리지 않는다. 현재 실제 집행 연결은 미완료이다.
- OSV 조회는 제공 스캐너가 대상 프로젝트의 package-lock.json과 설치된 node_modules의 메타데이터를 대조한 후 승인된 공개 패키지의 정확한 버전만 확인한다. 출처는 `https://api.osv.dev/v1/querybatch`이다. 승인 대상 설정이 없으면 조회하지 않으며 회사/비공개 패키지를 임의로 외부 전송하지 않는다.

## 4. 학생 작성 범위와 제공 구현 경계

현재 `on-client/student/extension.mjs`의 `createStudentView()`가 다음 8개 표시 함수를 제공한다. 이 단계에서 함수나 입력 계약은 수정하지 않는다.

| 단계·함수 | 입력/표시 계약과 학생 구현 | 제공 코드의 역할 |
|---|---|---|
| 13 renderIdentity | me, devices, sessions; 사용자·기기·세션 원래 상태, loading/ok/error, unknown 확인 불가 | 본인 조회·검증·새 자료 전달 |
| 14 renderDecision | status, mode, data, error, appId; allow/deny/challenge/unknown과 사유·시각, 실제 연결과 구분 | 접근 정책 요청·판정 전달; 학생은 판정하지 않음 |
| 15 renderEvents | status, mode, data, error; 최근 최대 40건 최신순, 종류·앱·접속 상태 필터, 근거·규칙·세 상태 상세 | 원천 기록 범위·조회, 실제 저장된 XDR 경보 전달 |
| 16 renderStatus | devices, sessions, diagnostics, notifications, mode; 로딩·빈 목록·실패, resource/code/message, 선택된 6개 도움정보만 사용자 클릭으로 복사 | 제공 자료·진단 조회, 사용자 재시도 요청 |
| 17 renderAiConnection | status, mode, data, error, checkedAt, explanationAccepted; test/verified, 모델 수, 오류 구분 | 계정 연결·앱 권한 승인·모델 목록 점검·취소 |
| 18 renderExplanation | event, explanation, checkedAt; 현재 근거 ID 대조, 참고 요약, 규칙, unknown, 미실행 제안; 오류 우선 처리 | 사건 ID로 요청, 검증된 설명만 제공, 요청 세대 폐기 |
| 19 renderAction | status, event, actionId, target, receipt, observation, message, confirmationExpiresAt, error; 준비·사람 확인·ACK·효과 관측 구분, unknown 재조회 안내 | 사람 확인·중복 요청 방지·권한·집행·원천 결과 재조회 |
| 20 renderVulnerabilities | status, mode, data, error; idle/loading/error/ok, 전체·일부·미조회 표시, 정확한 버전·해시·출처·시각·ID 보존 | 대상 설정·승인 목록·정확 버전 검사·OSV 대조·취소 및 재조회 |

제공 UI(공통 카드·버튼), 서버·원천/AI 어댑터, PC 조회, 승인/인증 및 판정은 학생 개발 성취와 구분한다. 21단계 변경은 이 Markdown 문서뿐이다.

## 5. 화면에서 확인하는 순서 및 기존 관찰

1. **보호 현황**: 앱 기본 모드와 로그인 상태, 학생 상태·알림을 확인한다. `다시 불러오기`는 제공 UI에서 직접 누른다. 등록 기기는 본인 최대 100개, 세션은 현재 검증된 연결 하나뿐이다. 이전 세션 전체 기록이 아니다.
2. **업무 앱**: 예제에서 학습 자료실/개발 저장소/확인할 업무 앱의 허용·거부·추가 확인 표시를 확인했다. 실패는 접근 거부 판정이 아니다.
3. **보안 기록**: 예제에서 필터·상세 및 새로고침 후 상세 제거를 확인했다. 실제 연결 없음에서는 조회 실패와 빈 배열을 구분한다. 사건이 없으면 학생 AI 설명은 `보안 기록에서 기록을 먼저 고르세요.`라고 표시한다.
4. **보호 현황 → 도움정보**: `도움정보 불러오기` 후 학생 영역의 `도움정보 복사`를 누른다. requestId, component, version, checkedAt, engine.mode, engine.code만 확인한다. 자동 전송하지 않는다.
5. **AI 연결**: 필요한 경우 제공 화면에서 `계정 연결 시작` → `계정 확인 페이지 열기` → 본인 포털 확인 → `로그인 확인 완료`. 이어서 `AI 연결 시작` → `승인 페이지 열기` → 승인 → `승인했으며 연결 확인`. 지연 시 `상태 다시 확인`. 연결 완료 뒤 `현재 API 연결 점검` 또는 제공의 `AI 연결 점검`. 실제 사건 설명은 모델 점검과 별개이며 유료 요청을 시험용으로 반복하지 않는다.
6. **보안 기록 → 학생 조치 상태 표시**: 실제 지원 조치가 없어 준비 버튼이 표시되지 않고 `아직 미실행(idle)`이어야 한다. 시험 삼아 집행하지 않는다. 결과 불명이면 제공 UI의 `원천 결과만 재조회`를 안내하되 현재 경로는 미연결이다.
7. **보호 현황 → 설치 패키지와 취약점 정보**: `설치 패키지 조회`를 눌러 제공·학생 영역의 상태와 시각을 비교한다. 조회 중에는 `패키지 조회 취소`가 제공된다. 실제 패키지 결과가 있을 때만 해당 프로젝트의 lockfile과 화면 버전을 대조한다. 미조회/일부 실패를 안전으로 판정하지 않는다.

| 이전 단계 | 실제 PC 화면 관찰(2026-12-28, 과거 학생 화면 기록) | 추가 모의 검사/미확인 |
|---|---|---|
| 13 | 로그인·기기·세션 예제 표시 | 실제 SDP 사용자·기기 상태 미확인 |
| 14 | demo allow/deny/challenge 각 화면; 로컬 서버 연결 실패와 판정 구분 | 실제 업무 앱 접속 및 정책 집행 미확인 |
| 15 | 예제 event-01, 필터 적용/해제, 근거·규칙·기기 unknown 상세, 재조회 시 상세 사라짐; 조회 오류 표시 | 실제 보안 기록 여러 건 및 실시간 탐지 미확인 |
| 16 | 도움정보 조회 전 버튼 비활성, demo 조회 후 6개 필드 복사, 네트워크 오류 안내와 다시 불러오기 복구 화면 | 실제 기기·세션 전체 이력이나 미지원 조치 집행을 확인한 것이 아님 |
| 17 | ON_AI_LOGIN_REQUIRED, ON_AI_PROVISIONING_PENDING, 계정 및 앱 승인 완료 표시; verified, transportChecked=true, modelCount=1, 점검 시각 2026-12-28T02:08:28.220Z | AI 모델 목록 확인만 실제 확인. 사건 생성 호출이 성공했다는 뜻 아님. SDP는 연결 없음 |
| 18 | 사건 미선택 안내 및 기록 조회 실패 화면 확인 | 모의 DOM 28개 검사 통과(근거 대조, 다른 근거 거절, unknown, 미실행, 갱신 등). 실제 2개 사건 설명·늦은 응답 동작 미확인 |
| 19 | 학생 조치 영역 idle·지원 조치 없음·취소 안내, 다시 불러오기 뒤 idle 확인 | 모의 DOM 28개 검사 통과(ACK/효과, 대상·접수 일치, 초기화 등). 실제 집행·효과·재조회 UNV |
| 20 | idle → not_configured(PROJECT_NOT_CONFIGURED), 제공/학생 checkedAt 일치(2026-12-28T07:33:23.411Z) → 다시 불러오기 후 idle 확인 | 모의 DOM 24개 검사 통과(버전 범위 거절, 부분 결과, 해시 교체 등). 실제 설치 버전/OSV 조회·조회 중 취소 및 지연 응답·네트워크 재요청 미확인 |

모의 DOM 검사는 별도 Node 환경의 임시 테스트에서 수행한 화면 함수 검사이며 실제 브라우저 자동화나 운영 서버 시험이 아니다. 테스트 스크립트가 이 커밋에 포함되어 있다고 주장하지 않는다. 공식 판정은 각 단계 포털 기록으로 별도 확인한다.

## 6. 장애 상황과 복구

| 증상/오류 코드 | 확인 순서 | 복구 또는 한계 |
|---|---|---|
| Node 없음/버전 오류 | 앱 위치, node -v, 실행 도구의 메시지 | 공식 수업용 Node 준비 후 새 PowerShell에서 실행. 설정을 우회하지 않음 |
| 포트 충돌/서버 접속 불가 | 이전 실행 창 종료 여부, 제공 실행 도구의 포트 메시지와 URL | 기존 프로그램을 강제 종료하지 않고 제공 -Port 옵션 사용. 다른 포트를 쓰면 브라우저 주소도 동일하게 변경 |
| QUERY_REJECTED | 주소창에 쿼리 문자열이 붙었는지 확인 (기존 화면에서 utm_source 추가로 거절 관찰) | 쿼리 없는 http://127.0.0.1:5189/ 를 직접 입력. 서버 검증을 제거하지 않음 |
| NETWORK_ERROR / 연결 없음 | 서버 시작 신호와 화면 모드, 보안 원천 연결 여부를 구분 | 로컬 서버가 꺼졌으면 재실행. 원천 미연결은 담당자에게 확인. SDP 설정/인증서는 학생이 받거나 만드는 대상 아님 |
| NATIVE_HOST_DISABLED | npm start, Demo 또는 NoNativeHost 사용 여부, 시작 틀 버전 확인 | 기본 start-alekov.ps1로 재실행. 필요 시 기존 작업을 보존한 공식 업데이트를 담당자와 확인 |
| ON_AI_LOGIN_REQUIRED / ON_AI_LOGIN_EXPIRED | 학생 계정 연결 상태 | 제공 화면의 동일 포털 계정 연결 및 확인. 자격값 직접 입력 금지 |
| ON_AI_PROVISIONING_PENDING | 계정 연결과 별도 AI 앱 승인이 모두 끝났는지 확인 | 상태 다시 확인. 준비되지 않은 앱 권한은 담당자에게 문의; 자동 재승인·임의 키 복사 금지 |
| AI 제한/시간 초과·취소 | 코드 및 안전한 안내, 현재 선택 사건 확인 | 이용 한도/시간은 담당자에게 문의. 필요할 때 직접 재점검; 기록·기존 판정은 유지, 유료 요청 반복 금지 |
| 조치 unknown/expired | 현재 사건·대상·요청 및 관측 결과 | unknown은 효과 없음/성공으로 단정하지 않음. 실제 경로가 열린 경우에만 제공 화면의 결과 재조회, expired는 다시 준비. 자동 집행 금지 |
| PROJECT_NOT_CONFIGURED / NO_APPROVED_PACKAGES / LOCKFILE_UNVERIFIABLE | 제공/학생 조회 상태, 확인 시각 및 해시 유무 | not_configured는 대상 프로젝트 설정 필요, not_checked는 승인 대상 없음, unverifiable은 잠금 파일 확인 불가. 운영자 준비 사항이며 패키지 강등·설정 변경 금지 |
| 패키지 CANCELLED/TIMEOUT/CONTRACT_MISMATCH | 제공 UI의 오류 코드, 학생 영역에 이전 표가 남았는지 확인 | 이전 응답을 현재로 인정하지 않고 필요 시 설치 패키지 조회를 직접 누름 |

참고: `public/app.js`의 요청 세대, timeout/abort 및 DOM 교체와 `src/server.mjs`의 입력·원천 오류 처리에 연결되는 안내이다. 연결 실패나 unknown은 정상·안전·실제 성공으로 바꾸지 않는다.

## 7. 지원 범위, 비밀 관리, 제출

- 수업 환경의 SDP 원천·운영자 집행기 설정은 학생에게 요구되지 않는다. 현재 실제 SDP 연결, 실제 사건 설명 생성, 실제 집행 결과, 실제 설치 버전과 OSV 대조는 미확인/미완료이다. 운영자 지원 전에는 실제 연결 완료를 주장하지 않는다. PC의 방화벽이나 오류 기록 조회만으로 전체 안전을 보장하지 않는다.
- 비밀번호·키·토큰·확인 번호·인증서·개인키·실제 보안 기록을 문서·캡처·Git·제출 원문에 넣지 않는다. 제공 native 설정은 사용자 영역에 보관하며, 담당자 개인 연결 설정도 프로젝트 밖에서 관리한다. 루트 .gitignore에는 .env, .env.*, node_modules/, private/, artifacts/ 및 bundle-notes.json 제외 규칙이 있다. 무시 규칙만으로 이미 추적된 비밀이 제거되는 것은 아니므로 변경 파일을 직접 점검한다.
- 21·22단계는 현재 과제 화면 안내를 따른다. 워크벤치 「포털 제출 준비」는 13~20단계를 지원한다. 21단계에서는 Git 최상위에서 `git status --short`, `git rev-parse HEAD`로 변경 및 40자리 커밋을 확인하고, 저장소 URL과 커밋을 과제 화면에 직접 입력한다. 이 문서가 포함된 새 커밋을 사용한다.
- 비공개 저장소일 경우 공개 전환을 하지 않는다. 공식 과제의 「비공개 저장소 원문 준비 방법」에서 받은 ZIP을 프로젝트 밖에 풀고, 출력 폴더도 밖에 둔다. 공식 `student-source-cli.mjs` 안내의 도구 경로·출력 경로와 `--commit` 뒤 실제 40자리 커밋을 확인해 실행한다. 이 문서는 해당 도구의 아직 확인하지 못한 인자나 로컬 경로를 추측하지 않는다. JSON을 같은 단계에서 선택하고 직접 제출한다. 원문만 실패하면 기존 접수를 유지하고 원문만 다시 보내기를 사용한다.
- ALEPH의 원문 AI 판정은 같은 커밋의 문서·코드·실행 파일·설정·잠금 파일을 읽는 평가이며 서버가 실행하지 않는다. 원문 전달 여부, 자체 검증, 실제 PC 재현, 공식 통과를 구분한다.

### 21단계 직접 재현 기록 (2026-12-28)

기록 출처: 학생이 제공한 PowerShell 출력 및 Windows 브라우저 화면. 별도 새 PC 설치/자동화 실행이나 ALEPH 판정 서버의 실행 검증은 아니다. 실행 대상은 기존 프로젝트이며 설명서 초안 커밋은 `2fedc3c4aa5ef3b94818c59e001ead69e62c3c25`이다. 로컬 HEAD 전문은 이 재현 화면에 포함되지 않아 제출 직전 다시 대조한다.

| 확인 항목 | 실제 관찰 결과 |
|---|---|
| 작업 폴더 | PowerShell의 최초 프롬프트는 `C:\Users\Administrator\choi-bujang-secret-vault`, Get-Location은 `C:\Users\Administrator\choi-bujang-secret-vault\on-client` |
| Node.js / npm | v24.19.0 / 11.17.0 |
| Git / PowerShell | git version 2.56.1.windows.1 / 5.1.26100.10248 |
| 앱 버전 | `node -p "require('./package.json').version"` → 0.2.22 |
| 문법 검사 | `npm run check` → alekov-client-starter@0.2.22 check → `node --check student/extension.mjs`; 오류 없이 프롬프트로 복귀 |
| 시작 | `powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1` 실행 출력에서 계정 연결 준비, 케셰브 시작 및 127.0.0.1:5189 주소, 서버 응답과 AI 연결 별도, Ctrl+C 안내 확인 |
| 브라우저 | 127.0.0.1:5189에서 케셰브 이름, 보호 현황·업무 앱·보안 기록 메뉴, 제공 UI와 학생 renderIdentity 표시 확인. 원천 상태는 연결 없음이며 계정·앱·기기·세션·기록 요청 실패 표시 |
| 종료 | Ctrl+C 종료 절차 이후 같은 주소 브라우저 화면에서 `ERR_CONNECTION_REFUSED` 확인 |
| 재실행 | 동일 실행 절차 뒤 같은 주소에서 케셰브 보호 현황이 다시 열린 화면 확인. 화면 확인 시각 2026-12-28 16:43:44(KST, 표시값). 원천은 여전히 연결 없음 |
| 외부 시스템 | 이 재현 과정에서는 SDP 연결, AI 설명 생성, 조치 집행, 외부 OSV 실제 조회를 수행하지 않음. 개인 PC 상태 실제 조회도 이번 화면에서는 미실행 |

- [x] 실제 Git 최상위 및 on-client 위치, Node/npm/Git/PowerShell/시작 틀 버전 확인
- [x] npm run check, 제공 런처 정상 시작 신호 및 브라우저 주소 일치 확인
- [x] 앱 이름, 보호 현황 메뉴 및 학생 영역 확인
- [x] 종료 후 접속 거부와 재실행 후 화면 정상 표시 확인
- [ ] 제출 직전 로컬 HEAD/작업 상태 확인 (학생의 최종 확인 예정)
- [ ] 새 PC 설치·다른 OS/브라우저, 외부 연결 및 실제 집행은 미확인. 보안 기록과 패키지 조회 전 표시의 이전 단계 실제 화면 관찰은 5장 참조.

원문에 기재한 버튼명은 제공 HTML 및 UI 코드와 대조했다. 이번 재현에서 모든 메뉴의 버튼을 다시 눌러 본 것은 아니다. 22단계 최종 인수인계에서도 미확인 항목을 완료로 바꾸지 않는다.
