import { handle } from "@/lib/ai/ai-push-report"
import { generateForWeb } from "@/lib/ai/web"

export async function POST(request: Request) {
  return handle(request, generateForWeb)
}
