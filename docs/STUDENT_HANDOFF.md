# 케셰브 최종 인수인계 및 별도 폴더 재현 기록 (22단계)

## 1. 버전·저장점·검증 범위

| 항목 | 기록 |
|---|---|
| 앱 이름 | 케셰브(Keshev) · ZTNA & XDR 보안 Agent |
| 릴리스 분류 | 학습용 검증 중인 버전 (운영 인증·v1.0 인증 아님) |
| 시작 틀 | 0.2.22 (`on-client/package.json`의 실제 버전) |
| 저장소 | https://github.com/naonxj/choi-bujang-secret-vault |
| 원격 브랜치 | main |
| 실행 재현 기준 커밋 | `2b3ae204879b80104c33ad090104b3ec9db50b2a` (21단계 설명서 및 기존 앱 원문 포함) |
| 문서 | [학생 실행 설명서](STUDENT_RUNBOOK.md), 이 인수인계 문서 |
| 관찰일 | 2026-12-28 (한국 시각, 화면 표시 기준) |
| 확인 방식 | 학생의 실제 Windows PC PowerShell 출력, 학생 제공 화면, GitHub 소스 확인 및 앞 단계 모의 검사 결과를 구분 |
| 제출 버전 식별 | 이 문서를 추가한 main 커밋의 실제 40자리 HEAD를 최종 제출에 사용한다. Git 커밋은 자기 자신의 해시를 원문에 미리 넣을 수 없으므로 재현 기준 해시와 제출 해시는 구분하고 아래 동일성 검사를 수행한다. |

기존 기능과 설정을 수정하지 않고, 기존 같은 PC에서 새 빈 폴더에 GitHub의 고정 커밋을 복제해 실행했다. 이는 별도 작업 폴더 재현이며 다른 PC·운영체제 또는 신규 운영 계정에 대한 전수 시험은 아니다. 최종 문서는 실행에 필요한 원문을 변경하지 않는 문서-only 변경이다. 제출 전에 최종 커밋을 새 폴더에서 체크아웃하고 재현 기준과의 실행 원문 차이를 확인한다. 서로 다른 코드 커밋의 이전 단계 검증 결과를 합쳐 최종 버전 전체가 성공했다고 주장하지 않는다.

실행 방법·구성도·제공/학생 경계·장애 대응은 [STUDENT_RUNBOOK.md](STUDENT_RUNBOOK.md)에 있다. 기존 [루트 README](../README.md)와 [앱 README](../on-client/README.md), [실행 안내](../on-client/docs/STUDENT_LAUNCH_GUIDE.md), [입력 계약](../on-client/docs/IMPLEMENTATION_CONTRACT.md)은 보존한다.

## 2. 이동 가능한 구성과 실행 원문

- Git 최상위와 앱 루트인 `on-client`를 구분한다. 다른 PC나 폴더에서는 받은 저장소 위치로 이동한다. 원래 학생 PC의 절대 경로는 관찰 기록일 뿐 소스의 설치 조건이 아니다.
- 앱 실행 진입점은 `on-client/tools/start-alekov.ps1` → `on-client/src/server.mjs`이다. 제공 브라우저 UI `on-client/public/index.html`, `on-client/public/app.js`가 현재 응답을 8개 학생 표시 함수 `on-client/student/extension.mjs`에 전달한다.
- `on-client/package.json`의 engines는 Node.js 24.19.0, 외부 npm 의존성은 없다. `npm run check`는 `node --check student/extension.mjs`이다. 이 앱만 실행할 때 루트 npm 설치/빌드 및 Vercel 배포는 필요하지 않다. 루트 package.json/lockfileVersion=3은 이전 자료실 프로젝트용이며, 실제 설치된 버전과 OSV 대조가 완료됐다고 보지 않는다. `on-client/package-lock.json`은 재현 기준 커밋에 없다.
- 설정 예시 및 지원 범위는 제공 [SDP 안내](../on-client/docs/SDP_HOST_CONNECTION.md), [AI 설정 안내](../on-client/docs/AI_SETUP_GUIDE.md)에 따른다. 기본 실행에는 별도의 SDP 설정이나 비밀값 입력이 필요 없다. Windows 사용자 영역의 계정 연결 준비는 제공 실행 도구가 한다. 기존 개인 인증서·설정 파일·보관소를 새 폴더에 복사하지 않는다.
- `npm start`는 직접 로컬 서버를 시작하지만 native 계정 연결을 사전 준비하지 않는다. 수업용 AI 연결의 정식 실행은 제공 PowerShell 도구를 사용한다. 예제(-Demo)는 가상 자료이며 실제 시스템 연결이 아니다. 이번 22단계 실측은 기본 실행이며 SDP 원천은 연결 없음이었다.
- Windows에서 제공 실행 도구가 정상적으로 동작하는 것을 확인했다. Windows 이외의 OS, 다른 브라우저·Node 버전, 설치형 앱 패키지, 실제 운영 연결은 지원을 검증하지 않았다. 현재 단계에서는 설치형 패키지나 수료 후 도구를 추가하지 않는다.

## 3. 학생 PC 별도 폴더 재현 절차 및 증거

### 3.1 기존 원본 보존과 고정 커밋 복제

원래 Git 최상위: `C:\Users\Administrator\choi-bujang-secret-vault`.

별도 재현 Git 최상위: `C:\Users\Administrator\keshev-stage22-repro`.

실행 경로: `C:\Users\Administrator\keshev-stage22-repro\on-client`.

학생이 기존 폴더에서 `git pull --ff-only origin main`, `git rev-parse HEAD`, `git status --short`를 실행했다. 21단계 최신 커밋으로 fast-forward했고 HEAD는 재현 기준 해시와 일치했으며 상태 출력은 비어 있었다. 기존 폴더가 깨끗한 상태인 것을 확인한 뒤 새 폴더를 만들었다. 원래 폴더를 삭제·초기화하거나 인증 설정을 옮기는 작업은 하지 않았다.

실제 사용한 명령:

```powershell
Set-Location $HOME
$repro = "$HOME\keshev-stage22-repro"
if (Test-Path $repro) {
    throw "재현 폴더가 이미 존재합니다. 기존 폴더를 보존하고 다른 이름을 사용하세요."
}
git clone --branch main https://github.com/naonxj/choi-bujang-secret-vault.git $repro
Set-Location $repro
git checkout --detach 2b3ae204879b80104c33ad090104b3ec9db50b2a
git rev-parse HEAD
git status --short
Get-Location
```

학생 제공 PowerShell 기록에서 clone 대상은 새 폴더, Git 객체 수신/해결 성공, `HEAD is now at 2b3ae20`, 전체 40자리 해시 일치 및 빈 status 출력이 확인되었다. detached HEAD는 고정 버전을 검증하기 위한 의도된 상태이다. 기존 폴더의 개인정보·인증 파일을 복사하는 명령은 사용하지 않았다.

### 3.2 버전 및 문법 검사

재현 폴더의 PowerShell에서 실행했다.

```powershell
Set-Location "$HOME\keshev-stage22-repro\on-client"
$env:Path = "$HOME\tools\node-v24.19.0-win-x64;$env:Path"
Get-Location
node -v
npm -v
git --version
$PSVersionTable.PSVersion
node -p "require('./package.json').version"
git rev-parse HEAD
npm run check
```

Node는 학생 PC에 이미 준비되어 있던 수업용 런타임이며 다른 PC에서는 공식 안내에 따라 Node를 설치 후 PATH를 확인한다. 위 PATH 추가는 기존 학생 환경의 명령 예시이다. npm 의존성 설치는 필요한 항목이 없어 수행하지 않았다.

| 검사 | 학생 출력에 기록된 실제 결과 |
|---|---|
| Node.js | v24.19.0 |
| npm | 11.17.0 |
| Git | git version 2.56.1.windows.1 |
| PowerShell | 5.1.26100.10248 |
| OS | Windows PC (정확한 OS 버전은 별도 확인하지 않음) |
| 앱 시작 틀 | 0.2.22 |
| 실행 폴더 | 별도 재현 폴더 아래 on-client |
| HEAD | 2b3ae204879b80104c33ad090104b3ec9db50b2a |
| 검사 | alekov-client-starter@0.2.22 check, node --check student/extension.mjs, 오류 없이 프롬프트로 복귀 |

### 3.3 실행·화면·종료·재실행 실측

새 폴더 on-client에서 실행:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1
```

정상 시작 확인 근거로 학생이 제공한 콘솔의 공개 메시지 일부:

```text
계정 연결 준비가 끝났습니다. 앱에서 확인 번호로 로그인·승인을 진행하세요.
케셰브 연결 확인: http://127.0.0.1:5189
케셰브가 켜졌습니다. 브라우저에서 http://127.0.0.1:5189/ 을 여세요.
서버가 응답한 것만 확인했습니다. AI 연결 상태는 화면에서 따로 확인해 주세요.
끄려면 이 창에서 Ctrl+C 를 누르세요.
```

| 재현 확인 | 관찰 결과 및 근거 |
|---|---|
| 첫 화면 | 브라우저에서 http://127.0.0.1:5189/ 직접 접속, 케셰브 앱과 보호 현황·업무 앱·보안 기록 메뉴, 학생 renderIdentity 영역 확인. 화면의 확인 시각 2026-12-28 16:50:05 (KST 표시값). |
| 보안 데이터 모드 | 연결 없음. 로그인·업무 앱·보안 기록·기기·세션에 원천 연결을 확인할 수 없다는 오류가 표시됐다. 실제 SDP 연동 성공이 아니며 기본 로컬 UI가 시작된 것이다. |
| 반복 실행 | 콘솔에서 새 재현 폴더 프롬프트 복귀 후 동일 런처를 다시 실행한 메시지 확인. 재실행 후 보호 현황의 화면 확인 시각 16:51:03 (KST 표시값). |
| 종료 | 학생은 Ctrl+C 절차를 따라 종료했고 별도로 제공한 브라우저 종료 화면에서 127.0.0.1 연결 거부 및 ERR_CONNECTION_REFUSED를 확인했다(정확한 종료 시각은 화면에 없음). |
| 검사 범위 | 첫 화면 및 반복 시작·종료 검증이며 이번 새 폴더에서 모든 버튼·13~20단계 외부 호출을 재시험하지 않았다. PC 상태 카드도 아직 조회하지 않은 화면이다. |

근거는 학생이 제공한 명령 출력 및 화면 관찰을 필요한 공개 문자열과 시각만 텍스트로 옮긴 것이다. 원본 캡처·개인 계정값·비밀 파일은 저장소에 첨부하지 않는다. 이는 학생 진술이며 AI 판정 서버가 새 PC에서 직접 실행하거나 검증한 것이 아니다.

## 4. 누적 기능의 결과와 미확인 항목

학생 함수 8개는 재현 기준 커밋의 `on-client/student/extension.mjs`에 존재한다. 13~20단계의 조건·입력 계약·제공 코드의 책임은 [실행 설명서 4~6장](STUDENT_RUNBOOK.md)에 정리되어 있다. 아래 앞 단계 결과는 이전 커밋에서의 관찰과 모의 검사 기록으로, 정확한 최종 코드의 모든 상태를 재실행한 것으로 간주하지 않는다.

| 단계 / 기능 | 확인 시각·근거 | 이전 단계 관찰·검사 결과 | 현재 미확인 원인 |
|---|---|---|---|
| 13 renderIdentity | 2026-12-28, 정확한 과거 시각 미기록; 예제/보호 현황 화면. 22단계 16:50:05·16:51:03 화면 | 사용자·기기·세션 표시/기본 연결 없음 화면 확인 | 실제 SDP 원천 미연결; 실사용자·기기 상태 미확인 |
| 14 renderDecision | 2026-12-28 09:54~09:55 KST 화면 표시, 예제 판정 | allow/deny/challenge 및 요청 실패를 별개로 표시 | 예제 판정은 실제 앱 연결이나 정책 집행 아님 |
| 15 renderEvents | 2026-12-28 학생 예제 화면, 확인 시각 미기록; event-01의 2026-10-12 시각은 예제 사건 데이터 | 필터 적용/해제, 근거·규칙·unknown 상세, 재조회 뒤 상세 삭제, 연결 실패 표시 | 실제 여러 사건·외부 XDR 경보 조회 미확인. 전체 직원·실시간 탐지 아님 |
| 16 renderStatus | 2026-12-28 checkedAt 01:42:58.013Z(예제 진단), 이후 오류/재조회 화면 | 제공 진단 후 학생 6개 필드 복사, 오류 및 수동 다시 불러오기 확인 | 실제 기기 목록·검증 세션 및 미지원 조치 집행 미확인 |
| 17 renderAiConnection | 2026-12-28 checkedAt 02:08:28.220Z 실제 제공/학생 화면 | 계정 및 AI 앱 승인, 연결 전 오류 두 종류, verified/transportChecked=true/modelCount=1 모델 목록 점검 | 모델 호출·실제 사건 설명 생성과 별개. 이번 새 폴더에서는 계정 승인·실제 AI 점검을 하지 않음 |
| 18 renderExplanation | 2026-12-28, 이전 구현 커밋 7456e4f34881db27ae5e71b4c4c0fa8142c23899; 화면·모의 DOM 검사 | 모의 28개 통과(근거 불일치 거절·unknown·미실행·초기화); 실제 사건 미선택과 기록 조회 실패 표시 | SDP 연결 없음. 실제 사건 설명 두 건, 지연 응답 및 유료 호출 미실행 |
| 19 renderAction | 2026-12-28, 이전 구현 커밋 eeb8ca4439e1d3557d50704d18bd4d65a7446470; 화면·모의 DOM 검사 | 모의 28개 통과(ACK/효과 관측·현재 요청 일치·unknown·초기화); 실제 idle·다시 불러오기 표시 | 운영 원천 집행 연결 미완료(UNV). 실제 조치 요청·효과·재조회 미확인 |
| 20 renderVulnerabilities | 2026-12-28 checkedAt 07:33:23.411Z, 이전 구현 커밋 8d8123f8cfd0a7519df73c201bea6b7a665f54e4 | 모의 24개 통과(정확 버전·부분 결과·해시 교체); 실제 idle → not_configured → idle | 대상 프로젝트 설정/허용 목록은 운영자 담당. 실제 OSV 대조·취소 지연 응답 미확인 |
| 21 실행 설명서·구성도 | 2026-12-28 화면 표시 16:43:00~16:43:44 KST, 재현 기준 커밋 2b3ae204879b80104c33ad090104b3ec9db50b2a | 기존 폴더 실행 명령·버전·문법·화면·종료 및 재실행, Mermaid/코드 대조 기록 | 별도 PC 재현·외부 연동은 검증하지 않음. 공식 판정은 포털 별도 기록 |
| 22 별도 폴더 재현 | 2026-12-28 16:50:05 / 16:51:03 KST, 고정 기준 커밋 및 실제 새 경로 | 복제, 런타임, 문법, 시작·보호 현황·종료 및 재실행 확인 | 최종 문서 커밋 체크아웃 후 확인 예정; 외부 운영 시스템 미연결 |

앞 단계의 모의 DOM 검사는 별도 테스트 환경에서 실행된 화면 함수 점검이며 실제 브라우저/운영 서비스 검증이 아니고, 그 임시 검사 스크립트가 이 저장소에 포함됐다는 의미도 아니다. 공식 단계별 통과 및 임시 통과 여부는 포털 원문 판정 기록을 확인하며 이 문서에 임의의 판정 결과를 생성하지 않는다.

## 5. 데이터 보존·백업·복원 계획

### 5.1 보존 범위 및 원칙

| 대상 | 보존 방법 | 제한 |
|---|---|---|
| 학생 코드, README, 정책/실습 자료, Git 이력 | 원본 프로젝트는 그대로 보존하고 버전 관리된 커밋과 원격 저장소에 의존한다. 이번 독립 재현은 Git clone으로 수행했다. | 공개 가능한 커밋 원문만 대상이다. Git clone은 무시된 개인 파일이나 DB의 실제 데이터를 백업하지 않는다. |
| 학생 실행 설명서·최종 재현 기록 | docs/STUDENT_RUNBOOK.md, docs/STUDENT_HANDOFF.md를 소스와 같은 Git 커밋에 포함한다. | 실제 실행과 추측을 구분한다. 개인정보/개인 인증자료/운영 사건 원문은 문서에 추가하지 않는다. |
| 1~12단계 학습 데이터 및 이전 실습 기록 | 기존 작업 폴더 및 이전 저장소/DB를 그대로 두고, 별도 승인된 기존 백업이 있는지 확인한다. 필요한 경우 담당자가 허용하는 방법으로 별도 백업 위치와 생성 시각·범위·보존 기간·복원 담당자를 기록한다. | 이번 로컬 앱 재현으로 DB를 복사·변경·복원하지 않았다. 실제 DB 백업과 복원은 미실행이다. |
| 미커밋 개인 파일 및 로컬 설정 | 원래 폴더에서 보존한다. 필요한 비공개 학습 자료는 본인 승인 범위에서 프로젝트 밖 접근 제한/암호화 저장소에 독립 보관하고 목록·무결성·보관 위치를 비공개로 관리한다. | 인증서/키/토큰/계정 데이터는 새 실행 폴더나 Git에 복사하지 않는다. 자격의 복구는 공식 연결 절차와 담당자 지원으로 진행한다. |
| 실제 SDP/XDR/AI/조치 원천 기록 | 원천 시스템의 담당자 보존 정책을 따른다. | 학생이 다른 사용자 기록을 수집·복제하거나 임의 복원할 수 없다. |

### 5.2 버전 백업 및 복원 순서

1. 원래 앱의 실행 창만 Ctrl+C로 종료하고, Git 최상위에서 `git status --short`와 `git rev-parse HEAD`로 기존 상태를 확인한다. 미커밋 변경이 있으면 파일을 삭제하지 않고 먼저 본인 작업을 보존한다.
2. 제출할 공개 가능한 소스의 원격 커밋과 전체 40자리 해시를 기록한다. 원격에서 해당 커밋을 열 수 있는지 확인한다. 로컬에만 있는 학생 자료는 위 5.1에 따라 별도 비공개로 보존한다. `.gitignore`는 이미 추적된 비밀을 자동 제거하지 않으므로 커밋 범위를 별도로 확인한다.
3. 복원 시 원본 경로를 사용하지 않는다. 새로운 빈 폴더를 선택하고 3.1의 git clone 및 고정 해시 체크아웃 절차로 소스를 복원한다. 현재 폴더가 이미 존재하면 멈추고 새 이름을 사용한다. `git reset --hard` 또는 원래 폴더 삭제를 하지 않는다.
4. 복원한 폴더의 HEAD와 status를 확인하고, 3.2의 버전·문법 검사 및 3.3의 실행·종료·재실행을 점검한다. 이번 새 폴더 재현은 이 버전 관리 원문 복원 절차의 실제 관찰이며 로컬 비관리 자료·DB 복원 시험을 대신하지 않는다.
5. 개인 설정 손상이나 서버 연결 문제는 운영자에게 안내받은 복구·재승인 절차를 이용한다. 필요 시 승인된 시험 사본에서만 데이터 복원 전/후의 파일 수, 무결성, 프로그램 동작을 비교한다. 원래 운영 데이터와 다른 사용자의 기록은 덮어쓰지 않는다. 실제 비공개 데이터 백업·복원 및 운영 인증서 재발급은 이번 단계에서 수행하지 않았다.

## 6. 최종 제출 커밋 동등성 및 인수인계

이 문서 추가는 실행 코드 변경이 아니다. 문서-only 커밋이 생성된 뒤 실제 최종 제출 해시를 확인하고, 기존 검증 기준과 현재 제출 커밋의 실행 파일이 동일한지 Git 원문으로 검증한다.

원래 Git 최상위에서 최종 문서 커밋을 받은 뒤 `git rev-parse HEAD` 및 `git status --short` 확인. 별도 재현 폴더에서 현재 앱 프로세스 종료 뒤 다음 명령을 수행한다. 각 명령의 경로를 확인하고 다른 파일이 변경된 경우 먼저 작업을 보존한다.

```powershell
Set-Location "$HOME\keshev-stage22-repro"
git status --short
git fetch origin main
git diff --name-only 2b3ae204879b80104c33ad090104b3ec9db50b2a origin/main
git diff --exit-code 2b3ae204879b80104c33ad090104b3ec9db50b2a origin/main -- on-client package.json package-lock.json
git checkout --detach origin/main
git rev-parse HEAD
git status --short
Set-Location .\on-client
npm run check
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1
```

기대 결과: 변경 파일은 docs/STUDENT_HANDOFF.md뿐이고 실행 원문의 diff는 없으며 최종 HEAD가 포털에 제출하는 40자리 해시와 일치한다. 같은 주소에서 보호 현황을 확인하고 실행을 종료한다. 이 마지막 최종 문서 커밋의 로컬 체크아웃·재실행 확인은 문서 작성 시점에는 아직 수행하지 않은 후속 확인이다. 차이가 있으면 그 버전의 실행 결과를 별도로 확인하고 실행 코드를 고쳤다면 새 커밋을 기준으로 재검증한다.

공식 제출은 GitHub 저장소 URL과 문서 포함 최종 40자리 커밋을 과제 화면에 직접 입력한다. 21·22단계는 Workbench 포털 제출 준비의 13~20단계 지원 범위 밖이다. 비공개 저장소의 경우 공개로 바꾸지 않고, 공식 원문 전달 도구 안내의 프로젝트 밖 도구·출력 위치와 해당 40자리 커밋을 사용한다. 원문 묶음 성공과 판정 통과를 구분한다. 현재 공개된 저장소에는 문서 외의 새로운 자격·비밀값을 올리지 않는다.

**인수인계 결론:** 별도 폴더의 기준 커밋에서 로컬 케셰브 시작·종료·재실행을 학생 PC에서 확인했다. 제공 서버와 학생 표시 코드를 보존했다. 실제 SDP·XDR·AI 설명 생성·원천 조치 집행·OSV 대조는 위 표의 검증 범위에서 여전히 미확인/미완료이며 이 앱은 운영 보안 제품으로 인증되지 않았다. 22단계 판정이 통과하더라도 AI 원문 검토에 따른 수료이지 실제 집행·보안 효과를 검증한 운영 인증이 아니다.
