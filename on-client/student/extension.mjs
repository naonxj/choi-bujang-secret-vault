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
    renderEvents() { return '학생 구현 대기: 본인 접속·XDR 기록을 연결하세요.'; },
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
