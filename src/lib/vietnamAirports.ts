export interface DomesticAirport {
  code: string
  name: string
  city: string
  cityEn: string
}

export const domesticAirports: DomesticAirport[] = [
  { code: 'BMV', name: 'Buôn Ma Thuột', city: 'Đắk Lắk', cityEn: 'Dak Lak' },
  { code: 'CAH', name: 'Cà Mau', city: 'Cà Mau', cityEn: 'Ca Mau' },
  { code: 'CXR', name: 'Cam Ranh', city: 'Khánh Hòa', cityEn: 'Khanh Hoa' },
  { code: 'VCA', name: 'Cần Thơ', city: 'Cần Thơ', cityEn: 'Can Tho' },
  { code: 'VCS', name: 'Côn Đảo', city: 'TP. Hồ Chí Minh', cityEn: 'Ho Chi Minh City' },
  { code: 'VCL', name: 'Chu Lai', city: 'Đà Nẵng', cityEn: 'Da Nang' },
  { code: 'DIN', name: 'Điện Biên', city: 'Điện Biên', cityEn: 'Dien Bien' },
  { code: 'DAD', name: 'Đà Nẵng', city: 'Đà Nẵng', cityEn: 'Da Nang' },
  { code: 'VDH', name: 'Đồng Hới', city: 'Quảng Trị', cityEn: 'Quang Tri' },
  { code: 'HAN', name: 'Nội Bài', city: 'Hà Nội', cityEn: 'Hanoi' },
  { code: 'HPH', name: 'Cát Bi', city: 'Hải Phòng', cityEn: 'Hai Phong' },
  { code: 'HUI', name: 'Phú Bài', city: 'Huế', cityEn: 'Hue' },
  { code: 'PXU', name: 'Pleiku', city: 'Gia Lai', cityEn: 'Gia Lai' },
  { code: 'PQC', name: 'Phú Quốc', city: 'An Giang', cityEn: 'An Giang' },
  { code: 'UIH', name: 'Phù Cát', city: 'Gia Lai', cityEn: 'Gia Lai' },
  { code: 'VDO', name: 'Vân Đồn', city: 'Quảng Ninh', cityEn: 'Quang Ninh' },
  { code: 'VKG', name: 'Rạch Giá', city: 'An Giang', cityEn: 'An Giang' },
  { code: 'DLI', name: 'Liên Khương', city: 'Lâm Đồng', cityEn: 'Lam Dong' },
  { code: 'SGN', name: 'Tân Sơn Nhất', city: 'TP. Hồ Chí Minh', cityEn: 'Ho Chi Minh City' },
  { code: 'THD', name: 'Thọ Xuân', city: 'Thanh Hóa', cityEn: 'Thanh Hoa' },
  { code: 'TBB', name: 'Tuy Hòa', city: 'Đắk Lắk', cityEn: 'Dak Lak' },
  { code: 'VII', name: 'Vinh', city: 'Nghệ An', cityEn: 'Nghe An' },
].sort((a, b) => a.name.localeCompare(b.name, 'vi'))

export function airportValue(airport: DomesticAirport): string {
  return `${airport.name} (${airport.code})`
}

export function normalizeAirportValue(value: string): string {
  const code = value.match(/\(([A-Z]{3})\)/)?.[1]
  const airport = domesticAirports.find((item) => item.code === code)
  return airport ? airportValue(airport) : value
}

export function airportLabel(airport: DomesticAirport, isEnglish: boolean): string {
  return `${airport.name} (${airport.code}) · ${isEnglish ? airport.cityEn : airport.city}`
}
