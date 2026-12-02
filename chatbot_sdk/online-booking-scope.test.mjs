import test from 'node:test'
import assert from 'node:assert/strict'
import { getOutOfScopeReply, isWithinScope } from './online-booking-scope.mjs'

test('limits public chatbot to online booking', () => {
  assert.equal(isWithinScope([{ role: 'user', content: 'Cách đặt vé máy bay?' }], 'public_booking'), true)
  assert.equal(isWithinScope([{ role: 'user', content: 'How do I choose my seat?' }], 'public_booking'), true)
  assert.equal(isWithinScope([{ role: 'user', content: 'Cách làm thủ tục check-in?' }], 'public_booking'), false)
})

test('limits management chatbot to airport operations', () => {
  assert.equal(isWithinScope([{ role: 'user', content: 'Cách ghi nhận hành lý?' }], 'airport_operations'), true)
  assert.equal(isWithinScope([{ role: 'user', content: 'How do I assign a runway?' }], 'airport_operations'), true)
  assert.equal(isWithinScope([{ role: 'user', content: 'Who won the World Cup?' }], 'airport_operations'), false)
  assert.equal(isWithinScope([{ role: 'user', content: 'Who won the World Cup?' }], 'unknown'), false)
})

test('allows a short answer after an in-scope question', () => {
  assert.equal(isWithinScope([
    { role: 'user', content: 'I want to book a flight.' },
    { role: 'assistant', content: 'Which city are you departing from?' },
    { role: 'user', content: 'Hà Nội' },
  ], 'public_booking'), true)
})

test('returns localized refusals for each scope', () => {
  assert.equal(
    getOutOfScopeReply('thoi tiet hom nay the nao?', 'public_booking'),
    'Xin lỗi, tôi chỉ hỗ trợ các câu hỏi về quy trình đặt vé trực tuyến trên website này.',
  )
  assert.equal(
    getOutOfScopeReply('Who won the World Cup?', 'airport_operations'),
    'Sorry, I can only help with airport operations and system features authorized for your role.',
  )
})
