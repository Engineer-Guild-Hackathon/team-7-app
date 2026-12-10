import type { GenerateContent } from "./types"
export async function handle(req: Request, generate: GenerateContent) {
        const { status, deadline } = await req.json();

        const prompt = `
            あなたは目標設定のアシスタントです。
            ユーザーが達成したい目標は "${status}" で、期限は "${deadline}" です。
            この目標を達成するための小目標を3～5個、段階的かつ実行可能な形で提案してください。
            ユーザーに返信する文章も自然に作ってください。

            出力は必ずJSON形式で返してください：
            {
            "reply": "ユーザーに返す自然な会話文",
            "subgoals": [
                {"step": 1, "title": "小目標タイトル", "detail": "具体的な内容"},
                ...
            ]
            }
            `;

        const rawtext = await generate(prompt);

        let parsed;
        try {
            /* JSON 部分だけを抜き出し */
            const jsonMatch = rawtext.match(/\{[\s\S]*\}/);
            parsed = JSON.parse(jsonMatch ? jsonMatch[0] : '{}');
        } catch (e) {
            console.log("Goal API error:", e);
            return Response.json({ type: "error", text: String(e) });
        }

        return Response.json(parsed);
}
