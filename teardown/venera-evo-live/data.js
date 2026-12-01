// Data for the Venera evolution page. Every number: teardown/venera-evo-shared/FACTS.md (sections in brackets).

// the generations (§0, §2); `model` is a key of BUILDERS in scripts/crafts/venera-landers.mjs (null = no lander)
export const GENS = [
  {
    id: '1VA', years: '1961', flights: 'Venera 1 + 1 chiếc kẹt quỹ đạo', model: null,
    name: '1VA — bay thẳng tới, không có tàu đổ bộ',
    spec: [['Tàu đổ bộ', 'không có (cả tàu định đâm vào Sao Kim, mang huy hiệu quả cầu)']],
    broke: 'Cửa chắn nhiệt chạy bằng mô-tơ hỏng, cảm biến Mặt Trời nằm ngoài khoang kín bị quá nóng → mất định hướng, mất liên lạc sau ngày 17/2/1961. Chiếc còn lại kẹt ở quỹ đạo Trái Đất vì một bộ biến áp không được thiết kế để chạy trong chân không.',
    fix: '2MV đưa mọi cảm biến định hướng vào trong thân kín, sau một vòm thạch anh; cửa chắn nhiệt thay bằng các vòm tản nhiệt.',
  },
  {
    id: '3MV', years: '1962–1965', flights: '2MV ×3, 3MV ×6 (Zond 1, Venera 2, Venera 3…)', model: '3MV',
    name: '2MV / 3MV — quả cầu 0,9 m làm để nổi trên biển',
    spec: [['Kích thước', 'cầu Ø 0,9 m'], ['Khối lượng', '≈ 300 kg (285–370 kg tuỳ chiếc)'], ['Thiết kế chịu', '1,5–5 atm, 57–77 °C'], ['Làm mát', 'bằng amoniac'], ['Nguồn điện', 'pin hoá học (pin mặt trời chỉ ở thân tàu mẹ)'], ['Dù', '3 tầng']],
    broke: 'Người ta còn nghĩ Sao Kim có thể có biển: khoang được làm để nổi, có công tắc thuỷ ngân đo sóng. Ba chiếc đầu kẹt ở quỹ đạo vì tầng Blok L. Zond 1 nứt kính cảm biến → rò khí → máy phát phóng điện. Venera 2 và 3 quá nóng vì 40 phần tử tản nhiệt hỏng. Venera 3 rơi xuống Sao Kim ngày 1/3/1966 — vật thể đầu tiên chạm tới một hành tinh khác — nhưng đã chết từ trước.',
    fix: 'Lavochkin tiếp quản: xây buồng thử nhiệt–chân không (1/1967), dùng chính chảo ăng-ten lớn làm bộ tản nhiệt. Một máy ly tâm 500 g phá nát phần trong của một khoang thử — các khoang đời đầu có lẽ không bao giờ có cơ hội.',
  },
  {
    id: 'V-67', years: '1967', flights: 'Venera 4 (+ Kosmos 167 kẹt quỹ đạo)', model: 'V-67',
    name: 'V-67 — lần đầu đo bên trong khí quyển một hành tinh khác',
    spec: [['Kích thước', 'Ø 1,03 m, 2 khoang, nắp phẳng'], ['Khối lượng', '383 kg'], ['Vỏ', 'hợp kim nhôm–magiê AMg-6'], ['Thiết kế chịu', 'dự kiến ~10 atm (vỏ ~20 atm) ⚠'], ['Quá tải', '300 g'], ['Dù', '2,2 m² + 55 m²'], ['Pin', '≈ 100 phút']],
    broke: 'Treo dưới dù 55 m² suốt 93 phút, đo được không khí hơn 90% là CO₂ (không phải nitơ). Im lặng ở độ cao khoảng 25 km, khoảng 18 atm — có thể bị bóp méo, hoặc cạn pin. Máy đo độ cao báo "26 km" nhưng thực ra là 26 + 30 km: lời tuyên bố "đã chạm đất" bị rút lại sau Mariner 5.',
    fix: 'V-69: vỏ gia cố chịu 25 atm (thêm 27 kg kết cấu), dù thu nhỏ còn 1,9 + 12 m² để rơi nhanh hơn, phong vũ biểu dải rộng hơn.',
  },
  {
    id: 'V-69', years: '1969', flights: 'Venera 5, Venera 6', model: 'V-69',
    name: 'V-69 — rơi nhanh hơn để xuống sâu hơn',
    spec: [['Kích thước', 'Ø 1,03 m (vỏ V-67 gia cố)'], ['Khối lượng', '405–410 kg'], ['Thiết kế chịu', '25 atm, 450 g'], ['Dù', '1,9 m² + 12 m²'], ['Đo', '6 phong vũ biểu 3 dải, 3 nhiệt kế']],
    broke: 'Lúc này đã biết mặt đất có 75–100 atm, nên Venera 5 và 6 không định hạ cánh: chỉ cố xuống thật sâu trước khi vỏ 25 atm chịu không nổi. Cả hai vỡ ở khoảng 27 atm, độ cao ~18 km, sau 51–52,5 phút. Nhiệt độ bên trong chỉ tăng 13 → 28 °C: chết vì bị ép, không phải vì nóng.',
    fix: 'V-70: bỏ hẳn vỏ nhôm, làm quả cầu titan chịu 180 atm, một dù nhỏ 2,8 m² buộc thắt.',
  },
  {
    id: 'V-70', years: '1970', flights: 'Venera 7 (+ Kosmos 359 kẹt quỹ đạo)', model: 'V-70',
    name: 'V-70 — các kỹ sư thôi tin dự đoán',
    spec: [['Kích thước', 'dáng quả trứng ~1,0 × 1,1 m (MÔ HÌNH)'], ['Khối lượng', '490–500 kg'], ['Vỏ', 'cầu titan VT-6, 2 nửa dập'], ['Thiết kế chịu', '180 atm'], ['Dù', '1 dù nón 2,8 m², dây thắt chảy ở 200 °C'], ['Làm lạnh trước', '−8 °C']],
    broke: 'Babakin và Perminov tự đặt mức 180 atm, gấp đôi dự đoán. Venera 7 hạ cánh mềm ngày 15/12/1970 — lần đầu trên một hành tinh khác — nhưng rất chật vật: dù hỏng giữa chừng, chạm đất 16–17 m/s, đổ nghiêng, bộ chuyển mạch hỏng (chỉ gửi nhiệt độ), 23 phút tín hiệu chỉ còn khoảng 3%.',
    fix: 'V-72: biết áp suất thật (~90 atm) nên hạ vỏ xuống 105 atm, dùng khối lượng dư cho khoa học, thêm ăng-ten thứ hai bật ra được phòng khi tàu đổ nghiêng.',
  },
  {
    id: 'V-72', years: '1972', flights: 'Venera 8 (+ Kosmos 482 kẹt quỹ đạo)', model: 'V-72',
    name: 'V-72 — tiêu phần dư an toàn vào khoa học',
    spec: [['Khối lượng', '495 kg'], ['Thiết kế chịu', '105 atm, 493 °C'], ['Vỏ titan', 'thành 25 → 12 mm (nguồn phụ)'], ['Giữ nhiệt', 'muối lithi nitrat ngậm nước (chảy ở 30 °C)'], ['Ăng-ten', 'xoắn hình nón + đĩa bật ra'], ['Mới', '2 quang kế, phổ kế gamma, máy đo amoniac']],
    broke: 'Venera 8 hạ cánh ban ngày ngày 22/7/1972 và sống 50 phút 11 giây trên mặt đất. Quang kế cho thấy ánh sáng xuyên được tới mặt đất. Chiếc song sinh (Kosmos 482) kẹt quỹ đạo vì hỏng bộ hẹn giờ; khoang của nó rơi về Trái Đất ngày 10/5/2025.',
    fix: 'Có ánh sáng → đáng mang máy ảnh. Máy ảnh cần băng thông → cần vệ tinh chuyển tiếp trên đầu → tàu nặng gấp 5 lần → phóng bằng Proton: thế hệ 4V.',
  },
  {
    id: '4V-1', years: '1975', flights: 'Venera 9, Venera 10', model: '4V-1',
    name: '4V-1 — Proton, quả cầu 2,4 m và những bức ảnh đầu tiên',
    spec: [['Quả cầu bảo vệ', 'Ø 2,4 m, 1.560 kg'], ['Tàu đổ bộ', '660 kg, cao 2,0 m'], ['Vỏ', 'cầu titan ~0,8 m, gioăng sợi vàng'], ['Thiết kế chịu', '10 MPa ≈ 99 atm'], ['Hãm', 'đĩa 2,1 m + vòng đệm rỗng hình xuyến'], ['Dù', '3 tán, tổng 180 m², cắt ở ~50 km'], ['Đèn', '4 đèn halogen "phòng khi tối"']],
    broke: 'Venera 9 gửi về những bức ảnh đầu tiên từ bề mặt một hành tinh khác (53 phút), Venera 10 sống 65 phút. Nhưng mỗi chiếc có một nắp ống kính không bật ra → chỉ được nửa toàn cảnh. Bên dưới mây, tàu cắt dù và rơi gần một giờ chỉ nhờ chiếc đĩa như vành mũ, chạm đất ~7 m/s.',
    fix: 'Thiết kế lại nắp ống kính; bỏ đèn halogen vì mặt đất đủ sáng; thêm khoan lấy mẫu, máy đo sét, sắc ký khí. Bay ngang qua thay vì vào quỹ đạo (cửa sổ phóng 1978 tốn năng lượng hơn).',
  },
  {
    id: '4V-1b', years: '1978', flights: 'Venera 11, Venera 12', model: '4V-1b',
    name: '4V-1 (1978) — nhiều máy hơn, và mọi nắp đều kẹt',
    spec: [['Tàu đổ bộ', '750 kg'], ['Dù', '1,4 → 6 → 24 m² (thay 3 tán 180 m²)'], ['Máy ảnh', 'chụp được màu, 252 × 1000 điểm'], ['Mới', 'khoan VB01, PrOP-V, Groza đo sét, sắc ký Sigma'], ['Sống trên mặt đất', '95 phút / 110 phút']],
    broke: 'Không có tấm ảnh nào: tất cả nắp ống kính đều kẹt — một lớp kín hình thành dưới nắp, áp suất không cân bằng được nên "nhiều tấn" lực đè giữ nắp lại. Gioăng của đường chuyển mẫu đất bị rò, mẫu không tới được máy phân tích; quạt trong tàu hỏng từ lúc bay.',
    fix: '4V-1M: 78 lần thử bật nắp ở 450 °C, thêm vành răng cưa quanh vòng hạ cánh chống xoay, khoan mới VB02.',
  },
  {
    id: '4V-1M', years: '1981', flights: 'Venera 13, Venera 14', model: '4V-1M',
    name: '4V-1M — ảnh màu và mẫu đất',
    spec: [['Tàu đổ bộ', '750–760 kg'], ['Mới', 'vành răng cưa chống xoay, khoan VB02, máy ảnh màu'], ['Chạm đất', '7,5 m/s'], ['Sống trên mặt đất', '127 phút / 57 phút']],
    broke: 'Mọi máy ảnh trên cả hai tàu đều chạy: những bức toàn cảnh màu đầu tiên của Sao Kim, khoan lấy và phân tích được đất. Trục trặc nhỏ: trên Venera 14, một nắp ống kính rơi đúng chỗ đầu đo PrOP-V cắm xuống, nên nó đo… cái nắp.',
    fix: 'Hai chiếc 4V-1 cuối cùng không mang tàu đổ bộ: chỗ đó dành cho một radar vẽ bản đồ (4V-2). Thiết kế tàu đổ bộ quay lại lần cuối trên Vega.',
  },
  {
    id: '4V-2', years: '1983', flights: 'Venera 15, Venera 16', model: '4V-2',
    name: '4V-2 — chỗ của tàu đổ bộ thành radar',
    spec: [['Thay tàu đổ bộ', 'radar khẩu độ tổng hợp Polyus-V'], ['Khối lượng', '5.250 / 5.300 kg'], ['Quỹ đạo', 'gần cực, ~1.000 × 65.000 km, 24 giờ'], ['Kết quả', 'bản đồ từ 30° Bắc tới cực, độ phân giải 1–2 km'], ['Ăng-ten radar', 'hình trụ parabol 6 × 1,4 m (NSSDC; kết cấu MÔ HÌNH)']],
    broke: 'Không có gì hỏng: cả hai vào quỹ đạo tháng 10/1983 và vẽ bản đồ vùng bắc Sao Kim xuyên qua mây.',
    fix: 'Lần phóng tiếp theo (Vega) quay lại với tàu đổ bộ — cộng thêm một khinh khí cầu.',
  },
  {
    id: '5VK', years: '1984', flights: 'Vega 1, Vega 2 (rồi bay tiếp tới sao chổi Halley)', model: '5VK', extra: 'balloon',
    name: '5VK (Vega) — tàu đổ bộ cuối cùng, và một khinh khí cầu',
    spec: [['Quả cầu bảo vệ', 'Ø 2,4 m, ~1.500 kg (chứa tàu đổ bộ + khí cầu)'], ['Tàu đổ bộ', '750 kg, không máy ảnh (hạ cánh ban đêm)'], ['Mới', 'cánh giảm xoay dưới đĩa hãm, ống bọc dưới đĩa, phổ kế UV ISAV-S'], ['Khí cầu', 'Ø 3,4 m, dây 13 m, giỏ 1,2 m, tổng 21 kg'], ['Bay', '46,5 giờ ở ~53 km, gió ~240 km/h']],
    broke: 'Ở độ cao ~18 km một cú giật làm cảm biến chạm đất của Vega 1 tưởng đã hạ cánh, nên chương trình khoan chạy sớm giữa không trung. Vega 2 hạ cánh bình thường, phân tích được đất, sống 57 phút. Hai khinh khí cầu bay hơn 46 giờ trong mây Sao Kim.',
    fix: 'Đây là chuyến cuối của Liên Xô tới Sao Kim. Thân tàu bay tiếp và chụp nhân sao chổi Halley năm 1986.',
  },
]

// every Soviet launch toward Venus 1961-1984 (§1). cat: rocket | cruise | atmo | landed | orbiter
export const CATS = {
  rocket: { vi: 'Hỏng ở tên lửa / tầng thoát', c: '#338ced' },
  cruise: { vi: 'Chết trên đường bay', c: '#e76624' },
  atmo: { vi: 'Đo được khí quyển rồi im lặng', c: '#00a888' },
  landed: { vi: 'Gửi dữ liệu từ mặt đất', c: '#d28e05' },
  orbiter: { vi: 'Vệ tinh radar', c: '#e24d8b' },
}
export const LAUNCHES = [
  ['04/02/1961', 'Sputnik 7 (1VA số 1)', '1VA', 'rocket', 'Kẹt ở quỹ đạo chờ', 'Bộ biến áp nguồn cho Blok L không được thiết kế để chạy trong chân không', 'không ghi nhận'],
  ['12/02/1961', 'Venera 1', '1VA', 'cruise', 'Tàu đầu tiên bay tới hành tinh khác; mất liên lạc sau 17/2', 'Cửa chắn nhiệt hỏng, cảm biến Mặt Trời ngoài khoang kín quá nóng', 'Cảm biến vào trong thân kín sau vòm thạch anh; vòm tản nhiệt thay cửa chắn'],
  ['25/08/1962', '2MV-1 số 3', '2MV', 'rocket', 'Kẹt quỹ đạo', 'Blok L chỉ cháy 45 trên 240 giây: tầng bị lật vì động cơ ổn định cháy lệch', 'không ghi nhận'],
  ['01/09/1962', '2MV-1 số 4', '2MV', 'rocket', 'Kẹt quỹ đạo', 'Van nhiên liệu của Blok L không mở', 'không ghi nhận'],
  ['12/09/1962', '2MV-2 số 1', '2MV', 'rocket', 'Kẹt quỹ đạo', 'Tầng 3 tắt quá gắt → lật → bọt khí trong bình, Blok L cháy 0,8 giây', 'không ghi nhận'],
  ['19/02/1964', '3MV-1A số 4A', '3MV', 'rocket', 'Không lên tới quỹ đạo', 'Oxy lỏng rò qua gioăng van làm đông nhiên liệu trên bệ → nứt ống, tầng 3 nổ', 'không ghi nhận'],
  ['27/03/1964', 'Kosmos 27', '3MV', 'rocket', 'Kẹt quỹ đạo, cháy hôm sau', 'Mạch nguồn van điều hướng của Blok L hỏng — lỗi thiết kế', 'không ghi nhận'],
  ['02/04/1964', 'Zond 1', '3MV', 'cruise', 'Rời Trái Đất; mất liên lạc tháng 5/1964', 'Kính cảm biến nứt → rò khí → máy phát phóng điện; phải dùng máy phát của tàu đổ bộ', 'không ghi nhận'],
  ['12/11/1965', 'Venera 2', '3MV', 'cruise', 'Bay ngang Sao Kim ở ~24.000 km nhưng không gửi được dữ liệu', '40 phần tử tản nhiệt hỏng → quá nóng', 'Buồng thử nhiệt–chân không; chảo ăng-ten làm bộ tản nhiệt'],
  ['16/11/1965', 'Venera 3', '3MV', 'cruise', 'Rơi xuống Sao Kim 1/3/1966 — vật đầu tiên chạm hành tinh khác, không có dữ liệu', 'Quá nóng như Venera 2', 'Như trên; thêm thử ly tâm 500 g'],
  ['23/11/1965', 'Kosmos 96', '3MV', 'rocket', 'Kẹt quỹ đạo', 'Buồng đốt tầng 3 nổ (nứt ống nhiên liệu) → Blok L lật', 'không ghi nhận'],
  ['12/06/1967', 'Venera 4', 'V-67', 'atmo', 'Lần đầu đo bên trong khí quyển hành tinh khác; im lặng ở ~25 km', 'Giới hạn thiết kế quá thấp (~10 atm), pin ~100 phút: bị bóp méo hoặc cạn pin', 'V-69: vỏ 25 atm, dù nhỏ hơn, phong vũ biểu dải rộng'],
  ['17/06/1967', 'Kosmos 167', 'V-67', 'rocket', 'Kẹt quỹ đạo', 'Bơm tua-bin của Blok VL không được làm lạnh trước khi đánh lửa', 'không ghi nhận'],
  ['05/01/1969', 'Venera 5', 'V-69', 'atmo', '52,5 phút dữ liệu; mất ở ~18 km, 27 atm', 'Vượt giới hạn 25 atm (có lẽ vỏ nứt)', 'V-70: cầu titan 180 atm, một dù thắt 2,8 m²'],
  ['10/01/1969', 'Venera 6', 'V-69', 'atmo', '51 phút dữ liệu; mất ở ~18 km, 27 atm', 'Như Venera 5', 'Như trên'],
  ['17/08/1970', 'Venera 7', 'V-70', 'landed', 'Hạ cánh mềm đầu tiên trên hành tinh khác; 23 phút tín hiệu yếu', 'Dù hỏng giữa chừng, chạm đất 16–17 m/s, đổ nghiêng; bộ chuyển mạch hỏng', 'V-72: vỏ nhẹ hơn (105 atm), ăng-ten thứ hai bật ra, dù nâng cấp'],
  ['22/08/1970', 'Kosmos 359', 'V-70', 'rocket', 'Kẹt quỹ đạo', 'Blok NVL đánh lửa muộn, cháy 25 giây: lỗi trình tự + biến áp hỏng', 'không ghi nhận'],
  ['27/03/1972', 'Venera 8', 'V-72', 'landed', 'Hạ cánh ban ngày; 50 phút 11 giây trên mặt đất', '— (thành công)', 'Đo thấy ánh sáng tới mặt đất → 4V-1 mang máy ảnh'],
  ['31/03/1972', 'Kosmos 482', 'V-72', 'rocket', 'Kẹt quỹ đạo elip; khoang rơi về Trái Đất 10/5/2025', 'Bộ hẹn giờ trên tàu hỏng, Blok NVL tắt sau 125 giây', 'không ghi nhận'],
  ['08/06/1975', 'Venera 9', '4V-1', 'landed', 'Ảnh đầu tiên từ bề mặt hành tinh khác; vệ tinh Sao Kim đầu tiên; 53 phút', 'Một nắp ống kính không bật → chỉ 180°', 'Thiết kế lại nắp ống kính'],
  ['14/06/1975', 'Venera 10', '4V-1', 'landed', '65 phút trên mặt đất (thiết kế 30)', 'Lại một nắp kẹt', 'Như trên; bỏ đèn halogen'],
  ['09/09/1978', 'Venera 11', '4V-1', 'landed', '95 phút trên mặt đất', 'Mọi nắp kẹt; mẫu đất không tới máy XRF; PrOP-V hỏng', '4V-1M: 78 lần thử nắp ở 450 °C, vành răng cưa, khoan VB02'],
  ['14/09/1978', 'Venera 12', '4V-1', 'landed', '110 phút trên mặt đất', 'Như Venera 11', 'Như trên'],
  ['30/10/1981', 'Venera 13', '4V-1M', 'landed', 'Ảnh màu, khoan + XRF; 127 phút', '—', '—'],
  ['04/11/1981', 'Venera 14', '4V-1M', 'landed', '57 phút; ảnh màu; mẫu đất', 'Nắp ống kính rơi đúng chỗ PrOP-V đo', '—'],
  ['02/06/1983', 'Venera 15', '4V-2', 'orbiter', 'Vệ tinh radar, vào quỹ đạo 10/10/1983', '—', '—'],
  ['07/06/1983', 'Venera 16', '4V-2', 'orbiter', 'Vệ tinh radar, vào quỹ đạo 14/10/1983', '—', '—'],
  ['15/12/1984', 'Vega 1', '5VK', 'landed', 'Hạ cánh 11/6/1985; khí cầu bay 46,5 giờ', 'Cú giật ở ~18 km làm chương trình khoan chạy sớm', '— (chuyến cuối)'],
  ['21/12/1984', 'Vega 2', '5VK', 'landed', 'Hạ cánh 15/6/1985; 57 phút; phân tích đất; khí cầu 46,5 giờ', 'Khối phổ kế không gửi được gì', '—'],
]

// §3.1: design limit vs the pressure where it stopped / landed (atm). Venera 4's design is "expected ~10 atm" [!]
export const PRESSURE = [
  ['Venera 4', 10, 18, 'thiết kế: dự kiến ~10 atm (nguồn lệch nhau); đạt: ~18 atm (ước tính)'],
  ['Venera 5', 25, 27.5, ''], ['Venera 6', 25, 27, ''],
  ['Venera 7', 180, 90, 'đạt: 90 ± 15 atm (tính ra)'], ['Venera 8', 105, 90, ''],
  ['Venera 9', 98.7, 90, '10 MPa ≈ 98,7 atm'], ['Venera 10', 98.7, 91, ''], ['Venera 11', 98.7, 92.6, ''], ['Venera 12', 98.7, 93.6, ''],
  ['Venera 13', 98.7, 88.7, ''], ['Venera 14', 98.7, 93.5, ''], ['Vega 1', 98.7, 93.9, 'thiết kế giả định như 4V'], ['Vega 2', 98.7, 87.1, ''],
]
// §3.2: altitude where the signal ended (km; 0 = on the surface), minutes on the surface
export const DEPTH = [
  ['Venera 4', 25, 'im lặng ở ~25 km (nguồn: 23–28 km)'], ['Venera 5', 18, ''], ['Venera 6', 18, 'nguồn khác: 22 km'],
  ['Venera 7', 0, ''], ['Venera 8', 0, ''], ['Venera 9', 0, ''], ['Venera 10', 0, ''], ['Venera 11', 0, ''], ['Venera 12', 0, ''], ['Venera 13', 0, ''], ['Venera 14', 0, ''], ['Vega 1', 0, ''], ['Vega 2', 0, ''],
]
export const SURFACE = [
  ['Venera 7', 23, '1970'], ['Venera 8', 50, '1972'], ['Venera 9', 53, '1975'], ['Venera 10', 65, '1975'], ['Venera 11', 95, '1978'], ['Venera 12', 110, '1978'],
  ['Venera 13', 127, '1982'], ['Venera 14', 57, '1982'], ['Vega 1', 56, '1985'], ['Vega 2', 57, '1985'],
]

// §5 stories
export const STORIES = [
  ['Nhiệt giết những tàu đầu tiên, chưa phải Sao Kim', 'Venera 1 hỏng cửa chắn nhiệt và cảm biến Mặt Trời quá nóng. 2MV đưa cảm biến vào trong vòm thạch anh. Venera 2 và 3 vẫn quá nóng — Lavochkin xây buồng thử nhiệt–chân không và biến chảo ăng-ten thành bộ tản nhiệt.'],
  ['Tên lửa mới là kẻ thù lớn hơn', '10 trên 29 lần phóng không rời được quỹ đạo Trái Đất: một bộ biến áp không chịu được chân không, một tầng bị lật, một van không mở, một bơm chưa được làm lạnh, một bộ hẹn giờ hỏng.'],
  ['Một ô kính nứt làm mất Zond 1', 'Kính cảm biến nứt, thân tàu rò khí, máy phát bật lên trong khí loãng và phóng điện. Kỹ sư điều khiển phần còn lại bằng máy phát của chính tàu đổ bộ.'],
  ['Thiết kế cho một thế giới nước', 'Các khoang 1962–65 chỉ chịu 1,5–5 atm và ≤ 77 °C, chạy pin hoá học, có phao nổi và công tắc đo sóng. Khi biết mặt đất nóng ~400 °C thì đã quá muộn để làm lại Venera 3.'],
  ['Venera 4: tiếng nói đầu tiên từ trong khí quyển hành tinh khác', 'Dự kiến ~10 atm; treo dưới dù 55 m² 93 phút; thấy CO₂ chứ không phải nitơ; im lặng ở ~25 km.'],
  ['Máy đo độ cao "nói dối" (mà vẫn đúng)', 'Một bản tin duy nhất: "26 km". Thật ra là 26 + 30 km — loại máy này không phân biệt được bội số 30 km. Lời tuyên bố "chạm đất" bị rút lại sau Mariner 5.'],
  ['V-69: rơi nhanh để xuống sâu', 'Dù cắt từ 2,2 + 55 m² xuống 1,9 + 12 m² để kịp xuống thật sâu trước khi vỏ 25 atm vỡ. Vỡ ở ~27 atm, ~18 km — bên trong mới 28 °C: bị ép, không phải bị nấu.'],
  ['V-70: thôi tin dự đoán', '180 atm, quả cầu titan và một dù bé xíu 2,8 m² có dây thắt chảy ở 200 °C. Venera 7 hạ cánh — suýt soát: 16–17 m/s, đổ nghiêng, 23 phút tín hiệu chỉ 3%.'],
  ['V-72: tiêu phần dư vào khoa học', 'Biết áp suất thật, vỏ hạ xuống 105 atm, khối lượng dư dành cho quang kế, phổ kế gamma, máy đo amoniac — và một ăng-ten bật ra để tàu đổ nghiêng vẫn nói được.'],
  ['Ánh sáng → máy ảnh → Proton', 'Quang kế Venera 8 cho thấy có ánh sáng. Máy ảnh cần băng thông, cần vệ tinh chuyển tiếp, cần quả cầu 2,4 m bọc tàu 660 kg — nặng gấp 5 lần, phải phóng bằng Proton.'],
  ['Xuyên mây bằng dù, rồi thả rơi', 'Dù cắt ở ~50 km; tàu rơi gần một giờ chỉ với chiếc đĩa như vành mũ và chạm đất ~7–8 m/s lên vòng đệm bẹp được. Năm 1978, ba tán 180 m² nhường chỗ cho một dù 24 m².'],
  ['Nắp ống kính: 1, 1, rồi tất cả', 'Venera 9 và 10 mỗi chiếc mất một máy ảnh vì nắp kẹt. Nắp mới của 11/12 kẹt hết. Cho 13/14: 78 lần thử nắp ở 450 °C — và mọi máy ảnh đều chạy.'],
  ['Từ 23 lên 127 phút trên mặt đất', 'Từ Venera 9 trở đi, giới hạn không phải là nhiệt mà là vệ tinh chuyển tiếp bay ra khỏi tầm.'],
  ['Chỗ tàu đổ bộ thành radar', 'Venera 15/16 thay tàu đổ bộ bằng radar nhìn ngang và vẽ bản đồ vùng bắc với độ phân giải 1–2 km.'],
  ['Lời cuối: một quả bóng bay', 'Tàu đổ bộ Vega bỏ máy ảnh (hạ cánh ban đêm) nhưng thêm khinh khí cầu 21 kg bay 46 giờ ở ~53 km trong gió ~240 km/h.'],
]
