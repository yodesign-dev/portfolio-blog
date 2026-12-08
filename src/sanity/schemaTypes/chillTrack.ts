import {defineField, defineType} from 'sanity'

// Bài nhạc cho trang /chill — toàn bộ playlist quản lý ở đây (Studio: "Chill · Nhạc").
// src/components/chill/tracks.ts chỉ còn vài bài dự phòng khi Sanity không phản hồi.
//
// File nhạc upload ở ô "File nhạc" → phát từ Sanity CDN (tính vào băng thông Sanity).
// Ô "File có sẵn trên web" (localFile) là của 24 bài đầu từng nằm trong public/ —
// đã chuyển hết lên Sanity (scripts/chill-music-to-sanity.mjs), giờ không bài nào dùng.

export const STATION_OPTIONS = [
  {title: 'Café Acoustic', value: 'acoustic'},
  {title: 'Christmas Café (chỉ hiện trong mùa Noel)', value: 'noel'},
  {title: 'Deep Focus', value: 'focus'},
  {title: 'Night & Sleep', value: 'night'},
  {title: 'Jazz Café (sax)', value: 'sax'},
  {title: '2000s Throwback (không lời)', value: 'throwback'},
  {title: 'Memories / Hoài niệm (bài có lời)', value: 'memories'},
  {title: 'Lo-fi', value: 'lofi'},
  {title: 'Study Beats', value: 'study'},
]

export default defineType({
  name: 'chillTrack',
  title: 'Chill · Nhạc',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Tên bài',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'key',
      title: 'Mã bài',
      type: 'slug',
      options: {source: 'title'},
      description: 'Bấm "Generate" để tạo từ tên bài. Trang dùng mã này để nhớ bài người nghe đang nghe dở — đã publish thì đừng đổi.',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'station',
      title: 'Trạm nhạc',
      type: 'string',
      initialValue: 'lofi',
      options: {list: STATION_OPTIONS, layout: 'radio'},
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'offSeasonStation',
      title: 'Sau mùa chuyển sang trạm',
      type: 'string',
      options: {list: STATION_OPTIONS.filter((s) => s.value !== 'noel')},
      description: 'Hết mùa Noel, bài này nối vào cuối trạm đã chọn và về lại tab Noel vào mùa sau. Để trống = nghỉ tới mùa sau (bài carol).',
      hidden: ({document}) => document?.station !== 'noel',
    }),
    defineField({
      name: 'vocals',
      title: 'Có lời',
      type: 'boolean',
      initialValue: false,
      description: 'Bài có giọng hát. Bàn pha phin không tự chọn bài này khi "Quán chọn giúp", để khách đang tập trung không bị lời hát làm phân tâm. Nên ghi rõ ở Mô tả ngắn, vd. "AI vocal · Ballad".',
    }),
    defineField({
      name: 'mood',
      title: 'Mô tả ngắn',
      type: 'string',
      description: 'Hiện dưới tên bài, vd. "Piano · Warm", "Lo-fi · Rainy".',
    }),
    defineField({
      name: 'audio',
      title: 'File nhạc',
      type: 'file',
      options: {accept: 'audio/*'},
      description:
        'Nhạc .m4a (AAC) hoặc .mp3 ~128kbps, nên dưới 4MB (~3 phút); bài dài trạm Night & Sleep 96kbps, tới ~7MB (~8 phút). File càng nhẹ càng đỡ tốn băng thông Sanity (100GB/tháng ở gói Free).',
      hidden: ({document}) => Boolean(document?.localFile) && !document?.audio,
      validation: (Rule) =>
        Rule.custom((value, {document}) => (value || document?.localFile ? true : 'Cần upload file nhạc')),
    }),
    defineField({
      name: 'localFile',
      title: 'File có sẵn trên web',
      type: 'string',
      readOnly: true,
      hidden: ({document}) => !document?.localFile,
      description: 'Bài chuyển từ code sang, file nằm sẵn trên Vercel. Upload "File nhạc" thì trang sẽ dùng file mới đó.',
    }),
    defineField({
      name: 'duration',
      title: 'Thời lượng (giây)',
      type: 'number',
      description: 'Để trống cũng được — trang tự đọc thời lượng khi phát. Nhập vào thì playlist hiện sẵn, vd. 180 = 3:00.',
      validation: (Rule) => Rule.min(1).integer(),
    }),
    defineField({
      name: 'order',
      title: 'Thứ tự',
      type: 'number',
      description: 'Thứ tự trong trạm, số nhỏ đứng trước. Nên xen kẽ bài nhanh / chậm để mix không đều đều.',
    }),
    defineField({
      name: 'hidden',
      title: 'Ẩn khỏi trang',
      type: 'boolean',
      initialValue: false,
      description: 'Tạm gỡ bài khỏi playlist mà không cần xoá.',
    }),
  ],
  orderings: [
    {title: 'Trạm, rồi thứ tự', name: 'stationOrder', by: [{field: 'station', direction: 'asc'}, {field: 'order', direction: 'asc'}]},
    {title: 'Thứ tự', name: 'order', by: [{field: 'order', direction: 'asc'}]},
  ],
  preview: {
    select: {title: 'title', mood: 'mood', duration: 'duration', station: 'station', hidden: 'hidden'},
    prepare({title, mood, duration, station, hidden}) {
      const time = duration ? `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, '0')}` : ''
      const st = STATION_OPTIONS.find((s) => s.value === station)?.title
      return {title: `${hidden ? '🙈 ' : ''}${title}`, subtitle: [st, mood, time].filter(Boolean).join(' · ')}
    },
  },
})
