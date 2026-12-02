import type { Airline } from '../types'

const airlineColors: Record<string, { accent: string; foreground: string }> = {
  VN: { accent: '#173f8a', foreground: '#173f8a' },
  '9G': { accent: '#008d9f', foreground: '#006c7a' },
  VJ: { accent: '#e32838', foreground: '#bc1928' },
  QH: { accent: '#188456', foreground: '#116941' },
  VU: { accent: '#bf2634', foreground: '#98202a' },
}

function airlineCode(airline: Pick<Airline, 'ma_hang'>): string {
  return airline.ma_hang.trim().toUpperCase()
}

export function airlineLogoSource(airline: Pick<Airline, 'ma_hang' | 'ten_hang' | 'logo'>): string {
  if (airline.logo) return airline.logo

  const code = airlineCode(airline)
  const colors = airlineColors[code] ?? { accent: '#475569', foreground: '#334155' }
  const name = airline.ten_hang.replace(/[&<>"]/g, '').slice(0, 27)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="96" viewBox="0 0 240 96"><rect x="1" y="1" width="238" height="94" rx="14" fill="#fff" stroke="#e2e8f0" stroke-width="2"/><rect x="1" y="1" width="9" height="94" rx="4" fill="${colors.accent}"/><text x="28" y="59" font-family="Arial,sans-serif" font-size="38" font-weight="700" fill="${colors.foreground}">${code}</text><text x="91" y="55" font-family="Arial,sans-serif" font-size="16" font-weight="600" fill="#334155">${name}</text></svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

export function findAirlineByName(airlines: Airline[], name: string | null | undefined): Airline | undefined {
  const normalizedName = name?.trim().toLocaleLowerCase()
  if (!normalizedName) return undefined
  return airlines.find((airline) => airline.ten_hang.trim().toLocaleLowerCase() === normalizedName)
}

export function findAirline(airlines: Airline[], code: string | null | undefined, name?: string | null): Airline | undefined {
  const normalizedCode = code?.trim().toUpperCase()
  return (normalizedCode ? airlines.find((airline) => airline.ma_hang.trim().toUpperCase() === normalizedCode) : undefined)
    ?? findAirlineByName(airlines, name)
}
