const installButton = document.querySelector('#install')
const help = document.querySelector('#installHelp')
const standalone = matchMedia('(display-mode: standalone)')
const android = navigator.userAgentData?.platform === 'Android' || /Android/i.test(navigator.userAgent)
let installPrompt
let installed = false

function showInstallOption(){
  installButton.hidden = !android || installed || standalone.matches
}

window.addEventListener('beforeinstallprompt', event => {
  if (!android) return
  event.preventDefault()
  installPrompt = event
})
window.addEventListener('appinstalled', () => {
  installed = true
  installPrompt = null
  help.close()
  showInstallOption()
})
standalone.addEventListener('change', showInstallOption)
showInstallOption()

installButton.onclick = async () => {
  if (installPrompt) {
    const prompt = installPrompt
    installPrompt = null
    try {
      await prompt.prompt()
      if ((await prompt.userChoice).outcome === 'accepted') installButton.hidden = true
      return
    } catch {
      // If Chrome no longer accepts this prompt, show its menu instructions.
    }
  }
  help.showModal()
}

const offlineStatus = document.querySelector('#offlineStatus')
async function prepareOfflineGame() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    offlineStatus.textContent = 'Bu brauzerdə internetsiz oyun dəstəklənmir.'
    return
  }
  const registration = await navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'})
  // The registration can succeed even if the first download subsequently fails.
  const worker = registration.installing
  if (!registration.active && worker) {
    await new Promise((resolve, reject) => {
      worker.addEventListener('statechange', () => {
        if (worker.state === 'activated') resolve()
        if (worker.state === 'redundant') reject(new Error('Offline installation failed'))
      })
    })
  }
  await navigator.serviceWorker.ready
  offlineStatus.textContent = 'Oyun və səslər hazırdır. İnternetsiz də oynaya bilərsən.'
}

prepareOfflineGame().catch(() => {
  offlineStatus.textContent = 'Oyun yadda saxlanmadı. İnternetə qoşulub səhifəni yenilə.'
})
