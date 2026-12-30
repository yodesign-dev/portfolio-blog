// Kiểm thử lời mời xem kênh YouTube của /chill: node --test scripts/chill-yt-invite.test.mjs
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {YT_NONE, answered, canInvite, invited, loadYt, parseYt} from '../src/components/chill/yt-invite.ts'

test('khách chưa được mời thì mời', () => {
  assert.equal(canInvite(YT_NONE, '2026-12-30'), true)
})

test('không bấm gì: cùng ngày thôi, ngày khác nhắc thêm đúng 1 lần', () => {
  const one = invited(YT_NONE, '2026-12-30')
  assert.equal(canInvite(one, '2026-12-30'), false)
  assert.equal(canInvite(one, '2026-12-31'), true)
  const two = invited(one, '2026-12-31')
  assert.equal(canInvite(two, '2027-01-05'), false)
})

test('đã bấm nút nào cũng thôi hẳn', () => {
  assert.equal(canInvite(answered(invited(YT_NONE, '2026-12-30')), '2027-01-05'), false)
})

test('dữ liệu lạ trong máy khách không làm hỏng', () => {
  for (const raw of [null, 3, 'x', [], {seen: 'a'}, {seen: -4, day: 5}]) assert.deepEqual(parseYt(raw), YT_NONE)
  assert.deepEqual(parseYt({seen: 1.9, day: '2026-12-30', done: 'yes'}), {seen: 1, day: '2026-12-30', done: false})
})

test('storage bị chặn thì không mời', () => {
  assert.equal(canInvite(loadYt(), '2026-12-30'), false)
})
