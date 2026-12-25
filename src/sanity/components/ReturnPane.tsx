import {useCallback, useEffect, useState, type CSSProperties, type ReactNode} from 'react'
import {Box, Button, Card, Flex, Heading, Stack, Text} from '@sanity/ui'
import {useClient} from 'sanity'
import {
  COHORT_BROWSERS,
  COHORT_SOURCES,
  COHORT_TYPE,
  FIRST_DAYS,
  LATE_DAYS,
  addDays,
  dayOf,
  type CohortBrowser,
  type CohortEvent,
  type CohortSource,
} from '../../components/chill/cohort-shared'

// Bảng "Khách quay lại" trong Studio: mỗi dòng là một tuần khách đến lần đầu (xem
// components/chill/cohort-shared.ts). Chỉ đọc. Tài liệu `chillCohort.*` là riêng tư nên phải đăng
// nhập Studio mới thấy; số do /api/chill-return cộng vào.

type Split = {new?: number; back7?: number}
export type CohortRow = {week: string} & Partial<Record<CohortEvent, number>> & {
  src?: Partial<Record<CohortSource, Split>>
  br?: Partial<Record<CohortBrowser, Split>>
}

const QUERY = `*[_type == "${COHORT_TYPE}"] | order(week desc)[0...26]`

const SOURCE_NAMES: Record<CohortSource, string> = {
  youtube: 'YouTube',
  facebook: 'Facebook, Messenger',
  google: 'Google',
  social: 'Mạng xã hội khác',
  producthunt: 'Product Hunt',
  extension: 'Tiện ích Chrome',
  share: 'Thiệp, quẻ được chia sẻ',
  direct: 'Vào thẳng, không rõ nguồn',
  other: 'Nơi khác',
}
const BROWSER_NAMES: Record<CohortBrowser, string> = {
  apple: 'Safari, iPhone, iPad',
  inapp: 'Bên trong Facebook, Zalo…',
  app: 'Ứng dụng đã cài',
  other: 'Trình duyệt khác',
}

const COLUMNS: {key: CohortEvent; title: string}[] = [
  {key: 'new', title: 'Khách mới'},
  {key: 'stay', title: 'Ở đủ 15 phút'},
  {key: 'phin', title: 'Xong 1 phin'},
  {key: 'trip', title: 'Tiễn mèo'},
  {key: 'back7', title: `Quay lại trong ${FIRST_DAYS} ngày`},
  {key: 'card', title: 'Nhận bưu thiếp'},
  {key: 'back28', title: 'Còn đến ở tuần 2–4'},
]

const day = (d: string) => `${Number(d.slice(8))}/${Number(d.slice(5, 7))}`
const percent = (n: number, of: number) => (of > 0 ? `${Math.round((n / of) * 100)}%` : '–')
// Khách đến Chủ nhật cũng đã đủ `days` ngày → số của tuần không đổi nữa
const settled = (week: string, days: number, today: string) => today > addDays(week, 6 + days)

const CELL: CSSProperties = {padding: '10px 12px', textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}
const FIRST: CSSProperties = {...CELL, textAlign: 'left'}
const LINE = '1px solid var(--card-border-color)'

function Table({head, children}: {head: string[]; children: ReactNode}) {
  return (
    <Card border radius={2} style={{overflowX: 'auto'}}>
      <table style={{width: '100%', borderCollapse: 'collapse'}}>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={h} scope="col" style={{...(i ? CELL : FIRST), whiteSpace: 'normal', verticalAlign: 'bottom'}}>
                <Text size={1} weight="medium" muted align={i ? 'right' : 'left'}>
                  {h}
                </Text>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </Card>
  )
}

function SplitTable<K extends string>({title, names, keys, rows, pick}: {title: string; names: Record<K, string>; keys: readonly K[]; rows: CohortRow[]; pick: (r: CohortRow) => Partial<Record<K, Split>> | undefined}) {
  const lines = keys
    .map((k) => ({
      k,
      fresh: rows.reduce((n, r) => n + (pick(r)?.[k]?.new ?? 0), 0),
      back: rows.reduce((n, r) => n + (pick(r)?.[k]?.back7 ?? 0), 0),
    }))
    .filter((l) => l.fresh || l.back)
    .sort((a, b) => b.fresh - a.fresh)
  return (
    <Box flex={1} style={{minWidth: 300}}>
      <Table head={[title, 'Khách mới', 'Quay lại trong 7 ngày']}>
        {lines.map((l) => (
          <tr key={l.k} style={{borderTop: LINE}}>
            <th scope="row" style={FIRST}>
              <Text size={1}>{names[l.k]}</Text>
            </th>
            <td style={CELL}>
              <Text size={1}>{l.fresh}</Text>
            </td>
            <td style={CELL}>
              <Text size={1}>
                {l.back} ({percent(l.back, l.fresh)})
              </Text>
            </td>
          </tr>
        ))}
      </Table>
    </Box>
  )
}

export function ReturnReport({rows, today}: {rows: CohortRow[]; today: string}) {
  const done = rows.filter((r) => settled(r.week, FIRST_DAYS, today))
  const latest = done.find((r) => r.new)
  // Tuần chưa đủ ngày làm tỷ lệ thấp giả → khi đã có tuần đủ ngày thì hai bảng nhỏ chỉ cộng các tuần đó
  const base = done.length ? done : rows
  const old = rows.reduce((n, r) => n + (r.old ?? 0), 0)
  const trips = rows.reduce((n, r) => n + (r.trip ?? 0), 0)
  const listenTrips = rows.reduce((n, r) => n + (r.tripListen ?? 0), 0)
  return (
    <Stack gap={5}>
      {latest ? (
        <Stack gap={3}>
          <Heading as="h2" size={4}>
            {percent(latest.back7 ?? 0, latest.new ?? 0)}
          </Heading>
          <Text size={1} muted>
            khách mới tuần {day(latest.week)} – {day(addDays(latest.week, 6))} quay lại trong {FIRST_DAYS} ngày ({latest.back7 ?? 0} trên {latest.new} người)
          </Text>
        </Stack>
      ) : (
        <Text size={1} muted>
          Chưa có tuần nào đủ ngày để kết luận. Tuần đầu tiên xong vào {rows.length ? day(addDays(rows[rows.length - 1].week, 7 + FIRST_DAYS)) : 'hai tuần sau khi có khách'}.
        </Text>
      )}

      <Table head={['Tuần khách đến lần đầu', ...COLUMNS.map((c) => c.title)]}>
        {rows.map((r) => (
          <tr key={r.week} style={{borderTop: LINE}}>
            <th scope="row" style={FIRST}>
              <Text size={1}>
                {day(r.week)} – {day(addDays(r.week, 6))}
              </Text>
            </th>
            {COLUMNS.map((c) => {
              const n = r[c.key] ?? 0
              const open = c.key === 'new' ? !settled(r.week, 0, today) : !settled(r.week, c.key === 'back28' ? LATE_DAYS : FIRST_DAYS, today)
              return (
                <td key={c.key} style={CELL}>
                  <Text size={1} muted={open} weight={c.key === 'back7' && !open ? 'semibold' : undefined}>
                    {n}
                    {c.key === 'new' ? '' : ` (${percent(n, r.new ?? 0)})`}
                    {open ? '*' : ''}
                  </Text>
                </td>
              )
            })}
          </tr>
        ))}
      </Table>

      <Flex gap={4} wrap="wrap">
        <SplitTable title="Khách từ đâu tới" names={SOURCE_NAMES} keys={COHORT_SOURCES} rows={base} pick={(r) => r.src} />
        <SplitTable title="Mở bằng gì" names={BROWSER_NAMES} keys={COHORT_BROWSERS} rows={base} pick={(r) => r.br} />
      </Flex>

      <Stack gap={3}>
        {[
          '* Tuần chưa đủ ngày, số còn tăng.',
          `Phần trăm tính trên số khách mới của tuần. Mọi cột trừ "tuần 2–4" chỉ tính trong ${FIRST_DAYS} ngày đầu của từng khách.`,
          `Quay lại là mở quán vào một ngày khác, cách lần đầu ít nhất 4 tiếng. Hai bảng nhỏ ${done.length ? 'chỉ cộng các tuần đã đủ ngày' : 'đang cộng cả tuần chưa đủ ngày'}.`,
          'Một người dùng hai máy là hai khách. Safari có thể xoá trí nhớ sau 7 ngày không ghé, nên cột "tuần 2–4" thấp hơn thực tế.',
          `Tiễn mèo khi chỉ nghe nhạc, chưa pha phin nào hôm đó: ${listenTrips} trên ${trips} người đã tiễn.`,
          `Khách cũ từ trước khi có bộ đếm đã ghé lại: ${old}. Không tính vào bảng.`,
        ].map((line) => (
          <Text key={line} size={1} muted>
            {line}
          </Text>
        ))}
      </Stack>
    </Stack>
  )
}

export function ReturnPane() {
  const client = useClient({apiVersion: '2026-08-12'})
  const [rows, setRows] = useState<CohortRow[] | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(() => {
    client
      .fetch<CohortRow[]>(QUERY)
      .then((r) => {
        setRows(r)
        setFailed(false)
      })
      .catch(() => setFailed(true))
  }, [client])
  useEffect(load, [load])

  return (
    <Box padding={4} style={{height: '100%', overflow: 'auto'}}>
      <Stack gap={5} style={{maxWidth: 1100}}>
        <Flex justify="flex-end">
          <Button text="Tải lại số" mode="ghost" fontSize={1} onClick={load} />
        </Flex>
        {failed ? (
          <Card tone="critical" padding={4} radius={2} border>
            <Text size={1}>Không đọc được số. Kiểm tra mạng rồi bấm Tải lại số.</Text>
          </Card>
        ) : rows === null ? (
          <Text size={1} muted>
            Đang tải…
          </Text>
        ) : rows.length === 0 ? (
          <Text size={1} muted>
            Chưa có khách nào được đếm. Số bắt đầu có khi bộ đếm chạy trên trang thật.
          </Text>
        ) : (
          <ReturnReport rows={rows} today={dayOf(new Date())} />
        )}
      </Stack>
    </Box>
  )
}
