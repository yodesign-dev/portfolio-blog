// Kiểm thử lịch mở Xin quẻ + Gửi thiệp /chill: node --test scripts/chill-tet-season.test.mjs
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {NOEL_2026, TET_2027, tetCardState} from '../src/components/chill/season.ts'

const both = [NOEL_2026, TET_2027]
const at = (s) => Date.parse(`${s}+07:00`)

test('công tắc bật: mở đúng 00:00 16/1, đóng đúng 00:00 16/2 giờ Việt Nam', () => {
  assert.equal(tetCardState(true, both, at('2027-01-15T23:59:59')), 'wait')
  assert.equal(tetCardState(true, both, at('2027-01-16T00:00:00')), 'open')
  assert.equal(tetCardState(true, both, at('2027-02-15T23:59:59')), 'open')
  assert.equal(tetCardState(true, both, at('2027-02-16T00:00:00')), 'wait')
})

test('mùa Noel không mở phần Tết', () => {
  assert.equal(tetCardState(true, both, at('2026-12-29T12:00:00')), 'wait')
})

test('công tắc tắt hoặc không có mùa Tết thì không mở', () => {
  const now = at('2027-02-06T09:00:00')
  assert.equal(tetCardState(false, both, now), 'off')
  assert.equal(tetCardState(true, [NOEL_2026], now), 'wait')
  assert.equal(tetCardState(true, [], now), 'wait')
})
