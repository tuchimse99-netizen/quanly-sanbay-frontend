import axios from 'axios'
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Bot,
  Clock3,
  Loader2,
  Megaphone,
  MessageSquareText,
  Plane,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../components/common/Button'
import { Modal } from '../components/common/Modal'
import { PageHeader } from '../components/common/PageHeader'
import { api } from '../lib/api'
import { useAppStore } from '../store/useAppStore'

type MessageKind = 'announcement' | 'dispatch'
type UserRole = 'Administrator' | 'Nhân viên'
type MessageFilter = 'all' | MessageKind

interface AirportMessage {
  id: number
  tieu_de: string
  noi_dung: string
  loai: MessageKind
  nguoi_gui_id: number | null
  nguoi_gui: string
  vai_tro_gui: UserRole
  vai_tro_nhan: 'All' | UserRole
  ma_chuyenbay: string | null
  thoi_gian: string
}

interface AirportFlight {
  ma_chuyenbay: string
  hang_hang_khong: string
  diem_di: string
  diem_den: string
  gio_khoihanh: string
  trang_thai: string
}

interface CurrentUser {
  id: number
  name: string
  role: UserRole
}

interface AnnouncementResponse {
  status: 'success' | 'error'
  data?: {
    messages: AirportMessage[]
    flights: AirportFlight[]
    current_user: CurrentUser
  }
  message?: string
}

interface CreateResponse {
  status: 'success' | 'error'
  data?: { id: number }
  message?: string
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'An unknown error occurred.'
}

function formatTime(value: string, language: 'en' | 'vi'): string {
  const date = new Date(value.replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(language === 'vi' ? 'vi-VN' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function roleLabel(role: UserRole, language: 'en' | 'vi'): string {
  if (role === 'Administrator') return language === 'vi' ? 'Chủ sân bay' : 'Airport owner'
  return language === 'vi' ? 'Nhân viên' : 'Staff'
}

function MessageCard({
  message,
  currentUserId,
  language,
}: {
  message: AirportMessage
  currentUserId: number
  language: 'en' | 'vi'
}) {
  const isVietnamese = language === 'vi'
  const isAnnouncement = message.loai === 'announcement'
  const isSentByCurrentUser = message.nguoi_gui_id === currentUserId

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start gap-3">
        <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          isAnnouncement
            ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
            : 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400'
        }`}>
          {isAnnouncement ? <Megaphone size={19} /> : <MessageSquareText size={19} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold text-slate-900 dark:text-white">{message.tieu_de}</h2>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  isAnnouncement
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300'
                    : 'bg-sky-100 text-sky-800 dark:bg-sky-500/10 dark:text-sky-300'
                }`}>
                  {isAnnouncement ? (isVietnamese ? 'Thông báo chung' : 'Announcement') : (isVietnamese ? 'Điều phối' : 'Dispatch')}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span>{message.nguoi_gui}</span>
                <span>·</span>
                <span>{roleLabel(message.vai_tro_gui, language)}</span>
                {isSentByCurrentUser && (
                  <>
                    <span>·</span>
                    <span className="font-medium text-brand-600 dark:text-brand-400">{isVietnamese ? 'Bạn đã gửi' : 'Sent by you'}</span>
                  </>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Clock3 size={14} />
              <time dateTime={message.thoi_gian}>{formatTime(message.thoi_gian, language)}</time>
            </div>
          </div>

          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-300">{message.noi_dung}</p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {isSentByCurrentUser ? <ArrowUpRight size={14} /> : <ArrowDownLeft size={14} />}
              {message.vai_tro_nhan === 'All'
                ? (isVietnamese ? 'Toàn bộ nhân sự' : 'All staff')
                : roleLabel(message.vai_tro_nhan, language)}
            </span>
            {message.ma_chuyenbay && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                <Plane size={14} />
                {message.ma_chuyenbay}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

function AIFutureCard({ language }: { language: 'en' | 'vi' }) {
  const isVietnamese = language === 'vi'
  return (
    <section className="mt-5 overflow-hidden rounded-2xl border border-dashed border-indigo-300 bg-gradient-to-r from-indigo-50/80 via-white to-sky-50/80 p-5 dark:border-indigo-800 dark:from-indigo-950/30 dark:via-slate-900 dark:to-sky-950/20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
          <Bot size={25} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold text-slate-900 dark:text-white">
              {isVietnamese ? 'Trợ lý AI điều phối' : 'AI Operations Assistant'}
            </h2>
            <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
              {isVietnamese ? 'Sắp ra mắt' : 'Coming soon'}
            </span>
            <Sparkles size={15} className="text-amber-500" />
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isVietnamese
              ? 'Khu vực này được dành sẵn để tích hợp chatbot AI hỗ trợ tra cứu chuyến bay và điều phối vận hành trong tương lai.'
              : 'This space is reserved for a future AI chatbot that can help with flight queries and airport operations.'}
          </p>
        </div>
      </div>
    </section>
  )
}

export function MessagesPage() {
  const { language } = useAppStore()
  const isVietnamese = language === 'vi'
  const [messages, setMessages] = useState<AirportMessage[]>([])
  const [flights, setFlights] = useState<AirportFlight[]>([])
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [filter, setFilter] = useState<MessageFilter>('all')
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')
  const [isComposerOpen, setIsComposerOpen] = useState(false)
  const [messageType, setMessageType] = useState<MessageKind>('dispatch')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [flightCode, setFlightCode] = useState('')

  const loadMessages = async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      const { data } = await api.get<AnnouncementResponse>('/announcement_api.php', { withCredentials: true })
      if (
        data.status !== 'success'
        || !data.data
        || !Array.isArray(data.data.messages)
        || !Array.isArray(data.data.flights)
        || !data.data.current_user
      ) {
        throw new Error(data.message || 'The announcements API returned an invalid response.')
      }
      setMessages(data.data.messages)
      setFlights(data.data.flights)
      setCurrentUser(data.data.current_user)
    } catch (error) {
      setLoadError(getErrorMessage(error))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadMessages()
  }, [])

  const visibleMessages = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return messages.filter((message) => {
      const matchesFilter = filter === 'all' || message.loai === filter
      const matchesSearch = !query || [
        message.tieu_de,
        message.noi_dung,
        message.nguoi_gui,
        message.ma_chuyenbay ?? '',
      ].some((value) => value.toLocaleLowerCase().includes(query))
      return matchesFilter && matchesSearch
    })
  }, [filter, messages, search])

  const openComposer = () => {
    setSaveError('')
    setSaveSuccess('')
    setMessageType('dispatch')
    setTitle('')
    setContent('')
    setFlightCode('')
    setIsComposerOpen(true)
  }

  const submitMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!currentUser || isSaving) return

    setIsSaving(true)
    setSaveError('')
    setSaveSuccess('')
    try {
      const { data } = await api.post<CreateResponse>(
        '/announcement_api.php',
        {
          loai: messageType,
          tieu_de: title,
          noi_dung: content,
          ma_chuyenbay: flightCode || null,
        },
        { withCredentials: true },
      )
      if (data.status !== 'success') {
        throw new Error(data.message || 'Could not send the message.')
      }
      setIsComposerOpen(false)
      setSaveSuccess(data.message || (isVietnamese ? 'Đã gửi thành công.' : 'Sent successfully.'))
      await loadMessages()
    } catch (error) {
      setSaveError(getErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  const isAdmin = currentUser?.role === 'Administrator'
  const copy = isVietnamese
    ? {
        title: 'Thông báo & Điều phối',
        description: 'Phát thông báo chuyến bay và phối hợp công việc giữa chủ sân bay với nhân viên.',
        compose: 'Tạo nội dung',
        refresh: 'Tải lại',
        all: 'Tất cả',
        announcements: 'Thông báo chung',
        dispatch: 'Điều phối nội bộ',
        search: 'Tìm theo tiêu đề, nội dung hoặc mã chuyến bay...',
        loading: 'Đang tải thông báo...',
        empty: 'Chưa có nội dung phù hợp.',
        emptyHint: 'Thông báo chung và điều phối gửi đến bạn sẽ hiển thị tại đây.',
        composer: 'Tạo thông báo / điều phối',
        type: 'Loại nội dung',
        announcement: 'Thông báo chung',
        announcementHint: 'Gửi đến toàn bộ nhân sự sân bay.',
        dispatchHintAdmin: 'Gửi lệnh điều phối đến nhân viên.',
        dispatchHintStaff: 'Gửi yêu cầu hoặc cập nhật điều phối đến chủ sân bay.',
        recipient: 'Người nhận',
        allStaff: 'Toàn bộ nhân sự',
        staff: 'Nhân viên',
        owner: 'Chủ sân bay',
        subject: 'Tiêu đề',
        subjectPlaceholder: 'Ví dụ: Thay đổi cổng khởi hành',
        flight: 'Chuyến bay liên quan (không bắt buộc)',
        noFlight: 'Không liên kết chuyến bay',
        content: 'Nội dung',
        contentPlaceholder: 'Nhập nội dung thông báo hoặc yêu cầu điều phối...',
        cancel: 'Hủy',
        send: 'Gửi',
        loadError: 'Không tải được thông báo:',
        sent: 'Đã gửi',
      }
    : {
        title: 'Announcements & Dispatch',
        description: 'Publish flight announcements and coordinate between airport management and staff.',
        compose: 'Create message',
        refresh: 'Refresh',
        all: 'All',
        announcements: 'Announcements',
        dispatch: 'Internal dispatch',
        search: 'Search title, content, or flight code...',
        loading: 'Loading messages...',
        empty: 'No matching messages yet.',
        emptyHint: 'Announcements and dispatches addressed to you will appear here.',
        composer: 'Create announcement / dispatch',
        type: 'Message type',
        announcement: 'Public announcement',
        announcementHint: 'Send to all airport staff.',
        dispatchHintAdmin: 'Send an operational dispatch to staff.',
        dispatchHintStaff: 'Send a request or update to the airport owner.',
        recipient: 'Recipient',
        allStaff: 'All staff',
        staff: 'Staff',
        owner: 'Airport owner',
        subject: 'Subject',
        subjectPlaceholder: 'e.g. Departure gate change',
        flight: 'Related flight (optional)',
        noFlight: 'No linked flight',
        content: 'Message',
        contentPlaceholder: 'Enter the announcement or dispatch details...',
        cancel: 'Cancel',
        send: 'Send',
        loadError: 'Unable to load messages:',
        sent: 'Sent',
      }

  const tabs: { id: MessageFilter; label: string }[] = [
    { id: 'all', label: copy.all },
    { id: 'announcement', label: copy.announcements },
    { id: 'dispatch', label: copy.dispatch },
  ]

  return (
    <>
      <PageHeader
        title={copy.title}
        description={copy.description}
        actions={
          <>
            <Button type="button" variant="secondary" icon={<RefreshCw size={15} />} onClick={() => void loadMessages()} loading={isLoading}>
              {copy.refresh}
            </Button>
            <Button type="button" icon={<Plus size={16} />} onClick={openComposer} disabled={!currentUser}>
              {copy.compose}
            </Button>
          </>
        }
      />

      {loadError && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <p>{copy.loadError} {loadError}</p>
            <button type="button" className="mt-1 font-semibold underline" onClick={() => void loadMessages()}>
              {isVietnamese ? 'Thử lại' : 'Try again'}
            </button>
          </div>
        </div>
      )}

      {saveSuccess && (
        <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          {saveSuccess}
        </div>
      )}

      {currentUser && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <Users size={16} className="text-brand-600 dark:text-brand-400" />
          <span>{currentUser.name}</span>
          <span className="text-slate-400">·</span>
          <span>{roleLabel(currentUser.role, language)}</span>
          <span className="text-slate-400">·</span>
          <span>{isAdmin ? copy.announcementHint : copy.dispatchHintStaff}</span>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 dark:border-slate-800 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label={copy.title}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  filter === tab.id
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="relative w-full md:max-w-sm">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={copy.search}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="space-y-3 p-4">
          {isLoading && messages.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500" role="status">
              <Loader2 size={18} className="animate-spin" />
              {copy.loading}
            </div>
          ) : visibleMessages.length === 0 ? (
            <div className="py-14 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
                <MessageSquareText size={22} />
              </div>
              <p className="font-medium text-slate-700 dark:text-slate-200">{copy.empty}</p>
              <p className="mt-1 text-sm text-slate-500">{copy.emptyHint}</p>
            </div>
          ) : (
            visibleMessages.map((message) => (
              <MessageCard
                key={message.id}
                message={message}
                currentUserId={currentUser?.id ?? 0}
                language={language}
              />
            ))
          )}
        </div>
      </section>

      <AIFutureCard language={language} />

      <Modal
        open={isComposerOpen}
        onClose={() => setIsComposerOpen(false)}
        title={copy.composer}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={submitMessage} className="space-y-4">
          {saveError && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          {isAdmin && (
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">{copy.type}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {(['announcement', 'dispatch'] as const).map((type) => {
                  const selected = messageType === type
                  const isPublic = type === 'announcement'
                  const Icon = isPublic ? Megaphone : Send
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setMessageType(type)}
                      aria-pressed={selected}
                      className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                        selected
                          ? 'border-brand-500 bg-brand-50 dark:border-brand-500 dark:bg-brand-500/10'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon size={18} className={selected ? 'text-brand-600 dark:text-brand-400' : 'text-slate-500'} />
                      <span>
                        <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {isPublic ? copy.announcement : copy.dispatch}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-500">
                          {isPublic ? copy.announcementHint : copy.dispatchHintAdmin}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </fieldset>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="message-recipient" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">{copy.recipient}</label>
              <input
                id="message-recipient"
                readOnly
                value={messageType === 'announcement'
                  ? copy.allStaff
                  : isAdmin
                    ? copy.staff
                    : copy.owner}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              />
            </div>
            <div>
              <label htmlFor="message-flight" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">{copy.flight}</label>
              <select
                id="message-flight"
                value={flightCode}
                onChange={(event) => setFlightCode(event.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="">{copy.noFlight}</option>
                {flights.map((flight) => (
                  <option key={flight.ma_chuyenbay} value={flight.ma_chuyenbay}>
                    {flight.ma_chuyenbay} · {flight.diem_di} → {flight.diem_den}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="message-title" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">{copy.subject}</label>
            <input
              id="message-title"
              required
              maxLength={255}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={copy.subjectPlaceholder}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="message-content" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">{copy.content}</label>
            <textarea
              id="message-content"
              required
              maxLength={5000}
              rows={6}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder={copy.contentPlaceholder}
              className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <p className="mt-1 text-right text-xs text-slate-400">{content.length}/5000</p>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setIsComposerOpen(false)} disabled={isSaving}>
              {copy.cancel}
            </Button>
            <Button type="submit" icon={<Send size={15} />} loading={isSaving}>
              {copy.send}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
