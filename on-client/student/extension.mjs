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
    renderVulnerabilities({ status, mode, data, error }) {
      // 제공 UI가 검증한 현재 조회 스냅샷만 새 DOM에 표시합니다.
      // 외부 조회·재시도·취소·요청 세대 관리는 제공 UI가 담당합니다.
      const root = document.createElement('div');
      function add(parent, tag, value) {
        const node = document.createElement(tag);
        node.textContent = value;
        parent.appendChild(node);
        return node;
      }
      const line = text => add(root, 'p', text);
      const scanLabels = {
        complete: '모두 조회(complete)',
        partial: '일부 조회 실패(partial)',
        not_checked: '아직 조회 안 함(not_checked)',
        not_configured: '조회 준비 미완료(not_configured)',
        unverifiable: 'lock 파일 확인 불가(unverifiable)',
      };
      const packageLabels = {
        known_vulnerabilities: '알려진 항목 있음(known_vulnerabilities)',
        none_found: '조회 범위에서 알려진 항목 없음(none_found)',
        unverifiable: '조회 확인 불가(unverifiable)',
      };
      const errorMessages = {
        CANCELLED: '패키지 조회를 취소했습니다. 이전 결과는 현재 확인 결과가 아닙니다.',
        REQUEST_CANCELLED: '패키지 조회를 취소했습니다. 이전 결과는 현재 확인 결과가 아닙니다.',
        TIMEOUT: '패키지 조회 시간이 초과됐습니다. 필요하면 직접 다시 조회하세요.',
        REQUEST_TIMEOUT: '패키지 조회 시간이 초과됐습니다. 필요하면 직접 다시 조회하세요.',
        CONTRACT_MISMATCH: '패키지 조회 응답을 확인할 수 없습니다.',
        SERVICE_UNAVAILABLE: '패키지 조회를 지금 처리할 수 없습니다. 잠시 뒤 직접 다시 조회하세요.',
        HOST_REJECTED: '허용되지 않은 접속 주소라 조회하지 않았습니다.',
        ORIGIN_REJECTED: '허용되지 않은 화면에서 온 요청이라 조회하지 않았습니다.',
        REQUEST_INVALID: '조회 요청을 처리할 수 없습니다.',
      };
      const genericError = '패키지 조회를 확인할 수 없습니다. 이전 결과를 정상으로 표시하지 않습니다.';
      // 제공 화면이 전달하는 공개용 메시지만 그대로 표시합니다. 외부 원문 오류는 표시하지 않습니다.
      const publicMessages = new Set([...Object.values(errorMessages), genericError]);
      const exactVersion = value => {
        if (typeof value !== 'string' || value.length > 100) return false;
        const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/.exec(value);
        return Boolean(match && (!match[4] || match[4].split('.').every(part => !/^0\d+$/.test(part))));
      };
      const packageName = value => studentAiSafeText(value, 214) && /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/.test(value);
      const findingId = value => studentAiSafeText(value, 160) && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value);
      const source = 'https://api.osv.dev/v1/querybatch';

      add(root, 'h3', '설치 패키지와 알려진 취약점 조회');
      if (mode === 'demo') line('예제 자료(demo) — 실제 연결 결과가 아닙니다.');
      if (status === 'idle') {
        line('아직 조회 전(idle) — 제공 화면에서 설치 패키지 조회를 직접 누르세요.');
        return root;
      }
      if (status === 'loading') {
        line('패키지 조회 중(loading) — 아직 확인 결과가 없습니다.');
        line('조회 취소는 제공 화면의 버튼을 이용하세요.');
        return root;
      }
      if (status === 'error') {
        line('패키지 조회 실패(error)');
        const code = typeof error?.code === 'string' && /^[A-Z][A-Z0-9_]{0,63}$/.test(error.code) ? error.code : null;
        if (code) line('오류 코드: ' + code);
        const message = publicMessages.has(error?.message) ? error.message
          : code && Object.hasOwn(errorMessages, code) ? errorMessages[code] : genericError;
        line('조회 실패: ' + message);
        line('이전 조회 결과를 현재 결과로 표시하지 않습니다. 필요하면 제공 화면에서 직접 다시 조회하세요.');
        return root;
      }
      if (status !== 'ok' || !data || !Object.hasOwn(scanLabels, data.status) || !Array.isArray(data.packages)) {
        line('패키지 조회 결과 확인 불가 — 응답 형식을 확인할 수 없습니다.');
        line('필요하면 제공 화면에서 직접 다시 조회하세요.');
        return root;
      }

      line('전체 조회 상태: ' + scanLabels[data.status]);
      if (data.status === 'not_configured') line('조회 대상 프로젝트 설정이 필요합니다. 대상 경로와 허용 패키지는 운영자가 준비합니다.');
      if (data.status === 'not_checked') line('승인된 공개 조회 대상이 없어 아직 OSV 조회를 수행하지 않았습니다.');
      if (data.status === 'unverifiable') line('package-lock.json과 설치 목록을 확인할 수 없어 조회 결과를 판단할 수 없습니다.');
      if (data.status === 'partial') line('일부 조회가 실패했습니다. 이미 확인된 취약점 ID는 유지하며 전체 조회가 끝났다고 판단하지 않습니다.');

      line('조회 범위: package-lock.json과 설치된 node_modules의 메타데이터를 대조한 승인된 공개 패키지의 정확한 설치 버전입니다.');
      if (data.lockfileVersion === 2 || data.lockfileVersion === 3) line('잠금 파일 버전(lockfileVersion): ' + data.lockfileVersion);
      if (typeof data.lockfileHash === 'string' && /^[0-9a-f]{64}$/.test(data.lockfileHash)) line('잠금 파일 해시(lockfileHash): ' + data.lockfileHash);
      if (studentAiTime(data.checkedAt)) line('전체 확인 시각(checkedAt): ' + data.checkedAt);
      if (Number.isSafeInteger(data.excluded?.count) && data.excluded.count >= 0) line('조회 제외: ' + data.excluded.count + '건');

      if (data.packages.length > 0) {
        const table = document.createElement('table');
        add(table, 'caption', '설치 패키지별 OSV 조회 결과');
        const head = document.createElement('thead');
        const header = document.createElement('tr');
        for (const name of ['패키지', '정확한 설치 버전', '조회 상태', '출처(source)', '확인 시각(checkedAt)', '취약점 ID·수정 시각(modified)']) {
          const th = add(header, 'th', name);
          th.setAttribute('scope', 'col');
        }
        head.appendChild(header);
        table.appendChild(head);
        const body = document.createElement('tbody');
        for (const pkg of data.packages) {
          // 범위(^, ~ 등)를 설치 버전으로 인정하지 않으며, 버전을 변환·추측하지 않습니다.
          if (!pkg || !packageName(pkg.name) || !exactVersion(pkg.version)
            || !Object.hasOwn(packageLabels, pkg.status) || !Array.isArray(pkg.vulnerabilities)) {
            const row = document.createElement('tr');
            const cell = add(row, 'td', '패키지 조회 확인 불가 — 정확한 설치 버전 또는 응답 형식을 확인할 수 없습니다.');
            cell.setAttribute('colspan', '6');
            body.appendChild(row);
            continue;
          }
          const row = document.createElement('tr');
          row.setAttribute('data-student-package-name', pkg.name);
          row.setAttribute('data-student-package-version', pkg.version);
          add(row, 'td', pkg.name);
          add(row, 'td', pkg.version);
          const validFindings = pkg.vulnerabilities.filter(finding => findingId(finding?.id) && studentAiTime(finding?.modified));
          const findingsConsistent = validFindings.length === pkg.vulnerabilities.length
            && (pkg.status !== 'known_vulnerabilities' || validFindings.length > 0)
            && (pkg.status !== 'none_found' || validFindings.length === 0);
          const verifiedFields = pkg.source === source && studentAiTime(pkg.checkedAt) && findingsConsistent;
          const displayStatus = verifiedFields ? pkg.status : 'unverifiable';
          add(row, 'td', displayStatus === 'unverifiable' && validFindings.length > 0
            ? '일부 확인·전체 조회 확인 불가(unverifiable)' : packageLabels[displayStatus]);
          add(row, 'td', pkg.source === source ? pkg.source : '출처 확인 불가');
          add(row, 'td', studentAiTime(pkg.checkedAt) ? pkg.checkedAt : '확인 불가');
          const findingsCell = document.createElement('td');
          // 일부 실패에서도 서버가 이미 반환한 유효한 근거 ID·수정 시각을 삭제하지 않습니다.
          if (validFindings.length > 0) {
            const list = document.createElement('ul');
            for (const finding of validFindings) add(list, 'li', 'ID: ' + finding.id + ' · modified: ' + finding.modified);
            findingsCell.appendChild(list);
          } else {
            add(findingsCell, 'p', displayStatus === 'none_found'
              ? '조회 시점과 범위에서 알려진 항목 없음' : '취약점 조회 결과를 확인할 수 없습니다.');
          }
          row.appendChild(findingsCell);
          body.appendChild(row);
        }
        table.appendChild(body);
        root.appendChild(table);
      } else if (data.status === 'complete') {
        line('표시할 패키지 조회 결과가 없습니다. 앱 전체가 안전하다는 의미는 아닙니다.');
      } else {
        line('표시할 패키지 조회 결과가 없습니다. 미조회·조회 실패는 취약점 없음이 아닙니다.');
      }
      line('OSV는 알려진 취약점 데이터베이스입니다. none_found는 조회 시점·범위에서 알려진 항목이 없다는 뜻이며 패키지나 앱 전체의 안전을 보장하지 않습니다.');
      return root;
    },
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
      // 매번 새 DOM만 반환합니다. 제공 UI는 선택 변경·취소·갱신 때 이전 DOM을
      // 교체하고, 이전 요청 세대의 늦은 응답을 버립니다.
      const root = document.createElement('div');
      function addText(parent, tag, value) {
        const element = document.createElement(tag);
        element.textContent = value;
        parent.appendChild(element);
        return element;
      }
      function fail(error, reason) {
        const issue = studentAiIssue(error);
        addText(root, 'p', 'AI 설명 실패 또는 확인 불가: ' + issue.category);
        addText(root, 'p', '오류 코드: ' + issue.code);
        addText(root, 'p', '오류 안내: ' + issue.message);
        if (reason) addText(root, 'p', reason);
        addText(root, 'p', '기존 보안 기록은 그대로 유지됩니다.');
        return root;
      }
      const validId = value => studentAiSafeText(value, 80) && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value);
      const validRows = (rows, limit) => Array.isArray(rows) && rows.length > 0 && rows.length <= 20
        && rows.every(row => validId(row?.id) && studentAiSafeText(row?.text, limit))
        && new Set(rows.map(row => row.id)).size === rows.length;

      addText(root, 'h3', 'AI 사건 설명');
      if (explanation?.mode === 'demo') addText(root, 'p', '예제 응답(demo) — 실제 게이트 연결 성공이 아닙니다.');

      // 근거 부족으로 event가 null인 실패도 이벤트 선택 안내보다 먼저 보여 줍니다.
      if (explanation?.status === 'error') {
        const code = explanation.error?.code;
        const reason = code === 'ON_AI_INVALID_INPUT'
          ? '설명에 필요한 사건 근거 또는 규칙이 부족하거나 확인되지 않았습니다.'
          : code === 'ON_AI_INVALID_OUTPUT'
            ? '현재 기록과 근거 ID가 맞지 않거나 응답 형식·조치 미실행 조건을 확인할 수 없어 이 설명을 사용할 수 없습니다.'
            : '';
        return fail(explanation.error, reason);
      }
      if (!event) {
        addText(root, 'p', '보안 기록에서 기록을 먼저 고르세요.');
        return root;
      }
      if (explanation?.status === 'idle') {
        addText(root, 'p', '사건 설명은 아직 요청하지 않았습니다.');
        return root;
      }
      if (explanation?.status === 'loading') {
        addText(root, 'p', 'AI 사건 설명 요청 중');
        return root;
      }
      if (explanation?.status !== 'ok') {
        return fail({ code: 'ON_AI_INVALID_OUTPUT' }, '현재 설명 결과를 확인할 수 없습니다.');
      }

      const data = explanation.data;
      if (!validId(event.id) || !validRows(event.evidence, 500) || !validRows(event.rules, 300)) {
        return fail({ code: 'ON_AI_INVALID_INPUT' }, '현재 기록의 근거 또는 규칙이 부족하거나 확인되지 않아 설명을 사용할 수 없습니다.');
      }
      // AI가 실제로 실행했다고 주장하는 응답부터 거절합니다. 사람 확인 및 미실행
      // 계약에 맞지 않는 응답의 요약이나 제안은 성공처럼 표시하지 않습니다.
      if (data?.executed === true) {
        return fail({ code: 'ON_AI_INVALID_OUTPUT' }, 'AI가 조치를 이미 실행했다고 답한 설명은 사용할 수 없습니다.');
      }
      const fields = ['summary', 'evidenceIds', 'proposals', 'requiresHumanConfirmation', 'executed'];
      if (!data || typeof data !== 'object' || Array.isArray(data)
        || Object.keys(data).length !== fields.length || !fields.every(key => Object.hasOwn(data, key))
        || !studentAiSafeText(data.summary, 1500) || data.requiresHumanConfirmation !== true || data.executed !== false) {
        return fail({ code: 'ON_AI_INVALID_OUTPUT' }, '설명 응답 형식 또는 사람 확인·미실행 조건을 확인할 수 없습니다.');
      }

      // 현재 선택한 event의 근거만 사용합니다. 없는 ID, 중복, 누락은 성공으로 표시하지 않습니다.
      const evidenceById = new Map(event.evidence.map(row => [row.id, row.text]));
      const validRefs = refs => Array.isArray(refs) && refs.length > 0
        && new Set(refs).size === refs.length && refs.every(id => validId(id) && evidenceById.has(id));
      if (!validRefs(data.evidenceIds) || data.evidenceIds.length !== evidenceById.size) {
        return fail({ code: 'ON_AI_INVALID_OUTPUT' }, '현재 기록과 근거 ID가 맞지 않거나 인용 근거가 누락·중복되어 이 설명을 사용할 수 없습니다.');
      }

      const stateFields = [
        { key: 'access', label: '접속', values: ['allowed', 'denied', 'unknown'] },
        { key: 'session', label: '세션', values: ['active', 'expired', 'revoked', 'unknown'] },
        { key: 'device', label: '기기', values: ['compliant', 'noncompliant', 'unknown'] },
      ];
      if (!stateFields.every(field => field.values.includes(event.state?.[field.key]))) {
        return fail({ code: 'ON_AI_INVALID_INPUT' }, '현재 기록의 접속·세션·기기 상태를 확인할 수 없습니다.');
      }
      if (!Array.isArray(event.supportedActions) || !event.supportedActions.every(validId)
        || !Array.isArray(data.proposals) || data.proposals.length > 3
        || !data.proposals.every(proposal => proposal && typeof proposal === 'object'
          && Object.keys(proposal).length === 3 && ['action', 'evidenceIds', 'reason'].every(key => Object.hasOwn(proposal, key))
          && validId(proposal.action) && event.supportedActions.includes(proposal.action)
          && validRefs(proposal.evidenceIds) && studentAiSafeText(proposal.reason, 500))) {
        return fail({ code: 'ON_AI_INVALID_OUTPUT' }, '지원하지 않는 조치 또는 제안의 근거가 현재 기록과 맞지 않아 이 설명을 사용할 수 없습니다.');
      }

      // 성공 표식은 모든 계약 및 현재 사건의 근거 대조를 통과한 경우에만 설정합니다.
      root.setAttribute('data-student-explanation-event', event.id);
      addText(root, 'p', '사건 ID: ' + event.id);
      addText(root, 'h4', 'AI 설명(참고용)');
      addText(root, 'p', data.summary);
      addText(root, 'p', 'AI 설명은 해석입니다. 사실 판단은 인용한 근거와 연동 시스템의 현재 상태를 기준으로 하세요.');
      if (studentAiTime(checkedAt)) addText(root, 'p', '확인 시각: ' + checkedAt);

      addText(root, 'h4', '인용한 근거');
      const evidenceList = document.createElement('ul');
      for (const id of data.evidenceIds) addText(evidenceList, 'li', id + ' — ' + evidenceById.get(id));
      root.appendChild(evidenceList);

      addText(root, 'h4', '현재 규칙');
      const ruleList = document.createElement('ul');
      for (const rule of event.rules) addText(ruleList, 'li', rule.id + ' — ' + rule.text);
      root.appendChild(ruleList);

      addText(root, 'h4', '확인되지 않은 현재 상태');
      const unknownStates = stateFields.filter(field => event.state[field.key] === 'unknown');
      if (unknownStates.length === 0) {
        addText(root, 'p', '없음');
      } else {
        const list = document.createElement('ul');
        for (const field of unknownStates) addText(list, 'li', field.label + ': 확인 불가(unknown)');
        root.appendChild(list);
      }

      addText(root, 'h4', '조치 제안');
      if (data.proposals.length === 0) {
        addText(root, 'p', event.supportedActions.length === 0
          ? '연동 시스템이 지원하는 조치가 없어 제안이 없습니다(정상).'
          : 'AI가 이 기록에 대해 제안한 조치가 없습니다.');
      } else {
        const list = document.createElement('ul');
        for (const proposal of data.proposals) {
          const item = document.createElement('li');
          addText(item, 'p', '조치: ' + proposal.action);
          addText(item, 'p', '이유: ' + proposal.reason);
          addText(item, 'p', '제안 근거 ID: ' + proposal.evidenceIds.join(', '));
          addText(item, 'p', '사람 확인이 필요하며 실행되지 않았습니다.');
          list.appendChild(item);
        }
        root.appendChild(list);
      }
      addText(root, 'p', 'AI 설명·제안만으로 보안 조치가 실행되지는 않습니다.');
      return root;
    },
    renderAction({ status, event, actionId, target, receipt, observation, message, confirmationExpiresAt, error }) {
      // 학생 화면은 받은 현재 스냅샷만 표시합니다. 요청·사람 확인·중복 방지·
      // 늦은 응답 폐기는 제공 UI가 담당하며, 여기서는 실행이나 재요청을 하지 않습니다.
      const root = document.createElement('div');
      function line(text, tag = 'p') {
        const node = document.createElement(tag);
        node.textContent = text;
        root.appendChild(node);
      }
      function safeText(value, max = 500) {
        return studentAiSafeText(value, max) && !/ac-on-[A-Za-z0-9_-]{20,}/i.test(value);
      }
      const safeId = value => safeText(value, 160) && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value);
      const safeNumber = value => Number.isSafeInteger(value) && value > 0;
      const eventId = safeId(event?.id) ? event.id : null;
      const currentAction = safeId(actionId) ? actionId : null;
      const currentReceipt = status === 'idle' ? null : receipt;
      const receiptMatches = !currentReceipt ||
        ((currentReceipt.eventId == null || (eventId !== null && currentReceipt.eventId === eventId))
        && (currentReceipt.actionId == null || (currentAction !== null && currentReceipt.actionId === currentAction)));
      const requestId = receiptMatches && safeId(currentReceipt?.requestId) ? currentReceipt.requestId : null;
      const receiptId = receiptMatches && safeId(currentReceipt?.receiptId) ? currentReceipt.receiptId : null;
      const observed = status === 'succeeded' && receiptMatches && eventId !== null
        && currentAction !== null && requestId !== null && receiptId !== null
        && observation?.effectApplied === true && studentAiTime(observation.observedAt)
        && (currentReceipt?.status == null || currentReceipt.status === 'succeeded')
        && currentReceipt?.superseded !== true;
      line('보안 조치 상태', 'h3');
      line('AI 조치 제안은 실행이 아닙니다. 실제 대상과 확인 기한을 확인한 뒤 제공 화면에서 별도의 사람 확인이 필요합니다.');
      if (eventId) {
        root.setAttribute('data-student-action-event', eventId);
        line('사건 ID: ' + eventId);
        const ids = Array.isArray(event.evidence) ? event.evidence.map(row => row?.id).filter(safeId) : [];
        line('근거 ID: ' + (ids.length ? ids.join(', ') : '확인 불가'));
      }
      if (currentAction && status !== 'idle') line('조치 ID(actionId): ' + currentAction);
      if (status !== 'idle' && receiptMatches) {
        if (safeId(target?.id)) line('실제 대상 ID(target.id): ' + target.id);
        if (safeNumber(target?.generation)) line('대상 세대(generation): ' + target.generation);
        if (requestId) {
          root.setAttribute('data-student-action-request', requestId);
          line('요청 ID(requestId): ' + requestId);
        }
        if (receiptId) line('접수 ID(receiptId): ' + receiptId);
        if (safeNumber(currentReceipt?.version)) line('결과 버전(version): ' + currentReceipt.version);
        if (currentReceipt?.replayed === true) line('기존 접수 응답 재사용(replayed: true) — 새 조치가 실행됐다는 뜻이 아닙니다.');
      }
      function unknown(reason) {
        line('결과 불명(unknown)');
        if (reason) line(reason);
        line('성공이나 효과 없음으로 판단하지 마세요. 제공 화면에서 연동 시스템 결과만 재조회하세요. 조치를 자동으로 다시 요청하지 않습니다.');
      }
      function showError() {
        // 제공 UI의 공개용 오류 코드·메시지만 표시하고 확인 티켓은 읽지 않습니다.
        if (safeId(error?.code)) line('오류 코드: ' + error.code);
        if (safeText(error?.message)) line('오류 안내: ' + error.message);
        else if (safeText(message)) line('안내: ' + message);
        else line('현재 요청의 오류 원인을 확인할 수 없습니다.');
      }
      if (!receiptMatches) {
        unknown('접수 정보가 현재 사건 또는 조치와 일치하지 않아 결과를 사용할 수 없습니다.');
        return root;
      }

      switch (status) {
        case 'idle':
          line('아직 미실행(idle)');
          if (!eventId || (Array.isArray(event?.supportedActions) && event.supportedActions.length === 0)) {
            line('현재 연동 시스템이 지원하는 조치가 없어 조치 준비 버튼이 표시되지 않는 것이 정상입니다.');
          }
          if (message === '조치 화면을 취소했습니다. 이미 전달된 효과는 별도로 확인해야 합니다.') {
            line(message);
          }
          break;
        case 'loading':
          line('조치 준비 또는 원천 결과 조회 중(loading) — 결과는 아직 확인되지 않았습니다.');
          break;
        case 'prepared':
          line('준비됨·미실행(prepared)');
          line('사람 확인 기한(confirmationExpiresAt): ' + (studentAiTime(confirmationExpiresAt) ? confirmationExpiresAt : '확인 불가'));
          line('제공 화면에서 실제 대상과 조치를 확인하세요. 준비만으로 서버에 집행을 요청한 것은 아닙니다.');
          break;
        case 'executing':
          line('서버에 전달 중(executing) — 효과 확인 결과는 아직 없습니다.');
          line('사람 확인 후 전달 중이며 처리가 끝났다는 의미가 아닙니다.');
          break;
        case 'pending':
          line('서버 접수·처리 중(pending)');
          line('접수 응답(ACK)은 서버가 요청을 받았다는 뜻이며 실제 효과 확인은 아닙니다. 결과는 아직 확인되지 않았습니다.');
          break;
        case 'succeeded':
          if (observed) {
            line('효과 확인(succeeded)');
            line('원천 관측 시각(observedAt): ' + observation.observedAt);
            line('effectApplied: true');
          } else {
            unknown('succeeded 응답의 현재 사건·접수 정보 또는 실제 효과 관측을 확인할 수 없습니다.');
          }
          break;
        case 'denied':
          line('거절(denied) — 연동 시스템이 조치를 허용하지 않았습니다.');
          showError();
          break;
        case 'failed':
          line('실패(failed) — 연동 시스템이 처리 실패를 반환했습니다.');
          showError();
          break;
        case 'unknown':
          unknown(currentReceipt?.superseded === true ? '이전 조회는 최신 결과를 대신하지 않습니다(superseded).' : '');
          if (error || message) showError();
          break;
        case 'expired':
          line('확인 기한 지남(expired) — 이번 준비로는 집행할 수 없습니다.');
          if (studentAiTime(confirmationExpiresAt)) line('사람 확인 기한: ' + confirmationExpiresAt);
          line('제공 화면에서 조치를 다시 준비하고 현재 대상을 확인하세요.');
          if (error || message) showError();
          break;
        case 'error':
          line('요청 처리 안 됨(error)');
          showError();
          break;
        default:
          unknown('현재 조치 상태를 확인할 수 없습니다.');
      }
      line('조치 화면 취소는 이미 서버에 전달된 효과를 되돌리는 기능이 아닙니다.');
      return root;
    },
  };
}
