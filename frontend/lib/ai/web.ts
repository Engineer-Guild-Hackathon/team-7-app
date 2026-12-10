import { GoogleGenerativeAI } from "@google/generative-ai"
import type { GenerateContent } from "./types"

export const generateForWeb: GenerateContent = async (prompt, temperature) => {
  const key = process.env.GOOGLE_API_KEY_GOALAI
  if (!key) throw new Error("Gemini API キーが設定されていません。")
  const model = new GoogleGenerativeAI(key).getGenerativeModel({
    model: "gemini-2.5-flash-lite",
    generationConfig: { temperature },
  })
  return (await model.generateContent(prompt)).response.text()
}
