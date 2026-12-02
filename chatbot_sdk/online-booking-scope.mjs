const BOOKING_TERMS = [
  'dat ve',
  'mua ve',
  've may bay',
  'dat cho',
  'dat chuyen',
  'tim chuyen',
  'chon chuyen',
  'chuyen bay',
  'lich bay',
  'gia ve',
  'hang ve',
  'chon ghe',
  'ghe ngoi',
  'hanh khach',
  'thong tin hanh khach',
  'thanh toan',
  'ma dat',
  'yeu cau dat',
  'xac nhan ve',
  'doi ve',
  'huy ve',
  'dat truc tuyen',
  'dat online',
  'form dat ve',
  'book a flight',
  'book flight',
  'book a ticket',
  'book my ticket',
  'book online',
  'booking',
  'reservation',
  'flight',
  'flights',
  'airfare',
  'flight ticket',
  'flight schedule',
  'flight search',
  'flight fare',
  'ticket price',
  'buy a ticket',
  'buy tickets',
  'purchase a ticket',
  'passenger details',
  'select a seat',
  'select my seat',
  'choose a seat',
  'choose my seat',
  'seat selection',
  'fare class',
  'booking code',
  'booking request',
  'online payment',
  'payment for my booking',
  'change my booking',
  'cancel my booking',
]

const AIRPORT_OPERATIONS_TERMS = [
  'nghiep vu san bay',
  'quan ly san bay',
  'he thong san bay',
  'chuyen bay',
  'lich bay',
  'tau bay',
  'may bay',
  'hang hang khong',
  'cong len may bay',
  'duong bang',
  'ha tang',
  'hanh khach',
  've may bay',
  'check in',
  'checkin',
  'lam thu tuc',
  'hanh ly',
  'thong bao',
  'dieu phoi',
  'nhan su',
  'nhan vien',
  'tai khoan nhan vien',
  'thong ke',
  'bao cao',
  'doanh thu',
  'tong quan',
  'phan quyen',
  'cai dat',
  'airport operations',
  'airport management',
  'airport system',
  'flight',
  'flights',
  'flight schedule',
  'aircraft',
  'airline',
  'airlines',
  'gate',
  'runway',
  'infrastructure',
  'passenger',
  'passengers',
  'ticket',
  'tickets',
  'check in',
  'checkin',
  'baggage',
  'announcement',
  'dispatch',
  'staff',
  'employee',
  'employees',
  'report',
  'analytics',
  'revenue',
  'dashboard',
  'settings',
  'permission',
  'permissions',
  'booking request',
  'booking requests',
  'ticketing',
]

const FOLLOW_UP_TERMS = [
  'how much',
  'how many',
  'what about',
  'how about',
  'what next',
  'next step',
  'and then',
  'this one',
  'that one',
  'the same',
  'cai nay',
  'cai do',
  'con ve',
  'con ghe',
  'bao nhieu',
  'the nao',
  'nhu vay',
  'buoc tiep',
  'tiep theo',
]

const VIETNAMESE_MARKERS = [
  'xin chao',
  'toi',
  'ban',
  'khong',
  'duoc',
  'muon',
  'cach',
  'bao nhieu',
  'la gi',
  'the nao',
  'hom nay',
  'giai thich',
  'giup toi',
  'lam sao',
  'thoi tiet',
]

const VIETNAMESE_REFUSAL =
  'Xin lỗi, tôi chỉ hỗ trợ các câu hỏi về quy trình đặt vé trực tuyến trên website này.'
const ENGLISH_REFUSAL =
  'Sorry, I can only help with the online booking process on this website.'
const VIETNAMESE_OPERATIONS_REFUSAL =
  'Xin lỗi, tôi chỉ hỗ trợ nghiệp vụ sân bay và cách sử dụng các chức năng được phân quyền trên hệ thống.'
const ENGLISH_OPERATIONS_REFUSAL =
  'Sorry, I can only help with airport operations and system features authorized for your role.'

const SCOPE_TERMS = {
  public_booking: BOOKING_TERMS,
  airport_operations: AIRPORT_OPERATIONS_TERMS,
}

function normalize(text) {
  return text.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function containsTerm(text, terms) {
  const paddedText = ` ${normalize(text)} `
  return terms.some((term) => paddedText.includes(` ${term} `))
}

export function isWithinScope(messages, scope) {
  const latestUserIndex = messages.findLastIndex((message) => message.role === 'user')
  if (latestUserIndex < 0) return false

  const terms = SCOPE_TERMS[scope]
  if (!terms) return false

  const latestMessage = messages[latestUserIndex].content
  if (containsTerm(latestMessage, terms)) return true

  const previousUserMessages = messages
    .slice(0, latestUserIndex)
    .filter((message) => message.role === 'user')
    .slice(-3)
  const normalizedLatest = normalize(latestMessage)
  const isShortAnswer = normalizedLatest.split(' ').length <= 5 && !/[?？]/.test(latestMessage)

  // shortcut: brief answers in an in-scope conversation pass, rely on the scope prompt for context shifts.
  return previousUserMessages.some((message) => containsTerm(message.content, terms))
    && (isShortAnswer || containsTerm(latestMessage, FOLLOW_UP_TERMS))
}

export function getOutOfScopeReply(text, scope) {
  const isVietnamese = /[ăâđêôơưà-ỹ]/i.test(text)
    || containsTerm(text, VIETNAMESE_MARKERS)
  if (scope === 'airport_operations') {
    return isVietnamese ? VIETNAMESE_OPERATIONS_REFUSAL : ENGLISH_OPERATIONS_REFUSAL
  }
  return isVietnamese ? VIETNAMESE_REFUSAL : ENGLISH_REFUSAL
}
