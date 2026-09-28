import { Mail, Bot, Send, Sparkles, Loader2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { messages } from '../data/mockData'
import { PageHeader } from '../components/common/PageHeader'
import { Modal } from '../components/common/Modal'
import { SearchInput } from '../components/common/SearchInput'
import { useAppStore } from '../store/useAppStore'

const GEMINI_API_KEY = 'AQ.Ab8RN6LeINqt5aU0pKGvQl6Bu97zwwA4tqn8f2PM9e5xXXJUWA' // Thay chuỗi này bằng API Key Gemini của bạn

interface ChatMessage {
  sender: 'user' | 'ai'
  text: string
  time: string
}

export function MessagesPage() {
  const { language } = useAppStore()

  // Từ điển song ngữ cho trang Tin nhắn
  const t = {
    vi: {
      aiGreeting: 'Xin chào! Tôi là Trợ lý AI (powered by Google Gemini). Tôi có thể giúp gì cho bạn trong việc quản lý hôm nay?',
      aiAssistant: '🤖 AI Assistant',
      aiSubtitle: 'Trợ lý Google Gemini',
      aiDesc: 'Hỏi đáp & hỗ trợ tư vấn tự động...',
      free: 'Miễn phí',
      searchPlaceholder: 'Tìm kiếm tin nhắn...',
      geminiModelDesc: 'Được cung cấp bởi Google Gemini (gemini-3.8-flash)',
      aiThinking: 'AI đang suy nghĩ trả lời...',
      inputPlaceholder: 'Hỏi AI bất kỳ điều gì...',
      send: 'Gửi',
      selectMessage: 'Chọn một tin nhắn',
      selectMessageDesc: 'Hãy chọn một hội thoại khách hàng hoặc chat với <b>🤖 AI Assistant</b> ở danh sách bên trái.',
      customer: 'Khách hàng',
      aiSuggestionBtn: '🪄 AI gợi ý câu trả lời cho khách',
      aiSuggestionTitle: 'Gợi ý phản hồi từ AI:',
      generatingSuggestErr: 'Không thể tạo gợi ý: ',
      chatErr: 'Lỗi kết nối AI: ',
      pageTitle: 'Tin nhắn',
      pageDesc: 'Quản lý tin nhắn khách hàng & Trợ lý AI hỗ trợ.',
    },
    en: {
      aiGreeting: 'Hello! I am the AI Assistant (powered by Google Gemini). How can I help you with your management today?',
      aiAssistant: '🤖 AI Assistant',
      aiSubtitle: 'Google Gemini Assistant',
      aiDesc: 'Automatic Q&A and consultation support...',
      free: 'Free',
      searchPlaceholder: 'Search messages...',
      geminiModelDesc: 'Powered by Google Gemini (gemini-3.8-flash)',
      aiThinking: 'AI is thinking...',
      inputPlaceholder: 'Ask AI anything...',
      send: 'Send',
      selectMessage: 'Select a message',
      selectMessageDesc: 'Choose a customer conversation or chat with <b>🤖 AI Assistant</b> from the left list.',
      customer: 'Customer',
      aiSuggestionBtn: '🪄 AI reply suggestion for customer',
      aiSuggestionTitle: 'AI suggestion response:',
      generatingSuggestErr: 'Could not generate suggestion: ',
      chatErr: 'AI connection error: ',
      pageTitle: 'Messages',
      pageDesc: 'Manage customer messages & AI assistant support.',
    }
  }[language]

  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<(typeof messages)[number] | null>(null)
  
  const [isAiSelected, setIsAiSelected] = useState(false)
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      sender: 'ai',
      text: t.aiGreeting,
      time: language === 'vi' ? 'Ngay bây giờ' : 'Just now'
    }
  ])
  const [inputMsg, setInputMsg] = useState('')
  const [loadingAi, setLoadingAi] = useState(false)

  const [aiSuggestion, setAiSuggestion] = useState('')
  const [generatingSuggest, setGeneratingSuggest] = useState(false)

  const filtered = useMemo(() => 
    messages.filter((m) => `${m.name} ${m.subject} ${m.preview}`.toLowerCase().includes(search.toLowerCase())), 
    [search]
  )

  const callGeminiAPI = async (prompt: string, retries = 2): Promise<string> => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${GEMINI_API_KEY}`
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Bạn là trợ lý AI thông minh tích hợp vào hệ thống Quản lý. Hãy trả lời ngắn gọn, lịch sự và hữu ích bằng ngôn ngữ tương ứng với câu hỏi.\n\nNgười dùng hỏi: ${prompt}`
              }
            ]
          }
        ]
      })
    })

    const data = await response.json()

    if (!response.ok) {
      const errorMsg = data.error?.message || ''
      
      if ((errorMsg.includes('quota') || errorMsg.includes('high demand') || errorMsg.includes('rate-limit')) && retries > 0) {
        const match = errorMsg.match(/Please retry in ([0-9]+(\.[0-9]+)?)s/)
        const waitSeconds = match ? parseFloat(match[1]) : 5
        
        await new Promise((resolve) => setTimeout(resolve, (waitSeconds + 1) * 1000))
        return callGeminiAPI(prompt, retries - 1)
      }

      throw new Error(errorMsg || 'Lỗi khi gọi Gemini API')
    }

    const textResult = data.candidates?.[0]?.content?.parts?.[0]?.text
    if (!textResult) {
      throw new Error('API trả về dữ liệu thành công nhưng không tìm thấy đoạn văn bản phản hồi.')
    }

    return textResult
  }

  const handleSendMessage = async () => {
    if (!inputMsg.trim() || loadingAi) return

    const userText = inputMsg
    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    
    setChatHistory(prev => [...prev, { sender: 'user', text: userText, time: timeNow }])
    setInputMsg('')
    setLoadingAi(true)

    try {
      const aiReply = await callGeminiAPI(userText)
      setChatHistory(prev => [...prev, { sender: 'ai', text: aiReply, time: timeNow }])
    } catch (err: any) {
      console.error('Lỗi chat:', err)
      setChatHistory(prev => [...prev, { 
        sender: 'ai', 
        text: `${t.chatErr}${err.message}`, 
        time: timeNow 
      }])
    } finally {
      setLoadingAi(false)
    }
  }

  const handleGenerateReplySuggestion = async (customerMsg: string, customerName: string) => {
    setGeneratingSuggest(true)
    setAiSuggestion('')
    try {
      const prompt = `Khách hàng tên "${customerName}" vừa gửi tin nhắn: "${customerMsg}". Hãy viết một câu trả lời ngắn gọn, lịch sự, chuyên nghiệp từ phía Admin Cửa hàng.`
      const suggestion = await callGeminiAPI(prompt)
      setAiSuggestion(suggestion)
    } catch (err: any) {
      setAiSuggestion(`${t.generatingSuggestErr}${err.message}`)
    } finally {
      setGeneratingSuggest(false)
    }
  }

  return (
    <>
      <PageHeader title={t.pageTitle} description={t.pageDesc} />
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        
        <div className="rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 p-4 dark:border-slate-800">
            <SearchInput value={search} onChange={setSearch} placeholder={t.searchPlaceholder} />
          </div>
          
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <button
              onClick={() => {
                setIsAiSelected(true)
                setSelected(null)
              }}
              className={`w-full px-4 py-4 text-left transition-colors ${
                isAiSelected 
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-l-4 border-emerald-600' 
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 text-white shadow-md">
                  <Bot className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2">
                    <p className="truncate text-sm font-bold text-blue-600 dark:text-blue-400">{t.aiAssistant}</p>
                    <span className="text-[11px] font-semibold text-emerald-500">{t.free}</span>
                  </div>
                  <p className="truncate text-xs font-medium text-slate-600 dark:text-slate-300">{t.aiSubtitle}</p>
                  <p className="mt-1 truncate text-xs text-blue-500/80">{t.aiDesc}</p>
                </div>
              </div>
            </button>

            {filtered.map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  setSelected(m)
                  setIsAiSelected(false)
                  setAiSuggestion('')
                }}
                className={`w-full px-4 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                  selected?.id === m.id ? 'bg-slate-100 dark:bg-slate-800' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-400">
                    {m.avatar}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2">
                      <p className="truncate text-sm font-semibold">{m.name}</p>
                      <span className="text-[11px] text-slate-400">{m.time}</span>
                    </div>
                    <p className="truncate text-xs font-medium">{m.subject}</p>
                    <p className="mt-1 truncate text-xs text-slate-500">{m.preview}</p>
                  </div>
                  {m.unread && <span className="mt-1 h-2 w-2 rounded-full bg-brand-500" />}
                </div>
              </button>
            ))}
          </div>
        </div>

        {isAiSelected ? (
          <div className="flex min-h-[550px] flex-col justify-between rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 text-white">
                <Bot className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  {t.aiSubtitle}
                  <Sparkles className="h-4 w-4 text-amber-500 fill-amber-500" />
                </h3>
                <p className="text-xs text-slate-500">{t.geminiModelDesc}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[420px]">
              {chatHistory.map((msg, index) => (
                <div
                  key={index}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-blue-600 text-white rounded-br-none'
                        : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 rounded-bl-none border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                    <p className={`mt-1 text-[10px] text-right ${msg.sender === 'user' ? 'text-blue-200' : 'text-slate-400'}`}>
                      {msg.time}
                    </p>
                  </div>
                </div>
              ))}
              {loadingAi && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-2 rounded-2xl bg-slate-100 px-4 py-3 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                    {t.aiThinking}
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 p-4 dark:border-slate-800">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  handleSendMessage()
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={inputMsg}
                  onChange={(e) => setInputMsg(e.target.value)}
                  placeholder={t.inputPlaceholder}
                  className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={loadingAi || !inputMsg.trim()}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {t.send}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="hidden min-h-[500px] items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white text-center lg:flex dark:border-slate-700 dark:bg-slate-900">
            <div>
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
                <Mail />
              </div>
              <h3 className="font-semibold">{t.selectMessage}</h3>
              <p className="mt-1 text-sm text-slate-500" dangerouslySetInnerHTML={{ __html: t.selectMessageDesc }} />
            </div>
          </div>
        )}

      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.subject ?? ''}>
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                {selected.avatar}
              </div>
              <div>
                <p className="font-semibold">{selected.name}</p>
                <p className="text-xs text-slate-500">{t.customer}</p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {selected.preview}
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-700">
              <button
                onClick={() => handleGenerateReplySuggestion(selected.preview, selected.name)}
                disabled={generatingSuggest}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow hover:opacity-90 disabled:opacity-50"
              >
                {generatingSuggest ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {t.aiSuggestionBtn}
              </button>

              {aiSuggestion && (
                <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50/50 p-3 text-xs leading-relaxed text-blue-900 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-200">
                  <p className="font-bold mb-1 flex items-center gap-1 text-blue-600 dark:text-blue-400">
                    <Sparkles className="h-3 w-3" /> {t.aiSuggestionTitle}
                  </p>
                  <p className="whitespace-pre-wrap">{aiSuggestion}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}