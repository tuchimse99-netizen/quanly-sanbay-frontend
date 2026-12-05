import { AlertCircle, Building2, Loader2, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react'
import axios from 'axios'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { Modal } from '../components/common/Modal'
import { PageHeader } from '../components/common/PageHeader'
import { SearchInput } from '../components/common/SearchInput'
import { useAppStore } from '../store/useAppStore'
import { api } from '../lib/api'
import type { Gate, GateStatus, Runway } from '../types'
import { hasRequiredRole, useAuth } from '../auth/AuthProvider'

type GateForm = Pick<Gate, 'ma_cong' | 'ten_cong' | 'trang_thai'>
type RunwayForm = Pick<Runway, 'ma_duong_bang' | 'ten_duong_bang' | 'trang_thai'>
type InfrastructureResponse = {
  status: 'success' | 'error'
  data?: { gates: Gate[]; runways: Runway[] }
  message?: string
}
type MutationResponse = { status: 'success' | 'error'; message?: string }
type Section = 'gates' | 'runways'

const blankGate: GateForm = { ma_cong: '', ten_cong: '', trang_thai: 'San sang' }
const blankRunway: RunwayForm = { ma_duong_bang: '', ten_duong_bang: '', trang_thai: 'San sang' }

function errorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định.'
}

export function InfrastructurePage() {
  const addToast = useAppStore((state) => state.addToast)
  const language = useAppStore((state) => state.language)
  const isEnglish = language === 'en'
  const { user } = useAuth()
  const canManageInfrastructure = hasRequiredRole(user?.role, 'Administrator')
  const [gates, setGates] = useState<Gate[]>([])
  const [runways, setRunways] = useState<Runway[]>([])
  const [section, setSection] = useState<Section>('gates')
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [modalSection, setModalSection] = useState<Section | null>(null)
  const [gateForm, setGateForm] = useState<GateForm>({ ...blankGate })
  const [runwayForm, setRunwayForm] = useState<RunwayForm>({ ...blankRunway })
  const [editingGateId, setEditingGateId] = useState<number | null>(null)
  const [editingRunwayId, setEditingRunwayId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<number | null>(null)

  const loadInfrastructure = async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      const { data } = await api.get<InfrastructureResponse>('/infrastructure_api.php')
      if (data.status !== 'success' || !data.data || !Array.isArray(data.data.gates) || !Array.isArray(data.data.runways)) {
        throw new Error(data.message || 'API không trả về dữ liệu hạ tầng hợp lệ.')
      }
      setGates(data.data.gates)
      setRunways(data.data.runways)
    } catch (error) {
      setLoadError(`Không tải được dữ liệu hạ tầng: ${errorMessage(error)}`)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadInfrastructure()
  }, [])

  const filteredGates = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return gates.filter((gate) => `${gate.ma_cong} ${gate.ten_cong}`.toLocaleLowerCase().includes(query))
  }, [gates, search])

  const filteredRunways = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return runways.filter((runway) => `${runway.ma_duong_bang} ${runway.ten_duong_bang}`.toLocaleLowerCase().includes(query))
  }, [runways, search])

  const openCreate = (target: Section) => {
    setModalSection(target)
    if (target === 'gates') {
      setGateForm({ ...blankGate })
      setEditingGateId(null)
    } else {
      setRunwayForm({ ...blankRunway })
      setEditingRunwayId(null)
    }
  }

  const editGate = (gate: Gate) => {
    setGateForm({ ma_cong: gate.ma_cong, ten_cong: gate.ten_cong, trang_thai: gate.trang_thai })
    setEditingGateId(gate.id)
    setModalSection('gates')
  }

  const editRunway = (runway: Runway) => {
    setRunwayForm({
      ma_duong_bang: runway.ma_duong_bang,
      ten_duong_bang: runway.ten_duong_bang,
      trang_thai: runway.trang_thai,
    })
    setEditingRunwayId(runway.id)
    setModalSection('runways')
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!modalSection || saving) return
    setSaving(true)
    try {
      let action: string
      let payload: Record<string, string | number>
      if (modalSection === 'gates') {
        action = editingGateId === null ? 'create_gate' : 'update_gate'
        payload = {
          ...gateForm,
          ma_cong: gateForm.ma_cong.trim(),
          ten_cong: gateForm.ten_cong.trim(),
          ...(editingGateId === null ? {} : { id: editingGateId }),
        }
      } else {
        action = editingRunwayId === null ? 'create_runway' : 'update_runway'
        payload = {
          ...runwayForm,
          ma_duong_bang: runwayForm.ma_duong_bang.trim(),
          ten_duong_bang: runwayForm.ten_duong_bang.trim(),
          ...(editingRunwayId === null ? {} : { id: editingRunwayId }),
        }
      }
      const { data } = await api.post<MutationResponse>('/infrastructure_api.php', { action, ...payload })
      if (data.status !== 'success') throw new Error(data.message || (isEnglish ? 'Unable to save infrastructure.' : 'Không thể lưu thông tin hạ tầng.'))
      setModalSection(null)
      addToast(data.message || (isEnglish ? 'Infrastructure saved.' : 'Đã lưu thông tin hạ tầng.'))
      await loadInfrastructure()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to save' : 'Không thể lưu'}: ${errorMessage(error)}`, 'error')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (target: Section, item: Gate | Runway) => {
    if (deleting !== null) return
    if (target === 'gates' && (item as Gate).flight_count > 0) {
      addToast(isEnglish ? 'This gate is assigned to a flight and cannot be deleted. Reassign the flights first.' : 'Không thể xóa cổng đang được chuyến bay tham chiếu. Hãy đổi cổng cho các chuyến bay trước.', 'error')
      return
    }
    if (target === 'runways' && (item as Runway).flight_count > 0) {
      addToast(isEnglish ? 'This runway is assigned to a flight and cannot be deleted. Reassign the flights first.' : 'Không thể xóa đường băng đang được chuyến bay tham chiếu. Hãy đổi đường băng cho các chuyến bay trước.', 'error')
      return
    }
    const label = target === 'gates' ? (item as Gate).ma_cong : (item as Runway).ma_duong_bang
    if (!window.confirm(isEnglish
      ? `Are you sure you want to delete ${target === 'gates' ? 'gate' : 'runway'} ${label}?`
      : `Bạn có chắc muốn xóa ${target === 'gates' ? 'cổng' : 'đường băng'} ${label}?`)) return

    setDeleting(item.id)
    try {
      const action = target === 'gates' ? 'delete_gate' : 'delete_runway'
      const { data } = await api.post<MutationResponse>('/infrastructure_api.php', { action, id: item.id })
      if (data.status !== 'success') throw new Error(data.message || (isEnglish ? 'Unable to delete infrastructure.' : 'Không thể xóa hạ tầng.'))
      addToast(data.message || (isEnglish ? 'Deleted.' : 'Đã xóa.'))
      await loadInfrastructure()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to delete' : 'Không thể xóa'}: ${errorMessage(error)}`, 'error')
    } finally {
      setDeleting(null)
    }
  }

  const isGateSection = section === 'gates'
  const hasData = isGateSection ? filteredGates.length > 0 : filteredRunways.length > 0
  const heading = modalSection === 'gates'
    ? (isEnglish ? 'boarding gate' : 'cổng lên máy bay')
    : (isEnglish ? 'runway' : 'đường băng')
  const statusText = (status: GateStatus | Runway['trang_thai']) => {
    if (status === 'San sang') return isEnglish ? 'Ready' : 'Sẵn sàng'
    if (status === 'Dang su dung') return isEnglish ? 'In use' : 'Đang sử dụng'
    return isEnglish ? 'Under maintenance' : 'Bảo trì'
  }

  return (
    <>
      <PageHeader
        title={isEnglish ? 'Infrastructure & Gates' : 'Hạ tầng & Cổng'}
        description={isEnglish ? 'Manage boarding gates and runways and monitor resources assigned to flight schedules.' : 'Quản lý cổng lên máy bay, đường băng và theo dõi tài nguyên đang được lịch chuyến bay sử dụng.'}
        actions={
          canManageInfrastructure
            ? <Button icon={<Plus size={17} />} onClick={() => openCreate(section)}>{isEnglish ? 'Add' : 'Thêm'} {isGateSection ? (isEnglish ? 'gate' : 'cổng') : (isEnglish ? 'runway' : 'đường băng')}</Button>
            : undefined
        }
      />

      {!canManageInfrastructure && (
        <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          {isEnglish ? 'Staff mode: gate and runway status is view-only. Infrastructure changes are managed by the airport owner.' : 'Chế độ nhân viên: chỉ tra cứu trạng thái cổng và đường băng. Thay đổi hạ tầng do chủ sân bay quản lý.'}
        </p>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex gap-2">
          <Button variant={isGateSection ? 'primary' : 'secondary'} onClick={() => { setSection('gates'); setSearch('') }}>
            {isEnglish ? 'Gates' : 'Cổng'} ({gates.length})
          </Button>
          <Button variant={!isGateSection ? 'primary' : 'secondary'} onClick={() => { setSection('runways'); setSearch('') }}>
            {isEnglish ? 'Runways' : 'Đường băng'} ({runways.length})
          </Button>
        </div>
        <div className="flex-1">
          <SearchInput value={search} onChange={setSearch} placeholder={isEnglish ? `Search ${isGateSection ? 'gate' : 'runway'} code or name...` : `Tìm ${isGateSection ? 'mã hoặc tên cổng' : 'mã hoặc tên đường băng'}...`} />
        </div>
        <Button type="button" variant="secondary" icon={<RefreshCw size={15} />} onClick={() => void loadInfrastructure()} loading={isLoading}>
          {isEnglish ? 'Refresh' : 'Tải lại'}
        </Button>
      </div>

      {loadError && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500" role="status">
            <Loader2 size={18} className="animate-spin" />
            {isEnglish ? 'Loading infrastructure...' : 'Đang tải hạ tầng...'}
          </div>
        ) : loadError ? null : !hasData ? (
          <EmptyState title={isEnglish ? 'No data yet' : 'Chưa có dữ liệu'} description={isEnglish ? 'Add infrastructure to get started.' : 'Thêm hạ tầng để bắt đầu quản lý.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950/50">
                {isGateSection ? (
                  <tr>
                    <th className="px-5 py-3">{isEnglish ? 'Gate code' : 'Mã cổng'}</th>
                    <th className="px-5 py-3">{isEnglish ? 'Gate / area name' : 'Tên cổng / khu vực'}</th>
                    <th className="px-5 py-3">{isEnglish ? 'Status' : 'Trạng thái'}</th>
                    <th className="px-5 py-3">{isEnglish ? 'Assigned flights' : 'Chuyến bay tham chiếu'}</th>
                    {canManageInfrastructure && <th className="px-5 py-3 text-right">{isEnglish ? 'Actions' : 'Thao tác'}</th>}
                  </tr>
                ) : (
                  <tr>
                    <th className="px-5 py-3">{isEnglish ? 'Runway code' : 'Mã đường băng'}</th>
                    <th className="px-5 py-3">{isEnglish ? 'Runway name' : 'Tên đường băng'}</th>
                    <th className="px-5 py-3">{isEnglish ? 'Status' : 'Trạng thái'}</th>
                    <th className="px-5 py-3">{isEnglish ? 'Assigned flights' : 'Chuyến bay tham chiếu'}</th>
                    {canManageInfrastructure && <th className="px-5 py-3 text-right">{isEnglish ? 'Actions' : 'Thao tác'}</th>}
                  </tr>
                )}
              </thead>
              <tbody>
                {isGateSection ? filteredGates.map((gate) => (
                  <tr key={gate.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-5 py-4 font-mono font-semibold">{gate.ma_cong}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <Building2 size={17} className="text-sky-500" />
                        <span>{gate.ten_cong}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4"><Badge value={statusText(gate.trang_thai)} /></td>
                    <td className="px-5 py-4">
                      <span>{gate.flight_count} {isEnglish ? 'flights' : 'chuyến'}</span>
                      {gate.upcoming_flight_count > 0 && <span className="ml-2 text-xs text-amber-600">({gate.upcoming_flight_count} {isEnglish ? 'upcoming' : 'sắp tới'})</span>}
                    </td>
                    {canManageInfrastructure && <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <Button type="button" variant="ghost" size="sm" icon={<Pencil size={16} />} onClick={() => editGate(gate)} aria-label={`Sửa cổng ${gate.ma_cong}`} />
                        <Button type="button" variant="ghost" size="sm" icon={deleting === gate.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} disabled={deleting !== null || gate.flight_count > 0} onClick={() => void remove('gates', gate)} aria-label={`Xóa cổng ${gate.ma_cong}`} />
                      </div>
                    </td>}
                  </tr>
                )) : filteredRunways.map((runway) => (
                  <tr key={runway.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-5 py-4 font-mono font-semibold">{runway.ma_duong_bang}</td>
                    <td className="px-5 py-4">{runway.ten_duong_bang}</td>
                    <td className="px-5 py-4"><Badge value={statusText(runway.trang_thai)} /></td>
                    <td className="px-5 py-4">
                      <span>{runway.flight_count} {isEnglish ? 'flights' : 'chuyến'}</span>
                      {runway.upcoming_flight_count > 0 && <span className="ml-2 text-xs text-amber-600">({runway.upcoming_flight_count} {isEnglish ? 'upcoming' : 'sắp tới'})</span>}
                    </td>
                    {canManageInfrastructure && <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <Button type="button" variant="ghost" size="sm" icon={<Pencil size={16} />} onClick={() => editRunway(runway)} aria-label={`Sửa đường băng ${runway.ma_duong_bang}`} />
                        <Button type="button" variant="ghost" size="sm" icon={deleting === runway.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} disabled={deleting !== null || runway.flight_count > 0} onClick={() => void remove('runways', runway)} aria-label={`Xóa đường băng ${runway.ma_duong_bang}`} />
                      </div>
                    </td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-3 text-xs text-slate-500">
        {isEnglish ? 'Each flight may be assigned one runway. A runway cannot be deleted while referenced by a flight or placed under maintenance while upcoming flights are assigned to it.' : 'Mỗi chuyến bay có thể được gán một đường băng. Không thể xóa đường băng đang được chuyến bay tham chiếu hoặc đưa đường băng vào bảo trì khi còn chuyến sắp sử dụng.'}
      </p>

      {canManageInfrastructure && <Modal
        open={modalSection !== null}
        onClose={() => { if (!saving) setModalSection(null) }}
        title={`${modalSection && (modalSection === 'gates' ? editingGateId === null : editingRunwayId === null) ? 'Thêm' : 'Sửa'} ${heading}`}
      >
        {modalSection === 'gates' ? (
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm font-medium">
              {isEnglish ? 'Gate code' : 'Mã cổng'}
              <input required maxLength={20} value={gateForm.ma_cong} disabled={editingGateId !== null && (gates.find((gate) => gate.id === editingGateId)?.flight_count ?? 0) > 0} onChange={(event) => setGateForm({ ...gateForm, ma_cong: event.target.value })} placeholder="VD: A1" className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800" />
              {editingGateId !== null && (gates.find((gate) => gate.id === editingGateId)?.flight_count ?? 0) > 0 && <span className="mt-1 block text-xs text-amber-600">{isEnglish ? 'The code cannot be changed while flights reference this gate.' : 'Không thể đổi mã vì chuyến bay đang tham chiếu cổng này.'}</span>}
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Gate / area name' : 'Tên cổng / khu vực'}
              <input required maxLength={50} value={gateForm.ten_cong} onChange={(event) => setGateForm({ ...gateForm, ten_cong: event.target.value })} placeholder="VD: Cổng A1 - Khu nội địa" className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Status' : 'Trạng thái'}
              <select value={gateForm.trang_thai} onChange={(event) => setGateForm({ ...gateForm, trang_thai: event.target.value as GateStatus })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
                <option value="San sang">{isEnglish ? 'Ready' : 'Sẵn sàng'}</option>
                <option value="Dang su dung">{isEnglish ? 'In use' : 'Đang sử dụng'}</option>
                <option value="Bao tri">{isEnglish ? 'Under maintenance' : 'Bảo trì'}</option>
              </select>
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" disabled={saving} onClick={() => setModalSection(null)}>{isEnglish ? 'Cancel' : 'Hủy'}</Button>
              <Button type="submit" loading={saving}>{isEnglish ? 'Save gate' : 'Lưu cổng'}</Button>
            </div>
          </form>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm font-medium">
              {isEnglish ? 'Runway code' : 'Mã đường băng'}
              <input required maxLength={20} value={runwayForm.ma_duong_bang} onChange={(event) => setRunwayForm({ ...runwayForm, ma_duong_bang: event.target.value })} placeholder="VD: 01" className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Runway name' : 'Tên đường băng'}
              <input required maxLength={100} value={runwayForm.ten_duong_bang} onChange={(event) => setRunwayForm({ ...runwayForm, ten_duong_bang: event.target.value })} placeholder="VD: Đường băng 01" className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Status' : 'Trạng thái'}
              <select value={runwayForm.trang_thai} onChange={(event) => setRunwayForm({ ...runwayForm, trang_thai: event.target.value as RunwayForm['trang_thai'] })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
                <option value="San sang">{isEnglish ? 'Ready' : 'Sẵn sàng'}</option>
                <option value="Bao tri">{isEnglish ? 'Under maintenance' : 'Bảo trì'}</option>
              </select>
              {editingRunwayId !== null && runways.find((runway) => runway.id === editingRunwayId)?.upcoming_flight_count ? <span className="mt-1 block text-xs text-amber-600">{isEnglish ? 'Upcoming flights are assigned to this runway; maintenance is blocked until they are reassigned.' : 'Đường băng có chuyến sắp tới; hệ thống sẽ từ chối chuyển sang bảo trì cho đến khi các chuyến được đổi đường băng.'}</span> : null}
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" disabled={saving} onClick={() => setModalSection(null)}>{isEnglish ? 'Cancel' : 'Hủy'}</Button>
              <Button type="submit" loading={saving}>{isEnglish ? 'Save runway' : 'Lưu đường băng'}</Button>
            </div>
          </form>
        )}
      </Modal>}
    </>
  )
}
