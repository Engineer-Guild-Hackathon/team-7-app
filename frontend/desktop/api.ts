import { invoke } from "@tauri-apps/api/core"
import { isPermissionGranted, requestPermission, sendNotification } from "@tauri-apps/plugin-notification"
import { dailySummary, getLastNDates, getStartDate, weeklySummary, type ReportRow } from "@/lib/reports"
import type { GenerateContent } from "@/lib/ai/types"
import { handle as analysis } from "@/lib/ai/ai-analysis"
import { handle as pushReport } from "@/lib/ai/ai-push-report"
import { handle as title } from "@/lib/ai/goal-ai-title"
import { handle as reason } from "@/lib/ai/goal-ai-reason"
import { handle as outcome } from "@/lib/ai/goal-ai-outcome"
import { handle as scope } from "@/lib/ai/goal-ai-scope"
import { handle as deadline } from "@/lib/ai/goal-ai-deadline"
import { handle as subgoals } from "@/lib/ai/goal-ai-subgoals"

const aiHandlers = new Map([
  ["/api/ai-analysis", analysis],
  ["/api/ai-push-report", pushReport],
  ["/api/goal-ai-title", title],
  ["/api/goal-ai-reason", reason],
  ["/api/goal-ai-outcome", outcome],
  ["/api/goal-ai-scope", scope],
  ["/api/goal-ai-deadline", deadline],
  ["/api/goal-ai-subgoals", subgoals],
])

const generate: GenerateContent = (prompt, temperature) =>
  invoke("generate_content", { prompt, temperature: temperature ?? null })

export async function requestApi(path: string, init?: RequestInit): Promise<Response> {
  try {
    switch (path) {
      case "/api/app-usage":
        return Response.json(await invoke("app_usage"))
      case "/api/update-category": {
        const { appName, newType } = JSON.parse(String(init?.body))
        await invoke("update_category", { appName, newType })
        return Response.json({ success: true })
      }
      case "/api/daily-summary": {
        const dates = getLastNDates(7)
        const rows = await invoke<ReportRow[]>("report_rows", { startDate: dates[0] })
        return Response.json(dailySummary(rows, dates))
      }
      case "/api/weekly-suumary": {
        const rows = await invoke<ReportRow[]>("report_rows", { startDate: getStartDate(28) })
        return Response.json(weeklySummary(rows))
      }
      default: {
        const handler = aiHandlers.get(path)
        if (!handler) return Response.json({ message: "機能が見つかりません。" }, { status: 404 })
        return await handler(new Request(new URL(path, "https://app.invalid"), init), generate)
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return Response.json({ message }, { status: 500 })
  }
}

export function trackingAvailable() {
  return invoke<boolean>("tracking_available")
}

export async function notify(title: string, body: string) {
  if (await isPermissionGranted() || await requestPermission() === "granted") {
    sendNotification({ title, body })
  }
}
