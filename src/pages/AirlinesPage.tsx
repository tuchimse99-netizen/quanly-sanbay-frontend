import { AlertCircle, Loader2, Pencil, Plane, Plus, RefreshCw, Trash2 } from 'lucide-react'
import axios from 'axios'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { ImageUploadField } from '../components/common/ImageUploadField'
import { ImagePlaceholder } from '../components/common/ImagePlaceholder'
import { Modal } from '../components/common/Modal'
import { PageHeader } from '../components/common/PageHeader'
import { api } from '../lib/api'
import { airlineLogoSource } from '../lib/airlineBranding'
import { getProfileImage, loadProfileImages, saveProfileImages } from '../lib/profileImages'
import { useAppStore } from '../store/useAppStore'
import { hasRequiredRole, useAuth } from '../auth/AuthProvider'
import type { Airline } from '../types'

type AirlineResponse = { status: 'success' | 'error'; data?: Airline[]; message?: string }
type MutationResponse = { status: 'success' | 'error'; message?: string }
type AirlineForm = { ma_hang: string; ten_hang: string; logo: string | null }

const blankAirline: AirlineForm = { ma_hang: '', ten_hang: '', logo: null }

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định.'
}

function airlineImageKeys(airline: Pick<Airline, 'id' | 'ma_hang'>): string[] {
  return [`id:${airline.id}`, `code:${airline.ma_hang.trim().toUpperCase()}`]
}

export function AirlinesPage() {
  const language = useAppStore((state) => state.language)
  const addToast = useAppStore((state) => state.addToast)
  const isEnglish = language === 'en'
  const { user } = useAuth()
  const canManage = hasRequiredRole(user?.role, 'Administrator')
  const [airlines, setAirlines] = useState<Airline[]>([])
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<AirlineForm>(blankAirline)
  const [isSaving, setIsSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const loadAirlines = async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      const { data } = await api.get<AirlineResponse>('/airline_api.php')
      if (data.status !== 'success' || !Array.isArray(data.data)) {
        throw new Error(data.message || 'API không trả về danh sách hãng hợp lệ.')
      }
      let localImages = new Map<string, string | null>()
      try {
        localImages = await loadProfileImages('airline')
      } catch (error) {
        addToast(`${isEnglish ? 'Unable to read locally saved airline logos' : 'Không thể đọc logo hãng đã lưu trên trình duyệt'}: ${getErrorMessage(error)}`, 'error')
      }
      setAirlines(data.data.map((airline) => ({
        ...airline,
        logo: getProfileImage(localImages, airlineImageKeys(airline), airline.logo),
      })))
    } catch (error) {
      setLoadError(`Không tải được danh sách hãng hàng không: ${getErrorMessage(error)}`)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadAirlines()
  }, [])

  const filteredAirlines = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return airlines.filter((airline) => `${airline.ma_hang} ${airline.ten_hang}`.toLocaleLowerCase().includes(query))
  }, [airlines, search])

  const openCreate = () => {
    setEditingId(null)
    setForm({ ...blankAirline })
    setModalOpen(true)
  }

  const openEdit = (airline: Airline) => {
    setEditingId(airline.id)
    setForm({ ma_hang: airline.ma_hang, ten_hang: airline.ten_hang, logo: airline.logo })
    setModalOpen(true)
  }

  const saveAirline = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return
    setIsSaving(true)
    try {
      const { data } = await api.post<MutationResponse>('/airline_api.php', {
        action: editingId === null ? 'create' : 'update',
        ...(editingId === null ? {} : { id: editingId }),
        ma_hang: form.ma_hang.trim().toUpperCase(),
        ten_hang: form.ten_hang.trim(),
        logo: form.logo,
      })
      if (data.status !== 'success') throw new Error(data.message || 'Không thể lưu hãng hàng không.')
      try {
        await saveProfileImages('airline', airlineImageKeys({
          id: editingId ?? 0,
          ma_hang: form.ma_hang.trim().toUpperCase(),
        }), form.logo)
      } catch (error) {
        addToast(`${isEnglish ? 'The airline was saved, but its local logo could not be cached' : 'Hãng đã lưu nhưng không thể lưu logo dự phòng trên trình duyệt'}: ${getErrorMessage(error)}`, 'error')
      }
      setModalOpen(false)
      addToast(data.message || (isEnglish ? 'Airline saved.' : 'Đã lưu hãng hàng không.'))
      await loadAirlines()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to save airline' : 'Không thể lưu hãng'}: ${getErrorMessage(error)}`, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const deleteAirline = async (airline: Airline) => {
    if (deletingId !== null || !window.confirm(isEnglish
      ? `Delete airline ${airline.ten_hang}?`
      : `Bạn có chắc muốn xóa hãng ${airline.ten_hang}?`)) return
    setDeletingId(airline.id)
    try {
      const { data } = await api.post<MutationResponse>('/airline_api.php', { action: 'delete', id: airline.id })
      if (data.status !== 'success') throw new Error(data.message || 'Không thể xóa hãng hàng không.')
      addToast(data.message || (isEnglish ? 'Airline deleted.' : 'Đã xóa hãng hàng không.'))
      await loadAirlines()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to delete airline' : 'Không thể xóa hãng'}: ${getErrorMessage(error)}`, 'error')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <>
      <PageHeader
        title={isEnglish ? 'Airlines' : 'Hãng hàng không'}
        description={isEnglish
          ? `Manage ${airlines.length} airlines and their logos.`
          : `Quản lý ${airlines.length} hãng hàng không và logo.`}
        actions={canManage
          ? <Button icon={<Plus size={17} />} onClick={openCreate}>{isEnglish ? 'Add airline' : 'Thêm hãng'}</Button>
          : undefined}
      />

      {!canManage && (
        <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          {isEnglish ? 'Staff mode: airline records are view-only.' : 'Chế độ nhân viên: chỉ xem danh mục hãng hàng không.'}
        </p>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row dark:border-slate-800">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={isEnglish ? 'Search airline code or name...' : 'Tìm mã hoặc tên hãng...'}
            className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          <Button type="button" variant="secondary" icon={<RefreshCw size={15} />} onClick={() => void loadAirlines()} loading={isLoading}>
            {isEnglish ? 'Refresh' : 'Tải lại'}
          </Button>
        </div>

        {loadError && (
          <div role="alert" className="m-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500" role="status">
            <Loader2 size={18} className="animate-spin" />{isEnglish ? 'Loading airlines...' : 'Đang tải hãng hàng không...'}
          </div>
        ) : loadError ? null : filteredAirlines.length === 0 ? (
          <EmptyState
            title={airlines.length === 0 ? (isEnglish ? 'No airlines yet' : 'Chưa có hãng hàng không') : (isEnglish ? 'No matching airlines' : 'Không tìm thấy hãng')}
            description={airlines.length === 0 ? (isEnglish ? 'Add an airline before creating a flight schedule.' : 'Thêm hãng trước khi lập lịch chuyến bay.') : (isEnglish ? 'Try another search.' : 'Thử từ khóa khác.')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950/50">
                <tr>
                  <th className="px-5 py-3">{isEnglish ? 'Logo' : 'Logo'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Airline code' : 'Mã hãng'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Airline name' : 'Tên hãng'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Flights' : 'Chuyến bay'}</th>
                  {canManage && <th className="px-5 py-3 text-right">{isEnglish ? 'Actions' : 'Thao tác'}</th>}
                </tr>
              </thead>
              <tbody>
                {filteredAirlines.map((airline) => (
                  <tr key={airline.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-5 py-3"><ImagePlaceholder src={airlineLogoSource(airline)} label={airline.ten_hang} className="h-12 w-28 rounded-lg border-slate-200 bg-white dark:bg-white" /></td>
                    <td className="px-5 py-3 font-mono font-semibold">{airline.ma_hang}</td>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">{airline.ten_hang}</td>
                    <td className="px-5 py-3">{airline.flight_count}</td>
                    {canManage && (
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <Button type="button" variant="ghost" size="sm" icon={<Pencil size={16} />} onClick={() => openEdit(airline)} aria-label={`${isEnglish ? 'Edit' : 'Sửa'} ${airline.ten_hang}`} />
                          <Button type="button" variant="ghost" size="sm" icon={deletingId === airline.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} disabled={deletingId !== null || airline.flight_count > 0} onClick={() => void deleteAirline(airline)} aria-label={`${isEnglish ? 'Delete' : 'Xóa'} ${airline.ten_hang}`} />
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <Plane size={15} />
        {isEnglish
          ? 'Airlines linked to existing flights cannot be deleted.'
          : 'Không thể xóa hãng đang được chuyến bay sử dụng.'}
      </p>

      {canManage && (
        <Modal
          open={modalOpen}
          onClose={() => { if (!isSaving) setModalOpen(false) }}
          title={editingId === null ? (isEnglish ? 'Add airline' : 'Thêm hãng hàng không') : (isEnglish ? 'Edit airline' : 'Cập nhật hãng hàng không')}
          description={isEnglish ? 'Flight records use this airline code as a database relationship.' : 'Chuyến bay sẽ liên kết với hãng bằng mã hãng trong cơ sở dữ liệu.'}
        >
          <form onSubmit={saveAirline} className="space-y-4">
            <ImageUploadField
              value={form.logo}
              onChange={(logo) => setForm((current) => ({ ...current, logo }))}
              isEnglish={isEnglish}
              label={isEnglish ? 'Airline logo' : 'Logo hãng hàng không'}
              shape="logo"
              disabled={isSaving}
            />
            <label className="block text-sm font-medium">
              {isEnglish ? 'Airline code' : 'Mã hãng'}
              <input required minLength={2} maxLength={20} pattern="[A-Za-z0-9][A-Za-z0-9_-]{1,19}" value={form.ma_hang} onChange={(event) => setForm({ ...form, ma_hang: event.target.value })} placeholder="VD, VN, QH" className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 uppercase dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Airline name' : 'Tên hãng'}
              <input required maxLength={100} value={form.ten_hang} onChange={(event) => setForm({ ...form, ten_hang: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" disabled={isSaving} onClick={() => setModalOpen(false)}>{isEnglish ? 'Cancel' : 'Hủy'}</Button>
              <Button type="submit" loading={isSaving}>{isEnglish ? 'Save airline' : 'Lưu hãng'}</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
