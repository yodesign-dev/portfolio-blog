// Ảnh polaroid theo tâm trạng cho sổ nhật ký /chill (công tắc Studio diaryPhotoOpen, thử bằng
// ?diaryphoto=1). Cảnh lấy từ kho ảnh đã vẽ cho Shorts của quán, cắt vuông 420px, vài tấm có mèo.
//
// Id ảnh được lưu cùng mẩu của khách (localStorage), nên đừng đổi tên id đã lên prod; bỏ một ảnh
// thì mẩu cũ chỉ mất ảnh, chữ vẫn còn. Ảnh không gửi lên server: khách khác không thấy.

import type {Mood} from './diary-shared'

export type DiaryPhoto = {id: string; vi: string; en: string}

const PHOTOS: Record<Mood, DiaryPhoto[]> = {
  calm: [
    {id: 'doi-suong', vi: 'đồi sương', en: 'misty hills'},
    {id: 'phin-dau-ngay', vi: 'phin đầu ngày', en: 'first phin of the day'},
    {id: 'nang-ben-cua', vi: 'nắng bên cửa', en: 'sun by the window'},
    {id: 'quan-vua-mo', vi: 'quán vừa mở', en: 'just opened'},
  ],
  drive: [
    {id: 'mat-troi-len', vi: 'mặt trời lên', en: 'sunrise'},
    {id: 'ban-cong-som', vi: 'ban công sớm', en: 'early balcony'},
    {id: 'tau-dang-toi', vi: 'tàu đang tới', en: 'train coming in'},
    {id: 'so-moi', vi: 'bàn trống, sổ mới', en: 'a fresh notebook'},
  ],
  heavy: [
    {id: 'mua-ngoai-cua', vi: 'mưa ngoài cửa', en: 'rain outside'},
    {id: 'quan-con-den', vi: 'quán còn sáng đèn', en: 'lights still on'},
    {id: 'hem-sau-mua', vi: 'hẻm sau mưa', en: 'after the rain'},
    {id: 'tanh-roi', vi: 'tạnh rồi', en: 'the rain stopped'},
  ],
  sleepy: [
    {id: 'gac-xep', vi: 'gác xép 2 giờ', en: 'attic, 2 a.m.'},
    {id: 'trang-tren-mai', vi: 'trăng trên mái', en: 'moon over the roofs'},
    {id: 'pho-ngu', vi: 'phố ngủ rồi', en: 'the street is asleep'},
    {id: 'nha-con-den', vi: 'nhà còn để đèn', en: 'a light left on'},
  ],
  grateful: [
    {id: 'chieu-o-ben', vi: 'chiều ở bến', en: 'evening by the water'},
    {id: 'hoang-hon', vi: 'hoàng hôn', en: 'sunset'},
    {id: 'hai-ly', vi: 'hai ly trên ghế', en: 'two cups on a bench'},
    {id: 'quan-am', vi: 'quán ấm', en: 'a warm café'},
  ],
}

const ALL = Object.values(PHOTOS).flat()

// Id lạ (ảnh đã bỏ, bộ nhớ máy hỏng) → null: mẩu hiện như không có ảnh
export const diaryPhotoOf = (id: unknown): DiaryPhoto | null => ALL.find((p) => p.id === id) ?? null

export const diaryPhotoSrc = (id: string) => `/chill/diary/${id}.webp`

// Thứ tự đưa ảnh cho một tâm trạng: ảnh khách chưa có đi trước (xáo ngẫu nhiên), rồi tới ảnh nhận
// lâu nhất. `used` = id ảnh trong sổ của khách, cũ trước mới sau
export function diaryPhotoOrder(mood: Mood, used: string[]): string[] {
  const ids = PHOTOS[mood].map((p) => p.id)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  return ids.sort((a, b) => used.lastIndexOf(a) - used.lastIndexOf(b))
}
