// 이 파일은 학생이 같은 프로젝트에서 이어서 구현합니다.
// 제공 UI를 받은 것만으로 단계 완료를 인정하지 않습니다.
// 17단계 두 AI 표시 함수에서만 공유하는 안전한 오류 안내입니다.
// 제공 UI가 전달하는 공개용 코드와 정해진 메시지만 허용하고 원문 응답은 출력하지 않습니다.
const studentAiMessages = Object.freeze({
  ON_AI_LOGIN_REQUIRED: '학생 앱에서 먼저 포털 계정을 연결하세요.',
  ON_AI_LOGIN_EXPIRED: '로그인 기한이 지났습니다. 포털에 다시 로그인한 뒤 계정을 연결하세요.',
  ON_AI_LOGIN_REJECTED: '현재 로그인과 프로젝트를 확인할 수 없습니다. 로그인한 계정과 프로젝트를 확인하세요.',
  ON_AI_LOGIN_TIMEOUT: '로그인 확인이 늦어 점검을 마치지 못했습니다. 잠시 후 「AI 연결 점검」을 다시 누르세요.',
  ON_AI_LOGIN_UNAVAILABLE: '지금은 포털에 연결할 수 없습니다. 잠시 후 「AI 연결 점검」을 다시 누르세요.',
  ON_AI_PROVISIONING_PENDING: '이 PC에서 앱 전용 열쇠를 확인하지 못했습니다. 연결 상태와 이용 권한을 확인하세요.',
  WB_CLCO_AUTH_REQUIRED: '앱 전용 열쇠의 인증을 확인하세요. Workbench 열쇠를 복사하지 마세요.',
  WB_CLCO_ACCESS_BLOCKED: '학생 앱 AI 이용이 제한됐습니다. 운영 중지 상태와 이용 권한을 담당자에게 확인하세요.',
  WB_CLCO_COHORT_BUDGET_EXHAUSTED: '반의 AI 사용량이 소진됐습니다. 담당자에게 확인하세요.',
  WB_CLCO_RATE_LIMITED: 'AI 요청이 잠시 제한됐습니다. 잠시 후 직접 다시 요청하세요.',
  WB_CLCO_LIMIT_REACHED: 'AI 이용 한도에 도달했습니다. 담당자에게 확인하세요.',
  WB_CLCO_SESSION_CLOSED: '현재 AI 이용 시간이 아닙니다. 이용 시간을 확인하세요.',
  WB_CLCO_TIMEOUT: 'AI 응답 시간이 초과됐습니다. 필요하면 직접 다시 요청하세요.',
  REQUEST_TIMEOUT: '서버의 AI 응답 시간이 초과됐습니다. 필요하면 직접 다시 요청하세요.',
  ENGINE_TIMEOUT: '서버의 확인 시간이 초과됐습니다. 필요하면 직접 다시 요청하세요.',
  TIMEOUT: 'AI 응답 시간이 초과됐습니다. 필요하면 직접 다시 요청하세요.',
  WB_CLCO_CANCELLED: 'AI 요청을 취소했습니다. 이전 응답은 현재 결과가 아닙니다.',
  CANCELLED: 'AI 요청을 취소했습니다. 이전 응답은 현재 결과가 아닙니다.',
  REQUEST_CANCELLED: 'AI 요청을 취소했습니다. 이전 응답은 현재 결과가 아닙니다.',
  MODEL_NOT_CONFIGURED: '서버에 사용할 AI 모델을 설정하세요.',
  ON_AI_AUTHORIZATION_CHANGED: 'AI 이용 권한 내용이 점검 도중 바뀌었습니다. 다시 점검하기 전에 담당자에게 현재 권한을 확인하세요.',
  ON_AI_MODEL_LIST_EMPTY: '현재 앱 권한으로 쓸 수 있는 AI 모델이 없습니다. 담당자에게 모델 허용 설정을 확인하세요.',
  SUBJECT_SCOPE_UNVERIFIED: '현재 로그인과 사건·프로젝트의 연결을 확인할 수 없습니다.',
  ON_AI_INVALID_INPUT: '설명에 필요한 사건 근거·규칙을 확인할 수 없습니다.',
  ON_AI_INVALID_OUTPUT: 'AI 설명의 근거·조치·응답 형식을 확인할 수 없습니다.',
  AI_REQUEST_UNVERIFIED: 'AI 연결 또는 응답을 확인할 수 없습니다. 기존 기록을 확인하세요.',
  ON_AI_TRANSPORT_PENDING: '공통 AI 연결을 준비 중입니다.',
  NETWORK_ERROR: 'AI 연결을 확인할 수 없습니다. 네트워크 상태를 확인하세요.',
  WB_CLCO_NETWORK_ERROR: 'AI 서버 연결을 확인하세요.',
  WB_CLCO_SERVER_UNAVAILABLE: 'AI 서버가 응답하지 않습니다.',
  SERVICE_UNAVAILABLE: '연결 상태를 확인할 수 없습니다.',
  CONTRACT_MISMATCH: 'AI 응답 형식을 확인할 수 없습니다.',
  NATIVE_HOST_DISABLED: '계정 연결 기능을 사용할 수 없는 실행 모드입니다.',
});

function studentAiIssue(error) {
  const code = typeof error?.code === 'string' && Object.hasOwn(studentAiMessages, error.code)
    ? error.code : 'AI_REQUEST_UNVERIFIED';
  const safeMessage = studentAiMessages[code];
  // 실제 계약의 안전한 message를 그대로 표시합니다. 계약 밖 원문은 정해진 문구로 대체합니다.
  const message = error?.message === safeMessage ? error.message : safeMessage;
  let category;
  let guidance;
  switch (code) {
    case 'ON_AI_PROVISIONING_PENDING':
    case 'ON_AI_TRANSPORT_PENDING':
    case 'ON_AI_AUTHORIZATION_CHANGED':
      category = '권한 준비 중 또는 변경 확인 필요';
      guidance = '학생 잘못이 아닙니다. 담당자에게 계정 연결과 앱 이용 권한을 확인하세요. 승인 결과가 늦으면 승인을 반복하지 말고 상태 다시 확인을 누르세요.';
      break;
    case 'ON_AI_LOGIN_REQUIRED':
      category = '포털 계정 연결 필요';
      guidance = '계정 연결 시작으로 본인 계정을 연결한 뒤 AI 앱 승인 절차를 진행하세요.';
      break;
    case 'ON_AI_LOGIN_EXPIRED':
    case 'ON_AI_LOGIN_REJECTED':
    case 'WB_CLCO_AUTH_REQUIRED':
      category = '인증 실패 또는 만료';
      guidance = '포털 로그인과 앱 계정 연결을 다시 확인하세요. 계속 실패하면 담당자에게 확인하세요.';
      break;
    case 'WB_CLCO_ACCESS_BLOCKED':
      category = '접근 제한';
      guidance = 'AI 이용 권한과 운영 상태를 담당자에게 확인하세요.';
      break;
    case 'WB_CLCO_COHORT_BUDGET_EXHAUSTED':
      category = '반 사용량 소진';
      guidance = '반의 AI 사용량을 담당자에게 확인하세요.';
      break;
    case 'WB_CLCO_LIMIT_REACHED':
      category = '이용 한도 도달';
      guidance = 'AI 이용 한도를 담당자에게 확인하세요.';
      break;
    case 'WB_CLCO_SESSION_CLOSED':
      category = '이용 시간 아님';
      guidance = '수업용 AI 이용 시간을 확인하세요.';
      break;
    case 'WB_CLCO_RATE_LIMITED':
      category = '요청 제한';
      guidance = '잠시 기다린 뒤 필요한 경우 직접 다시 점검하세요.';
      break;
    case 'ON_AI_LOGIN_TIMEOUT':
    case 'WB_CLCO_TIMEOUT':
    case 'REQUEST_TIMEOUT':
    case 'ENGINE_TIMEOUT':
    case 'TIMEOUT':
      category = '시간 초과';
      guidance = '연결 상태를 확인하고 잠시 뒤 직접 다시 점검하세요.';
      break;
    case 'ON_AI_LOGIN_UNAVAILABLE':
    case 'NETWORK_ERROR':
    case 'WB_CLCO_NETWORK_ERROR':
    case 'WB_CLCO_SERVER_UNAVAILABLE':
    case 'SERVICE_UNAVAILABLE':
      category = '네트워크 또는 서버 연결 실패';
      guidance = '네트워크와 서버 상태를 확인한 뒤 직접 다시 점검하세요.';
      break;
    case 'WB_CLCO_CANCELLED':
    case 'CANCELLED':
    case 'REQUEST_CANCELLED':
      category = '취소됨';
      guidance = '이전 응답은 현재 결과가 아닙니다. 필요하면 직접 다시 점검하세요.';
      break;
    case 'MODEL_NOT_CONFIGURED':
    case 'ON_AI_MODEL_LIST_EMPTY':
      category = '사용할 수 있는 모델 없음';
      guidance = '담당자에게 모델 허용 설정을 확인하세요.';
      break;
    case 'NATIVE_HOST_DISABLED':
      category = '계정 연결 기능 비활성';
      guidance = '앱을 종료하고 공식 실행 도구로 다시 시작하세요.';
      break;
    case 'SUBJECT_SCOPE_UNVERIFIED':
    case 'ON_AI_INVALID_INPUT':
    case 'ON_AI_INVALID_OUTPUT':
    case 'CONTRACT_MISMATCH':
    case 'AI_REQUEST_UNVERIFIED':
    default:
      category = '확인 불가';
      guidance = '계정 연결과 앱 이용 권한을 담당자에게 확인하세요. 기존 기록은 그대로 유지됩니다.';
      break;
  }
  return { code, message, category, guidance };
}

function studentAiTime(value) {
  return typeof value === 'string'
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
    && Number.isFinite(Date.parse(value));
}

function studentAiSafeText(value, max) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max
    && !/(?:Bearer\s+\S+|sk-(?:proj-|ant-|svcacct-)?[A-Za-z0-9_-]{8,}|(?:ghp_|github_pat_|gho_)[A-Za-z0-9_]{8,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_ -]?key|authorization|password|(?:access[_ -]?|refresh[_ -]?)?token|client[_ -]?secret|secret|비밀번호|토큰)\s*[:=]\s*\S+)/i.test(value)
    && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value);
}

export function createStudentView() {
  return {
    renderIdentity({ me, devices, sessions }) {
  const root = document.createElement('div');

  function addText(parent, tag, value) {
    const element = document.createElement(tag);
    element.textContent = value;
    parent.appendChild(element);
    return element;
  }

  function displayValue(value) {
    return value == null || value === ''
      ? '확인 불가'
      : String(value);
  }

  function deviceStatus(status) {
    switch (status) {
      case 'compliant':
        return '보안 기준 충족';
      case 'noncompliant':
        return '보안 기준 미충족';
      case 'unknown':
      default:
        return '확인 불가';
    }
  }

  function sessionStatus(status) {
    switch (status) {
      case 'active':
        return '활성';
      case 'expired':
        return '만료';
      case 'revoked':
        return '철회됨';
      case 'unknown':
      default:
        return '확인 불가';
    }
  }

  function renderMode(parent, mode) {
    switch (mode) {
      case 'demo':
        addText(parent, 'p', '예제 자료');
        break;
      case 'disconnected':
        addText(parent, 'p', '연결 없음');
        break;
      case 'unknown':
        addText(parent, 'p', '확인 불가');
        break;
    }
  }

  function renderSection(title, result, renderData) {
    const section = document.createElement('section');

    addText(section, 'h3', title);

    // 조회 상태에 관계없이 연결 모드를 표시합니다.
    renderMode(section, result?.mode);

    switch (result?.status) {
      case 'loading':
        addText(section, 'p', '불러오는 중');
        break;

      case 'error':
        addText(
          section,
          'p',
          `연결 실패: ${result.error?.message || '확인 불가'}`
        );
        break;

      case 'ok':
        if (result.data == null) {
          addText(section, 'p', '확인 불가');
        } else {
          renderData(section, result.data);
        }
        break;

      default:
        addText(section, 'p', '확인 불가');
    }

    root.appendChild(section);
  }

  // 현재 로그인 사용자, 기기, 세션
  renderSection('현재 로그인 정보', me, (section, data) => {
    addText(
      section,
      'p',
      `사용자 이름: ${displayValue(data.user?.label)}`
    );

    addText(
      section,
      'p',
      `사용자 ID: ${displayValue(data.user?.id)}`
    );

    addText(
      section,
      'p',
      `현재 기기: ${displayValue(data.device?.label)}`
    );

    addText(
      section,
      'p',
      `기기 ID: ${displayValue(data.device?.id)}`
    );

    addText(
      section,
      'p',
      `기기 상태: ${deviceStatus(data.device?.status)}`
    );

    addText(
      section,
      'p',
      `세션 ID: ${displayValue(data.session?.id)}`
    );

    addText(
      section,
      'p',
      `세션 상태: ${sessionStatus(data.session?.status)}`
    );
  });

  // 기기 목록
  renderSection('등록 기기', devices, (section, data) => {
    if (!Array.isArray(data)) {
      addText(section, 'p', '확인 불가');
      return;
    }

    if (data.length === 0) {
      addText(section, 'p', '등록된 기기가 없습니다.');
      return;
    }

    const list = document.createElement('ul');

    for (const device of data) {
      addText(
        list,
        'li',
        `${displayValue(device?.label)} ` +
        `(ID: ${displayValue(device?.id)}) - ` +
        `${deviceStatus(device?.status)}`
      );
    }

    section.appendChild(list);
  });

  // 로그인 세션 목록
  renderSection('로그인 세션', sessions, (section, data) => {
    if (!Array.isArray(data)) {
      addText(section, 'p', '확인 불가');
      return;
    }

    if (data.length === 0) {
      addText(section, 'p', '조회된 세션이 없습니다.');
      return;
    }

    const list = document.createElement('ul');

    for (const session of data) {
      addText(
        list,
        'li',
        `세션 ID: ${displayValue(session?.id)} - ` +
        `${sessionStatus(session?.status)}`
      );
    }

    section.appendChild(list);
  });

  return root;
},
    renderDecision({ status, mode, data, error, appId }) {
      const root = document.createElement('div');

      function addText(tag, value) {
        const element = document.createElement(tag);
        element.textContent = value;
        root.appendChild(element);
      }

      function displayValue(value) {
        return typeof value === 'string' && value.trim() !== ''
          ? value
          : '확인 불가';
      }

      addText('h3', '업무 앱 접근 판정');

      switch (mode) {
        case 'demo':
          addText('p', '예제 자료 — 실제 연결 아님');
          break;
        case 'disconnected':
          addText('p', '연결 없음');
          break;
        case 'unknown':
          addText('p', '연결 상태 확인 불가');
          break;
      }

      if (status === 'idle') {
        addText('p', '앱을 골라 접속을 요청하세요.');
        return root;
      }

      if (status === 'loading') {
        addText('p', `업무 앱 ID: ${displayValue(appId)}`);
        addText('p', '판정 확인 중');
        return root;
      }

      if (status === 'error') {
        addText('p', `업무 앱 ID: ${displayValue(appId)}`);
        addText('p', `요청 실패: ${displayValue(error?.message)}`);
        addText('p', '요청 실패는 접근 거부 판정이 아닙니다.');
        return root;
      }

      if (status !== 'ok') {
        addText('p', '판정 확인 불가(unknown)');
        return root;
      }

      addText('p', `업무 앱 ID: ${displayValue(data?.appId ?? appId)}`);
      const decision = data?.decision;

      switch (decision) {
        case 'allow':
          addText('p', '접근 허용(allow)');
          addText('p', '정책상 접근 허용이며 실제 앱 접속 성공을 보장하지 않습니다.');
          break;
        case 'deny':
          addText('p', '접근 거부(deny)');
          break;
        case 'challenge':
          addText('p', '추가 확인 필요(challenge)');
          addText('p', '추가 인증 또는 확인이 필요하며 이 앱이 확인 절차를 대신하지 않습니다.');
          break;
        case 'unknown':
          addText('p', '판정 확인 불가(unknown)');
          break;
        default:
          addText('p', '판정 확인 불가(unknown)');
          addText('p', `원래 판정 코드: ${displayValue(decision)}`);
          break;
      }

      addText('p', `판정 이유: ${displayValue(data?.reason)}`);
      addText('p', `판정 시각: ${displayValue(data?.checkedAt)}`);
      return root;
    },
    renderEvents({ status, mode, data, error }) {
      const root = document.createElement('div');

      function addText(parent, tag, value) {
        const element = document.createElement(tag);
        element.textContent = value;
        parent.appendChild(element);
        return element;
      }

      function displayValue(value) {
        return typeof value === 'string' && value.trim() !== ''
          ? value : '확인 불가';
      }

      function appLabel(appId) {
        return typeof appId === 'string' && appId.trim() !== ''
          ? appId : '앱 확인 불가';
      }

      const kindLabels = new Map([
        ['access', '접속 기록'], ['xdr', 'XDR 경보'],
      ]);
      const accessLabels = new Map([
        ['allowed', '접근 허용'], ['denied', '접근 거부'], ['unknown', '확인 불가'],
      ]);
      const sessionLabels = new Map([
        ['active', '활성'], ['expired', '만료'], ['revoked', '철회됨'], ['unknown', '확인 불가'],
      ]);
      const deviceLabels = new Map([
        ['compliant', '보안 기준 충족'], ['noncompliant', '보안 기준 미충족'], ['unknown', '확인 불가'],
      ]);

      function stateLabel(labels, value) {
        const code = displayValue(value);
        return (labels.get(value) || '확인 불가') + '(' + code + ')';
      }

      addText(root, 'h3', '본인 보안 기록');
      if (mode === 'demo') addText(root, 'p', '예제 자료 — 실제 연결 아님');
      if (mode === 'disconnected') addText(root, 'p', '연결 없음');
      if (mode === 'unknown') addText(root, 'p', '연결 상태 확인 불가');
      addText(root, 'p', '서버에서 전달된 본인의 최근 최대 40건을 표시합니다. XDR 경보는 이미 저장된 경보이며 실시간 탐지 결과가 아닙니다.');

      // 실패·계약 불일치는 성공한 빈 배열과 구분하고 이전 자료를 사용하지 않습니다.
      if (error?.code === 'CONTRACT_MISMATCH') {
        addText(root, 'p', '확인 불가 — 기록을 불러오지 못했습니다: ' + displayValue(error.message));
        return root;
      }
      if (status === 'loading') {
        addText(root, 'p', '기록을 불러오는 중');
        return root;
      }
      if (status === 'error') {
        addText(root, 'p', '기록을 불러오지 못했습니다: ' + displayValue(error?.message));
        return root;
      }
      if (status !== 'ok' || !Array.isArray(data)) {
        addText(root, 'p', '기록을 확인할 수 없습니다.');
        return root;
      }

      // 서버 배열을 변경하지 않고, 실제 시각을 비교해 최신 기록부터 표시합니다.
      const records = [...data].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
      if (records.length === 0) {
        addText(root, 'p', '표시할 기록이 없습니다');
        return root;
      }

      const filters = document.createElement('div');
      root.appendChild(filters);

      function makeFilter(name, values, labelFor) {
        const wrapper = document.createElement('p');
        const label = document.createElement('label');
        label.textContent = name + ' ';
        const select = document.createElement('select');
        select.setAttribute('aria-label', name);

        const all = document.createElement('option');
        all.value = 'all';
        all.textContent = '전체';
        select.appendChild(all);

        // 실제 입력의 값만 옵션으로 사용합니다. 앱 ID가 없는 기록은 전체에서 조회합니다.
        for (const value of new Set(values)) {
          if (typeof value !== 'string' || value.trim() === '' || value === 'all') continue;
          const option = document.createElement('option');
          option.value = value;
          option.textContent = labelFor(value);
          select.appendChild(option);
        }

        label.appendChild(select);
        wrapper.appendChild(label);
        filters.appendChild(wrapper);
        select.addEventListener('change', renderList);
        return select;
      }

      const kindFilter = makeFilter('기록 종류', records.map(event => event.kind),
        value => stateLabel(kindLabels, value));
      const appFilter = makeFilter('업무 앱', records.map(event => event.appId), value => value);
      const accessFilter = makeFilter('접속 상태', records.map(event => event.state?.access),
        value => stateLabel(accessLabels, value));

      const count = addText(root, 'p', '');
      count.setAttribute('aria-live', 'polite');
      const list = document.createElement('ul');
      root.appendChild(list);
      const empty = addText(root, 'p', '필터 조건에 맞는 기록이 없습니다.');
      empty.hidden = true;

      // 선택 상태는 이번 렌더링의 DOM 안에서만 유지합니다. 새 조회 때는 초기화됩니다.
      let openDetail = null;
      let openButton = null;

      function renderEntries(parent, title, entries) {
        addText(parent, 'h4', title);
        if (!Array.isArray(entries) || entries.length === 0) {
          addText(parent, 'p', '없음');
          return;
        }
        const entriesList = document.createElement('ul');
        for (const entry of entries) {
          addText(entriesList, 'li', 'ID: ' + displayValue(entry.id) + ' · ' + displayValue(entry.text));
        }
        parent.appendChild(entriesList);
      }

      function showDetail(event, row, button) {
        if (openDetail) openDetail.remove();
        if (openButton) openButton.setAttribute('aria-expanded', 'false');

        const detail = document.createElement('section');
        detail.setAttribute('data-student-event-detail', event.id);
        addText(detail, 'h4', '기록 상세');
        addText(detail, 'p', '사건 ID: ' + event.id);
        addText(detail, 'p', '업무 앱 ID: ' + appLabel(event.appId));
        renderEntries(detail, '근거(evidence)', event.evidence);
        renderEntries(detail, '규칙(rules)', event.rules);
        addText(detail, 'p', '접속 상태: ' + stateLabel(accessLabels, event.state?.access));
        addText(detail, 'p', '세션 상태: ' + stateLabel(sessionLabels, event.state?.session));
        addText(detail, 'p', '기기 상태: ' + stateLabel(deviceLabels, event.state?.device));
        // 16단계: 전달된 미연결 조치는 실행하지 못하는 안내 버튼으로만 표시합니다.
        if (Array.isArray(event.supportedActions) && event.supportedActions.length > 0) {
          const actions = event.supportedActions.filter(action => typeof action === 'string' && action.trim() !== '');
          if (actions.length > 0) {
            addText(detail, 'p', '조치 실행 연결은 준비 중입니다. 아직 지원하지 않으며 요청을 전송하지 않습니다.');
            for (const action of actions) {
              const unsupported = addText(detail, 'button', action + ' 미지원');
              unsupported.type = 'button';
              unsupported.disabled = true;
            }
          }
        }
        row.appendChild(detail);
        button.setAttribute('aria-expanded', 'true');
        openDetail = detail;
        openButton = button;
      }

      function renderList() {
        openDetail = null;
        openButton = null;
        list.replaceChildren();
        const visible = records.filter(event =>
          (kindFilter.value === 'all' || event.kind === kindFilter.value)
          && (appFilter.value === 'all' || event.appId === appFilter.value)
          && (accessFilter.value === 'all' || event.state?.access === accessFilter.value)
        );
        count.textContent = '표시 ' + visible.length + '건 / 받은 기록 ' + records.length + '건';
        empty.hidden = visible.length !== 0;

        for (const event of visible) {
          const row = document.createElement('li');
          row.setAttribute('data-student-event-id', event.id);
          addText(row, 'p', '사건 ID: ' + event.id);
          addText(row, 'p', '시각: ' + displayValue(event.at));
          addText(row, 'p', '종류: ' + stateLabel(kindLabels, event.kind));
          addText(row, 'p', '업무 앱 ID: ' + appLabel(event.appId));
          addText(row, 'p', '요약: ' + displayValue(event.summary));

          const button = addText(row, 'button', event.id + ' 상세');
          button.type = 'button';
          button.setAttribute('aria-expanded', 'false');
          button.addEventListener('click', () => showDetail(event, row, button));
          list.appendChild(row);
        }
      }

      renderList();
      return root;
    },
    renderStatus({ devices, sessions, notifications, diagnostics, mode }) {
      const root = document.createElement('div');

      function addText(parent, tag, value) {
        const element = document.createElement(tag);
        element.textContent = value;
        parent.appendChild(element);
        return element;
      }

      function displayValue(value) {
        return typeof value === 'string' && value.trim() !== '' ? value : '확인 불가';
      }

      const modeLabels = new Map([
        ['connected', '연결됨'], ['demo', '예제 자료 — 실제 연결 아님'],
        ['disconnected', '연결 없음'], ['unknown', '연결 상태 확인 불가'],
      ]);
      const deviceLabels = new Map([
        ['compliant', '보안 기준 충족'], ['noncompliant', '보안 기준 미충족'], ['unknown', '확인 불가'],
      ]);
      const sessionLabels = new Map([
        ['active', '활성'], ['expired', '만료'], ['revoked', '철회됨'], ['unknown', '확인 불가'],
      ]);
      const resourceLabels = new Map([
        ['me', '로그인 정보'], ['apps', '업무 앱'], ['events', '보안 기록'],
        ['devices', '기기'], ['sessions', '세션'], ['access', '접속 판정'],
        ['diagnostics', '도움정보'], ['vulnerabilities', '설치 패키지 조회'],
      ]);

      function stateLabel(labels, value) {
        return (labels.get(value) || '확인 불가') + '(' + displayValue(value) + ')';
      }

      function makeSection(title) {
        const section = document.createElement('section');
        addText(section, 'h3', title);
        root.appendChild(section);
        return section;
      }

      function renderMode(parent, value) {
        if (modeLabels.has(value)) addText(parent, 'p', modeLabels.get(value));
      }

      const retryText = '다시 시도는 위쪽 다시 불러오기 버튼을 직접 누르세요.';
      const diagnosticsRetry = '다시 시도는 제공 화면의 도움정보 불러오기 버튼을 직접 누르세요.';

      function showFailure(parent, title, error, retry) {
        const code = displayValue(error?.code);
        const message = displayValue(error?.message);
        const timeout = /TIMEOUT|TIMED_OUT/i.test(code) || /시간.{0,12}초과|timeout|timed out/i.test(message);
        const unverified = code === 'CONTRACT_MISMATCH' || code === 'ENGINE_RESULT_UNVERIFIED';
        const prefix = timeout ? '시간 초과 — ' : unverified ? '확인 불가 — ' : '';
        addText(parent, 'p', prefix + title + (title === '현재 세션' ? '을' : '를') + ' 불러오지 못했습니다: ' + message);
        addText(parent, 'p', retry);
      }

      function renderList(title, resource, scope, emptyText, formatRow) {
        const section = makeSection(title);
        if (scope) addText(section, 'p', scope);
        renderMode(section, resource?.mode);
        if (resource?.status === 'loading') {
          addText(section, 'p', title + ' 불러오는 중');
        } else if (resource?.status === 'error') {
          showFailure(section, title, resource.error, retryText);
        } else if (resource?.status === 'ok' && Array.isArray(resource.data)) {
          if (resource.data.length === 0) {
            addText(section, 'p', emptyText);
          } else {
            const list = document.createElement('ul');
            for (const item of resource.data) addText(list, 'li', formatRow(item));
            section.appendChild(list);
          }
        } else {
          addText(section, 'p', title + ' 확인 불가');
          addText(section, 'p', retryText);
        }
      }

      renderMode(root, mode);
      renderList('등록 기기', devices, '본인 이름으로 등록되고 회수되지 않은 기기 목록(최대 100개)입니다.',
        '등록된 기기가 없습니다.',
        device => '기기 이름: ' + displayValue(device?.label) + ' · 기기 ID: ' + displayValue(device?.id)
          + ' · 기기 상태: ' + stateLabel(deviceLabels, device?.status));
      renderList('현재 세션', sessions, '현재 검증된 연결 한 개를 대상으로 하며 과거 세션 전체 목록이 아닙니다.',
        '현재 연결이 없습니다.',
        session => '세션 ID: ' + displayValue(session?.id) + ' · 세션 상태: ' + stateLabel(sessionLabels, session?.status));

      const alerts = makeSection('알림');
      if (!Array.isArray(notifications)) {
        addText(alerts, 'p', '알림 확인 불가');
      } else if (notifications.length === 0) {
        addText(alerts, 'p', '주의할 알림이 없습니다.');
      } else {
        const list = document.createElement('ul');
        for (const notice of notifications) {
          const resource = displayValue(notice?.resource);
          const label = resourceLabels.get(resource);
          const item = document.createElement('li');
          addText(item, 'p', '자료(resource): ' + (label ? label + '(' + resource + ')' : resource));
          addText(item, 'p', '코드(code): ' + displayValue(notice?.code));
          addText(item, 'p', '메시지(message): ' + displayValue(notice?.message));
          list.appendChild(item);
        }
        alerts.appendChild(list);
      }

      const help = makeSection('도움정보');
      renderMode(help, diagnostics?.mode);
      addText(help, 'p', '제공 화면에서 도움정보를 불러온 뒤 내용을 확인하세요. 도움 요청에 필요한 지정 항목만 복사합니다.');

      // 진단 원본/전체 객체는 표시하거나 복사하지 않습니다. 지정된 여섯 필드에서
      // 정상적인 스칼라 형식의 값만 가져옵니다. 객체·배열·추가 키는 포함하지 않습니다.
      function safeDiagnosticValue(value, pattern) {
        if (typeof value !== 'string' || value.length > 128 || !pattern.test(value)) return '확인 불가';
        if (/^(?:sk-|ghp_|gho_|github_pat_|xox[baprs]-|eyJ)/i.test(value)) return '확인 불가';
        return value;
      }

      let copyText = '';
      if (diagnostics?.status === 'loading') {
        addText(help, 'p', '도움정보를 불러오는 중');
      } else if (diagnostics?.status === 'error') {
        showFailure(help, '도움정보', diagnostics.error, diagnosticsRetry);
      } else if (diagnostics?.status === 'idle') {
        addText(help, 'p', '아직 도움정보를 불러오지 않았습니다.');
      } else if (diagnostics?.status === 'ok') {
        const data = diagnostics.data;
        const identifier = /^[A-Za-z0-9][A-Za-z0-9_.:-]*$/;
        const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
        const fields = [
          ['requestId', safeDiagnosticValue(data?.requestId, identifier)],
          ['component', safeDiagnosticValue(data?.component, identifier)],
          ['version', safeDiagnosticValue(data?.version, identifier)],
          ['checkedAt', typeof data?.checkedAt === 'string' && Number.isFinite(Date.parse(data.checkedAt))
            ? safeDiagnosticValue(data.checkedAt, timestamp) : '확인 불가'],
          ['engine.mode', safeDiagnosticValue(data?.engine?.mode, identifier)],
          ['engine.code', safeDiagnosticValue(data?.engine?.code, identifier)],
        ];
        if (!fields.some(([, value]) => value !== '확인 불가')) {
          addText(help, 'p', '표시할 도움정보가 없습니다.');
        } else {
          copyText = fields.map(([key, value]) => key + ': ' + value).join('\n');
          addText(help, 'pre', copyText);
        }
      } else {
        addText(help, 'p', '도움정보 확인 불가');
      }

      const copy = addText(help, 'button', '도움정보 복사');
      copy.type = 'button';
      copy.disabled = copyText === '';
      const feedback = addText(help, 'p', '');
      feedback.setAttribute('aria-live', 'polite');
      copy.addEventListener('click', async () => {
        if (copy.disabled || !copyText) return;
        try {
          await navigator.clipboard.writeText(copyText);
          feedback.textContent = '도움정보를 클립보드에 복사했습니다.';
        } catch {
          feedback.textContent = '자동 복사를 사용할 수 없습니다. 위 도움정보 텍스트를 선택해 Ctrl+C로 복사하세요.';
        }
      });

      return root;
    },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection({ status, mode, data, error, checkedAt, explanationAccepted }) {
      const root = document.createElement('div');
      function addText(tag, value) {
        const element = document.createElement(tag);
        element.textContent = value;
        root.appendChild(element);
        return element;
      }

      // 연결 점검은 사건 설명의 실행 여부를 증명하지 않습니다. 제공 입력의
      // explanationAccepted 값과 무관하게 연결 결과만 이 영역에 표시합니다.
      const manualRetry = '다시 점검은 사용자가 현재 API 연결 점검 또는 AI 연결 점검 버튼을 직접 누르세요.';
      addText('h3', 'AI 연결 점검');
      // 서버 meta.mode는 보안 데이터 원천의 상태이며 AI 앱 승인 및 모델 점검 결과와 별개입니다.
      if (mode === 'demo') addText('p', '보안 데이터 모드: 예제(demo) — 실제 게이트 연결 성공 증거가 아닙니다.');
      if (mode === 'disconnected') addText('p', '보안 데이터 연결: 없음 (AI 앱 권한 점검과 별도)');
      if (mode === 'unknown') addText('p', '보안 데이터 연결 상태: 확인 불가 (AI 앱 권한 점검과 별도)');
      if (mode === 'connected') addText('p', '보안 데이터 연결: 연결됨 (AI 앱 권한 점검과 별도)');

      if (status === 'idle') {
        addText('p', 'AI 연결 점검 전');
        addText('p', '설정값 존재나 계정 연결 자체가 AI 이용 권한 확인은 아닙니다.');
      } else if (status === 'loading') {
        addText('p', 'AI 연결 점검 중');
      } else if (status === 'ok' && data?.transportChecked === true
        && ['test', 'verified'].includes(data.audienceAuthorization)
        && Number.isInteger(data.modelCount) && data.modelCount >= 0 && data.modelCount <= 10000
        && studentAiTime(checkedAt)) {
        if (data.audienceAuthorization === 'test') {
          addText('p', '시험 연결 점검(test)');
          addText('p', '시험 연결이며 실제 앱 권한 확인이나 게이트 수용 성공이 아닙니다.');
        } else {
          addText('p', '앱 권한 확인 후 점검(verified)');
          addText('p', '표시된 점검 시각 기준 앱 권한 확인과 모델 목록 응답입니다.');
        }
        addText('p', '연결 점검 응답: transportChecked=true');
        addText('p', '응답 모델 수(modelCount): ' + data.modelCount);
        addText('p', '점검 시각(checkedAt): ' + checkedAt);
        if (data.modelCount === 0) {
          addText('p', '사용할 수 있는 모델이 없습니다. 담당자에게 모델 허용 설정을 확인하세요.');
        }
      } else {
        const issue = studentAiIssue(status === 'error' ? error : { code: 'AI_REQUEST_UNVERIFIED' });
        addText('p', 'AI 연결 점검 실패: ' + issue.category);
        addText('p', '오류 코드: ' + issue.code);
        addText('p', '오류 안내: ' + issue.message);
        addText('p', issue.guidance);
      }

      addText('p', '이 연결 점검에서 사건 설명은 아직 실행하지 않았습니다. 모델 목록 응답은 사건 설명 성공이 아닙니다.');
      addText('p', '사건 설명은 보안 기록에서 별도로 요청하고 결과를 확인하세요.');
      addText('p', manualRetry);
      return root;
    },
    renderExplanation({ event, explanation, checkedAt }) {
      const root = document.createElement('div');
      function addText(tag, value) {
        const element = document.createElement(tag);
        element.textContent = value;
        root.appendChild(element);
        return element;
      }

      addText('h3', 'AI 사건 설명');
      if (explanation?.mode === 'demo') addText('p', '예제 응답(demo) — 실제 게이트 연결 성공이 아닙니다.');
      if (explanation?.status === 'idle') {
        addText('p', '사건 설명은 아직 요청하지 않았습니다.');
      } else if (explanation?.status === 'loading') {
        addText('p', 'AI 사건 설명 요청 중');
      } else if (explanation?.status === 'ok'
        && studentAiSafeText(event?.id, 80) && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(event.id)
        && studentAiSafeText(explanation.data?.summary, 1500)) {
        // 이 표식은 유효한 현재 사건 설명 응답(ok)에만 붙입니다.
        root.setAttribute('data-student-explanation-event', event.id);
        addText('p', '사건 ID: ' + event.id);
        addText('p', 'AI 사건 설명 요약: ' + explanation.data.summary);
        if (studentAiTime(checkedAt)) addText('p', '확인 시각: ' + checkedAt);
        addText('p', 'AI 설명은 참고용이며 조치를 실행하지 않았습니다.');
      } else {
        const issue = studentAiIssue(explanation?.status === 'error' ? explanation.error : { code: 'ON_AI_INVALID_OUTPUT' });
        addText('p', 'AI 사건 설명 실패 또는 확인 불가: ' + issue.category);
        addText('p', '오류 코드: ' + issue.code);
        addText('p', '오류 안내: ' + issue.message);
        addText('p', '기존 기록은 그대로 유지됩니다.');
      }
      return root;
    },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
