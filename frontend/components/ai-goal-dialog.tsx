"use client"

import { requestApi } from "@/lib/api"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { MessageCircle } from "lucide-react"
import ReactMarkdown from "react-markdown"

interface Goal {
    id: string
    title: string
    reason: string
    outcome: string
    scope: string
    deadline: string
    progress: number
    subGoals: SubGoal[]
    createdAt: string
}

interface SubGoal {
    id: string
    title: string
    completed: boolean
    dueDate: string
}

interface AiGoalDialogProps {
    onCreateGoal: (goal: Goal) => void
}


export function AiGoalDialog({ onCreateGoal }: AiGoalDialogProps) {
    const [isAiDialogOpen, setIsAiDialogOpen] = useState(false)
    const [aiConversation, setAiConversation] = useState<{ role: string; message: string }[]>([])
    const [aiInput, setAiInput] = useState("")
    const [previewGoal, setPreviewGoal] = useState<Goal | null>(null)

    const [goalStatus, setGoalStatus] = useState({
        title: "",
        reason: "",
        outcome: "",
        scope: "",
        deadline: "",
    })
    const [suggestedSubgoals, setSuggestedSubgoals] = useState<{ title: string }[]>([])
    const [step, setStep] = useState(0)
    const [isSending, setIsSending] = useState(false)
    const [error, setError] = useState("")
    const fields = ["title", "reason", "outcome", "scope", "deadline"] as const

    const sendAiMessage = async () => {
        const latestMessage = aiInput.trim()
        const field = fields[step]
        if (!latestMessage || !field || isSending) return

        setIsSending(true)
        setError("")
        try {
            const response = await requestApi(`/api/goal-ai-${field}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    conversation: aiConversation.map(({ role, message }) => `${role}: ${message}`).join("\n"),
                    latestMessage,
                    status: goalStatus,
                }),
            })
            const data = await response.json()
            if (!response.ok || typeof data.reply !== "string") {
                throw new Error(data.message || "AI の返答を取得できませんでした。")
            }

            const messages = [
                { role: "user", message: latestMessage },
                { role: "AI", message: data.reply },
            ]
            if (data.subgoalsReply) messages.push({ role: "AI", message: data.subgoalsReply })
            setAiConversation(previous => [...previous, ...messages])
            setAiInput("")
            if (typeof data.status === "string" && data.status.trim()) {
                setGoalStatus(previous => ({ ...previous, [field]: data.status }))
                setStep(previous => previous + 1)
            }
            if (Array.isArray(data.subgoals)) {
                setSuggestedSubgoals(data.subgoals.filter((subgoal: { title?: unknown } | null) => typeof subgoal?.title === "string"))
            }
        } catch (error) {
            setError(error instanceof Error ? error.message : "AI の返答を取得できませんでした。")
        } finally {
            setIsSending(false)
        }
    }

    const generateAiGoal = () => {
        const id = Date.now().toString()
        setPreviewGoal({
            ...goalStatus,
            id,
            progress: 0,
            subGoals: suggestedSubgoals.map((subgoal, index) => ({
                id: `${id}-${index + 1}`,
                title: subgoal.title,
                completed: false,
                dueDate: "",
            })),
            createdAt: new Date().toISOString(),
        })
    }

    return (
        <Dialog open={isAiDialogOpen} onOpenChange={setIsAiDialogOpen}>
        <DialogTrigger asChild>
            <Button variant="outline">
            <MessageCircle className="h-4 w-4 mr-2" />
            AIと対話して作成
            </Button>
        </DialogTrigger>
        <DialogContent className="w-[80vw] h-[80vh] max-w-5xl flex flex-col">
            <DialogHeader>
            <DialogTitle>AIと対話して目標を設定</DialogTitle>
            <DialogDescription>AIがあなたの目標設定をサポートします</DialogDescription>
            </DialogHeader>

            <div className="flex flex-col h-full space-y-4">
            {/* --- 対話ログ --- */}
            <div className="flex-1 min-h-0 overflow-y-auto border rounded-lg p-4 space-y-3">
                {aiConversation.length === 0 && (
                <div className="text-center text-muted-foreground">
                    まずはあなたの目標を入力してください
                </div>
                )}
                {aiConversation.map((msg, index) => (
                <div
                    key={index}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                    <div
                    className={`max-w-[80%] p-3 rounded-lg ${
                        msg.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-foreground"
                    }`}
                    style={{ whiteSpace: 'pre-wrap' }}
                    >
                    <ReactMarkdown>{msg.message}</ReactMarkdown>
                    </div>
                </div>
                ))}
            </div>

            {/* --- 入力欄 --- */}
            <div className="flex gap-2">
                <Input
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="メッセージを入力..."
                disabled={isSending || step === fields.length}
                onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.nativeEvent.isComposing) void sendAiMessage()
                }}
                />
                <Button onClick={sendAiMessage} disabled={isSending || step === fields.length}>送信</Button>
            </div>

            {/* --- 提案ボタン & プレビュー --- */}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {step === fields.length && (
                <>
                <Button onClick={generateAiGoal} className="w-full">
                    AIが提案する目標を作成
                </Button>

                {previewGoal && (
                    <div className="border rounded-lg p-6 bg-background h-[40vh] mt-4 shadow overflow-y-auto">
                    <h3 className="font-semibold mb-4 text-lg">AI提案のプレビュー</h3>
                    <div className="space-y-2">
                        <p><strong>タイトル:</strong> {previewGoal.title}</p>
                        <p><strong>理由:</strong> {previewGoal.reason}</p>
                        <p><strong>成果:</strong> {previewGoal.outcome}</p>
                        <p><strong>範囲:</strong> {previewGoal.scope}</p>
                        <p><strong>期限:</strong> {previewGoal.deadline}</p>
                    </div>

                    <Button
                        className="w-full mt-6"
                        onClick={() => {
                        onCreateGoal(previewGoal)
                        setPreviewGoal(null)
                        setAiConversation([])
                        setGoalStatus({ title: "", reason: "", outcome: "", scope: "", deadline: "" })
                        setSuggestedSubgoals([])
                        setStep(0)
                        setIsAiDialogOpen(false)
                        }}
                    >
                        この目標で登録
                    </Button>
                    </div>
                )}
                </>
            )}
            </div>
        </DialogContent>
        </Dialog>
    )
}
