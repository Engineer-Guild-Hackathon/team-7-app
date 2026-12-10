import { handle } from "@/lib/ai/goal-ai-title"
import { generateForWeb } from "@/lib/ai/web"

export async function POST(request: Request) {
  return handle(request, generateForWeb)
}
