import {useEffect, useState} from 'react'
import {Badge, Box, Button, Card, Flex, Grid, Stack, Switch, Tab, TabList, TabPanel, Text, TextArea, TextInput} from '@sanity/ui'
import {set, unset, useClient, useEditState, type ObjectInputProps} from 'sanity'
import {IntentLink} from 'sanity/router'

// Form riêng cho "Chill · Cài đặt" (thay form mặc định của Sanity), chia bốn tab:
//
// - Cấu hình chung: công tắc tính năng thường trực, thành hàng gọn chia nhóm — biểu tượng, tên,
//   1 dòng ngắn + thời gian có hiệu lực, chấm Bật / Tắt, công tắc. Bấm vào hàng để đọc mô tả đầy
//   đủ. Tuỳ chọn đi kèm (số người mỗi bàn) nằm dưới hàng, chỉ hiện khi đã bật.
// - Sự kiện: những gì chạy theo lịch. Công tắc tổng của Mùa và Live, ngay dưới là danh sách các
//   mùa, buổi live kèm trạng thái theo giờ hiện tại, link sửa, tạo mới, xem trước.
// - Thử thách chung: công tắc + khối Mùa + bảng lựa chọn bỏ phiếu Việt / Anh.
// - Mẩu giấy hôm nay: mỗi loại chữ một thẻ, ô nhập bên trái, bản xem trước giống mẩu giấy
//   trên /chill bên phải. Trạng thái "Tự động theo ngày" / "Câu riêng" + nút về câu tự động.
//
// Nhãn tab mang trạng thái của tab đó. Trường nào khác bản đã Publish thì có chấm vàng
// "chưa Publish" (ở hàng và ở tab) — khách chỉ thấy bản đã Publish.
//
// Tên trường giữ nguyên như schema (chillSettings.ts) nên API /chill đọc như cũ.

type Value = {
  chatOpen?: boolean
  groupTableOpen?: boolean
  groupMaxMembers?: number
  diaryOpen?: boolean
  slipNewOpen?: boolean
  diaryPhotoOpen?: boolean
  shelfOpen?: boolean
  playCountsOpen?: boolean
  catToyOpen?: boolean
  seatPickOpen?: boolean
  streetMotionOpen?: boolean
  stringLightsOpen?: boolean
  sketchOpen?: boolean
  facadeOpen?: boolean
  highlandOpen?: boolean
  xomFxOpen?: boolean
  marketOpen?: boolean
  miniPlayerOpen?: boolean
  sleepTimerOpen?: boolean
  favOpen?: boolean
  musicPixelOpen?: boolean
  stationGridOpen?: boolean
  brewDeskOpen?: boolean
  welcomeObOpen?: boolean
  compactOpen?: boolean
  focusLiteOpen?: boolean
  focusTidyOpen?: boolean
  donateNudgeOpen?: boolean
  tripOpen?: boolean
  realTimeOpen?: boolean
  tripPhins?: number
  catTalkOpen?: boolean
  ytInviteOpen?: boolean
  phinMoodOpen?: boolean
  seasonsOpen?: boolean
  liveOpen?: boolean
  tetCardOpen?: boolean
  greetCardOpen?: boolean
  questOpen?: boolean
  questSeason?: string
  questTitle?: string
  questTitleEn?: string
  questGoal?: number
  questVoteDays?: number
  questOpt1?: string
  questOpt1En?: string
  questOpt2?: string
  questOpt2En?: string
  questOpt3?: string
  questOpt3En?: string
  questOpt4?: string
  questOpt4En?: string
  diaryNoteVi?: string
  diaryNoteEn?: string
  diaryQuoteEn?: string
  diaryQuoteVi?: string
  diaryQuoteBy?: string
}

type FeatureKey = 'realTimeOpen' | 'brewDeskOpen' | 'welcomeObOpen' | 'compactOpen' | 'focusTidyOpen' | 'donateNudgeOpen' | 'focusLiteOpen' | 'tripOpen' | 'catTalkOpen' | 'ytInviteOpen' | 'phinMoodOpen' | 'chatOpen' | 'groupTableOpen' | 'diaryOpen' | 'slipNewOpen' | 'diaryPhotoOpen' | 'shelfOpen' | 'playCountsOpen' | 'questOpen' | 'catToyOpen' | 'seatPickOpen' | 'streetMotionOpen' | 'stringLightsOpen' | 'sketchOpen' | 'facadeOpen' | 'highlandOpen' | 'xomFxOpen' | 'marketOpen' | 'miniPlayerOpen' | 'sleepTimerOpen' | 'favOpen' | 'musicPixelOpen' | 'stationGridOpen' | 'seasonsOpen' | 'liveOpen' | 'tetCardOpen' | 'greetCardOpen'

type Feature = {key: FeatureKey; icon: string; title: string; short: string; desc: string; delay: string}

const FEATURE_GROUPS: {title: string; items: Feature[]}[] = [
  {
    title: 'Trong quán',
    items: [
      {key: 'chatOpen', icon: '💬', title: 'Phòng chat', short: 'Khách nhắn tin với nhau', desc: 'Khách nhắn tin với nhau trong quán. Tắt khi bị spam: nút chat ẩn đi, tin cũ tự xoá sau 24 giờ.', delay: '30 giây'},
      {key: 'groupTableOpen', icon: '🪑', title: 'Bàn nhóm', short: 'Tạo bàn, mời bạn qua link', desc: 'Khách tạo bàn, mời bạn qua link và ngồi chung một bàn.', delay: '30 giây'},
      {key: 'diaryOpen', icon: '📓', title: 'Bảng nhật ký', short: '2 mẩu giấy mỗi ngày, treo 7 ngày', desc: 'Mỗi khách viết 2 mẩu giấy một ngày, cả quán đọc trong một tuần.', delay: '30 giây'},
      {key: 'slipNewOpen', icon: '🩹', title: 'Mẩu ghi chú kiểu mới', short: 'Mẩu nhỏ dán băng keo, tự xoay vòng', desc: 'Mẩu giấy góc trái trên cảnh gọn lại (dán băng keo, bỏ đinh ghim) và tự xoay qua tối đa 5 mẩu: 3 mẩu khách mới nhất, câu mèo quán, câu hỏi của quán. Rê chuột thì dừng, đang chạy phin thì chỉ còn miếng băng keo. Cần bật Bảng nhật ký. Thử trước bằng ?slip=new.', delay: '30 giây'},
      {key: 'diaryPhotoOpen', icon: '📷', title: 'Ảnh theo tâm trạng', short: 'Chọn tâm trạng thì rửa ra một tấm ảnh', desc: 'Trong ô viết nhật ký có một tấm phim chưa rửa: khách chọn tâm trạng thì ảnh hiện dần, bấm Ảnh khác để đổi. Viết xong ảnh nằm cạnh mẩu của khách, chỉ trên máy họ, khách khác không thấy. 20 ảnh, mỗi tâm trạng 4. Khi bật, khách phải tự chọn tâm trạng (trước đây chọn sẵn Bình yên) và ảnh quán hôm nay cố định bỏ đi. Cần bật Bảng nhật ký. Thử trước bằng ?diaryphoto=1.', delay: '30 giây'},
      {key: 'welcomeObOpen', icon: '👋', title: 'Màn chào mới', short: 'Mọi khách vào quán bằng 1 chạm', desc: 'Màn chào gọn lại, khách mới và khách quay lại dùng chung một bố cục. Nút chính là Nghe nhạc, có sẵn tên trạm và bài (khách quay lại lần trước hẹn giờ thì nút chính là Tập trung tiếp). Hai nút phụ: Tập trung (ChromoTime, bắt đầu ngay 1 phin) và Ngắm cảnh. Người ngồi quầy là công tắc Anh / Chị (chỉ phòng có bản nữ). Màn ngang là một thanh ở mép dưới, màn dọc thì chữ trên cảnh, nút dưới cảnh. Bỏ ô nhập tên ở màn chào. Tắt là về màn chào cũ. Thử trước bằng ?ob=1.', delay: '1 phút'},
      {key: 'compactOpen', icon: '🧹', title: 'Quán gọn', short: 'Màn hình gọn, khách tự bày thêm trong Thực đơn', desc: 'Máy tính gọn như điện thoại: thanh trên chỉ còn điểm đến (một nút mở bảng Cảnh), Thực đơn, Tập trung, Ngắm cảnh, cửa sổ nổi, toàn màn hình. Chia sẻ, Có gì mới, Góp ý, Mời Bin cà phê vào mục Khác của Thực đơn. Nhật ký, Bàn nhóm, lấp lánh và lời mời làm quen cất đi; trong Thực đơn có công tắc để khách tự bật, cùng hai nút Gọn / Bày hết. Khách quen đã dùng nhật ký hay bàn nhóm thì giữ nguyên cho họ. Nhật ký tự hiện từ lần ghé thứ hai, mỗi lần ghé chỉ một lời mời làm quen. Tắt là về như cũ. Thử trước bằng ?compact=1.', delay: '1 phút'},
      {key: 'focusTidyOpen', icon: '🤫', title: 'Tự gọn khi pha', short: 'Lúc pha cất bớt đồ, dồn tin tới giờ nghỉ', desc: 'Cần bật Quán gọn. Lúc phin đang chạy (cả lúc tạm dừng), quán tạm cất Nhật ký, mẩu giấy, Bàn nhóm / chat và lấp lánh, lời mời làm quen, như bấm Gọn, nhưng không ghi đè những gì khách đã tự bày: hết phin là màn hình về như cũ. Kệ vẫn để. Những thứ đáng lẽ gọi khách lúc pha được để dành tới giờ nghỉ: mèo chào, mèo đi chơi về, tin nhắn của bạn cùng bàn (không hiện bong bóng, không nháy đèn), banner MỚI. Mỗi lần nghỉ chỉ 1 câu của mèo (8 giây sau khi nghỉ, đợi bảng Tập trung đóng) và 1 thông báo ngay trên tấm đồng hồ. Lần đầu quán tự gọn có một dòng báo, kèm nút Lần sau giữ nguyên; khách cũng tắt / bật được ở Thực đơn › Màn hình. Tắt là về như cũ. Thử trước bằng ?focustidy=1.', delay: '1 phút'},
      {key: 'donateNudgeOpen', icon: '☕', title: 'Mời Bin cà phê ra ngoài', short: 'Nút ☕ cạnh nút quay lại + lời mời lúc nghỉ phin', desc: 'Nút ☕ (icon ly cà phê) đứng ngay cạnh nút quay lại ở góc trái trên, cả màn chào lẫn trong quán; nút quay lại bỏ chữ Bin Nguyen cho gọn. Bấm là mở thẳng bước mời cà phê (ở màn chào thì vào quán luôn). Thanh trên mờ đi lúc có phin thì nút mờ theo. Khách vừa mời: nút thành Cảm ơn bạn trong 1 ngày, rồi ẩn tới hết 30 ngày. Thêm một lời mời trên tấm đồng hồ lúc nghỉ sau phin đủ (cần Tự gọn khi pha): từ phin đủ thứ 2 của khách, không vào ngày ghé đầu, mỗi máy nhiều nhất 1 lần trong 7 ngày, khách bấm ✕ 3 lần thì thôi hẳn, đã mời thì 60 ngày không hỏi. Thứ tự lúc nghỉ: tin nhắn bàn, banner MỚI rồi mới tới lời mời. Sự kiện Chill Donate Open có thêm from (button, break, menu, board, wishlist). Tắt là về như cũ. Thử trước bằng ?donate=1.', delay: '1 phút'},
      {key: 'focusLiteOpen', icon: '⏱️', title: 'Tập trung một chạm', short: 'Bảng chuẩn bị gọn, tấm đồng hồ hai hàng', desc: 'Cần bật Bàn pha phin. Bảng Tập trung chỉ còn độ dài (15/25/45/60 phút), việc cho phin này, một dòng tóm tắt nhạc (bấm Đổi để chọn) và nút Bắt đầu ghi rõ số phút. Tiếng nền, giờ nghỉ, cửa sổ nổi, báo khi hết giờ, tự chạy vòng và độ dài lẻ vào mục Tuỳ chỉnh, đóng sẵn. Tab Khách quen chuyển thành dòng Thẻ khách quen trong Thực đơn. Đang pha: hàng phin chỉ có Tạm dừng và nút ⋯ (thu gọn, bỏ phin), hàng nhạc riêng bên dưới; nút Tập trung trên thanh trên không đếm giờ trùng nữa. Khách đã pha từ 3 phin: nút đổi thành Pha 25′, bấm là chạy, mũi tên bên cạnh mở bảng. Tắt là về bảng cũ, phin đang pha không mất. Thử trước bằng ?focus=lite.', delay: '1 phút'},
      {key: 'seatPickOpen', icon: '👩', title: 'Chọn người ngồi', short: 'Anh / Chị ở màn chào', desc: 'Màn chào và Cài đặt › Cảnh có thêm lựa chọn Anh / Chị. Hiện mới phòng Cửa sổ quán có bản nữ, phòng khác vẫn là nam.', delay: '1 phút'},
      {key: 'miniPlayerOpen', icon: '🪟', title: 'Cửa sổ nổi', short: 'Thu nhỏ quán, nổi trên mọi cửa sổ', desc: 'Nút Thu nhỏ đưa cảnh quán ra một cửa sổ nhỏ luôn nổi trên các ứng dụng khác (phát/dừng, bài tiếp, mưa). Chỉ Chrome / Edge máy tính có, trình duyệt khác không hiện nút. Kèm tên bài và nút điều khiển trên màn hình khoá, phím media. Thử trước bằng ?mini=1.', delay: '1 phút'},
      {key: 'brewDeskOpen', icon: '☕', title: 'Bàn pha phin', short: 'Đồng hồ lớn thay thanh nhạc, phin nhỏ giọt trong cảnh', desc: 'Đang pha phin thì tấm đồng hồ pixel thay chỗ thanh nhạc, phin trên quầy nhỏ giọt và ly đầy dần. Có tạm dừng, thu gọn và độ dài tuỳ chỉnh 5 đến 120 phút. Tắt là về bảng đồng hồ cũ, phiên đang chạy không mất.', delay: '1 phút'},
      {key: 'sleepTimerOpen', icon: '🌙', title: 'Hẹn giờ tắt nhạc', short: 'Nút trăng: tắt nhạc sau 15/30/60/90 phút', desc: 'Nút trăng cạnh nút Cài đặt dưới thanh nhạc: chọn 15 / 30 / 60 / 90 phút, nút hiện số phút còn lại. 60 giây cuối nhạc và tiếng nền nhỏ dần rồi dừng hẳn, bấm phát là nghe lại. Lần đầu khách vào trạm Night & Sleep, bảng chọn tự mở để gợi ý. Thử trước bằng ?sleep=1.', delay: '1 phút'},
      {key: 'favOpen', icon: '💛', title: 'Bài của tôi', short: 'Thả tim bài, nghe lại cả bộ, phát lặp 1 bài', desc: 'Nút tim ở mỗi bài trong danh sách nhạc và cạnh tên bài đang phát. Bài đã thả tim gom vào tab Của tôi đứng đầu dãy trạm (mới thả đứng trên), bấm một bài là nghe cả bộ theo thứ tự đó, tải lại trang hay bấm Nghe tiếp ở màn chào vẫn đi tiếp đúng bộ. Thêm nút Lặp 1 bài cạnh nút Ngẫu nhiên. Chỉ lưu trên máy khách, không tài khoản. Thử trước bằng ?fav=1.', delay: '1 phút'},
      {key: 'musicPixelOpen', icon: '💿', title: 'Nhạc kiểu pixel', short: 'Đĩa than quay, thanh tua cột sóng, tim pixel', desc: 'Thanh nhạc có đĩa than pixel cạnh tên bài, quay khi nhạc đang kêu. Thanh tua thành hàng cột: đoạn đã nghe giữ mức âm ghi lại lúc nghe, đoạn chưa nghe và đoạn tua bỏ qua nằm phẳng; 12 cột sóng cũ trên máy tính bỏ đi. Tim thành hình pixel, vừa thả thì bung sáng, và lần đầu thả tim thì dãy trạm cuộn về tab Của tôi. Âm lượng trên máy tính thu thành nút loa (bấm thì hiện thanh trượt), đứng liền một nhóm với tim, trăng, cài đặt. Thử trước bằng ?vinyl=1.', delay: '1 phút'},
      {key: 'stationGridOpen', icon: '🎛️', title: 'Lưới trạm nhạc', short: 'Thấy hết mọi trạm, tự xuống dòng, không cuộn ngang', desc: 'Dãy trạm trong Cài đặt › Nhạc và danh sách ở chế độ Ngắm cảnh tự xuống dòng thay cho hàng chip cuộn ngang: mọi trạm hiện cùng lúc, chip giãn cho đầy hàng nên không có ô trống. Của tôi, Noel và các trạm là cùng một dãy (Của tôi đứng đầu, Noel kế tiếp trong mùa). Đang chọn luôn tô đặc: trạm màu hổ phách, Của tôi màu hồng. Trạm mới / có bài mới có nhãn chữ Mới ở góc. Hai nút Lặp 1 bài / Trộn bài ở dòng tiêu đề. Thử trước bằng ?grid=1.', delay: '1 phút'},
    ],
  },
  {
    title: 'Cảnh phố',
    items: [
      {key: 'realTimeOpen', icon: '🌇', title: 'Sáng, chiều, tối theo giờ thật', short: 'Cảnh đổi theo giờ trên máy khách', desc: 'Sáng 5:00–15:00, chiều (hoàng hôn) 15:00–18:00, tối 18:00–5:00, theo giờ máy khách. Đang ngồi mà qua mốc thì cảnh tự chuyển. Cài đặt › Không khí có thêm nút Theo giờ. Khách cũ đang để Chiều hoặc Tối thì giữ nguyên. Tắt công tắc: khách mới lại bắt đầu ở buổi sáng. Thử trước: /chill?clock=1, hoặc ?clock=22h để xem lúc 22 giờ.', delay: '1 phút'},
      {key: 'streetMotionOpen', icon: '🛵', title: 'Phố chuyển động mượt', short: 'Xe nảy, nan bánh quay, người nhún bước', desc: 'Người, chó, xe ngoài phố chuyển động mượt hơn: xe nảy nhẹ theo nhịp riêng và qua mối nối mặt đường, ô tô chúi mũi khi phanh, nan xe đạp / xích lô quay, người nhún theo bước, dừng có hãm, đứng so le trên vỉa hè. Tắt là về như cũ. Áp dụng cả trang quay /chill/record.', delay: '1 phút'},
      {key: 'sketchOpen', icon: '✏️', title: 'Chị ký hoạ ở giá vẽ', short: 'Cửa sổ quán: chị vẽ phố thay vì gõ laptop', desc: 'Bản chị ở Cửa sổ quán ngồi ký hoạ bằng bút chì trên sketchbook kẹp giá vẽ, thay cho laptop. Trang giấy vẽ dần chính con phố ngoài cửa sổ: đang pha phin thì nét hiện theo phin, phin xong là bức xong; không pha thì một bức mỗi 25 phút. Bản anh và 2 phòng kia giữ nguyên. Thử bằng ?sketch=1. Áp dụng cả trang quay /chill/record.', delay: '1 phút'},
      {key: 'stringLightsOpen', icon: '💡', title: 'Đèn dây trong phòng', short: 'Bóng thở, thỉnh thoảng chớp, màu trôi nhẹ', desc: 'Dây đèn vẽ sẵn ở phòng Bàn đêm sáng lên dịu xuống từng bóng, thỉnh thoảng một bóng chớp tắt mềm, màu trôi chậm vàng kem → hổ phách → hồng đào dọc dây. Ban đêm rõ, ban ngày nhẹ. Mùa Noel đổi sang đỏ / vàng / xanh lá. Thử bằng ?lights=1. Áp dụng cả trang quay /chill/record.', delay: '1 phút'},
      {key: 'facadeOpen', icon: '🏮', title: 'Mặt phố sống động', short: 'Ảnh phố nét hơn, đèn đêm, neon, bóng mây', desc: 'Cả 9 cảnh dùng ảnh phố 1120 px nét gấp đôi. Cờ, quần áo phơi, đèn lồng đung đưa ở Sài Gòn, Huế, Hà Nội đường tàu, Tiền Giang. Đêm: cửa sổ tự tắt bật lác đác, một nhà xem TV, đèn tuýp nháy khi bật, bảng hiệu neon (đặt ở Điểm đến › Mặt phố). Ngày trời quang: bóng mây trôi qua, chiều có vệt nắng lóe. Áp dụng cả trang quay /chill/record.', delay: '1 phút'},
      {key: 'highlandOpen', icon: '🌲', title: 'Đà Lạt sương mù', short: 'Ảnh Đà Lạt mới, sương trôi, khói ống khói, kính mờ', desc: 'Cảnh Đà Lạt dùng bộ ảnh mới: đồi thông nhiều lớp chìm trong sương, biệt thự Pháp có ống khói, màu lạnh và nhạt. Sương trôi chậm ngang phố, khói bay lên từ ống khói (sáng, tối), đêm có quầng sương quanh đèn đường, mép kính quán mờ hơi nước và lâu lâu một giọt chảy xuống. Chỉ ảnh hưởng Đà Lạt. Áp dụng cả trang quay /chill/record. Thử trước bằng ?highland=1.', delay: '1 phút'},
      {key: 'xomFxOpen', icon: '⛪', title: 'Xóm đạo đêm Noel', short: 'Đèn chạy, tuyết rơi nhẹ, chuông 0h 25/12', desc: 'Chỉ cảnh Xóm đạo, trong mùa Noel. Ban đêm: đèn giăng mái hẻm có sóng sáng lan từ giữa ra hai bên, hai cây thông đèn chảy từ đỉnh, sao giấy thở quầng, sao nóc nhà thờ lóe chữ thập, hang đá có quầng ấm như ánh nến, dưới mái đèn có vũng sáng nhiều màu. Tuyết rơi nhẹ cả ngày lẫn đêm (tối 24–25/12 dày), ban đêm bay qua đèn nào nhuốm màu đèn đó. Vừa chuyển sang đêm đèn bật dần trong 4 giây. Khoảng một nửa người đi ngang dừng ngắm hang đá. 0:00 ngày 25/12: chuông nhà thờ 12 tiếng, đèn lóe đồng loạt, bọt dày một phút. Không thêm người. Ban ngày chỉ có tuyết. Áp dụng cả /chill/record. Thử trước bằng ?xomfx=1.', delay: '1 phút'},
      {key: 'marketOpen', icon: '🛶', title: 'Cần Thơ chợ nổi', short: 'Bến sông nhìn ra chợ nổi, ghe đi ngang, đèn cầu đổi màu', desc: 'Cảnh Cần Thơ đổi thành bến sông nhìn ra chợ nổi: ghe treo hàng trên cây bẹo, xuồng nón lá, nhà sàn, cầu đi bộ búp sen, cầu dây văng xa. Bến cấm xe, người đi dạo. Đò đi ngang sát bến, mặt sông lăn tăn. Bảng CHỢ NỔI trên nóc nhà sàn (ngày chữ sơn, đêm neon). Đêm: đèn bến, trụ đèn búp sen, dải LED cầu đổi màu chầm chậm, đèn dầu trên ghe. Bảng hiệu cần bật Mặt phố sống động. Chỉ ảnh hưởng Cần Thơ. Áp dụng cả trang quay /chill/record. Thử trước bằng ?market=1.', delay: '1 phút'},
    ],
  },
  {
    title: 'Đồ chơi & sưu tầm',
    items: [
      {key: 'shelfOpen', icon: '🏺', title: 'Kệ sưu tầm', short: 'Xong phin, mèo mang ra một món', desc: 'Xong phin, mèo mang ra một món cho kệ. 20 món, chỉ lưu trên máy khách.', delay: '1 phút'},
      {key: 'tripOpen', icon: '🎒', title: 'Mèo đi chơi xa', short: 'Đủ phin hoặc ngồi 15 phút, tiễn mèo đi, mai mèo về với bưu thiếp', desc: 'Pha đủ số phin bên dưới trong một ngày thì tổng kết phin mời khách tiễn mèo đi một điểm đến (ưu tiên nơi khách chưa ghé). Khách chỉ ngồi nghe nhạc đủ 15 phút cũng được mời, bằng dải mỏng trên thanh nhạc. Bậu cửa còn cái gối và mẩu giấy, cần câu cất đi, phin không có món kệ. Từ 5:00 sáng hôm sau (đi ít nhất 8 tiếng) mèo về cạnh ba lô và bưu thiếp: ảnh cảnh, lời mèo kể, nút ghé nơi đó, món kệ của nơi đó nếu chưa có. Sổ bưu thiếp nằm cuối Kệ sưu tầm. Cần bật Kệ sưu tầm. Thử trước bằng ?trip=1, cho mèo về ngay bằng ?trip=back.', delay: '1 phút'},
      {key: 'ytInviteOpen', icon: '📺', title: 'Mời xem kênh YouTube', short: 'Mướp mời sau 5 phút nghe, thẻ trong Thực đơn', desc: 'Cần bật Mèo trò chuyện. Khách nghe đủ 5 phút thì Mướp mời xem kênh, có nút Xem kênh và Để sau. Bấm nút nào cũng thôi mời hẳn; không bấm gì thì nhắc thêm một lần vào ngày khác. Không mời khi đang pha phin, Ngắm cảnh, mở bảng khác, mèo đi vắng, khách tắt lời mèo, hoặc khách vừa từ YouTube sang. Thực đơn › Khác có thẻ mở kênh. Xem thử: /chill?yt=1.', delay: '1 phút'},
      {key: 'catTalkOpen', icon: '🐱', title: 'Mèo trò chuyện', short: 'Mèo chào khách, dẫn đường cho lời mời làm quen, biểu cảm pixel', desc: 'Mèo chào khách khi vào quán (cả khách lần đầu), câu chào khách quen theo ngữ cảnh (lên Khách quen / Khách ruột / Người nhà, thẻ đủ 10 dấu, lâu không ghé, quay lại trong ngày). Lời mời làm quen (phin, ly, sổ, kệ…) do mèo nói rồi quay đầu về món đó. Bong bóng biểu cảm nhỏ ! ? … z ♥ khi vuốt và khi chơi cần câu; vuốt quá tay thì mèo quay lưng ngủ một lúc. Mỗi lần ghé tối đa 5 câu tự nói, im hẳn lúc Ngắm cảnh và lúc chạy phin. Tắt là về như cũ. Thử trước bằng ?cattalk=1, xem từng câu chào bằng ?catgreet=new|lv3|lv7|lv30|card|gap|same.', delay: '1 phút'},
      {key: 'phinMoodOpen', icon: '📝', title: 'Hỏi tâm trạng sau phin', short: 'Xong phin, một chạm là có mẩu trong sổ', desc: 'Tổng kết phin hỏi "Phin này thế nào?" với 5 tâm trạng của Nhật ký. Chạm một cái là có một mẩu trong sổ riêng (chỉ lưu trên máy khách, không gửi đi), không tính vào hạn 2 mẩu mỗi ngày. Nút Thêm một câu mở sổ ở form viết, chọn sẵn tâm trạng đó; mẩu có chữ thì tính vào hạn như thường. Cần đang mở Bảng nhật ký. Thử trước bằng ?phinmood=1.', delay: '1 phút'},
      {key: 'catToyOpen', icon: '🪶', title: 'Trêu mèo', short: 'Cần câu lông vũ cạnh mèo', desc: 'Cần câu lông vũ dựng cạnh mèo. Khách cầm lên đung đưa, mèo rình, lắc mông, vồ, khều. Chơi chừng 7 lần vồ là mèo đi ngủ.', delay: '1 phút'},
      {key: 'playCountsOpen', icon: '🎧', title: 'Lượt nghe', short: 'Từ 50 lượt mới hiện số', desc: 'Đếm lượt nghe từng bài (nghe đủ 30 giây, 1 máy 1 lượt mỗi ngày). Bài từ 50 lượt mới hiện số trong danh sách.', delay: '5 phút'},
    ],
  },
]

const FEATURES = FEATURE_GROUPS.flatMap((g) => g.items)

const SEASON_SWITCH: Feature = {key: 'seasonsOpen', icon: '🎄', title: 'Theme theo mùa', short: 'Công tắc tổng, ngày bật tắt ở mục Mùa', desc: 'Công tắc tổng cho trang trí theo mùa. Ngày bắt đầu, kết thúc và từng lớp đặt trong mục Chill · Mùa: đến ngày tự bật, hết ngày tự tắt, không cần deploy. Xem trước không cần bật: ?season=noel, thêm &at=2026-12-24T20:00 để giả giờ. Khách tắt riêng được trong Cài đặt › Không khí.', delay: '1 phút'}
const TET_SWITCH: Feature = {key: 'tetCardOpen', icon: '🧧', title: 'Mướp chúc Tết', short: 'Xin quẻ + thiệp Tết, mở theo mùa Tết: nút 🧧 trong quán + tab trên màn chào', desc: 'Bật là cho phép: tự hiện và tự ẩn theo ngày của mùa Tết trong Chill · Mùa, ngoài mùa thì bật cũng chưa hiện. Khách xin quẻ đầu năm và làm thiệp chúc Tết có Mướp (55 câu chúc, 6 cảnh pixel) rồi gửi link qua Zalo, Messenger, Facebook. Lối vào: tab "Mướp chúc Tết" trên màn chào, nút 🧧 trên thanh trên cùng, Thực đơn › Khác. Tắt công tắc này hoặc tắt mùa Tết thì các lối vào ẩn, link thiệp đã gửi vẫn mở được (nút cuối thiệp thành "Vào quán"). Thử trước không cần bật: /chill?tet=1.', delay: '1 phút'}
const GREET_SWITCH: Feature = {key: 'greetCardOpen', icon: '💌', title: 'Thiệp của Mướp', short: 'Thiệp Giáng sinh 24–26/12, năm mới 31/12–3/1', desc: 'Khách vào quán thấy một tấm thiệp lật được: hình pixel và lời chúc ở mặt trước, thư của Mướp ở mặt sau. Đóng rồi thì 8 tiếng sau mới hiện lại. Tự hiện và tự tắt theo ngày. Xem trước không cần bật: /chill?card=noel, /chill?card=newyear.', delay: '1 phút'}
const LIVE_SWITCH: Feature = {key: 'liveOpen', icon: '🔴', title: 'Huy hiệu LIVE', short: 'Báo buổi live YouTube, lịch ở mục Live', desc: 'Công tắc tổng cho huy hiệu trên thanh trên cùng của quán. Giờ và link đặt trong mục Chill · Live: 24 giờ trước hiện "Live hôm nay 20:00", tới giờ hiện "Đang live", hết giờ tự ẩn. Khách bấm thì nhạc quán tạm dừng và YouTube mở ở tab mới. Thử trước bằng ?live=1 hoặc ?live=soon.', delay: '1 phút'}

const QUEST: Feature = {key: 'questOpen', icon: '☕', title: 'Cả quán cùng pha phin', short: 'Phin của mọi khách cộng vào một con số chung', desc: 'Phin của mọi khách cộng vào một con số chung. Đủ mục tiêu thì cả quán bỏ phiếu chọn thứ được mở khoá tiếp theo.', delay: '30 giây'}

const QUEST_OPTS = [1, 2, 3, 4] as const

const QUEST_FIELDS: (keyof Value)[] = ['questOpen', 'questSeason', 'questTitle', 'questTitleEn', 'questGoal', 'questVoteDays', ...QUEST_OPTS.flatMap((i) => [`questOpt${i}`, `questOpt${i}En`] as const)]
const DIARY_FIELDS: (keyof Value)[] = ['diaryNoteVi', 'diaryNoteEn', 'diaryQuoteEn', 'diaryQuoteVi', 'diaryQuoteBy']

const DEFAULT_MAX = 8

const TABS = [
  {id: 'features', title: 'Cấu hình chung'},
  {id: 'events', title: 'Sự kiện'},
  {id: 'quest', title: 'Thử thách chung'},
  {id: 'diary', title: 'Mẩu giấy hôm nay'},
] as const
type TabId = (typeof TABS)[number]['id']
const TAB_KEY = 'chillSettings.tab'

// Chat mặc định bật (API: open !== false), các tính năng khác mặc định tắt
const isOn = (v: Value, key: FeatureKey) => (key === 'chatOpen' ? v[key] !== false : v[key] === true)

// Giá trị như API /chill hiểu: công tắc theo isOn, chữ rỗng = chưa điền
const norm = (v: Value, field: keyof Value) => {
  if (field.endsWith('Open')) return isOn(v, field as FeatureKey)
  const x = v[field]
  return x === '' ? undefined : x
}

export function ChillSettingsInput(props: ObjectInputProps) {
  const value = (props.value ?? {}) as Value
  const readOnly = Boolean(props.readOnly)
  const put = (field: keyof Value, v: unknown) => props.onChange(v === '' || v === undefined ? unset([field]) : set(v, [field]))

  // So bản đang sửa với bản đã Publish: chỉ khi có bản nháp mới có thể lệch
  const {draft, published} = useEditState('chillSettings', 'chillSettings')
  const pub = (published ?? {}) as Value
  const pending = (field: keyof Value) => Boolean(draft) && norm(value, field) !== norm(pub, field)
  const anyPending = (fields: (keyof Value)[]) => fields.some(pending)

  // Nhớ tab đang mở trên máy này (Studio chỉ chạy phía trình duyệt)
  const [tab, setTab] = useState<TabId>(() => {
    try {
      const saved = localStorage.getItem(TAB_KEY)
      if (TABS.some((t) => t.id === saved)) return saved as TabId
    } catch {}
    return 'features'
  })
  const pick = (id: TabId) => {
    setTab(id)
    try {
      localStorage.setItem(TAB_KEY, id)
    } catch {}
  }

  const events = useEvents()

  const onCount = FEATURES.filter((f) => isOn(value, f.key)).length
  const questOn = isOn(value, 'questOpen')
  const diaryCustom = DIARY_FIELDS.some((f) => value[f])

  const tabStatus: Record<TabId, {text: string; tone: 'positive' | 'default' | 'caution'; pending: boolean}> = {
    features: {text: `${onCount} / ${FEATURES.length} đang bật`, tone: onCount ? 'positive' : 'default', pending: anyPending([...FEATURES.map((f) => f.key), 'groupMaxMembers', 'tripPhins'])},
    events: eventsTabStatus(events, anyPending(['seasonsOpen', 'liveOpen', 'tetCardOpen', 'greetCardOpen'])),
    quest: {text: `${value.questTitle || 'Mùa 1'} · ${questOn ? 'bật' : 'tắt'}`, tone: questOn ? 'positive' : 'default', pending: anyPending(QUEST_FIELDS)},
    diary: {text: diaryCustom ? 'Câu riêng' : 'Tự động', tone: diaryCustom ? 'caution' : 'default', pending: anyPending(DIARY_FIELDS)},
  }

  return (
    <Stack gap={5} paddingBottom={6}>
      <Card borderBottom>
        <TabList gap={1}>
          {TABS.map((t) => (
            <Tab
              key={t.id}
              id={`chill-tab-${t.id}`}
              aria-controls={`chill-panel-${t.id}`}
              selected={tab === t.id}
              onClick={() => pick(t.id)}
              padding={3}
              label={
                <Flex align="center" gap={2}>
                  <Text size={1} weight="medium">
                    {t.title}
                  </Text>
                  <Badge tone={tabStatus[t.id].tone} fontSize={0}>
                    {tabStatus[t.id].text}
                  </Badge>
                  {tabStatus[t.id].pending && <Dot title="Có thay đổi chưa Publish" />}
                </Flex>
              }
            />
          ))}
        </TabList>
      </Card>

      {/* ---------- Tính năng ---------- */}
      <TabPanel id="chill-panel-features" aria-labelledby="chill-tab-features" hidden={tab !== 'features'}>
        <Stack gap={5}>
          <Text size={1} muted style={{lineHeight: 1.5, maxWidth: 560}}>
            Bật / tắt từng phần của /chill. Đổi xong bấm Publish, khách thấy sau thời gian ghi ở mỗi dòng. Bấm vào dòng để đọc mô tả đầy đủ.
          </Text>
          {FEATURE_GROUPS.map((g) => (
            <Stack key={g.title} gap={3}>
              <GroupLabel>{g.title}</GroupLabel>
              <Card radius={3} border overflow="hidden">
                {g.items.map((f, i) => (
                  <FeatureRow key={f.key} f={f} first={i === 0} on={isOn(value, f.key)} pending={pending(f.key)} readOnly={readOnly} onToggle={() => put(f.key, !isOn(value, f.key))}>
                    {f.key === 'tripOpen' && (
                      <Flex align="center" gap={3}>
                        <Stack gap={2} flex={1}>
                          <Flex align="center" gap={2}>
                            <Text size={1} weight="medium">
                              Số phin trong ngày để mèo muốn đi
                            </Text>
                            {pending('tripPhins') && <PendingBadge />}
                          </Flex>
                          <Text size={0} muted>
                            Từ 1 đến 8. Không ảnh hưởng lời mời lúc nghe nhạc 15 phút.
                          </Text>
                        </Stack>
                        <Box style={{width: 72}}>
                          <NumberInput value={value.tripPhins ?? 3} min={1} max={8} readOnly={readOnly} onChange={(n) => put('tripPhins', n)} />
                        </Box>
                      </Flex>
                    )}
                    {f.key === 'groupTableOpen' && (
                      <Flex align="center" gap={3}>
                        <Stack gap={2} flex={1}>
                          <Flex align="center" gap={2}>
                            <Text size={1} weight="medium">
                              Số người tối đa mỗi bàn
                            </Text>
                            {pending('groupMaxMembers') && <PendingBadge />}
                          </Flex>
                          <Text size={0} muted>
                            Bàn có 4 ghế, người thứ 5 trở đi hiện nhãn “+n”. Từ 2 đến 12.
                          </Text>
                        </Stack>
                        <Box style={{width: 72}}>
                          <NumberInput value={value.groupMaxMembers ?? DEFAULT_MAX} min={2} max={12} readOnly={readOnly} onChange={(n) => put('groupMaxMembers', n)} />
                        </Box>
                      </Flex>
                    )}
                  </FeatureRow>
                ))}
              </Card>
            </Stack>
          ))}
        </Stack>
      </TabPanel>

      {/* ---------- Sự kiện ---------- */}
      <TabPanel id="chill-panel-events" aria-labelledby="chill-tab-events" hidden={tab !== 'events'}>
        <Stack gap={5}>
          <Text size={1} muted style={{lineHeight: 1.5, maxWidth: 560}}>
            Những gì chạy theo lịch: đến giờ tự bật, hết giờ tự tắt, không cần deploy. Công tắc tổng ở đây phải bật và Publish thì lịch bên dưới mới có tác dụng.
          </Text>
          <EventGroup
            title="Mùa"
            feature={SEASON_SWITCH}
            on={isOn(value, 'seasonsOpen')}
            pending={pending('seasonsOpen')}
            readOnly={readOnly}
            onToggle={() => put('seasonsOpen', !isOn(value, 'seasonsOpen'))}
            type="chillSeason"
            items={events?.seasons}
            now={events?.now ?? 0}
            newLabel="Thêm mùa"
            empty="Chưa có mùa nào."
            preview={(e) => (e.pack ? `/chill?season=${e.pack}` : '/chill')}
          />
          <EventGroup
            title="Live YouTube"
            feature={LIVE_SWITCH}
            on={isOn(value, 'liveOpen')}
            pending={pending('liveOpen')}
            readOnly={readOnly}
            onToggle={() => put('liveOpen', !isOn(value, 'liveOpen'))}
            type="chillLive"
            items={events?.lives}
            now={events?.now ?? 0}
            newLabel="Thêm buổi live"
            empty="Chưa có buổi live nào."
            preview={() => '/chill?live=soon'}
          />
          <Stack gap={3}>
            <GroupLabel>Thiệp chào</GroupLabel>
            <Card radius={3} border overflow="hidden">
              <FeatureRow f={GREET_SWITCH} first on={isOn(value, 'greetCardOpen')} pending={pending('greetCardOpen')} readOnly={readOnly} onToggle={() => put('greetCardOpen', !isOn(value, 'greetCardOpen'))} />
            </Card>
          </Stack>
          <Stack gap={3}>
            <GroupLabel>Tết</GroupLabel>
            <Card radius={3} border overflow="hidden">
              <FeatureRow f={TET_SWITCH} first on={isOn(value, 'tetCardOpen')} pending={pending('tetCardOpen')} readOnly={readOnly} onToggle={() => put('tetCardOpen', !isOn(value, 'tetCardOpen'))} />
            </Card>
          </Stack>
        </Stack>
      </TabPanel>

      {/* ---------- Thử thách chung ---------- */}
      <TabPanel id="chill-panel-quest" aria-labelledby="chill-tab-quest" hidden={tab !== 'quest'}>
        <Stack gap={5}>
          <Card radius={3} border overflow="hidden">
            <FeatureRow f={QUEST} first on={questOn} pending={pending('questOpen')} readOnly={readOnly} onToggle={() => put('questOpen', !questOn)} />
          </Card>
          {!questOn && (
            <Text size={1} muted style={{lineHeight: 1.5}}>
              Đang tắt: có thể chuẩn bị mùa và lựa chọn trước, khách chỉ thấy khi bật và Publish.
            </Text>
          )}

          <Stack gap={3}>
            <GroupLabel>Mùa</GroupLabel>
            <Card radius={3} border padding={4}>
              <Stack gap={4}>
                <Grid gridTemplateColumns={[1, 3]} gap={3}>
                  <LabeledField label="Mã mùa" pending={pending('questSeason')}>
                    <TextInput value={value.questSeason ?? 'mua-1'} readOnly={readOnly} onChange={(e) => put('questSeason', e.currentTarget.value.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24))} />
                  </LabeledField>
                  <LabeledField label="Mục tiêu (phin)" pending={pending('questGoal')}>
                    <NumberInput value={value.questGoal ?? 100} min={10} max={100000} readOnly={readOnly} onChange={(n) => put('questGoal', n)} />
                  </LabeledField>
                  <LabeledField label="Ngày bỏ phiếu" pending={pending('questVoteDays')}>
                    <NumberInput value={value.questVoteDays ?? 3} min={1} max={14} readOnly={readOnly} onChange={(n) => put('questVoteDays', n)} />
                  </LabeledField>
                </Grid>
                <Grid gridTemplateColumns={[1, 2]} gap={3}>
                  <LabeledField label="Tên mùa" pending={pending('questTitle')}>
                    <TextInput value={value.questTitle ?? ''} placeholder="Mùa 1" readOnly={readOnly} onChange={(e) => put('questTitle', e.currentTarget.value)} />
                  </LabeledField>
                  <LabeledField label="Tên mùa (tiếng Anh)" pending={pending('questTitleEn')}>
                    <TextInput value={value.questTitleEn ?? ''} placeholder="Season 1" readOnly={readOnly} onChange={(e) => put('questTitleEn', e.currentTarget.value)} />
                  </LabeledField>
                </Grid>
                <Card radius={2} padding={3} tone="caution">
                  <Text size={1} style={{lineHeight: 1.5}}>
                    Đổi mã mùa (vd. mua-2) là mở mùa mới: bộ đếm và phiếu bắt đầu lại từ 0.
                  </Text>
                </Card>
              </Stack>
            </Card>
          </Stack>

          <Stack gap={3}>
            <GroupLabel>Lựa chọn bỏ phiếu · cần ít nhất 2</GroupLabel>
            <Card radius={3} border padding={4}>
              <Stack gap={3}>
                <Grid gap={3} style={{gridTemplateColumns: '24px 1fr 1fr'}}>
                  <span />
                  <ColumnLabel>Tiếng Việt</ColumnLabel>
                  <ColumnLabel>Tiếng Anh</ColumnLabel>
                </Grid>
                {QUEST_OPTS.map((i) => (
                  <Grid key={i} gap={3} style={{gridTemplateColumns: '24px 1fr 1fr', alignItems: 'center'}}>
                    <Flex direction="column" align="center" gap={1}>
                      <Text size={1} muted align="center" style={{fontVariantNumeric: 'tabular-nums'}}>
                        {i}
                      </Text>
                      {(pending(`questOpt${i}`) || pending(`questOpt${i}En`)) && <Dot title="Chưa Publish" />}
                    </Flex>
                    <TextInput value={value[`questOpt${i}`] ?? ''} placeholder={i <= 2 ? 'Vd. Mèo học trò' : 'Để trống nếu không cần'} readOnly={readOnly} onChange={(e) => put(`questOpt${i}`, e.currentTarget.value)} />
                    <TextInput value={value[`questOpt${i}En`] ?? ''} placeholder="Trống thì dùng bản tiếng Việt" readOnly={readOnly} onChange={(e) => put(`questOpt${i}En`, e.currentTarget.value)} />
                  </Grid>
                ))}
              </Stack>
            </Card>
          </Stack>
        </Stack>
      </TabPanel>

      {/* ---------- Mẩu giấy hôm nay ---------- */}
      <TabPanel id="chill-panel-diary" aria-labelledby="chill-tab-diary" hidden={tab !== 'diary'}>
        <Stack gap={4}>
          <Text size={1} muted style={{lineHeight: 1.5, maxWidth: 560}}>
            Chữ của quán trong bảng nhật ký. Để trống thì quán tự chọn câu theo ngày; điền vào để thay bằng câu riêng cho dịp đặc biệt.
          </Text>

          <ContentCard
            title="Mẩu giấy của quán"
            custom={Boolean(value.diaryNoteVi || value.diaryNoteEn)}
            pending={anyPending(['diaryNoteVi', 'diaryNoteEn'])}
            readOnly={readOnly}
            onReset={() => props.onChange([unset(['diaryNoteVi']), unset(['diaryNoteEn'])])}
            fields={
              <>
                <Field label="Tiếng Việt" max={140} value={value.diaryNoteVi} readOnly={readOnly} onChange={(v) => put('diaryNoteVi', v)} placeholder="Vd. Tết rồi, quán mở cửa muộn một chút nha" />
                <Field label="Tiếng Anh" max={140} value={value.diaryNoteEn} readOnly={readOnly} onChange={(v) => put('diaryNoteEn', v)} placeholder="Trống thì khách xem tiếng Anh thấy câu tiếng Việt" />
              </>
            }
            preview={
              <Paper>
                <Text size={0} style={{letterSpacing: '0.18em', textTransform: 'uppercase', color: '#9a7b5c'}}>
                  Mẩu giấy của quán
                </Text>
                <Text size={2} style={{color: '#2a1a10', lineHeight: 1.5}}>
                  {value.diaryNoteVi || <Auto />}
                </Text>
                {value.diaryNoteEn && (
                  <Text size={1} style={{color: '#7a6250', lineHeight: 1.5}}>
                    {value.diaryNoteEn}
                  </Text>
                )}
              </Paper>
            }
          />

          <ContentCard
            title="Câu danh ngôn"
            custom={Boolean(value.diaryQuoteEn || value.diaryQuoteVi || value.diaryQuoteBy)}
            pending={anyPending(['diaryQuoteEn', 'diaryQuoteVi', 'diaryQuoteBy'])}
            readOnly={readOnly}
            onReset={() => props.onChange([unset(['diaryQuoteEn']), unset(['diaryQuoteVi']), unset(['diaryQuoteBy'])])}
            fields={
              <>
                <Field label="Tiếng Anh · chữ lớn" max={200} value={value.diaryQuoteEn} readOnly={readOnly} onChange={(v) => put('diaryQuoteEn', v)} placeholder="Vd. Slow is smooth, smooth is fast." />
                <Field label="Tiếng Việt · chữ nhỏ" max={200} value={value.diaryQuoteVi} readOnly={readOnly} onChange={(v) => put('diaryQuoteVi', v)} placeholder="Trống thì chỉ hiện câu tiếng Anh" />
                <Field label="Tác giả" max={60} rows={1} value={value.diaryQuoteBy} readOnly={readOnly} onChange={(v) => put('diaryQuoteBy', v)} placeholder="Vd. Seneca · Confucius · Khổng Tử" />
              </>
            }
            preview={
              <Paper>
                <Text size={3} style={{color: '#2a1a10', fontFamily: 'Georgia, serif', fontStyle: 'italic', lineHeight: 1.35}}>
                  {value.diaryQuoteEn ? `“${value.diaryQuoteEn}”` : <Auto />}
                </Text>
                {value.diaryQuoteVi && (
                  <Text size={1} style={{color: '#7a6250', lineHeight: 1.5}}>
                    {value.diaryQuoteVi}
                  </Text>
                )}
                {value.diaryQuoteBy && (
                  <Text size={1} style={{color: '#9a7b5c'}}>
                    — {value.diaryQuoteBy}
                  </Text>
                )}
              </Paper>
            }
          />
        </Stack>
      </TabPanel>
    </Stack>
  )
}

type EventDoc = {_id: string; title?: string; enabled?: boolean; start?: string; end?: string; pack?: string}
// now: giờ lúc đọc danh sách, để trạng thái không đổi giữa các lần vẽ
type Events = {seasons: EventDoc[]; lives: EventDoc[]; now: number}

const EVENTS_QUERY = `{
  "seasons": *[_type == "chillSeason" && !(_id in path("drafts.**"))] | order(start desc){_id, title, enabled, start, end, pack},
  "lives": *[_type == "chillLive" && !(_id in path("drafts.**"))] | order(start desc)[0...8]{_id, title, enabled, start, end}
}`

// Danh sách mùa, buổi live đã Publish; sửa ở trang khác rồi quay lại vẫn đúng
function useEvents() {
  const client = useClient({apiVersion: '2024-01-01'})
  const [events, setEvents] = useState<Events | null>(null)
  useEffect(() => {
    let alive = true
    const load = () => {
      client.fetch<Omit<Events, 'now'>>(EVENTS_QUERY).then((r) => {
        if (alive) setEvents({...r, now: Date.now()})
      }, () => {})
    }
    load()
    const sub = client.listen('*[_type in ["chillSeason", "chillLive"]]', {}, {visibility: 'query'}).subscribe(load)
    return () => {
      alive = false
      sub.unsubscribe()
    }
  }, [client])
  return events
}

type EventState = 'off' | 'running' | 'next' | 'past' | 'unset'

function eventState(e: EventDoc, now: number): EventState {
  if (!e.start || !e.end) return 'unset'
  if (e.enabled === false) return 'off'
  if (now < Date.parse(e.start)) return 'next'
  return now < Date.parse(e.end) ? 'running' : 'past'
}

const STATE_BADGE: Record<EventState, {text: string; tone: 'positive' | 'primary' | 'default' | 'caution'}> = {
  running: {text: 'Đang chạy', tone: 'positive'},
  next: {text: 'Sắp tới', tone: 'primary'},
  past: {text: 'Đã qua', tone: 'default'},
  off: {text: 'Đã tắt', tone: 'caution'},
  unset: {text: 'Thiếu ngày', tone: 'caution'},
}

function eventsTabStatus(events: Events | null, pendingAny: boolean): {text: string; tone: 'positive' | 'default' | 'caution'; pending: boolean} {
  const all = events ? [...events.seasons, ...events.lives] : []
  const now = events?.now ?? 0
  const running = all.filter((e) => eventState(e, now) === 'running').length
  const next = all.filter((e) => eventState(e, now) === 'next').length
  if (running) return {text: `${running} đang chạy`, tone: 'positive', pending: pendingAny}
  return {text: next ? `${next} sắp tới` : 'Chưa có lịch', tone: 'default', pending: pendingAny}
}

const dayTime = (iso?: string) => (iso ? new Date(iso).toLocaleString('vi-VN', {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'}) : '—')

// Một loại sự kiện: công tắc tổng + các mục theo lịch
function EventGroup({
  title,
  feature,
  on,
  pending,
  readOnly,
  onToggle,
  type,
  items,
  now,
  newLabel,
  empty,
  preview,
}: {
  title: string
  feature: Feature
  on: boolean
  pending: boolean
  readOnly: boolean
  onToggle: () => void
  type: 'chillSeason' | 'chillLive'
  items: EventDoc[] | undefined
  now: number
  newLabel: string
  empty: string
  preview: (e: EventDoc) => string
}) {
  return (
    <Stack gap={3}>
      <GroupLabel>{title}</GroupLabel>
      <Card radius={3} border overflow="hidden">
        <FeatureRow f={feature} first on={on} pending={pending} readOnly={readOnly} onToggle={onToggle} />
        {!on && (items?.length ?? 0) > 0 && (
          <Card borderTop padding={3} paddingX={4} tone="caution">
            <Text size={1} style={{lineHeight: 1.5}}>
              Công tắc tổng đang tắt: khách chưa thấy các mục bên dưới, kể cả khi đến giờ.
            </Text>
          </Card>
        )}
        {items?.map((e) => {
          const badge = STATE_BADGE[eventState(e, now)]
          return (
            <Card key={e._id} borderTop padding={3} paddingX={4}>
              <Flex align="center" gap={3} wrap="wrap">
                <Stack gap={2} flex={1} style={{minWidth: 200}}>
                  <Text size={1} weight="semibold" textOverflow="ellipsis">
                    {e.title || 'Chưa đặt tên'}
                  </Text>
                  <Text size={1} muted style={{fontVariantNumeric: 'tabular-nums'}}>
                    {dayTime(e.start)} → {dayTime(e.end)}
                  </Text>
                </Stack>
                <Badge tone={badge.tone} fontSize={0}>
                  {badge.text}
                </Badge>
                <Button as="a" href={preview(e)} target="_blank" rel="noreferrer" mode="bleed" fontSize={1} padding={2} text="Xem trước" />
                <Button as={IntentLink} {...{intent: 'edit', params: {id: e._id, type}}} mode="ghost" fontSize={1} padding={2} text="Sửa" />
              </Flex>
            </Card>
          )
        })}
        {items && items.length === 0 && (
          <Card borderTop padding={3} paddingX={4}>
            <Text size={1} muted>
              {empty}
            </Text>
          </Card>
        )}
        <Card borderTop padding={3} paddingX={4}>
          <Button as={IntentLink} {...{intent: 'create', params: {type}}} mode="ghost" fontSize={1} padding={2} text={newLabel} />
        </Card>
      </Card>
    </Stack>
  )
}

// Một hàng công tắc: bấm vào hàng (ngoài công tắc) để mở / đóng mô tả đầy đủ
function FeatureRow({
  f,
  first,
  on,
  pending,
  readOnly,
  onToggle,
  children,
}: {
  f: Feature
  first: boolean
  on: boolean
  pending: boolean
  readOnly: boolean
  onToggle: () => void
  children?: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <Card borderTop={!first} padding={3} paddingX={4}>
      <Stack gap={3}>
        <Flex align="center" gap={3}>
          <Flex
            align="center"
            gap={3}
            flex={1}
            role="button"
            tabIndex={0}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setOpen((o) => !o)
              }
            }}
            style={{cursor: 'pointer', minWidth: 0}}
          >
            <Box style={{width: 24, textAlign: 'center', flex: 'none'}}>
              <Text size={2}>{f.icon}</Text>
            </Box>
            <Stack gap={2} flex={1} style={{minWidth: 0}}>
              <Text size={1} weight="semibold">
                {f.title}
              </Text>
              <Text size={1} muted textOverflow="ellipsis">
                {f.short} · {f.delay}
              </Text>
            </Stack>
          </Flex>
          {pending && <PendingBadge />}
          <Status on={on} />
          <Switch checked={on} disabled={readOnly} aria-label={`${on ? 'Tắt' : 'Bật'} ${f.title}`} onChange={onToggle} />
        </Flex>
        {open && (
          <Box paddingLeft={6}>
            <Text size={1} muted style={{lineHeight: 1.5}}>
              {f.desc}
            </Text>
          </Box>
        )}
        {on && children && (
          <Card marginLeft={6} radius={2} padding={3} border tone="transparent">
            {children}
          </Card>
        )}
      </Stack>
    </Card>
  )
}

// Chấm + chữ Bật / Tắt: màu cộng hình, đọc được cả khi không phân biệt màu
function Status({on}: {on: boolean}) {
  return (
    <Flex align="center" gap={2} style={{width: 44, flex: 'none'}}>
      <span
        style={{
          width: 7,
          height: 7,
          borderRadius: '50%',
          boxSizing: 'border-box',
          border: '1.5px solid',
          borderColor: on ? 'var(--card-badge-positive-dot-color, #3dbb7a)' : 'var(--card-muted-fg-color)',
          background: on ? 'var(--card-badge-positive-dot-color, #3dbb7a)' : 'transparent',
        }}
      />
      <Text size={1} weight="medium" style={{color: on ? 'var(--card-badge-positive-fg-color, #3dbb7a)' : undefined}} muted={!on}>
        {on ? 'Bật' : 'Tắt'}
      </Text>
    </Flex>
  )
}

function PendingBadge() {
  return (
    <Badge tone="caution" fontSize={0}>
      chưa Publish
    </Badge>
  )
}

function Dot({title}: {title: string}) {
  return <span title={title} aria-label={title} style={{width: 7, height: 7, borderRadius: '50%', background: 'var(--card-badge-caution-dot-color, #e3a63a)', flex: 'none', display: 'inline-block'}} />
}

function GroupLabel({children}: {children: React.ReactNode}) {
  return (
    <Text size={0} muted weight="semibold" style={{letterSpacing: '0.12em', textTransform: 'uppercase'}}>
      {children}
    </Text>
  )
}

function ColumnLabel({children}: {children: React.ReactNode}) {
  return (
    <Text size={0} muted weight="medium" style={{letterSpacing: '0.08em', textTransform: 'uppercase'}}>
      {children}
    </Text>
  )
}

function LabeledField({label, pending, children}: {label: string; pending: boolean; children: React.ReactNode}) {
  return (
    <Stack gap={2}>
      <Flex align="center" gap={2}>
        <Text size={1} weight="medium">
          {label}
        </Text>
        {pending && <Dot title="Chưa Publish" />}
      </Flex>
      {children}
    </Stack>
  )
}

// Ô số: giữ trong khoảng min–max như validation của schema
function NumberInput({value, min, max, readOnly, onChange}: {value: number; min: number; max: number; readOnly: boolean; onChange: (n: number) => void}) {
  return (
    <TextInput
      type="number"
      min={min}
      max={max}
      readOnly={readOnly}
      value={String(value)}
      onChange={(e) => {
        const n = Math.round(Number(e.currentTarget.value))
        if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)))
      }}
    />
  )
}

function ContentCard({
  title,
  custom,
  pending,
  readOnly,
  onReset,
  fields,
  preview,
}: {
  title: string
  custom: boolean
  pending: boolean
  readOnly: boolean
  onReset: () => void
  fields: React.ReactNode
  preview: React.ReactNode
}) {
  return (
    <Card radius={3} border padding={4}>
      <Stack gap={4}>
        <Flex align="center" gap={2} wrap="wrap">
          <Text size={2} weight="semibold">
            {title}
          </Text>
          <Badge tone={custom ? 'caution' : 'default'} fontSize={0}>
            {custom ? 'Câu riêng · nhớ xoá khi hết dịp' : 'Tự động theo ngày'}
          </Badge>
          {pending && <PendingBadge />}
          <Box flex={1} />
          {custom && <Button mode="ghost" fontSize={1} padding={2} text="Về câu tự động" disabled={readOnly} onClick={onReset} />}
        </Flex>
        <Grid gridTemplateColumns={[1, 1, 2]} gap={4}>
          <Stack gap={4}>{fields}</Stack>
          <Stack gap={2}>
            <Text size={0} muted weight="medium" style={{letterSpacing: '0.12em', textTransform: 'uppercase'}}>
              Xem trước
            </Text>
            {preview}
          </Stack>
        </Grid>
      </Stack>
    </Card>
  )
}

function Field({
  label,
  max,
  value,
  onChange,
  placeholder,
  readOnly,
  rows = 2,
}: {
  label: string
  max: number
  value: string | undefined
  onChange: (v: string) => void
  placeholder: string
  readOnly: boolean
  rows?: number
}) {
  const length = value?.length ?? 0
  return (
    <Stack gap={2}>
      <Flex align="center" justify="space-between">
        <Text size={1} weight="medium">
          {label}
        </Text>
        <Text size={0} muted style={{color: length > max ? 'var(--card-badge-critical-fg-color, #e5484d)' : undefined}}>
          {length} / {max}
        </Text>
      </Flex>
      {rows === 1 ? (
        <TextInput value={value ?? ''} placeholder={placeholder} readOnly={readOnly} onChange={(e) => onChange(e.currentTarget.value)} />
      ) : (
        <TextArea rows={rows} value={value ?? ''} placeholder={placeholder} readOnly={readOnly} onChange={(e) => onChange(e.currentTarget.value)} style={{resize: 'vertical'}} />
      )}
    </Stack>
  )
}

// Giấy kem như mẩu giấy trên /chill
function Paper({children}: {children: React.ReactNode}) {
  return (
    <div
      style={{
        background: '#fbf1d2',
        borderRadius: 4,
        padding: '18px 18px 16px',
        boxShadow: '0 10px 24px -12px rgba(0,0,0,0.6)',
        transform: 'rotate(-0.6deg)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        minHeight: 120,
      }}
    >
      {children}
    </div>
  )
}

function Auto() {
  return <span style={{color: '#9a7b5c', fontStyle: 'italic'}}>Câu tự động của hôm nay</span>
}
