// Kiểm thử bộ đếm khách quay lại /chill: node --test scripts/chill-cohort.test.mjs
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {addDays, daysBetween, isDay, isOpenWeek, sourceOf, weekOf} from '../src/components/chill/cohort-shared.ts'

test('tuần bắt đầu từ thứ Hai, kể cả qua năm mới', () => {
  assert.equal(weekOf('2026-12-28'), '2026-12-28')
  assert.equal(weekOf('2027-01-03'), '2026-12-28')
  assert.equal(weekOf('2027-01-04'), '2027-01-04')
  assert.equal(addDays('2026-12-28', 7), '2027-01-04')
  // Đêm đổi giờ mùa hè ở Mỹ vẫn là 1 ngày
  assert.equal(daysBetween('2027-03-13', '2027-03-15'), 2)
})

test('chỉ nhận tuần hợp lệ, còn trong hạn', () => {
  const now = Date.parse('2027-01-05T03:00:00Z')
  assert.ok(isOpenWeek('2027-01-04', now))
  assert.ok(isOpenWeek('2026-12-07', now))
  assert.ok(!isOpenWeek('2026-11-23', now))
  assert.ok(!isOpenWeek('2027-01-05', now))
  assert.ok(!isOpenWeek('2027-01-11', now))
  assert.ok(!isOpenWeek('x.y', now))
  assert.ok(!isOpenWeek(null, now))
  // New Zealand sang thứ Hai trước UTC
  assert.ok(isOpenWeek('2027-01-04', Date.parse('2027-01-03T12:00:00Z')))
  assert.ok(!isDay('2027-02-30'))
})

test('nguồn khách: ref thắng trang dẫn sang, chữ lạ vào "nơi khác"', () => {
  const s = (ref, referrer = '', ads = false) => sourceOf({ref, referrer, ads})
  assert.equal(s('yt-shorts'), 'youtube')
  assert.equal(s('fb-reels'), 'facebook')
  assert.equal(s('thiep'), 'share')
  assert.equal(s('app'), 'direct')
  assert.equal(s('hack.me'), 'other')
  assert.equal(s('none'), 'direct')
  assert.equal(s('none', 'https://l.facebook.com/'), 'facebook')
  assert.equal(s('none', 'https://www.google.com.vn/'), 'google')
  assert.equal(s('none', 'https://notgoogle.example/'), 'other')
  assert.equal(s('yt', '', true), 'google')
})
