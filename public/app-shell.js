const networkStatus = document.querySelector('#network-status')
const installStatus = document.querySelector('#install-status')
const offlineNotice = document.querySelector('#offline-notice')

let networkRevision = 0

async function updateNetworkStatus() {
  const current = ++networkRevision
  let online = false

  if (navigator.onLine) {
    try {
      const response = await fetch('/manifest.webmanifest', {
        method: 'GET',
        cache: 'no-store',
        signal: AbortSignal.timeout(3000)
      })

      online = response.ok
    } catch {
      online = false
    }
  }

  if (current !== networkRevision) return

  networkStatus.textContent = online
    ? '온라인'
    : '오프라인'

  networkStatus.dataset.state = online
    ? 'online'
    : 'offline'

  offlineNotice.hidden = online
}

const standalone = window.matchMedia(
  '(display-mode: standalone)'
)

function updateInstallStatus() {
  const installedMode =
    standalone.matches ||
    navigator.standalone === true

  installStatus.textContent = installedMode
    ? '설치형 웹앱 모드'
    : '웹 브라우저'

  // 설치 여부는 기기 승인에 사용하지 않는다.
}

window.addEventListener('online', updateNetworkStatus)
window.addEventListener('offline', updateNetworkStatus)
window.addEventListener('appinstalled', updateInstallStatus)

standalone.addEventListener('change', updateInstallStatus)

setInterval(updateNetworkStatus, 5000)

updateNetworkStatus()
updateInstallStatus()