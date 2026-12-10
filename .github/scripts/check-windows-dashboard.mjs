import assert from "node:assert/strict"
import { writeFile } from "node:fs/promises"
import { setTimeout as delay } from "node:timers/promises"

const [screenshotPath] = process.argv.slice(2)
const endpoint = "http://127.0.0.1:9222/json/list"

async function eventually(probe, description) {
  const end = Date.now() + 60_000
  while (Date.now() < end) {
    const value = await probe()
    if (value) return value
    await delay(500)
  }
  throw new Error(`Timed out waiting for ${description}`)
}

const page = await eventually(async () => {
  const response = await fetch(endpoint, { signal: AbortSignal.timeout(2_000) }).catch(() => null)
  if (!response?.ok) return null
  const targets = await response.json()
  return targets.find(target => target.type === "page" && /^https?:\/\/tauri\.localhost(?:\/|$)/.test(target.url))
}, "the packaged Tauri WebView")

const socket = new WebSocket(page.webSocketDebuggerUrl)
let messageId = 0
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("DevTools connection timed out")), 5_000)
    socket.addEventListener("open", () => { clearTimeout(timer); resolve() }, { once: true })
    socket.addEventListener("error", () => { clearTimeout(timer); reject(new Error("Could not connect to WebView")) }, { once: true })
  })

  async function command(method, params = {}) {
    const id = ++messageId
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        socket.removeEventListener("message", onMessage)
        reject(new Error(`${method} timed out`))
      }, 10_000)

      function onMessage(event) {
        const reply = JSON.parse(event.data)
        if (reply.id !== id) return
        clearTimeout(timer)
        socket.removeEventListener("message", onMessage)
        if (reply.error) reject(new Error(reply.error.message))
        else resolve(reply.result)
      }

      socket.addEventListener("message", onMessage)
      socket.send(JSON.stringify({ id, method, params }))
    })
  }

  await eventually(async () => {
    const { result } = await command("Runtime.evaluate", {
      expression: `document.querySelector("h1")?.textContent === "StudyTime Tracker" &&
        document.querySelector('[role="tabpanel"]')?.textContent.includes("Release Smoke Editor")`,
      returnByValue: true,
    })
    return result.value === true
  }, "the dashboard to display the imported fixture")

  const image = await command("Page.captureScreenshot", { format: "png" })
  const screenshot = Buffer.from(image.data, "base64")
  assert.equal(screenshot.subarray(1, 4).toString(), "PNG")
  await writeFile(screenshotPath, screenshot)
  console.log("Installed Windows app rendered the dashboard and displayed imported data.")
} finally {
  socket.close()
}
