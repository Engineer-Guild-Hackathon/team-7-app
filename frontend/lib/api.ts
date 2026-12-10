export function requestApi(path: string, init?: RequestInit) {
  return fetch(path, init)
}

export async function trackingAvailable() {
  return true
}

export async function notify(title: string, body: string) {
  if (typeof Notification !== "undefined" && Notification.permission === "granted") {
    new Notification(title, { body })
  }
}
