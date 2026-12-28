// 이 파일은 학생이 같은 프로젝트에서 이어서 구현합니다.
// 제공 UI를 받은 것만으로 단계 완료를 인정하지 않습니다.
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
        // 15단계에서는 실제 조치나 AI 요청 버튼을 만들지 않습니다.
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
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
