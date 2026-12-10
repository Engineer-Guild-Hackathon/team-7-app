import type { GenerateContent } from "./types"
export async function handle(req: Request, generate: GenerateContent) {
    const { conversation, latestMessage } = await req.json();

    // AIに渡すプロンプト：過去の会話 + 最新ユーザー入力
    const prompt = `
    あなたは目標設定のアシスタントです。

    ## 出力フォーマット
    必ず**JSONのみ**で返してください。余計な文章やマークダウンは一切付けないでください。

    {
    "reply": "ユーザーに返す自然な会話文",
    "status": "ユーザーから聞き出した達成したい目標"
    }

    "" タスク
    - ユーザーの最新の発言から「達成したい目標」を抽出してください
    - ユーザへはその目標を達成したい理由を聞くようにしてください

    ## 入力情報
    - ユーザーの最新発言: "${latestMessage}"
    - 会話履歴: "${conversation}"

    ## ルール
    - 会話履歴を参照し，ユーザーの返答の参考とすること
    - 返答するときには，ユーザーの最新の発言に対して具体的に肯定的に反応すること
    - ユーザーは達成したい目標を最新発言として入力しています
    - 質問を行うときはその質問の返答の例を提案しながら質問してください

    ## 例
    {
    "reply": "英語を勉強したいんですね！例えば『TOEICの点数を上げたい』『日常会話をできるようにしたい』など、どんな目標を考えていますか？",
    "status": "英語学習",
    }
    `

    const rawtext = await generate(prompt, 0.4);

    let parsed;

    try {
        // モデルが余計な文字を付けた場合に備えて { ... } 部分だけ抽出
        const jsonMatch = rawtext.match(/\{[\s\S]*\}/);
        parsed = JSON.parse(jsonMatch ? jsonMatch[0] : '{}');
    } catch (e) {
        console.error("JSON parse error: ", e);
        parsed = {
            reply: "すみません，もう一度お願いします．",
            status: "",
        }
    }

    return Response.json({
        reply: parsed.reply,
        status: parsed.status,
    });
}
