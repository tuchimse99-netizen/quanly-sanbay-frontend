export type ProfileImageKind = 'staff' | 'passenger' | 'airline'

type StoredProfileImage = {
  key: string
  image: string | null
}

const DATABASE_NAME = 'airport-profile-images'
const STORE_NAME = 'profileImages'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME, { keyPath: 'key' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Unable to open local image storage.'))
  })
}

export async function saveProfileImages(
  kind: ProfileImageKind,
  keys: string[],
  image: string | null,
): Promise<void> {
  const database = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      const store = transaction.objectStore(STORE_NAME)
      for (const key of new Set(keys)) {
        store.put({ key: `${kind}:${key}`, image } satisfies StoredProfileImage)
      }
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Unable to save the local image.'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Local image saving was interrupted.'))
    })
  } finally {
    database.close()
  }
}

export async function loadProfileImages(kind: ProfileImageKind): Promise<Map<string, string | null>> {
  const database = await openDatabase()
  try {
    const records = await new Promise<StoredProfileImage[]>((resolve, reject) => {
      const request = database.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAll()
      request.onsuccess = () => resolve(request.result as StoredProfileImage[])
      request.onerror = () => reject(request.error ?? new Error('Unable to read local images.'))
    })
    const prefix = `${kind}:`
    return new Map(
      records
        .filter((record) => record.key.startsWith(prefix))
        .map((record) => [record.key.slice(prefix.length), record.image]),
    )
  } finally {
    database.close()
  }
}

export function getProfileImage(
  images: Map<string, string | null>,
  keys: string[],
  serverImage: string | null,
): string | null {
  if (serverImage) return serverImage
  for (const key of keys) {
    if (images.has(key)) return images.get(key) ?? null
  }
  return null
}

export async function imageFileToDataUrl(file: File, isEnglish: boolean): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error(isEnglish ? 'Choose a valid image file.' : 'Vui lòng chọn tệp ảnh hợp lệ.')
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error(isEnglish ? 'The image must be smaller than 10 MB.' : 'Ảnh phải nhỏ hơn 10 MB.')
  }

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error(isEnglish ? 'The selected file is not a valid image.' : 'Tệp đã chọn không phải ảnh hợp lệ.')
  }

  try {
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error(isEnglish ? 'Unable to process this image.' : 'Không thể xử lý ảnh này.')
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const dataUrl = canvas.toDataURL('image/webp', 0.82)
    if (dataUrl.length > 3.5 * 1024 * 1024) {
      throw new Error(isEnglish ? 'The processed image is too large to save.' : 'Ảnh sau xử lý vẫn quá lớn để lưu.')
    }
    return dataUrl
  } finally {
    bitmap.close()
  }
}
