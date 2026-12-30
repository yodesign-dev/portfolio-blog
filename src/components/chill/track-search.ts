// Danh sách nhạc của quán: xếp A–Z trong từng trạm và tìm bài trong mọi trạm.
//
// `tracks` vẫn giữ thứ tự Studio, vì bài đầu của trạm (bài chờ khi khách mới vào, nút "Nghe…" của
// tin) lấy theo đó. Chỉ danh sách khách thấy và bài tiếp / bài trước mới đi theo A–Z

import {STATIONS, stationOf, type StationId, type Track} from './tracks'

// Bỏ dấu, bỏ hoa thường, dấu câu thành khoảng trắng: "Đàn Tranh Breeze" → "dan tranh breeze"
export const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
const byTitle = (a: Track, b: Track) => cmp(fold(a.title), fold(b.title)) || cmp(a.id, b.id)

// Chữ cái đầu nhóm trong danh sách A–Z; tên bắt đầu bằng số / ký hiệu gom vào "#"
export const letterOf = (t: Track) => {
  const c = fold(t.title)[0] ?? ''
  return /[a-z]/.test(c) ? c.toUpperCase() : '#'
}

// Vị trí (trong `tracks`) các bài của từng trạm, xếp A–Z
export function stationsAz(tracks: Track[]): Map<StationId, number[]> {
  const out = new Map<StationId, number[]>()
  tracks.forEach((t, i) => {
    const list = out.get(stationOf(t))
    if (list) list.push(i)
    else out.set(stationOf(t), [i])
  })
  for (const list of out.values()) list.sort((a, b) => byTitle(tracks[a], tracks[b]))
  return out
}

// Từ tiếng Việt → từ tiếng Anh trong mô tả bài (mô tả nhạc viết bằng tiếng Anh). Khoá đã bỏ dấu
const VI_WORDS: Record<string, string[]> = {
  mua: ['rain', 'rainy'],
  'mua he': ['summer'],
  'mua dong': ['winter'],
  gio: ['wind', 'breeze', 'breezy'],
  dem: ['night', 'midnight'],
  sang: ['morning'],
  'buoi sang': ['morning'],
  chieu: ['afternoon', 'dusk', 'sunset'],
  sao: ['flute'],
  'sao truc': ['flute'],
  'dan tranh': ['zither'],
  'dan bau': ['monochord'],
  ghita: ['guitar'],
  'ghi ta': ['guitar'],
  'dan ghi ta': ['guitar'],
  'duong cam': ['piano'],
  ken: ['sax', 'trumpet', 'clarinet', 'flugelhorn'],
  trong: ['drums', 'brushes'],
  ngu: ['sleep', 'lullaby', 'goodnight'],
  hoc: ['study'],
  'hoc bai': ['study'],
  'tap trung': ['focus', 'focused'],
  'co loi': ['vocal'],
  noel: ['christmas'],
  'giang sinh': ['christmas'],
  buon: ['wistful', 'bittersweet', 'farewell'],
  vui: ['merry', 'cheerful', 'playful', 'upbeat'],
  'nhe nhang': ['soft', 'gentle', 'calm'],
  cham: ['slow'],
  'am ap': ['warm', 'cozy'],
  'ca phe': ['cafe', 'coffee'],
  'hoai niem': ['nostalgic', 'memories'],
}
const LONGEST = 3
// Chữ khách hay gõ kèm mà không giúp tìm
const FILLER = new Set(['nhac', 'bai', 'music', 'song', 'songs'])

// "Lo-fi" → lo, fi, lofi: gõ liền hay gõ rời đều ra
const wordsOf = (s: string) => {
  const joined = s.split(/\s+/).filter((w) => /[-–]/.test(w)).map((w) => fold(w).replace(/ /g, ''))
  return [...fold(s).split(' '), ...joined].filter(Boolean)
}

type Entry = {i: number; title: string; titleWords: string[]; mood: string[]; station: string[]}

export function buildSearch(tracks: Track[]): Entry[] {
  return tracks
    .map((t, i) => {
      const st = STATIONS.find((s) => s.id === stationOf(t))
      return {
        i,
        title: fold(t.title),
        titleWords: wordsOf(t.title),
        mood: [...wordsOf(t.mood), ...(t.vocals ? ['vocal'] : []), ...(t.isNew ? ['new', 'moi'] : [])],
        station: st ? wordsOf(`${st.label} ${st.short} ${st.vi ?? ''}`) : [],
      }
    })
    .sort((a, b) => byTitle(tracks[a.i], tracks[b.i]))
}

// Mỗi phần của câu tìm: các cách viết thay nhau, mỗi cách là các từ phải có đủ
type Term = string[][]

function parse(query: string): Term[] {
  const all = fold(query).split(' ').filter(Boolean)
  const useful = all.filter((w) => !FILLER.has(w))
  const words = useful.length ? useful : all
  const terms: Term[] = []
  for (let at = 0; at < words.length; ) {
    let size = Math.min(LONGEST, words.length - at)
    while (size > 0 && !Object.hasOwn(VI_WORDS, words.slice(at, at + size).join(' '))) size--
    const own = words.slice(at, at + Math.max(1, size))
    terms.push([own, ...(size > 0 ? VI_WORDS[own.join(' ')].map((w) => [w]) : [])])
    at += own.length
  }
  return terms
}

// Kết quả là vị trí trong `tracks`: khớp tên bài trước, rồi mô tả, rồi tên trạm; mỗi nhóm xếp A–Z
export function searchTracks(index: Entry[], query: string): number[] {
  const terms = parse(query)
  if (!terms.length) return []
  const has = (words: string[], term: Term) => term.some((way) => way.every((q) => words.some((w) => w.startsWith(q))))
  const ranked = [[], [], []] as number[][]
  for (const e of index) {
    if (terms.every((term) => has(e.titleWords, term))) ranked[0].push(e.i)
    else if (terms.every((term) => has([...e.titleWords, ...e.mood], term))) ranked[1].push(e.i)
    else if (terms.every((term) => has([...e.titleWords, ...e.mood, ...e.station], term))) ranked[2].push(e.i)
  }
  const found = ranked.flat()
  if (found.length) return found
  // Không từ nào bắt đầu bằng chữ khách gõ → tìm đoạn chữ nằm giữa tên bài ("light" ở "Sunlight")
  const part = fold(query)
  // Mới gõ "nhạc" (đang gõ dở "nhạc jazz") thì hiện cả kho, đừng báo không thấy
  if (part && part.split(' ').every((w) => FILLER.has(w))) return index.map((e) => e.i)
  return part.length < 3 ? [] : index.filter((e) => e.title.includes(part)).map((e) => e.i)
}
