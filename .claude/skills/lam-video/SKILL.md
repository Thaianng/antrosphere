---
name: lam-video
description: Làm video cho kênh Một Chút Vũ Trụ (phim dài 16:9 + Reels 9:16, three.js render, giọng Jessica). Dùng khi lên ý tưởng, viết kịch bản, storyboard, dựng, render, QC, cắt Reels hoặc sửa một video của kênh.
---

# Làm video Một Chút Vũ Trụ

Làm video như làm phim: **một câu chuyện liền mạch, truyền tải đúng điều cần nói, ít chữ vì đã có lời, hình đẹp choáng ngợp.**
Quy trình và cổng kiểm tra: `content-plan/02-PIPELINE.md`. Quy chuẩn hình/giọng/nhạc: `content-plan/01-STYLE-CHUNG.txt`. Trạng thái: `content-plan/TRACKER.md`.

## Luật kênh (không thương lượng)

- Bạn (chủ kênh) duyệt mọi video. Sau khi bạn duyệt, Claude hẹn giờ đăng Facebook theo `content-plan/LICH.csv` (`scripts/fb_schedule_video.py`, caption ở `out/captions/`); chưa duyệt thì không đăng. YouTube bạn tự đăng.
- Không commit `videos/` và `content-plan/`. Việc khác commit + push main.
- Giọng Jessica (ElevenLabs, key `ELEVENLAB_API` trong `.env`, không in ra). Nhạc Cosmic Drift. −14 LUFS, đỉnh ≤ −1 dBTP.
- Nhạc nền được kéo dài/lặp tuỳ ý miễn hay hơn: `tools/mix.py` lặp câu nhạc 60 s khớp phổ (Cosmic Drift: 40 s → 100 s) và giữ đoạn kết thật (100–120 s) rơi đúng giây cuối phim. Không nối nhạc ở điểm tùy tiện; bài nhạc mới thì tìm điểm lặp bằng tự tương quan phổ trước.
- Mọi con số có nguồn trong `research/claims.json`; số tự suy ra thì ghi chú; lời nói "khoảng/có lẽ" khi nguồn yếu.
- Trả lời người dùng bằng tiếng Việt.

## 1. Câu chuyện trước, hình sau

Trước khi viết lời, viết **một câu**: xem xong người xem hiểu/cảm thấy điều gì. Rồi:

- **Không được để người xem thấy "tào lao"** (bạn nhắc khi xem NEU-01):
  - **Reel**: một ý tưởng rõ, mạch lạc từ đầu đến cuối, cắt được ra mà vẫn trọn ý. Không mở lửng, không nhắc "đầu phim / chương sau". Câu cuối là câu trả lời hoặc con số chốt.
  - **Reel/Short phải có chiều sâu, cả Facebook lẫn YouTube** (người xem góp ý 06/11: nhiều Short không có chiều sâu, không truyền tải được gì): đủ bốn nhịp **câu hỏi → cơ chế (vì sao) → bằng chứng hoặc con số có so sánh → hệ quả**. Một sự thật lạ kèm hình đẹp thì chưa đủ. Cần đủ ý thì cho dài tới 45–60 s, ý chưa giải thích nổi trong 60 s thì để cho phim dài. Reel cắt từ phim không được giống đoạn giới thiệu: thiếu cơ chế thì cắt thêm câu hoặc viết lại phần lời, không đạt thì bỏ Reel đó.
  - **Phim dài**: hàm lượng thông tin phải đủ lớn. Mỗi chương mang về ít nhất một điều người xem chưa biết (cơ chế, con số có so sánh, hệ quả), không chỉ "trông thế này". Đề bài giả định ("Nếu…") phải đi tới hệ quả vật lý thật và trả đủ lời hứa ở câu mở cho mọi đối tượng đã hứa.
  - Soát kịch bản bằng câu hỏi: "Xem xong, người xem kể lại được điều gì mới?" Trả lời không được thì thêm nội dung hoặc bỏ cảnh.

- Mỗi cảnh có **một việc** và một lý do khiến cảnh sau phải đến. Nếu lý do duy nhất là "mục tiếp theo trong danh sách" thì sửa mạch hoặc bỏ cảnh.
- Mở bằng câu hỏi/hình ảnh mạnh (≤ 10 giây; **phim dài mất một nửa người xem trong ~90 s đầu** — TT-01 giữ chân tương đối 0,3–0,4, sau phút 2 gần phẳng — nên 90 s đầu dựng như một Reel: câu hỏi đời thường, hình mạnh nhất, hứa câu trả lời, không giới thiệu dài), kết **trả lời** câu mở (đóng vòng), rồi mới thẻ tập sau.
- Câu cuối mỗi cảnh nên móc sang cảnh sau (thời gian, hành động, câu hỏi). Ví dụ HS-01: "lực hấp dẫn **ném** nó về phía Sao Thổ" → cú lia máy sang Sao Thổ.
- Đọc kịch bản một lượt như người lần đầu xem: có chỗ nào phải đoán "nó" là gì, so với cái gì không?
- Hai phép so sánh liền nhau phải **nói rõ đại lượng** mỗi câu (đường kính / khối lượng / thể tích). TT-01: "Sao Mộc rộng bằng 1/10… gom hết lại chưa nổi 1/100" (câu sau là khối lượng nhưng không nói) → khán giả comment "bằng 1/10 mà gom lại được 1/100?".

## 2. Ít chữ — lời đã nói thì hình không viết lại

- Trên hình chỉ còn: **một con số lớn** đang được nói (+ đơn vị/1 dòng phụ nhỏ), nhãn chỉ vật thể, ngày tháng khi nhảy thời gian, thẻ chương.
- Thẻ số tối đa 2 dòng (số + 1 dòng); dòng nhãn nhỏ phía trên chỉ khi là ngày/địa điểm. Thẻ mà chữ "to" chỉ là lời đọc (không có số) → bỏ. Thẻ số không hiện cùng tiêu đề chương. Chữ trên nền sáng (cận Mặt Trời) phải có nền tối đậm phía sau.
- Nhãn ≤ ~4 từ. Soát rối: ảnh tổng duyệt 8 s/khung — khung nào có > 2 khối chữ hoặc chữ đè nhau là phải dọn (bài học TT-01 bản đầu: 61 thẻ, quá rối).
- Không viết lại câu thoại thành chữ. Không đoạn văn. Không quá 2 khối chữ cùng lúc.
- Chữ không đè chủ thể, không đè nhau; Reels: tránh 20% đáy và cột nút bên phải.
- Ảnh thật có thẻ chương hoặc số lớn: đẩy ảnh sang phải khỏi vùng chữ (TT-05 `photo(..., shift)`); ảnh sáng thì tối dần phần đáy dưới chữ và credit (`shade`). Xem khung cao tối thiểu 900 px: ảnh tổng duyệt nhỏ dễ bỏ sót chữ đè người.
- Hình minh hoạ (không phải ảnh thật) ghi "minh hoạ" nhỏ.

## 3. Bảng nối cảnh — bắt buộc trước khi dựng

Với **mỗi** ranh giới, ghi vào `BRIEF.md` một dòng:

| Ranh giới | Cảnh trước chốt điều gì → vì sao cần cảnh sau | Vật/vị trí mang qua | Cách chuyển | Lý do |

Chọn cách chuyển theo ý nghĩa, không rải một kiểu cho tất cả:

| Kiểu | Dùng khi |
|---|---|
| **Máy bay liên tục** (tốt nhất) | Cùng không gian, đổi tỷ lệ: kéo lùi từ tàu ra toàn hệ, lao từ chấm vào tàu. Thiết kế camera hai cảnh khớp nhau (vị trí, hướng, tốc độ) |
| **Kéo ra – trả về** (bạn thích nhất) | Cần xem rõ vật nhỏ trên bản đồ: lao vào chấm để "kéo" tàu ra cận cảnh; xem xong thu nhỏ tàu về **đúng chỗ** của nó ở cảnh sau (quỹ đạo, cạnh hành tinh). Luôn đi thành cặp; neo tính từ vị trí tàu trên màn hình (`HANDOFF` kiểu 2 = kéo ra, 4 = trả về). Chỉ dùng khi hình bị thu/phóng có **nền tối** quanh vật; hình sáng phủ kín khung (cận Mặt Trời) sẽ lộ khung chữ nhật → dùng hòa hình |
| Lao vào điểm (zoom-through) | Đổi tỷ lệ một chiều: từ chấm trên bản đồ vào vật thật |
| Lia máy (whip) | Lời nói có chuyển động/hướng ("ném", "lao về") |
| Tối dần–sáng lại (dip) | Nhảy thời gian, đổi giọng (vào đoạn kết) |
| Hòa hình chậm | Cùng góc nhìn, chỉ thời gian trôi |
| Cắt thẳng | Cùng chủ thể đổi góc máy; sau màn đen chủ ý. **Không** hòa hai cảnh cùng có một vật (ra hình đôi) |

Chuyển cảnh đẹp không vá được mạch truyện đứt. Sửa câu chuyện trước.

## 4. Hình xịn — chỗ nào choáng ngợp được thì làm

Đồ họa là thế mạnh của kênh: ở **mỗi nhịp kể**, hỏi "cảnh này có thể ấn tượng hơn không?" rồi làm. Cho người xem **thấy cơ chế thật** thay vì nói suông, ví dụ HS-01: vòng tròn phóng to trên Trái Đất → ăng ten Goldstone ngước lên trời phát lệnh → xung bay qua các hành tinh → rơi đúng vào chảo Voyager, chảo lóe sáng.
- Vòng tròn phóng to (kính lúp): nối vĩ mô và vi mô trong cùng khung; render camera thứ hai vào `insetRT`, ghép trong post trước tone map (`View.inset`).

- **Vòng nâng cấp đồ họa (look-dev) trước khi render, bắt buộc**: mỗi vật chính (tàu, vệ tinh, tiểu hành tinh, hành tinh) render cận cảnh đặt cạnh **ảnh thật/ảnh chính thức** rồi sửa tới khi đứng cạnh được. Hình khối hộp trơn = chưa xong (bài học HS-02: bạn chê tàu "xấu", đá "tròn mịn như thiên thạch").
  - **Ảnh thật trước hình vẽ tay**: thiên hà/tinh vân dùng ảnh Hubble/Webb (ESA/Hubble, ESA/Webb CC BY 4.0, ghi credit nhỏ trên hình + `claims.json`) và hạt/tinh vân có sẵn trong Antrosphere (`src/galaxy.ts`: `spiralGalaxy` Ngân Hà có dải bụi; `public/nebulae` M16 3D). R-003: mở bằng HUDF đúng cỡ thật (~2,6′) rồi zoom lùi log ra bầu trời; thiên hà nền = các thiên hà cắt từ HUDF (atlas, bỏ ô dính sao có gai). Ảnh nền trời 8k vỡ ô khi fov < ~15° → tắt dần nó trong lúc zoom hẹp.
- **Cảnh Trái Đất (nhà, cây, mây) phải ra thật** (bạn nhắc trước R-007). Thành phố đêm: đặt máy **cao** (nóc toà ~60 m) nhìn biển đèn, không để hộp nhà sát máy (hộp trơn lộ ngay); cửa sổ bằng shader (lưới tầng/ô, ~30% bật, màu ấm/lạnh/TV, rèm), xa thì `fwidth` mờ về màu trung bình để khỏi nhấp nháy; hash trong shader phải `mod(p,289.)` trước `sin` (toạ độ lớn → nhiễu hạt fp32). Mây dưới đèn thành phố **sáng hơn** khoảng trời trống (đèn hắt từ dưới); ở quê mây sáng nhờ Trăng, xám xanh. Cây scan Poly Haven nặng 1,7–3,7 triệu tam giác/cây → render 8 góc vào atlas rồi dùng impostor (R-007 `treeAtlas`). Ruộng nước: `Reflector` + gợn gió + Fresnel, mờ dần về màu đất ở xa để không lộ mép.
- **Trái Đất nhìn từ độ cao 50–400 km** (bạn chê Saturn V bản đầu "xấu": Blue Marble 7 km/px + nhiễu giả trên mây 5 km/px, không mipmap, không khí quyển). Làm thế này:
  - Ảnh: lấy mảng ảnh vệ tinh thật quanh đường bay từ NASA GIBS WMS (`VIIRS_NOAA21/NOAA20/SNPP_CorrectedReflectance_TrueColor`, 250 m/px, ghép ô 2000 px). Chọn **một** vệ tinh, **một** ngày có mây đẹp, không có vệt lóa nắng và khe giữa các dải quét trên vùng camera nhìn. Không ghép min nhiều vệ tinh khác giờ: mây bị nhoè, lộ đường nối. Hai tầng ảnh (gần 250 m, rộng 1 km) phủ lên ảnh toàn cầu, mép trộn mềm khoảng 1°.
  - WebGL2 + `generateMipmap` + lọc dị hướng 16×. Thiếu mipmap thì vùng gần chân trời lấm tấm nhiễu.
  - Khí quyển: tán xạ đơn Rayleigh + Mie mỏng, bước dồn về điểm thấp nhất của tia, quang trình về Mặt Trời theo hàm Chapman. Mặt đất xa nhạt dần thành sương xanh, viền mỏng phát sáng. Ánh lóa nắng tự tính trên nước, không dùng ảnh có lóa sẵn. Ảnh sRGB đổi sang tuyến tính, tone map ACES, phơi sáng khoảng 0,3.
  - Camera đặt đúng điểm trên đường bay thật (quãng đường theo SP-4029) và hạ góc theo độ hạ chân trời `acos(R/(R+h))` để đường chân trời đứng yên trong khung. Mẫu: `videos/MO-XE/SATURN-V/earth.js`.
  - Cảnh ban ngày ở nơi thật (sân bóng, công viên): HDRI Poly Haven (API `api.polyhaven.com/assets?t=hdris`, tìm theo tag) chiếu lên đất bằng `GroundedSkybox` (cao = độ cao chụp ~1,6 m), dùng PMREM của cùng HDRI làm ánh sáng, đèn định hướng đặt theo pixel sáng nhất (`findSun` QB-01). Đất HDRI chỉ nét gần điểm chụp; chỗ máy xuống thấp thì trồng cỏ instanced (độ uốn nhân theo chiều cao lá, không thì lá ngả cả chục cm), thưa dần ra mép, màu chỉnh theo màu đất HDRI đo trên khung thử. Cảnh macro bắt buộc có DOF (depth texture → CoC trong post, QB-01 `main.ts`).
  - Texture Trái Đất Blue Marble có biển gần đen: ở cỡ nhỏ trông như quả cầu đen → nâng màu biển trong shader, thêm lớp mây, xoay Việt Nam/châu Á về phía máy và đặt máy ở phía có nắng.
  - Khoảng cách trên địa danh Việt Nam (QB-02): bản đồ OSM vẽ canvas (Overpass; ghi "© OpenStreetMap"), đo mốc thật trên dữ liệu (tia theo hướng cắt đường có tên) rồi mới viết lời. OSM thiếu nhiều nhà ở Hà Nội → không dựng phố 3D, dùng bản đồ phẳng + công trình chính dạng mô hình. Trên nền bản đồ sáng, nét trắng/xanh nhạt mảnh **gần như vô hình** (bạn chê): dùng nét đậm bão hoà có viền trắng, rộng theo pixel (`fwidth`); vật quan trọng (Voyager) cần dấu đặc to giữ cỡ trên màn hình + vạch nối, không chỉ nhãn.
- Ưu tiên mô hình thật: NASA 3D Resources (`github.com/nasa/NASA-3D-Resources`, phạm vi công cộng, có DART, Bennu, Itokawa…), PDS shape model. STL không có màu: tách phần (thân / tấm pin / khung) theo vị trí + pháp tuyến, gán vật liệu riêng.
  - **Mọi tàu lên hình phải lấy từ Antrosphere hoặc dựng vào Antrosphere trước, không dựng khối hộp riêng cho phim** (bạn nhắc sau TT-05). Trước khi render, liệt kê mọi tàu trong kịch bản rồi đối chiếu. Trong phim gọi `prepareSpacecraft(mesh, url)` của `src/spacecraft-materials.ts` để nhận thư viện bề mặt; thiếu bước này tàu ra màu trơn.
  - Tàu chưa có trong Antrosphere: dựng vào `scripts/planetary-spacecraft-illustrations.mjs` (helper `craft()`/`solarPanel`/`turnedDish` trong `spacecraft-geometry.mjs`), xuất riêng `node scripts/planetary-spacecraft-illustrations.mjs <id>`, đăng ký ở `src/planetary-missions.ts` + `PLANETARY-SPACECRAFT-SOURCES.md`, chạy `scripts/spacecraft-catalogue.check.mjs` (bắt bộ phận lơ lửng, ví dụ đĩa ăng-ten thiếu trụ). Vật liệu đặt tên theo thư viện bề mặt `src/spacecraft-surfaces.ts` (foil/insulation/gold, thermal blanket, brushed/alumin, photovoltaic → cells) để tự nhận chi tiết; thiếu loại bề mặt thì bổ sung vào thư viện. Dựng xong mới render (đổi glb giữa chừng → các khúc lệch nhau).
  - Tự dựng thì theo ảnh tham chiếu: tỷ lệ, màu chăn cách nhiệt, số tấm pin, đĩa ăng ten, thiết bị nhỏ rải trên boong; vật liệu có vân (nhiễu theo toạ độ vật thể + bump đạo hàm, đường dán băng, lưới pin mảnh tối bóng). Mặt sau tấm pin không trắng tinh (cháy sáng).
  - Đá/thiên thạch tự dựng từ `IcosahedronGeometry`: `mergeVertices` trước khi làm gồ ghề, không thì pháp tuyến theo từng tam giác, đá ra khối gồ ghề kiểu low-poly. Thêm `bumpMap` hạt mịn; mặt vỡ (cắt phẳng) tô màu lõi sáng hơn vỏ cháy sẫm.
  - Tiểu hành tinh: shape model thật vẫn quá mịn → thêm gồ ghề ridged + hố + vài nghìn đá tảng (phân bố luỹ thừa, lún một phần) + bump chi tiết nhỏ; màu **xám trung tính**, ánh sáng gắt, bóng sâu.
- Phong cách choáng ngợp, chính xác: vị trí hành tinh/tàu theo dữ liệu thật, tỷ lệ ghi rõ khi nén.
- Không đoạn tĩnh > 2 giây; mỗi nhịp phải **thấy được** điều lời đang nói (hành động/bằng chứng), không chỉ chữ đổi trên nền cũ.
- **Không gây chóng mặt** (bạn chê R-002 bản đầu: "camera đảo, zoom nhiều quá"): tối đa **một** cú bay đổi tỷ lệ lớn mỗi Reel. Còn lại thì cắt thẳng đúng nhịp câu, mỗi cảnh chỉ một chuyển động chậm (quay quanh ≤ ~3°/giây). Không xoay nghiêng khung (đổi `up`) trong lúc bay; cần hướng lên khác thì đổi bằng cú cắt. Khi đã cắt thẳng, mọi chữ/hạt/hiệu ứng của cảnh trước phải **tắt hẳn trước điểm cắt** (trước đây chúng mờ dần trong cú bay).
- Cận cảnh hành tinh: đặt máy ở phía được chiếu sáng; nhìn về phía Mặt Trời là thấy mặt đêm đen kịt (HS-04 lần đầu). Tính luôn kinh độ quay về máy để Việt Nam không nằm mặt gần nếu không ghi Hoàng Sa, Trường Sa.
- Đa dạng cỡ cảnh: toàn → trung → cận; ánh sáng có hướng (Mặt Trời), rim light cho tàu.
- Khung dọc: xoay máy về **chủ thể của chính cảnh đó** (vật lớn nhất cảnh đang nói), không ghim một vật cố định cho mọi cảnh (CH-01 R02: ghim Sao Mộc → Mặt Trời ra mép khung).
- Camera **giữ chủ thể trong khung suốt hành động** (đốt máy, thả vệ tinh, đáp): đặt keyframe nhìn vào chủ thể ở **cuối** hành động rồi mới lia sang cảnh kế; nhìn-vào nội suy từ đầu hành động sẽ làm chủ thể trượt khỏi khung (HS-02 phanh lần 2: khung dọc đen). Reel về vật gì thì vật đó phải thấy rõ trong khung dọc.
- **Đổi tỷ lệ dài (ảnh → vật thật, chấm → hành tinh)**: cỡ chủ thể trên màn hình đi theo **một** đường keyframe liền (Hermite đơn điệu trong log, dốc 0 ở khung khớp cảnh sau), không "zoom – đứng yên – bay" (TT-04 bản đầu: phóng chấm rồi đứng 3 giây, rồi hòa sang quả cầu nhỏ hơn → khựng). Chỗ đổi nguồn (ảnh → 3D) phải khớp **tâm và cỡ** (đo chấm trong ảnh thật, tính khoảng cách camera ngược từ cỡ), mang theo quầng sáng của ảnh rồi thả dần. Hiện vật thật bằng **giải mã từng lượt**: đường quét đi qua, sau nó khối ảnh nhỏ nửa (khối đầu = điểm ảnh gốc, lưới căn tâm khung), 4–5 lượt tới độ phân giải đủ, trong khi zoom vẫn chạy (TT-04 `pix`/`scan` trong `earth.ts`).
- Trái Đất cận cảnh: vỏ khí quyển phải mờ về 0 ở chính mép ngoài của nó (`f*=smoothstep(0.,.17,|n·v|)`), không thì thành dải xanh viền cứng khi máy ở độ cao quỹ đạo. Vệt nắng trên biển dùng mũ cao (~420), hệ số nhỏ (~.22), không thì thành đốm xám giữa đại dương. Nhìn thẳng cực từ trên xuống: tra texture bằng `textureGrad` có sửa đạo hàm kinh độ, không thì lộ đường nối.
- Chưa dựng được bề mặt thật thì thay cảnh, đừng cố vá: R-024 cảnh đứng trên băng nhìn lên trời yếu, đổi sang vòng sao vẽ trên HUD quanh Sao Bắc Cực thì đẹp hơn hẳn. Ảnh NASA đặt phủ khung bằng `drawImage` trên HUD (không qua tone map, màu giữ đúng). Trong khung dọc ảnh ngang bị cắt rất chặt, xem thử mặt người trước khi vẽ mũi tên đè lên.
- Soát góc quay địa cầu theo từng cảnh: quay quanh trục sẽ tự lộ Việt Nam ở khung mở đầu dù kịch bản không nói tới. Đổi pha để tránh, hoặc bật viền + nhãn Hoàng Sa, Trường Sa.
- Chòm sao: dùng `videos/REELS-T11/R-037/src/sky.ts` (Ngân Hà + 9.000 sao và hình nối giải nén từ `public/data` của Antrosphere). Sao hiện trước, đường nối vẽ dần trên HUD; căn và phóng từng chòm theo chính các sao của nó. Ngày Mặt Trời qua từng chòm tính bằng astropy, ranh giới IAU, không lấy số từ trang chiêm tinh.
- Mặt đất dùng normal map lặp (vd. regolith 3 m) **ra sọc ngang khi nắng xiên** (R-009 bình minh Mặt Trăng): trộn thêm một mẫu xoay + phóng to và giảm độ mạnh theo khoảng cách. Vá shader trong `onBeforeCompile` phải thay **cả** `#include <normal_fragment_maps>` bằng `THREE.ShaderChunk…` đã sửa (lúc đó chunk chưa được mở, `replace` dòng bên trong không khớp mà không báo lỗi).
- Cảnh cần dựng mới (bề mặt hành tinh, vật thể) làm thành module trong Antrosphere `src/` (vd. `src/moon-surface.ts`: dùng cho cả phim lẫn trải nghiệm "Đứng trên Mặt Trăng"), project video import qua `/@fs/`. `ShaderMaterial` tự viết phải có `#include <tonemapping_fragment>` + `<colorspace_fragment>`; phim có post riêng nên không thấy lỗi, nhưng trong app vẽ thẳng ra màn hình thì thiếu exposure.
- Vật đặt lên bề mặt gồ ghề (tàu đáp, cờ, vệ tinh) lấy vị trí bằng raycast vào mesh thật, không toạ độ tay (bị chôn sau khi làm gồ ghề bề mặt).
- Reels cắt từ phim 16:9: khung ngang không dùng lại được nguyên. Với mỗi cảnh đặt riêng điểm nhìn và độ phóng cho khung dọc, dùng `setViewOffset` đẩy chủ thể lên khi có thẻ phía dưới, thu thẻ rộng vào trong khung, kẹp chữ nhãn trong mép màn hình; nhãn đè vật sáng thì chuyển thành số lớn trên cao (HS-04). Query `chapter=0` phải thật sự tắt thẻ chương trong `film.ts`, kiểm bằng ảnh.
- Giới thiệu tàu/vật thể: **không để đứng yên** — quay bàn xoay chậm (~6°/giây). Cận từng bộ phận thì camera quay theo vật để bộ phận vẫn giữa khung, nhãn gắn vào bộ phận (không gắn toạ độ màn hình).
- Video mổ xẻ máy móc: dựng bằng skill `anatomy` theo kiểu hình tách rời, đừng tự vẽ lát cắt (bạn chê bản lát cắt chưa đủ "chất bản vẽ"). Mẫu ở `videos/MO-XE/RS25-EXPLODED/`: nền blueprint, khung tên, đường kích thước, số chú thích, chi tiết mặt cắt. Nét trắng dày ≥ 1 px mới đọc được trên điện thoại; giữ các tông nền rất gần nhau, không thì mặt cong ra sọc. Trang chỉ chạy theo `seek(t)`, lò xo tính trước đúng bộ tích phân của audit, sắp lại thứ tự vẽ mỗi khung theo `key + lift*share`. Không đặt tên biến toàn cục `top` (trùng `window.top`). Vòng/đai ôm bề mặt cong thì vẽ bằng nét trên bề mặt: khối tiện có đĩa đầu che mất phần bên trên.

## 5. Kỹ thuật project (three.js)

- Project mới: chép tooling từ tập gần nhất (`videos/<ĐỀ-TÀI>/<MÃ>/`: `tools/`, `src/main.ts`, `vite.config.ts` đổi port + cache). `Film.set(t,camera,vertical,force?)` trả View; HUD vẽ canvas.
- Chuyển cảnh nằm ở `src/main.ts` (`HANDOFF` theo cảnh vào: kiểu + giây). Reels render từng cảnh với `--query xf=0`; Reels ghép nhiều cảnh nối bằng `xfade` trong `tools/reels.py`, ẩn thẻ chương giữa Reel bằng `chapter=0`.
  - Reel cắt theo **câu**, không theo cả cảnh (NEU-01 `tools/reels.py`: mỗi Reel là các khoảng giây tuyệt đối lấy từ `scene-words.json`, render đúng khoảng đó). Bỏ câu mở/kết dựa vào ngữ cảnh phim ("trở lại…", "vị khách đầu phim", câu móc sang chương sau). Đổi lời phim thì tính lại các khoảng và kiểm khung đầu mỗi Reel (NEU-01 R06 bản đầu mở bằng thẻ của câu tóm tắt trước đó).
  - Khung dọc từ phim 16:9: kính lúp `inset.x` đặt vào giữa (0,5), không thì bị cắt mép; vật nhỏ sát chân trời thì `zoom>1`, sơ đồ quỹ đạo tràn khung thì `zoom<1` (query riêng từng đoạn). Chụp ảnh dọc thử mọi đoạn trước khi render; `chapter=0` cũng tắt fade-in đầu phim để khung 0 không đen.
- Dừng render: kill cả bash, `timeout` và node theo PID (`Get-CimInstance` lọc `render.mjs|render-reel`), lặp đến khi hết rồi mới xoá `out/seg`; dừng mỗi task nền thì vòng lặp chạy tiếp khúc sau.
- Hào quang billboard cạnh vật bị cắt mở (`sun.cut`): đặt billboard **phía sau** cả vật theo hướng máy và nhân cỡ theo khoảng cách để giữ cỡ biểu kiến. Để nó xuyên tâm thì phủ lên nửa mặt cắt thành hình tam giác sáng (R-040). Muốn khe ở rìa mặt cắt không lộ nền, lấp đúng tới bán kính biểu kiến `R·k/√(k²−R²)`; lấp rộng hơn sẽ thành vòng sáng phẳng.
- Đường sóng âm trong sao: dùng Bézier bậc hai giữa hai điểm trên bề mặt, điểm quay vòng sâu hơn dây cung. Nội suy bán kính theo góc ra đường gãy như dây thép.
- **Dừng render trước khi sửa `src/`** (mỗi đoạn tải trang mới → phim lệch nhau).
- Sửa sau render: chỉ xoá `.mp4` + `.done` của các khúc chứa khung đổi rồi chạy lại `render-all.sh` (TT-05: 7/39 khúc). Tính khung từ thời gian từ trong `scene-words.json`.
- Mô phỏng/kiểm vật lý: kiểm bảo toàn (khối lượng, động lượng) trước khi đưa lên hình; tua nhanh thì mọi chuyển động trong khung cùng một hệ số, không để Trăng quay nhanh mà quỹ đạo vẫn chậm trừ khi ghi chú.
- `cue()` so khớp **không dấu**: "những hạt" và "nhưng hạt" trùng nhau → cue trả về chỗ nói đầu tiên, cảnh chạy sai giờ (R-005). Chọn cụm 3–4 từ chỉ xuất hiện một lần.
- Hai mảnh địa hình mịn/thô chồng nhau sẽ z-fight thành vệt như hố: `discard` mảnh thô trong đúng hộp của mảnh mịn và ẩn mảnh mịn khi máy lên cao; đừng vá bằng cách làm mờ ô trong ảnh trước khi đã xác định đúng nguyên nhân (TT-06 Jezero).
- Nhãn vẽ ở tọa độ 1920 bị chữ khung dọc phóng to đẩy ra khỏi mép: nhãn nằm sát phải phải có nhánh `W > H` riêng; soát Reels từng khung có sơ đồ.
- Cắt Reel từ nhiều câu rời: đọc lại bản Whisper như người mới xem, câu có "như vậy/nó" mà vế trước đã bị cắt thì bỏ câu đó (TT-06 R04).
- Mô hình GLB: GLTFLoader bỏ dấu chấm khỏi tên node (`arm.003` → `arm003`), và một node nhiều primitive thành Group (đo hộp bao qua `traverse`). Tàu NASA nén Draco: `setDRACOLoader(new DRACOLoader().setDecoderPath(PUB+'draco/'))`. Cánh tay/khớp: lấy trục quay từ animation có sẵn trong file, rồi giải tư thế bằng coordinate descent (R-005 `solveArm`).
- Mỗi nhánh cảnh: gọi `track(c,…)` **trước** mọi thứ đọc camera (`system()`, cỡ `sunGlow`/`vdot`/sprite theo khoảng cách). Gọi sau thì khung đầu sau cú cắt và cả quãng hòa hình (hai cảnh dùng chung camera) bị phóng sai một khung (bài học HS-01 Sao Thổ/chấm xanh). Toạ độ nhãn tính tương đối với mắt (`rel(p)=p−eye`) cũng là đọc camera: đặt camera **trước** khi đẩy nhãn, không thì nhãn dùng mắt của khung trước — TT-08 nhãn bốn mặt trăng có ở trang mới mà mất ở trang chạy liền, lộ ra đúng chỗ nối khúc render.
- Tàu mét cạnh thiên thể nghìn km: đặt **gốc toạ độ ở vật nhỏ** (Phobos ở 0, Sao Hỏa ở −9.376 km), không đặt ở hành tinh — float32 ở 9.000 km chỉ chính xác ~1 m, tàu rung. Near tính từ khoảng cách tới bề mặt gần nhất (`|cam| − bán kính theo hướng đó`), không từ tâm; near quá nhỏ (1e-4 với far 2e5) làm cả khung đen. Không gian khác tỷ lệ (mặt đất mét, Trái Đất bán kính 1) để nhóm riêng, bật/tắt và nối bằng dip (R-002).
- Tàu mét trước hành tinh phóng tỉ lệ (TT-06): đặt hành tinh **theo hướng nhìn của camera** (`toP = forward·cos β − up·sin β`, β = bán kính góc + một phần fov), đừng theo kinh vĩ cố định, không thì máy nhìn ngược và khung đen. Xoay hành tinh để đúng vùng đang nói nằm dưới tàu; shader che sáng theo toạ độ vật thể thì đổi hướng nắng về hệ đó. Vỏ khí quyển mặt sau: `discard` các tia chạm hành tinh thay vì dựa vào depth, ở tỉ lệ này z-fight ra đốm trắng loang lổ. Đốm loang = kiểm tra độ chính xác depth (`z²/(near·2²⁴)`) trước.
- Mảng địa hình trên quả cầu lộ khung chữ nhật: đo trung bình màu tuyến tính của hai bên rồi đưa về cùng tỉ lệ kênh màu (ảnh 8k Sao Hỏa đỏ gấp đôi mosaic CTX). Ảnh ghép CTX: tile hỏng là khối tối hơn nhiều so với median vùng quanh, đánh dấu thành lỗ rồi lấp bằng Viking; bán kính high-pass ≤ 1,6 km để không lộ đường nối dải ảnh.
- Hình lưới chuẩn hoá (`createShapedMoonGeometry` trả về bán kính ≈ 1): nhớ `scale` về km thật. Vật thể "tí xíu" thì kiểm tra đơn vị lưới trước khi đổi camera.
- `PointsMaterial` có `sizeAttenuation`: cỡ hiển thị nhỏ hơn nhiều so với ước tính `size·H/(2d)` — chụp thử một khung với cỡ ×10 trước khi kết luận "không hiện".
- Hình dạng thiên thể nhỏ: lấy DSK của NAIF (`naif.jpl.nasa.gov/pub/naif/generic_kernels/dsk/`, tải thẳng được; PDS SBN chặn Cloudflare), đọc bằng `spiceypy` trong venv scratch, bắn tia ra lưới bán kính rồi nắn khối cầu theo hướng (giữ UV, texture vẫn khớp). Đối chiếu hố lớn (Stickney ~310°E) giữa lưới và texture trước khi dùng.
- Đổi đơn vị giữa hai nhánh (km → AU khi kéo lùi): đặt lại `near/far` theo khoảng cách camera ở **nhánh mới** (near < khoảng cách tới vật gần nhất). Near cũ lớn hơn khoảng cách → vật bị cắt mất, khung đen giữa cú kéo (bài học HS-02 chấm Trái Đất).
- Hành tinh vẽ bằng quad tia toàn màn hình (`depthTest:false`) để làm nền sau tàu: đặt `transparent:false` + `renderOrder` âm. Để `transparent:true` thì three.js vẽ nó **sau** mọi vật đặc, đĩa hành tinh đè mất phần tàu nằm trước nó (TT-04: dù che nắng Galileo bị Trái Đất "cắt"). Texture nạp bằng `TextureLoader` bị lật dọc (`flipY`): bản đồ equirect lấy mẫu `v=.5+lat/π`, không `.5−lat/π`, nếu không Bắc–Nam đảo ngược; đặt nhãn một châu lục rồi soát nhãn có nằm trên đúng đất liền không.
- Hành tinh khí khổng lồ vẽ bằng một pass toàn màn hình bắn tia (TT-08 `jupiter.ts`): tia lấy từ **mặt near** `projInv*vec4(ndc,-1,1)`; lấy từ mặt far thì với far/near ~1e10 thành phần w sụp, không tia nào trúng. Nghiệm bậc hai dạng ổn định `C/(-B+sqrt(disc))`. Mây cận (từ dù nhìn xuống) dùng một trường ô mây riêng, chuyển theo **cỡ một pixel trên mặt mây** (km/px): tắt hẳn trước khi ô mây co còn ~10 px (không thì thành hạt lấm tấm giữa cú kéo lùi), ngưỡng phủ mây mềm dần theo km/px, bảng màu ấm chỉ ở rất gần rồi chuyển về màu ảnh thật. Các octave nhiễu xoay ~37° mỗi tầng để khỏi lộ lưới, octave gồ (ridged) bỏ sớm hơn (ra gạch tối mảnh). Mặt cắt lớp trong (cutaway): đoạn tia khí quyển phải **dừng ở mặt cắt** (`t1=tHit`) và mật độ = 0 khi điểm mẫu ở trong khối, không thì cả mặt cắt trắng xoá vì tia tích sương xuyên qua lòng hành tinh. Nhãn các lớp đặt ở **vĩ độ khác nhau** trên mặt cắt (cùng một tia bán kính thì nhãn chồng nhau).
- Giữ chặn NaN/Inf trong shader blur + post (NaN loang qua bloom thành lưới ô đen chớp nháy). Chặn NaN chưa đủ: một điểm ảnh sáng cực lớn nhưng hữu hạn cũng làm bloom half-float tràn thành Inf rồi hiện ô lưới đen một khung trên đĩa Mặt Trời (HS-04). Kẹp `min(c,vec3(48.))` trong tap blur và trong post, và kiểm cả `b` trước tone map. Quầng sáng cộng màu phóng to từ texture canvas 8-bit sẽ ra sọc vòng tròn: dùng texture half float (`DataTexture` + `DataUtils.toHalfFloat`) và soát một khung cỡ đầy đủ, ảnh tổng duyệt nhỏ không thấy. Shader mới: chuẩn hoá vector có kiểm `length>1e-5` Chặn luôn giá trị trần (`min(c,vec3(12.))`) ở bước tách sáng của bloom: một điểm ảnh siêu sáng trong một khung thành ô lưới 5×5 lóe lên (CH-01 cảnh trên cao).
- Hai mặt phẳng gần nhau (mặt đất 1 cm dưới mặt hồ) + near rất nhỏ (cận cảnh 1,5 mm, far 6 km) → z-fighting ở xa: cả mặt hồ đen một khung, cứ ~16 khung một lần, lặp lại đúng khung khi chụp lẻ. Sửa bằng `polygonOffset` (factor 16, units 256) cho mặt dưới, không phải sửa Reflector.
- ffmpeg: viết `d=0.3`, không `d=.3`. Kill tiến trình bằng PID (`ps … | awk | xargs kill`), không `pkill -f` (tự giết shell). Chờ job khác bằng **file đánh dấu hoặc PID**, không `ps | grep tên-script` (dòng lệnh của chính vòng chờ chứa tên đó → chờ mãi). Nối các bước vào **một** chuỗi `&&` thay vì nhiều vòng chờ.
- Render dài (phim **và** Reels) luôn chia khúc (Reels dọc ≤ 200 khung: trang dọc treo sau ~1.000–1.450 khung liền, cảnh nặng như CH-01 hook treo cả ở khúc 500; phim 16:9 ≤ 1.200: CH-01 treo ở ~3.200 rồi cả ở ~2.340 khung liền, chụp lẻ đúng khung đó thì qua; timeout mỗi khúc 600 s), mỗi khúc một trang mới, có `.done`/thử lại rồi ghép `-c copy`: một trang chạy liền có thể treo GPU ở đúng một chỗ (HS-02: Reel "Cú đâm" treo 2 lần tại cùng khung, render khúc mới thì qua). Có timeout thì chạy tiến trình trong **process group riêng** và kill cả nhóm, không thì node con giữ khoá GPU và lần thử lại chờ mãi.
- **Máy là Windows** (từ 03/11/2026, dự án `C:\space_web`). Dự án mới chép tooling từ **NEU-01** (đã chuyển Windows): `ffmpeg`/`ffprobe` lấy từ PATH (winget Gyan.FFmpeg, có NVENC), Chrome ANGLE `d3d11`, `render-all.sh` chạy bằng Git Bash, Python là `python`. Tooling các tập cũ còn đường dẫn Linux (`tt-ffmpeg`, `flock`) — sửa theo NEU-01 trước khi dùng lại. Không có khoá GPU trên Windows: **chỉ chạy một render một lúc** (xếp hàng: chờ dòng `DONE` của render trước rồi mới chạy). Python đọc file mặc định cp1252 → đã đặt biến môi trường người dùng `PYTHONUTF8=1`. ANGLE D3D11 báo `isnan() may not be necessary` (HLSL có thể bỏ phép chặn NaN) → luôn chạy flicker QC. Codex trong sandbox Windows **không có mạng** (gọi API như Horizons thất bại) → Claude tự lấy dữ liệu, giao Codex phần đọc/viết.
- `tools/cdp.mjs` lấy Chromium mới nhất trong `%LOCALAPPDATA%\ms-playwright` (`npx playwright install` xoá bản cũ; đường dẫn ghim cứng làm render chết với "Browser exited").
- Python có numpy (không có scipy/PIL; đọc/ghi ảnh qua ffmpeg `rawvideo`).
- Lệnh nền có thể báo xong trước khi render thật xong (fork/`setsid` trên Linux). Chờ dòng `DONE out/picture.mp4` trong log rồi mới mix (R-003 suýt mix hình cũ).

## 6. QC — trước khi gửi bạn

1. Giọng: Whisper chạy trên máy (`~\.venvs\whisper\Scripts\python.exe tools\whisper_check.py voice.wav [đầu cuối]`, GPU, không tốn credit) nghe lại, đối chiếu mọi tên riêng/số. **Không** dùng Scribe/API trả phí để QC (bạn dặn). Sửa đoạn nào chỉ nghe lại đoạn đó (truyền giây đầu–cuối). Giọng Bắc: tr/ch, s/x, gi/d/r nghe lẫn là bình thường, không thu lại vì thế. Whisper **không** nghe ra giọng trôi vùng miền (CH-01 chương 3 trôi sang giọng Trung/Nam, bạn phát hiện): tự nghe lướt đầu mỗi cảnh; cảnh nào trôi thì sinh 3 seed khác cho riêng cảnh đó, gửi bạn nghe chọn. Phim đã render thì ghép bản mới vào `voice.wav` đúng chỗ cũ, `atempo` kéo cho bằng độ dài cũ (lệch ≤ 3%), giữ nguyên `timeline.json`, không render lại hình.
2. Ảnh tổng duyệt 10 giây/khung: chữ đè, cảnh đen, sai vật thể.
   Ảnh lưu trữ: đo màu vùng tối trước khi dùng, bản quét có thể ám màu (TT-05: bóng gương Apollo 11 xanh ngọc, kênh đỏ giữ mức tối đúng); chỉnh rồi ghi trong mô tả.
3. **Mỗi chỗ nối**: khung −0,5 s, giữa, +0,5 s ở hai bên; tìm hình đôi, giật vị trí, chữ hai cảnh đè nhau. Ảnh tĩnh không đủ — xem đoạn quanh chỗ nối ở tốc độ thật.
4. Chớp nháy: `python .claude/skills/lam-video/scripts/flicker.py out/picture.mp4 ffmpeg` → `ISOLATED_STRONG 0`. Hit chụm ở chỗ đồng hồ/ngày/số đang chạy là chữ số đổi, không phải lỗi; cắt cận vài khung để xác nhận, mọi hit ngoài vùng đó phải xem bằng **ba khung liền nhau**, không kết luận từ ảnh tổng duyệt. Chữ hiện đúng một khung ở cuối fade: `1 - smooth(x)` có thể ra số âm cực nhỏ, canvas bỏ qua `globalAlpha` âm và giữ alpha trước đó (TT-05); hàm vẽ chữ phải có `if(!(a>0))return` và kẹp `a` về tối đa 1.
5. `mix.py`: final −14 ±0,5 LUFS, peak ≤ −1. Phụ đề `srt.py`.
6. Logo: Reels, Shorts và video Facebook mới in logo khi xuất cuối (`python scripts/burn_logo.py in.mp4 out.mp4`, không render lại). Phim dài lên YouTube giữ bản sạch vì kênh đã có watermark riêng (`scripts/channel_branding.py`); không in cả hai.
7. Reels: mở bằng hình mạnh ngay giây 0 (câu hỏi/con số trong 3 s đầu, không dẫn nhập), **Reel cắt từ phim mà mở bằng câu kể giữa mạch ("Giu nô là tàu đầu tiên…") chỉ đạt 1–8k, Reel câu hỏi đời thường 30–255k (số liệu 10/11)**: chọn đoạn bắt đầu bằng câu hỏi của chính lời phim, hoặc ghép câu hỏi mở phim với câu trả lời kết phim (TT-08 R10: cold open + ending, cắt thẳng), bỏ câu nhắc "tập trước". Khung dọc tối/chủ thể nhỏ (bầu trời đêm, mặt đêm hành tinh) thì không đăng, dựng lại khung riêng. chủ thể lấp khung dọc, kết trọn ý. Reel lẻ 30–45 s, nhắm ~38–42 s (QB-03/04/05 bản 28–31 s bạn thấy "hay nhưng ngắn": thêm **một nhịp leo thang** cùng ý, có số/sự kiện mới, không kéo chậm hình), câu trả lời giữ tới cuối, khung cuối nối về khung đầu cho vòng lặp (FB 02/11: xem TB 25,2 s, chuẩn trang kiếm tiền 33,3 s). **Không in phụ đề** vào Reels (bạn muốn hình sạch). Reel đứng riêng không có chương: cắt câu đọc "Chương n." ở đầu cảnh (`lead()` trong `tools/reels.py`), thẻ tiêu đề khung dọc chỉ giữ tên chương, bỏ dòng "CHƯƠNG n" (`hud.ts`).
8. Bản xem thử < 30 MB (540p, ~650 kbps, chia phần) gửi bạn; cập nhật TRACKER "Chờ duyệt". Báo cả lỗi nhỏ còn lại.

## Giữ skill sống

Sau mỗi lần bạn góp ý một video và mỗi lần sửa theo góp ý: nếu bài học dùng lại được cho tập sau, sửa thẳng vào mục liên quan ở file này (gộp, không chỉ nối thêm), commit + push, báo bạn một dòng. Lỗi chỉ riêng một tập thì không đưa vào.

## Tham khảo sâu

Bài học dùng được cho mọi video cũng ghi vào bộ chung `video-skills/` (repo riêng `Thaianng/video-skills`: sửa `references/`, tăng version ở mọi manifest + README, chạy `npm ci && npm run check && PATH=<tt-ffmpeg>:$PATH npm test`, commit + push).

Bộ chung `video-skills:video-motion-design` (đọc `references/editorial-continuity.md`, `motion-direction.md`, `short-form.md`) khi cần kỹ thuật chi tiết; bộ này thắng khi hai bên khác nhau.
