import { Image, Trash2, Upload } from 'lucide-react'
import { useState } from 'react'
import type { ClipboardEvent } from 'react'
import { Button } from './Button'
import { ImagePlaceholder } from './ImagePlaceholder'
import { imageFileToDataUrl } from '../../lib/profileImages'
import { useAppStore } from '../../store/useAppStore'

type ImageUploadFieldProps = {
  value: string | null
  onChange: (image: string | null) => void
  isEnglish: boolean
  label: string
  shape?: 'portrait' | 'round' | 'logo'
  disabled?: boolean
}

export function ImageUploadField({
  value,
  onChange,
  isEnglish,
  label,
  shape = 'portrait',
  disabled = false,
}: ImageUploadFieldProps) {
  const addToast = useAppStore((state) => state.addToast)
  const [isProcessing, setIsProcessing] = useState(false)
  const imageClassName = shape === 'round'
    ? 'h-20 w-20 rounded-full'
    : shape === 'logo'
      ? 'h-16 w-24 rounded-lg'
      : 'h-24 w-20 rounded-lg'

  const acceptFile = async (file: File | null) => {
    if (!file || isProcessing || disabled) return
    setIsProcessing(true)
    try {
      onChange(await imageFileToDataUrl(file, isEnglish))
    } catch (error) {
      addToast(error instanceof Error ? error.message : (isEnglish ? 'Unable to process the image.' : 'Không thể xử lý ảnh.'), 'error')
    } finally {
      setIsProcessing(false)
    }
  }

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    const item = Array.from(event.clipboardData.items).find((clipboardItem) => clipboardItem.type.startsWith('image/'))
    const file = item?.getAsFile()
    if (!file) return
    event.preventDefault()
    void acceptFile(file)
  }

  return (
    <div
      onPaste={handlePaste}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        void acceptFile(event.dataTransfer.files[0] ?? null)
      }}
      tabIndex={0}
      role="group"
      aria-label={label}
      className="flex flex-col gap-3 rounded-xl border border-dashed border-slate-200 p-3 focus:outline-none focus:ring-2 focus:ring-brand-500/40 sm:flex-row sm:items-center dark:border-slate-700"
    >
      <ImagePlaceholder src={value} label={isEnglish ? 'No image' : 'Chưa có ảnh'} className={imageClassName} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="mt-1 text-xs text-slate-500">
          {isEnglish ? 'Choose an image, drag and drop it here, or focus this area and press Ctrl+V.' : 'Chọn ảnh, kéo thả vào đây hoặc nhấn vào vùng này rồi nhấn Ctrl+V để dán ảnh.'}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
            <Upload size={15} />
            {isProcessing ? (isEnglish ? 'Processing...' : 'Đang xử lý...') : (isEnglish ? 'Choose image' : 'Chọn ảnh')}
            <input
              type="file"
              accept="image/*"
              disabled={disabled || isProcessing}
              className="sr-only"
              onChange={(event) => {
                void acceptFile(event.target.files?.[0] ?? null)
                event.currentTarget.value = ''
              }}
            />
          </label>
          {value && (
            <Button type="button" variant="ghost" size="sm" icon={<Trash2 size={15} />} disabled={disabled || isProcessing} onClick={() => onChange(null)}>
              {isEnglish ? 'Remove image' : 'Xóa ảnh'}
            </Button>
          )}
        </div>
        <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-400"><Image size={12} />{isEnglish ? 'Image files · up to 10 MB' : 'Tệp ảnh · tối đa 10 MB'}</p>
      </div>
    </div>
  )
}
