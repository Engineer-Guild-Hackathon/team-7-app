import { handle } from "@/lib/ai/ai-analysis"
import { generateForWeb } from "@/lib/ai/web"

export async function POST(request: Request) {
  return handle(request, generateForWeb)
}
