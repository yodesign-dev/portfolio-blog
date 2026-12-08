// 55 câu chúc Tết Đinh Mùi 2027 (bản 2, duyệt 04/12/2026).
// Nguồn: ~/Developer/Article/thiep-tet-2027/cau-chuc.md — sửa câu ở đó rồi sinh lại file này.
// id nằm trong link thiệp (?c=ny6): KHÔNG đổi id của câu đã phát hành, chỉ thêm câu mới với số mới.

export type TetGroup = 'gia-dinh' | 'nguoi-yeu' | 'ban-be' | 'dong-nghiep' | 'anh-em'
export type TetWish = {id: string; group: TetGroup; tone: 'warm' | 'fun'; text: string}

export const TET_GROUPS: {id: TetGroup; label: string; hint: string}[] = [
  {id: 'gia-dinh', label: 'Gia đình', hint: 'Ông bà, bố mẹ'},
  {id: 'nguoi-yeu', label: 'Người yêu', hint: 'Người thương'},
  {id: 'ban-be', label: 'Bạn bè', hint: 'Bạn thân, hội bạn'},
  {id: 'anh-em', label: 'Anh em', hint: 'Anh chị em ruột'},
  {id: 'dong-nghiep', label: 'Đồng nghiệp', hint: 'Sếp, cả team'},
]

export const TET_WISHES: TetWish[] = [
  {id: "gd1", group: "gia-dinh", tone: "warm", text: "Con chúc bố mẹ năm mới mạnh khỏe, ngủ ngon, sáng nào cũng có ấm trà nóng và con cháu ríu rít quanh nhà."},
  {id: "gd2", group: "gia-dinh", tone: "warm", text: "Năm Dê này con chỉ mong bố mẹ cười nhiều hơn lo. Còn việc lo, để con lo."},
  {id: "gd3", group: "gia-dinh", tone: "warm", text: "Con chúc bố mẹ một năm bình an, mọi việc dễ dàng, và năm nào cũng được ngồi chung mâm cơm tất niên đông đủ."},
  {id: "gd4", group: "gia-dinh", tone: "warm", text: "Con đi xa cả năm, Tết này về chỉ muốn chúc bố mẹ một câu thôi: bố mẹ khỏe là cả nhà vui."},
  {id: "gd5", group: "gia-dinh", tone: "warm", text: "Cháu chúc ông bà năm mới sống lâu trăm tuổi, đi chợ hoa vẫn nhanh chân, kể chuyện ngày xưa vẫn nhớ từng chi tiết."},
  {id: "gd6", group: "gia-dinh", tone: "warm", text: "Cháu chúc ông bà một năm thật khỏe, vườn nhà ra nhiều hoa, và Tết nào cũng đông đủ con cháu về thăm."},
  {id: "gd7", group: "gia-dinh", tone: "fun", text: "Con chúc bố mẹ năm mới vui khỏe. Tết này rửa bát để con, bố mẹ chỉ việc ngồi khen ngon."},
  {id: "gd8", group: "gia-dinh", tone: "warm", text: "Năm mới con chúc bố mẹ bớt lo cho con một chút, để dành thời gian đi chơi, đi dạo, đi uống trà với bạn bè."},
  {id: "gd9", group: "gia-dinh", tone: "fun", text: "Con chúc mẹ năm mới bớt việc bếp núc, chúc bố bớt thức khuya xem thời sự, chúc cả nhà mình một năm thật yên."},
  {id: "gd10", group: "gia-dinh", tone: "warm", text: "Cháu chúc ông bà năm Đinh Mùi vạn sự như ý, ăn ngon ngủ kỹ, con cháu đề huề."},
  {id: "gd11", group: "gia-dinh", tone: "warm", text: "Chúc cả nhà mình năm mới mạnh khỏe, bình an. Có chuyện gì cũng ngồi xuống nói với nhau một câu, vậy là đủ."},
  {id: "ny1", group: "nguoi-yeu", tone: "warm", text: "Năm mới, mình vẫn chọn nhau nha. Năm Dê này đi đâu cũng có nhau là được."},
  {id: "ny2", group: "nguoi-yeu", tone: "warm", text: "Anh chúc em năm mới bình an, cười thật nhiều, và việc gì khó thì cứ để anh gánh một nửa."},
  {id: "ny3", group: "nguoi-yeu", tone: "warm", text: "Em chúc anh năm mới bớt bận, bớt mệt, và dành cho em một buổi chiều thật lười ở quán quen."},
  {id: "ny4", group: "nguoi-yeu", tone: "warm", text: "Năm cũ cảm ơn cậu đã ở cạnh mình. Năm mới, mình xin thêm ba trăm sáu mươi lăm ngày nữa."},
  {id: "ny5", group: "nguoi-yeu", tone: "warm", text: "Anh không giỏi nói lời hay, chỉ mong năm nay em ăn ngon, ngủ đủ, và lúc nào quay sang cũng thấy anh."},
  {id: "ny6", group: "nguoi-yeu", tone: "fun", text: "Em chúc anh một năm mọi việc dê dàng. Còn việc khó nhất là nhớ em, em cho phép anh làm mỗi ngày."},
  {id: "ny7", group: "nguoi-yeu", tone: "warm", text: "Chúc người thương năm mới bình yên. Giao thừa này dù gần hay xa, mình vẫn đếm ngược cùng nhau."},
  {id: "ny8", group: "nguoi-yeu", tone: "fun", text: "Năm mới anh chúc em ăn gì cũng ngon. Còn ăn gì thì để anh chọn, đỡ phải nghe em nói tùy."},
  {id: "ny9", group: "nguoi-yeu", tone: "warm", text: "Em chúc anh năm Đinh Mùi sức khỏe dồi dào, công việc suôn sẻ, và trái tim thì vẫn ở chỗ cũ, cạnh em."},
  {id: "ny10", group: "nguoi-yeu", tone: "warm", text: "Mình chúc cậu năm mới thật nhiều niềm vui nhỏ: một ly cà phê ngon, một bài nhạc hay, và một người luôn chờ cậu về."},
  {id: "ny11", group: "nguoi-yeu", tone: "fun", text: "Em chúc anh năm mới trả lời tin nhắn nhanh như hồi mới quen, đừng xem rồi để đó nữa nha."},
  {id: "bb1", group: "ban-be", tone: "fun", text: "Mình chúc bạn năm mới mọi việc dê dàng: việc khó tự xong, việc dễ xong trước giờ hẹn."},
  {id: "bb2", group: "ban-be", tone: "fun", text: "Tao chúc mày năm mới khỏe như vâm, vui vẻ, đi đâu cũng tới đúng giờ, đừng \"tới liền\" nữa."},
  {id: "bb3", group: "ban-be", tone: "warm", text: "Tớ chúc cậu một năm thật nhẹ nhàng: nắng vừa đủ, mưa vừa đủ, và ngày nào cũng có lý do để cười."},
  {id: "bb4", group: "ban-be", tone: "fun", text: "Năm mới chúc hội mình vẫn đông đủ, vẫn ồn ào, vẫn cãi nhau chọn quán rồi cuối cùng vẫn đi ăn lẩu."},
  {id: "bb5", group: "ban-be", tone: "fun", text: "Mình chúc bạn năm Dê vững như dê leo núi: dốc nào cũng qua, đỉnh nào cũng tới."},
  {id: "bb6", group: "ban-be", tone: "fun", text: "Tao chúc mày năm mới tiền vào như nước, tiền ra nhỏ giọt như phin cà phê."},
  {id: "bb7", group: "ban-be", tone: "warm", text: "Tớ chúc cậu năm mới ngủ đủ giấc, ăn đúng bữa, và có một góc quen để ngồi một mình mà không thấy cô đơn."},
  {id: "bb8", group: "ban-be", tone: "warm", text: "Năm mới chúc bạn bớt lướt điện thoại lúc nửa đêm, thêm những buổi cà phê thật lâu với bạn bè."},
  {id: "bb9", group: "ban-be", tone: "warm", text: "Mình chúc bạn một năm toàn chuyện vui để kể. Còn chuyện buồn thì cứ nhắn mình, mình nghe."},
  {id: "bb10", group: "ban-be", tone: "fun", text: "Tao chúc mày năm nay đi đâu cũng gặp người tốt, làm gì cũng gặp may, gọi trà sữa lần nào cũng được thêm trân châu."},
  {id: "bb11", group: "ban-be", tone: "warm", text: "Đầu năm hẹn bạn một ly cà phê. Ngồi lâu cũng được, im lặng cũng được, miễn là ngồi cùng nhau."},
  {id: "dn1", group: "dong-nghiep", tone: "warm", text: "Em chúc anh chị năm mới sức khỏe dồi dào, công việc hanh thông, dự án nào cũng chốt đúng hạn mà không phải thức khuya."},
  {id: "dn2", group: "dong-nghiep", tone: "fun", text: "Mình chúc cả nhà năm mới deadline biết tự lùi, cuộc họp biết tự ngắn, và tin nhắn sau giờ làm biết tự im."},
  {id: "dn3", group: "dong-nghiep", tone: "warm", text: "Em chúc anh năm Đinh Mùi mọi việc dễ dàng, kế hoạch nào cũng suôn sẻ, và Tết này được nghỉ trọn vẹn, không ai gọi."},
  {id: "dn4", group: "dong-nghiep", tone: "warm", text: "Em chúc chị năm mới an khang, dẫn cả team đi thật xa, và vẫn giữ được nụ cười lúc năm giờ chiều thứ Sáu."},
  {id: "dn5", group: "dong-nghiep", tone: "warm", text: "Chị chúc em năm mới học được nhiều, làm được nhiều, và biết tắt máy đúng giờ để về với những người thương."},
  {id: "dn6", group: "dong-nghiep", tone: "fun", text: "Anh chúc em năm mới công việc thuận lợi, ý tưởng nào cũng được duyệt ngay vòng đầu."},
  {id: "dn7", group: "dong-nghiep", tone: "fun", text: "Mình chúc cả team một năm làm việc vui như ngày tất niên, và mùng sáu đi làm lại nhẹ nhàng như chưa từng nghỉ."},
  {id: "dn8", group: "dong-nghiep", tone: "warm", text: "Năm mới chúc mọi người bàn làm việc gọn, đầu óc thoáng, và ly cà phê buổi sáng luôn đủ đậm."},
  {id: "dn9", group: "dong-nghiep", tone: "fun", text: "Em chúc anh chị một năm không có email khẩn lúc nửa đêm, chỉ có tin vui lúc chín giờ sáng."},
  {id: "dn10", group: "dong-nghiep", tone: "fun", text: "Mình chúc cả nhà năm Dê sức bền như dê, leo dốc chỉ tiêu nhẹ tênh, về đích còn dư sức đi chơi."},
  {id: "dn11", group: "dong-nghiep", tone: "warm", text: "Cảm ơn mọi người một năm đã cùng nhau đi qua bao nhiêu cuộc họp. Năm mới, mong mình vẫn là một team thật tốt."},
  {id: "ae1", group: "anh-em", tone: "fun", text: "Em chúc anh năm mới sức khỏe, công việc suôn sẻ, và bớt bắt nạt em lại một chút nha."},
  {id: "ae2", group: "anh-em", tone: "warm", text: "Em chúc chị năm mới vui hơn, khỏe hơn, và vẫn là người đầu tiên em gọi mỗi lần có chuyện."},
  {id: "ae3", group: "anh-em", tone: "warm", text: "Anh chúc em năm mới học hành, làm việc gì cũng thuận. Có chuyện gì cứ về nhà, anh vẫn ở đây."},
  {id: "ae4", group: "anh-em", tone: "warm", text: "Chị chúc em một năm thật bình an. Đi xa nhớ ăn uống đầy đủ, nhớ gọi về cho bố mẹ."},
  {id: "ae5", group: "anh-em", tone: "fun", text: "Năm mới chúc anh em mình vẫn tranh nhau miếng bánh chưng ngon nhất, như hồi còn nhỏ."},
  {id: "ae6", group: "anh-em", tone: "warm", text: "Em chúc anh chị năm Đinh Mùi vạn sự như ý, nhà cửa ấm êm, Tết nào cũng về đủ mặt."},
  {id: "ae7", group: "anh-em", tone: "warm", text: "Anh chúc em năm Dê mọi việc dễ dàng, đường nào cũng thẳng, đi đâu cũng được người quý."},
  {id: "ae8", group: "anh-em", tone: "warm", text: "Chị chúc em năm mới bớt thức khuya, bớt cà phê sau mười giờ tối, và vui nhiều hơn năm cũ."},
  {id: "ae9", group: "anh-em", tone: "fun", text: "Em chúc anh năm mới làm gì cũng thành. Còn lì xì cho em thì năm nay nhớ tăng nhẹ."},
  {id: "ae10", group: "anh-em", tone: "warm", text: "Dù năm nay mỗi đứa một nơi, chúc anh chị em mình vẫn chung một nồi bánh chưng, chung một mâm cơm, chung một nhà."},
  {id: "ae11", group: "anh-em", tone: "warm", text: "Em chúc chị năm mới mọi điều tốt đẹp, và cảm ơn chị một năm qua đã lo cho cả nhà nhiều hơn chị kể."},
]

export const wishById = (id: string | null | undefined): TetWish | undefined => TET_WISHES.find((w) => w.id === id)
export const wishesOf = (group: TetGroup) => TET_WISHES.filter((w) => w.group === group)
