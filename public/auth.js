import {
  clearDevice,
  getDeviceState,
  requestDeviceApproval,
  refreshDeviceApproval,
  createDeviceHeaders
} from './device-client.js'

const form = document.querySelector('#login-form')
const message = document.querySelector('#auth-message')
const section = document.querySelector('#memo-section')
const status = document.querySelector('#user-status')
const list = document.querySelector('#notes')

let revision = 0
let activeSession = null


const devicePanel =
  document.querySelector('#device-approval-panel')

const deviceStatus =
  document.querySelector('#device-status')

const deviceMessage =
  document.querySelector('#device-approval-message')

const deviceReference =
  document.querySelector('#device-request-reference')

const deviceRequestButton =
  document.querySelector('#device-request-button')

const deviceRefreshButton =
  document.querySelector('#device-refresh-button')

let deviceBusy = false

function hideProtectedData() {
  revision++
  section.hidden = true
  list.replaceChildren()

  document.querySelector('#memo-form')?.reset()
  document.querySelector('#memo-message').textContent = ''
}

function updateDevicePanel() {
  const state = getDeviceState()

  devicePanel.hidden = !activeSession
  document.querySelector('#logout').hidden = !activeSession

  const labels = {
    unregistered: '미승인',
    pending: '승인 대기',
    approved: '서버 승인 확인됨',
    revoked: '승인 회수',
    expired: '승인 만료',
    unknown: '서버 확인 실패'
  }

  deviceStatus.textContent = activeSession
    ? (labels[state.status] ?? '확인 필요')
    : '서버 확인 전'

  deviceStatus.dataset.state =
    state.status === 'approved'
      ? 'approved'
      : ['revoked', 'expired', 'unknown'].includes(state.status)
        ? 'denied'
        : 'pending'

  deviceReference.textContent = state.id
    ? '승인 요청 ID: ' + state.id
    : ''

  deviceRequestButton.disabled =
    deviceBusy || Boolean(state.id)

  deviceRefreshButton.disabled =
    deviceBusy || !state.id

  const messages = {
    unregistered: '관리자에게 기기 승인을 요청해 주세요.',
    pending: '관리자의 승인을 기다리고 있습니다.',
    approved: '승인 상태를 확인했습니다. 자료 요청 시 기기 서명을 검증합니다.',
    revoked: '기기 승인이 회수되었습니다.',
    expired: '기기 승인이 만료되었습니다.',
    unknown: '승인 상태를 확인할 수 없습니다.'
  }

  deviceMessage.textContent =
    messages[state.status] ?? '승인 상태 확인 필요'
}

async function render(session) {
  const current = ++revision
  activeSession = session

  form.hidden = Boolean(session)
  section.hidden = true
  list.replaceChildren()
  status.textContent = ''

  if (!session) {
    clearDevice()
    updateDevicePanel()
    return
  }

  status.textContent = '로그인 상태: ' + session.user.email

  updateDevicePanel()

  if (!navigator.onLine ||
      getDeviceState().status !== 'approved') {
    return
  }

  try {
    console.info('[Device] Starting proof generation')
    const headers = await createDeviceHeaders(
      session,
      'GET',
      '/api/memos'
    )

    if (current !== revision) return

    console.info('[Device] Proof generated; requesting memos')
    const response = await fetch('/api/memos', {
      cache: 'no-store',
      headers
    })

    if (!response.ok) {
      throw new Error('자료를 불러올 수 없습니다.')
    }

    const data = await response.json()
    const notes = Array.isArray(data) ? data : data.notes

    if (current !== revision) return
    if (!navigator.onLine) return

    list.replaceChildren(...notes.map(note => {
      const item = document.createElement('li')
      const title = document.createElement('strong')
      const body = document.createElement('span')

      title.textContent = note.title
      body.textContent = note.body ?? note.content

      const actions = document.createElement('div')
        actions.className = 'memo-actions'

        const edit = document.createElement('button')
        edit.textContent = '수정'
        edit.addEventListener('click', () => editMemo(note))

        const remove = document.createElement('button')
        remove.textContent = '삭제'
        remove.className = 'delete-button'
        remove.addEventListener('click', () => deleteMemo(note))

        actions.append(edit, remove)
        item.append(title, body, actions)
      return item
    }))

    section.hidden = false

  } catch (error) {
    section.hidden = true
    list.replaceChildren()

    if (current === revision) {
      console.error('[Device] Memo load failed:', error.name)
      message.textContent = '자료 조회 실패'
    }
  }
}


let refreshPromise = null

async function authRequest(data, token = null) {
  const response = await fetch('/api/auth', {
    method: 'POST',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {})
    },
    body: JSON.stringify(data)
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.error || '인증 요청 실패')
  }

  return result
}

function saveSession(session) {
  activeSession = session
}

async function getSession() {
  if (!activeSession) {
    throw new Error('로그인이 필요합니다.')
  }

  if (activeSession.expires_at * 1000 > Date.now() + 60000) {
    return activeSession
  }

  if (!refreshPromise) {
    const previous = activeSession

    refreshPromise = authRequest({
      action: 'refresh',
      refresh_token: previous.refresh_token
    }).then(result => {
      if (activeSession !== previous) {
        throw new Error('세션이 변경되었습니다.')
      }

      saveSession(result.session)
      return result.session
    }).finally(() => {
      refreshPromise = null
    })
  }

  return refreshPromise
}

form.addEventListener('submit', async event => {
  event.preventDefault()

  const button = form.querySelector('button')
  button.disabled = true
  message.textContent = '로그인 중입니다.'

  try {
    const result = await authRequest({
      action: 'login',
      email: document.querySelector('#email').value,
      password: document.querySelector('#password').value
    })

    saveSession(result.session)
    message.textContent = ''
    await render(result.session)

  } catch {
    message.textContent = '로그인 실패'
  } finally {
    document.querySelector('#password').value = ''
    button.disabled = false
  }
})

document.querySelector('#logout').addEventListener('click', async () => {
  const button = document.querySelector('#logout')
  button.disabled = true

  try {
    const session = await getSession()

    await authRequest({
      action: 'logout'
    }, session.access_token)

    message.textContent = '로그아웃되었습니다.'

  } catch {
    message.textContent = '화면 로그아웃 완료. 서버 세션 종료는 확인되지 않았습니다.'
  } finally {
    saveSession(null)
    await render(null)
    button.disabled = false
  }
})

const memoForm = document.querySelector('#memo-form')
const memoMessage = document.querySelector('#memo-message')

async function memoRequest(path, method, data) {
  const session = await getSession()

  const headers = await createDeviceHeaders(
    session,
    method,
    path,
    data
  )

  const response = await fetch(path, {
    method,
    cache: 'no-store',
    headers,
    ...(data ? { body: JSON.stringify(data) } : {})
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.error || '요청 실패')
  }

  return result
}

memoForm.addEventListener('submit', async event => {
  event.preventDefault()

  try {
    const title = document.querySelector('#memo-title').value
    const body = document.querySelector('#memo-body').value

    await memoRequest('/api/memos', 'POST', {
      title,
      body
    })

    memoForm.reset()

    if (activeSession) await render(activeSession)

    memoMessage.textContent = '메모 추가 성공'
  } catch (error) {
    memoMessage.textContent = error.message
  }
})

async function editMemo(note) {
  const title = prompt('수정할 제목', note.title)

  if (title === null) return

  const body = prompt('수정할 내용', note.body)

  if (body === null) return

  try {
    await memoRequest(
      '/api/memos/' + encodeURIComponent(note.id),
      'PUT',
      { title, body }
    )

    if (activeSession) await render(activeSession)

    memoMessage.textContent = '메모 수정 성공'
  } catch (error) {
    memoMessage.textContent = error.message
  }
}

async function deleteMemo(note) {
  if (!confirm('이 메모를 삭제하시겠습니까?')) return

  try {
    await memoRequest(
      '/api/memos/' + encodeURIComponent(note.id),
      'DELETE'
    )

    if (activeSession) await render(activeSession)

    memoMessage.textContent = '메모 삭제 성공'
  } catch (error) {
    memoMessage.textContent = error.message
  }
}


deviceRequestButton.addEventListener('click', async () => {
  if (deviceBusy) return

  deviceBusy = true
  hideProtectedData()
  updateDevicePanel()

  try {
    const session = await getSession()

    await requestDeviceApproval(session)

    if (activeSession !== session) {
      clearDevice()
      return
    }

    message.textContent =
      '기기 승인 요청을 등록했습니다.'

  } catch {
    message.textContent = '기기 승인 요청 실패'

  } finally {
    deviceBusy = false
    updateDevicePanel()
  }
})

deviceRefreshButton.addEventListener('click', async () => {
  if (deviceBusy) return

  deviceBusy = true
  hideProtectedData()
  updateDevicePanel()

  try {
    const session = await getSession()

    const state = await refreshDeviceApproval(session)

    if (activeSession !== session) return

    if (state.status === 'approved') {
      message.textContent = ''
      await render(session)
    } else {
      message.textContent =
        '아직 승인된 기기가 아닙니다.'
    }

  } catch {
    hideProtectedData()
    message.textContent = '기기 승인 상태 확인 실패'

  } finally {
    deviceBusy = false
    updateDevicePanel()
  }
})

window.addEventListener('offline', () => {
  hideProtectedData()
  message.textContent =
    '오프라인 상태에서는 보호 자료를 표시하지 않습니다.'
})

window.addEventListener('online', () => {
  if (activeSession) {
    hideProtectedData()
    message.textContent =
      '연결이 복구되었습니다. 승인 상태를 다시 확인해 주세요.'
  }
})

void render(null)
