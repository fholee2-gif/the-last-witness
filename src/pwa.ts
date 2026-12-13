import { registerSW } from 'virtual:pwa-register'

export interface PwaControls {
  applyUpdate: () => void
  checkForUpdate: () => Promise<void>
}

/** Registers the service worker that makes the game installable and playable offline. */
export function initPwa(onNeedRefresh: () => void): PwaControls {
  let registration: ServiceWorkerRegistration | undefined
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh,
    onRegisteredSW(_url, reg) {
      registration = reg ?? undefined
      if (registration) {
        window.setInterval(() => {
          registration?.update().catch(() => undefined)
        }, 60 * 60 * 1000)
      }
    },
    onRegisterError(error) {
      console.warn('Service worker registration failed', error)
    },
  })
  return {
    applyUpdate: () => {
      void updateSW(true)
    },
    checkForUpdate: async () => {
      await registration?.update()
    },
  }
}
