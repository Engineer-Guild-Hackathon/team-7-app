import { handle } from "@/lib/ai/goal-ai-outcome"
import { generateForWeb } from "@/lib/ai/web"

export async function POST(request: Request) {
  return handle(request, generateForWeb)
}
