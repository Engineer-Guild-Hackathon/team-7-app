import type { GenerateContent } from "./types"
interface usageData {
    app: string
    category: string
    time: number
}

export async function handle(req: Request, generate: GenerateContent) {
    const { usageData }: { usageData: usageData[] } = await req.json()

    const prompt = `
    あなたは学習アシスタントです。
    以下は今日のアプリ使用時間データです。
    ユーザーに今日の勉強時間と良かったことをほめたり，改善点をフィードバックしてください．
    ユーザーへのコメントは簡潔にしてください
    マークダウン形式で表示してください

    データ:
    ${usageData.map((d: usageData) => `${d.app} (${d.category}): ${d.time}分`).join("\n")}
    `

    const text = await generate(prompt)
    return Response.json({ feedback: text })
}
