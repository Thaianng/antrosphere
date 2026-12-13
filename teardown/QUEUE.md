# Hàng đợi trang mổ xẻ (teardown)

Chốt 28/11/2026. Lấy từ danh sách mô hình Antrosphere (`public/models/*.glb`) và xếp theo lịch phim dài (`content-plan/HANG-DOI-PHIM-DAI.md`), để mỗi trang xong trước khi phim của nó cần cảnh. Mỗi tàu: nghiên cứu số liệu thật trước (agent chạy nền) → dựng theo ngữ pháp `voyager-shared` / `titan-shared` → phim 40–60 s + nhạc.

| # | Tàu | Phim dùng | Cần trước | Cơ cấu mở ra | Trạng thái |
|---|---|---|---|---|---|
| 1 | Voyager 1, Voyager 2 | HS-01, HS-31 | — | bung cần, RTG, đĩa 3,7 m | xong 28/11 |
| 2 | Titan IIIE-Centaur + bệ LC-41 | HS-31, CDKG-06 | — | tách tầng, lửa, bệ phóng | xong 28/11 |
| 3 | Cassini–Huygens | TT-09 Sao Thổ | 15/12 | đốt SOI 96 phút, thả Huygens, chuỗi dù xuống Titan | xong 28/11 |
| 4 | V-2 (A4) | CDKG-01 | 29/12 | bơm tua-bin chạy hơi H2O2, buồng đốt 18 cốc phun, cánh lái graphit | xong 28/11 |
| 5 | R-7 + Sputnik 1 | CDKG-02 | 05/01 | 4 khối đẩy bên tách "chữ thập Korolev", tàu nằm trên tầng lõi | xong 28/11 |
| 6 | Saturn V + Apollo LM | CDKG-04/05 | 02/2027 | (đã có MX-01) LM: tầng hạ/tầng lên tách nhau trên Mặt Trăng | xong 28/11: LM (hạ cánh + mổ xẻ + cất cánh) và Saturn V AS-506 (bệ LC-39A, 3 tầng, bỏ tháp, TLI, quay đầu ghép nối, kéo Eagle ra) |
| 6a | Vostok-K (8K72K) + Vostok 1 | CDKG-02 | 05/01 | lõi R-7 + tầng 3 Blok E đốt xuyên giàn, tàu Vostok 3KA, ghế phóng, mô-đun không tách khi về | xong 28/11 (`vostok-shared/`) |
| 6b | Mercury-Redstone + Atlas LV-3B | CDKG-03 | 12/01 | tháp thoát hiểm, bình giãn nở "bóng bay" của Atlas, 1½ tầng | xong 28/11: Redstone (`mr3-shared/`, Freedom 7) và Atlas (`ma6-shared/`, Friendship 7) |
| 6c | Titan II GLV + Gemini | CDKG-03 | 12/01 | nhiên liệu tự bốc cháy, ghế phóng thay tháp, hai tàu gặp nhau | xong 30/11 (`gemini-shared/`: 12/12 tắt máy 1,2 s, lên quỹ đạo khớp SECO, bắn trong lỗ, gặp Gemini 7 tới 30 cm, mổ xẻ) |
| 6d | N1 + LK | CDKG-04 | 02/2027 | 30 động cơ NK-15, hệ KORD, bình cầu, vì sao nổ 4 lần | xong 30/11 (`n1-shared/`: 4 lần phóng 3L/5L/6L/7L theo KORD từng máy, bệ 110, mổ xẻ, LK) |
| 7 | MESSENGER | HS-05 | 08/02 | tấm che nắng gốm, đốt chèn quỹ đạo | xong 30/11 (`messenger-shared/`: MOI 18/03/2011, mổ xẻ, nhiệt, va chạm 30/04/2015) |

## Đợt 01/12/2026 (người dùng giao, làm theo thứ tự này)

| # | Tàu | Cơ cấu mở ra | Trạng thái |
|---|---|---|---|
| 8 | BepiColombo (MPO + Mio + MTM) | chồng 3 module tách ra, động cơ ion, Sao Thủy bắt giữ nhẹ 2026 | xong 01/12 |
| 13 | Apollo CSM Block I (Apollo 1) | khoang lái Block I, cửa sập mở vào trong, oxy tinh khiết 16,7 psi, vụ cháy 27/01/1967 | xong 01/12 |
| 14 | Solar Orbiter | tấm chắn nhiệt titan + lỗ quan sát có cửa, cánh tản nhiệt, nghiêng quỹ đạo nhờ Sao Kim | xong 01/12 |
| 9 | Venera 13 | vỏ cầu chịu 89 bar, đĩa phanh, khoan đất | xong 01/12 |
| 10 | Magellan | radar khẩu độ tổng hợp quét bề mặt | xong 01/12 |
| 15 | Soyuz 37 + trạm Salyut 6 (Phạm Tuân 1980) | Soyuz 7K-T 3 khoang, ghép nối Salyut 6, phi hành gia Việt Nam đầu tiên || xong 01/12: trang /soyuz-37-salyut-6/ + phim 72 s (teardown/soyuz37-shared, s37-film, s37-live) |
| 16 | Mariner 4 | 21 ảnh Sao Hỏa đầu tiên, băng từ, cánh điều áp mặt trời | xong 06/12 (`mariner4-shared/`: xoè pin trong bóng Trái Đất + bình minh, đốt giữa đường, bay qua Sao Hỏa với khung 22 ảnh, che khuất, ảnh 11 thật hiện từng dòng + ảnh tô màu tay) |
| 17 | Viking 1 lander | vỏ chắn, dù, 3 động cơ 18 vòi, cần lấy mẫu, phòng thí nghiệm sinh học | xong 06/12 (`viking1-shared/`: vào khí quyển 7,4 g, dù ở 6 km, thả vỏ chắn, xoè chân, phanh động cơ tới 2,5 m/s, chạm đất Chryse, ảnh đầu tiên hiện từng cột) |
| 18 | Venera 7 | khoang cầu, dù rách, tín hiệu yếu đầu tiên từ bề mặt hành tinh khác | xong 06/12 (`venera7-shared/`: tới mặt đêm, đi vào bóng Sao Kim ở ~346 km, vào khí quyển 350 g, tàu mẹ cháy rụi, dù túm → bung ở 200 °C → rách → xẹp, va đất 16,5 m/s, nằm nghiêng, tín hiệu 3 % trong 23 phút) |

Ngoài hàng: **Tiến hoá Venera** /venera-tien-hoa/ xong 01/12 (teardown/venera-evo-live, 11 thế hệ trong scripts/crafts/venera-landers.mjs, fitcheck 0; dữ liệu teardown/venera-evo-shared/FACTS.md).
| 11 | Hubble | gương 2,4 m, đường đi ánh sáng tới các thiết bị | xong 06/12 (`hubble-shared/`: quỹ đạo 467×470 km theo TLE 30/11/2026, tia sáng qua 2 gương ≈71 ns qua mặt cắt, gương lỗi 1990–1993 với ảnh sao PSF và lần sửa STS-61, cửa khẩu tự đóng khi Mặt Trời vào trong 35°; vàng/bạc bóng sạch) |
| 12 | James Webb | trình tự bung 344 bước: tấm che nắng 5 lớp, gương 18 mảnh | xong 06/12 (`jwst-shared/`: bung từng ngày 25/12/2021 → 8/1/2022 theo nhật ký NASA, khoảng cách và Trái Đất nhìn từ Webb theo JPL Horizons, tấm chắn 85 °C → −233 °C, căn 18 mảnh gương thành một ảnh sao; vàng bóng sạch) |

## Đợt 06/12/2026 (tự chọn: tàu đã có bộ dựng + FACTS nhưng chưa có trang)

| # | Tàu | Phim dùng | Cơ cấu mở ra | Trạng thái |
|---|---|---|---|---|
| 19 | Apollo–Soyuz (ASTP) | CDKG-07 | APAS-75 chạm–bắt–rút–8 móc, Mô-đun ghép nối làm buồng chuyển áp, nhật thực nhân tạo 19/07 | xong 06/12 (`astp-shared/`) |
| 20 | Mars 3 | CDKG-06 | khoang hạ cánh, dù, Prop-M | xong 06/12 (`mars3-shared/`: tách 09:14, động cơ rắn, rơi 4,5 giờ về hành tinh phủ bụi, vào khí quyển, dù mồi/dù chính, bỏ nón, động cơ hãm + kéo dù sang bên, chạm đất 13:50:35, cánh hoa, ≈20 s tín hiệu, 78 cột ảnh rồi im lặng) |
| 21 | Viking orbiter | CDKG-06 | quỹ đạo Sao Hỏa, thả lander | xong 06/12 (`vikingorb-shared/`: đốt 37:36 vào quỹ đạo 19/6/1976, 4 quỹ đạo đúng tỉ lệ, chụp bãi Chryse từng khung, thả tàu đổ bộ 20/7 ở ~18.000 km và tiếp sóng UHF tới lúc chạm đất 11:53:06, ảnh 35A72 "Khuôn mặt" thật hiện từng dòng, bay cách Phobos 88 km, bảng mổ xẻ) |
| 22 | Voskhod 2 | CDKG-04 | buồng khí Volga, chuyến đi bộ không gian đầu tiên | xong 06/12 (`voskhod2-shared/`: buồng khí bơm 7 phút, xả khí 08:28:13, Leonov ra 08:34:51 trên Biển Đen, 5 lần trên dây 5,35 m, bộ đồ phồng xả 0,40 → 0,27 atm, vào bằng đầu 08:47:00, quay người trong ống 1 m, tháo buồng khí + tàu quay 21 s/vòng, hãm tay chậm 46 s, đáp Perm 09:02:17) |
| 23 | Luna 16 | CDKG-06 | khoan lấy mẫu, tầng lên mang đất về | xong 06/12 (`luna16-shared/`: hạ cánh ban đêm 13,28 km → 2,45 km → rơi tự do 43 s → 600 m → 20 m → 2 m, chạm 05:18 UT, chỉ ánh sáng Trái Đất 28% (Horizons) + 2 đèn; khoan 06:03, 7 phút, 35 cm, mặt cắt khối đất; lõi vào khoang; cất cánh 07:43:21 thẳng lên 2,708 km/s; khoang tách 01:50, vào khí quyển 05:10 ở 10,95 km/s, dù 14,5/11 km, chạm thảo nguyên 05:26) |
| 23b | Starship IFT-5 | — | tháp bắt booster: đũa, xe trượt, ray giảm chấn, bệ OLM, nước làm mát | xong 06/12 (`starship-shared/`: phóng lúc bình minh 12:25 UTC, tách tầng nóng 2:40, booster quay về 13 → 3 động cơ, đỉnh 96 km, rơi 4.395 km/h, hạ cánh 6:30 → bắt 6:54; đi quanh tháp 146 m: tời, ròng rọc, xe trượt, xi lanh, ray chốt, kẹp, BQD, tấm thép phun nước; tàu vào khí quyển 26.755 km/h, lật 1:05:23, chạm Ấn Độ Dương, cháy ~16 s sau) |
| 23c | Falcon 9 Block 5 | — | chân đáp, cánh lưới, tàu không người lái + Octagrabber, strongback, vớt chóp mũi | xong 06/12 (`falcon9-shared/`: Starlink 5-12, B1069.8, 23/06/2023 từ SLC-40 dưới trời u ám; giàn dựng ngả ra, kẹp nhả T−0, xuyên mây, MECO 2:31, tách tầng, lật bằng nitơ, cánh lưới, chóp mũi tách; đỉnh 118 km, đốt vào khí quyển 6:18 trên 3 máy, ra chân mây, đốt hạ cánh 8:07 trên 1 máy, chân bung, chạm JRTI 8:28 cách bờ 640 km; Octagrabber kẹp đáy, chóp mũi về bằng dù cánh MINH HỌA) |
| 23d | Crew Dragon Demo-2 | — | tàu chở người, SuperDraco, nắp mũi | xong 06/12 (`dragon-shared/`: cầu dẫn 39A, Falcon 9 không chóp, tách Dragon + mở mũi trên quỹ đạo; ghép ISS theo TLE 31/05 (bình minh ở điểm chờ 1, bắt mềm trên Mông Cổ trước hoàng hôn, 12 móc trong đêm); bỏ trunk, đốt hãm Draco trong đêm, plasma qua Mexico (mô hình), dù, chạm biển, GO Navigator nhấc lên) |
| 23e | Falcon Heavy Demo | — | 2 booster đáp đồng thời | xong 06/12 (`falconheavy-shared/`: 06/02/2018 từ LC-39A cạnh tháp thời tàu con thoi; giàn dựng lùi, 2 booster bên khởi động T−5 s, lõi T−3 s, 27 Merlin, kẹp nhả; tắt máy T+2:29, piston khí đẩy ra T+2:33, quay đầu đốt về bờ; lõi tách T+3:07, chóp mũi T+3:49 lộ Roadster + Starman; đốt vào khí quyển 6:41, đốt hạ cánh 1 máy, chạm LZ-1 + LZ-2 cùng lúc 7:58 (đường bay sau tách MÔ HÌNH); lõi giữa chỉ 1/3 máy bắt lửa, đâm biển ~480 km/h cạnh OCISLY; studio: lõi cắt lớp, chóp mũi + cánh lưới booster bên, thanh nối + piston, 27 máy, chân xoay 45°, xe trên giá nghiêng) |
| 23f | Trạm Vũ trụ Quốc tế (ISS) | — | toàn trạm + bên trong từng mô-đun | xong 11/12 (`iss-shared/`: cấu hình 02/12/2025, đủ 8 tàu đậu, 10 người; một vòng quỹ đạo 92,97 phút qua Việt Nam (đường bay MINH HỌA), ngày/đêm theo Mặt Trời thật, cánh pin bám Mặt Trời; tách nhóm Nga, phòng thí nghiệm, nút, giàn, tay máy, tàu đậu; cắt ngang thành sơ đồ mặt bằng; đi bộ Zvezda → Zarya → Unity → Destiny → Harmony → Kibo qua giá thiết bị, cabin ngủ, bàn ăn; xuống Cupola nhìn Hoàng Sa, Trường Sa) |
| 24 | Mir | — | lắp ghép từng module | xong 12/12 (`mir-shared/`: quỹ đạo 1998 qua Việt Nam (đường bay MINH HỌA); lắp ghép 1986 → 1996 theo ngày thật, cánh tay Lyappa xoay từng mô-đun sang cửa bên, Kristall dời chỗ 4 lần năm 1995; cắt ngang khối lõi; đi bộ từ cửa Kvant-1 qua cabin, bàn ăn, máy chạy bộ, xe đạp tới bàn điều khiển, nút ghép; vụ Progress M-34 đâm Spektr 25/6/1997 với áp suất theo NASA) |
| 25 | Space Shuttle | — | tàu con thoi, thùng nhiên liệu, tên lửa đẩy phụ | xong 13/12 → /shuttle/ |

Sau đó đi tiếp theo hàng đợi phim: Viking orbiter, Pathfinder + Sojourner, Curiosity/Perseverance (đã có bộ EDL), Juno, New Horizons…

## Đợt 13/12/2026 (người dùng: "làm hết các mô hình") — mọi mô hình Antrosphere chưa có trang

Thứ tự: theo lịch phim dài trước (HANG-DOI-PHIM-DAI.md), rồi tàu có cơ cấu đáng mở, rồi kính quỹ đạo, cuối cùng các đài mặt đất gộp thành trang nhóm. Số liệu từng tàu do agent chạy nền viết trước vào `teardown/<x>-shared/FACTS.md`, đi trước 2–3 tàu.

| # | Tàu | Phim dùng | Cơ cấu mở ra | Trạng thái |
|---|---|---|---|---|
| 25 | Space Shuttle (STS-71 Atlantis + ET + 2 SRB) | CDKG-07 | phóng từ 39A, tách SRB, MECO, tách ET; ghép Mir 29/6/1995; khoang hàng, gạch chịu nhiệt; về khí quyển, hạ cánh có dù hãm | xong 13/12 → /shuttle/ |
| 26 | Hằng Nga 6 (Chang'e 6) | HS-12 | 4 khối: quỹ đạo, trở về, hạ cánh, cất cánh; khoan + xúc mẫu mặt sau; ghép trên quỹ đạo Mặt Trăng; khoang về nảy khí quyển | xong 13/12 → /change6/ |
| 27 | Chandrayaan-3 (Vikram + Pragyan) | HS-12 | hạ cánh cực nam, xe tự hành, thử "nhảy" | xong 13/12 → /chandrayaan3/ |
| 28 | Orion (Artemis I) | HS-13 | mô-đun phục vụ ESA, tấm chắn nhiệt Avcoat, nảy khí quyển | xong 13/12 → /orion/ |
| 29 | Mars Pathfinder + Sojourner | HS-15 | túi khí nảy, cánh hoa, xe 10,6 kg | xong 13/12 → /pathfinder/ |
| 30 | Curiosity | HS-16 | sky crane, khoan, ChemCam laser | xong 13/12 → /curiosity/ |
| 31 | Perseverance + Ingenuity | HS-17 | ống mẫu, trực thăng | chờ |
| 32 | MMX | HS-18 | hạ cánh Phobos, lấy mẫu | chờ |
| 33 | Dawn | HS-19 | động cơ ion, Vesta → Ceres | chờ |
| 34 | OSIRIS-REx | HS-20 | TAGSAM chạm Bennu, khoang mẫu về | chờ |
| 35 | Hayabusa2 | HS-21 | đạn tạo hố SCI, MINERVA, khoang về | chờ |
| 36 | Psyche | HS-22 | động cơ Hall | chờ |
| 37 | Lucy | HS-23 | cánh pin 7 m xoè, Troia | chờ |
| 38 | Galileo + thăm dò khí quyển | HS-24 | ăng-ten kẹt, thả đầu dò vào Sao Mộc | chờ |
| 39 | Juno | HS-25 | hầm bức xạ titan, quay | chờ |
| 40 | Europa Clipper | HS-26 | cánh pin 30 m, hầm bức xạ | chờ |
| 41 | JUICE | HS-27 | ăng-ten RIME, quỹ đạo Ganymede | chờ |
| 42 | New Horizons · Parker · Rosetta + Philae · Pioneer 10 · Ulysses · Deep Impact · Stardust · Genesis · NEAR · Deep Space 1 · Hayabusa · DART · Dragonfly · Giotto · Vega | — | mỗi tàu một trang | chờ |
| 43 | Mặt Trăng: Lunokhod 1 · Luna 2/3/9 · Surveyor 3 · Yutu-2 · Chang'e 4/5 · LRO · LADEE · GRAIL · Kaguya · Clementine · Chandrayaan-1 · SLIM · Lunar Prospector | — | mỗi tàu một trang | chờ |
| 44 | Sao Hỏa: MER · Phoenix · InSight · Zhurong + Tianwen-1 · Mars Express · MAVEN · MRO · TGO · Hope · Mangalyaan · Odyssey · MGS · Mariner 9 | — | mỗi tàu một trang | chờ |
| 45 | Sao Kim, Sao Thủy: Mariner 2/10 · Pioneer Venus · Venus Express · Akatsuki | — | mỗi tàu một trang | chờ |
| 46 | Kính quỹ đạo: Chandra · Spitzer · Kepler · TESS · Gaia · Planck · Herschel · WMAP · WISE · IRAS · Euclid · Roman · SPHEREx · Fermi · Swift · NuSTAR · XMM · IXPE · XRISM · Einstein Probe · HXMT · AstroSat | — | mỗi kính một trang | chờ |
| 47 | Mặt Trời, gió Mặt Trời: SOHO · SDO · STEREO · Hinode · IRIS · ACE · Wind | — | mỗi tàu một trang | chờ |
| 48 | Khác: Starship HLS · bộ đồ Z-2 · Vanguard TV3 | — | | chờ |
| 49 | Đài mặt đất (trang nhóm): kính quang học (Keck, VLT, ELT, GTC, Rubin, Palomar, Mt Wilson, Las Campanas, La Silla, Roque) · kính vô tuyến (ALMA, Arecibo, FAST, VLA, MeerKAT, Green Bank, Effelsberg, Parkes, Jodrell, South Pole) · sóng hấp dẫn, neutrino (LIGO ×2, Virgo, KAGRA, IceCube, Super-K) | — | | chờ |
