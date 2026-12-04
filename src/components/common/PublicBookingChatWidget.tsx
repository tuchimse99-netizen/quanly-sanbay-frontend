import axios from 'axios'
import { Bot, Loader2, MessageCircle, RotateCcw, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../../lib/api'
import { sanitizeChatText } from '../../lib/chatText'

type ChatTurn = {
  id: number
  role: 'user' | 'assistant'
  content: string
}

type ChatResponse = {
  status: 'success' | 'error'
  data?: { reply: string }
  message?: string
}

const starterQuestionsVi = [
  'Làm thế nào để tìm và chọn chuyến bay?',
  'Tôi chọn hạng vé và ghế ngồi như thế nào?',
  'Cách gửi yêu cầu đặt vé trực tuyến?',
]

const starterQuestionsEn = [
  'How do I find and select a flight?',
  'How do I choose a fare class and seat?',
  'How do I submit an online booking request?',
]

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'Không thể gửi câu hỏi. Vui lòng thử lại.'
}

export function PublicBookingChatWidget({ isEnglish }: { isEnglish: boolean }) {
  const [isOpen, setIsOpen] = useState(false)
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [isCoolingDown, setIsCoolingDown] = useState(false)
  const [chatError, setChatError] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const chatInputRef = useRef<HTMLTextAreaElement>(null)
  const submissionLock = useRef(false)
  const cooldownUntil = useRef(0)
  const cooldownTimer = useRef<number | null>(null)

  useEffect(() => () => {
    if (cooldownTimer.current !== null) window.clearTimeout(cooldownTimer.current)
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [turns, isSending])

  useEffect(() => {
    const input = chatInputRef.current
    if (!input) return
    input.style.height = '44px'
    input.style.height = `${Math.min(Math.max(input.scrollHeight, 44), 96)}px`
  }, [draft])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  const submitQuestion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const question = draft.trim()
    if (!question || submissionLock.current || Date.now() < cooldownUntil.current) return

    submissionLock.current = true
    cooldownUntil.current = Date.now() + 3000
    setIsCoolingDown(true)
    if (cooldownTimer.current !== null) window.clearTimeout(cooldownTimer.current)
    cooldownTimer.current = window.setTimeout(() => setIsCoolingDown(false), 3000)
    const requestMessages = [
      ...turns.slice(-6).map(({ role, content }) => ({ role, content })),
      { role: 'user' as const, content: question },
    ]
    setTurns((current) => [...current, { id: Date.now(), role: 'user', content: question }])
    setDraft('')
    setChatError('')
    setIsSending(true)

    try {
      const { data } = await api.post<ChatResponse>(
        '/public_chatbot_api.php',
        { messages: requestMessages },
        { timeout: 120_000 },
      )
      if (data.status !== 'success' || typeof data.data?.reply !== 'string') {
        throw new Error(data.message || (isEnglish ? 'The assistant returned an invalid response.' : 'Trợ lý chưa trả về câu trả lời hợp lệ.'))
      }
      setTurns((current) => [...current, { id: Date.now() + 1, role: 'assistant', content: sanitizeChatText(data.data!.reply) }])
    } catch (error) {
      setChatError(getErrorMessage(error))
    } finally {
      submissionLock.current = false
      setIsSending(false)
    }
  }

  return (
    <>
      {isOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-labelledby="public-booking-chat-title"
          className="fixed bottom-24 right-4 z-50 flex h-[min(70vh,620px)] min-h-[360px] w-[calc(100vw_-_2rem)] max-w-[420px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-950 dark:text-white sm:right-6"
        >
          <header className="flex items-center justify-between gap-3 bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <Bot size={21} />
              </span>
              <div className="min-w-0">
                <h2 id="public-booking-chat-title" className="truncate text-sm font-bold">{isEnglish ? 'AI booking assistant' : 'Trợ lý AI'}</h2>
                <p className="truncate text-xs text-white/80">{isEnglish ? 'Ask about online booking' : 'Hỏi về đặt vé trực tuyến'}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {turns.length > 0 && (
                <button
                  type="button"
                  onClick={() => { setTurns([]); setChatError('') }}
                  disabled={isSending}
                  aria-label={isEnglish ? 'Clear chat' : 'Xóa hội thoại'}
                  title={isEnglish ? 'Clear chat' : 'Xóa hội thoại'}
                  className="rounded-lg p-2 text-white/90 transition hover:bg-white/15 hover:text-white disabled:opacity-50"
                >
                  <RotateCcw size={17} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={isEnglish ? 'Close chatbot' : 'Đóng chatbot'}
                className="rounded-lg p-2 text-white/90 transition hover:bg-white/15 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
          </header>

          <div
            className="chat-scrollbar flex-1 space-y-3 overflow-y-auto p-4"
            aria-live="polite"
            aria-label={isEnglish ? 'Messages with the booking assistant' : 'Tin nhắn với trợ lý đặt vé'}
          >
            {turns.length === 0 ? (
              <div className="mx-auto max-w-2xl py-8 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                  <Bot size={23} />
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-white">{isEnglish ? 'Hello! What would you like to know?' : 'Xin chào! Bạn muốn hỏi điều gì?'}</h3>
                <p className="mt-1 text-sm text-slate-500">
                  {isEnglish
                    ? 'Ask about finding flights, choosing seats, passenger details, payment, or submitting an online booking request.'
                    : 'Hãy hỏi về tìm chuyến bay, chọn ghế, thông tin hành khách, thanh toán hoặc gửi yêu cầu đặt vé trực tuyến.'}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {(isEnglish ? starterQuestionsEn : starterQuestionsVi).map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => setDraft(question)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-left text-xs text-slate-600 transition-colors hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-indigo-950/40"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            ) : turns.map((turn) => (
              <div key={turn.id} className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                  turn.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100'
                }`}>
                  <p className={`mb-1 text-[10px] font-semibold tracking-wide opacity-70 ${turn.role === 'user' ? 'uppercase' : ''}`}>
                    {turn.role === 'user' ? (isEnglish ? 'You' : 'Bạn') : 'ChatbotAI'}
                  </p>
                  <p className="whitespace-pre-wrap break-words">{turn.role === 'assistant' ? sanitizeChatText(turn.content) : turn.content}</p>
                </div>
              </div>
            ))}
            {isSending && (
              <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400" role="status">
                <Loader2 size={16} className="animate-spin" />
                {isEnglish ? 'ChatbotAI is replying…' : 'ChatbotAI đang trả lời…'}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-slate-200 p-3 dark:border-slate-800">
            {chatError && (
              <p role="alert" className="mb-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
                {chatError}
              </p>
            )}
            <form onSubmit={submitQuestion} className="flex gap-2">
              <label className="sr-only" htmlFor="public-booking-chat-input">{isEnglish ? 'Question for the assistant' : 'Câu hỏi cho trợ lý'}</label>
              <textarea
                id="public-booking-chat-input"
                ref={chatInputRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }}
                maxLength={2000}
                rows={1}
                placeholder={isEnglish ? 'Type your message' : 'Nhập tin nhắn'}
                disabled={isSending}
                className="chat-scrollbar max-h-24 min-h-11 min-w-0 flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={isSending || isCoolingDown || !draft.trim()}
                aria-label={isEnglish ? 'Send message' : 'Gửi tin nhắn'}
                className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 text-sm font-medium text-white shadow-sm transition hover:from-indigo-700 hover:to-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={16} />
                {isEnglish ? 'Send' : 'Gửi'}
              </button>
            </form>
            <p className="mt-2 text-center text-[11px] text-slate-500">
              {isEnglish ? 'The AI assistant only supports online booking.' : 'Chatbot AI chỉ hỗ trợ nội dung liên quan đến đặt vé trực tuyến.'}
            </p>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={isEnglish
          ? (isOpen ? 'Close booking chatbot' : 'Open booking chatbot')
          : (isOpen ? 'Đóng chatbot đặt vé' : 'Mở chatbot đặt vé')}
        aria-expanded={isOpen}
        className="fixed bottom-5 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-600 to-blue-600 text-white shadow-xl shadow-indigo-600/30 transition hover:scale-105 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-400 sm:right-6"
      >
        {isOpen ? <X size={22} /> : <MessageCircle size={23} />}
      </button>
    </>
  )
}
