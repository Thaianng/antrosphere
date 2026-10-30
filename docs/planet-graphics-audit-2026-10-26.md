# Antrosphere — rà soát và nâng cấp đồ họa, 26/10/2026

Phạm vi: renderer Atlas chính dùng làm nguồn quay video dọc; 8 hành tinh, Mặt Trăng và 20 vệ tinh tự nhiên khác, Pluto/Ceres, cùng kiểm tra tài sản tàu/vệ tinh nhân tạo. Chế độ Cinematic được nâng trực tiếp; nguồn Mặt Trời mới và các video EP-017/018/019 được giữ nguyên.

## Thay đổi đã thực hiện

| Nhóm | Thay đổi | Nguồn / giới hạn |
|---|---|---|
| Sao Thủy, Sao Hỏa | Bản đồ nguồn 8192×4096 khi quay cận ở Cinematic; dự phòng 4K rồi bản nền | INOVE / Solar System Scope, CC BY 4.0; không upscale hoặc vẽ thêm địa hình |
| Mặt Trăng | Ảnh ghép LRO 4096×2048; thêm góc xem maria/cao nguyên; lưới Cinematic mịn hơn | NASA/GSFC/ASU; bản nền và địa hình LRO/LOLA cũ vẫn hoạt động |
| Sao Kim | Chất liệu đỉnh mây màu kem dịu hơn, chuyển động và vi chi tiết đồng bộ với dòng khí | Vẫn là mây dày che kín bề mặt; nét mây đã tăng tương phản |
| Trái Đất | Giữ ảnh Blue Marble theo mùa, lớp mây riêng; tinh chỉnh bóng và ánh sáng chạng vạng của mây | Vi địa hình dùng DEM khi có; không thay ảnh theo mùa |
| Sao Mộc, Sao Thổ | Vi chi tiết mây đi cùng luồng khí và xoáy, lọc theo độ lớn pixel | Nguồn bản đồ thực tế chỉ 4K; bão và lục giác là minh họa, không phải thời tiết trực tiếp |
| Thiên Vương, Hải Vương | Hai bảng màu xanh nhạt gần nhau; Hải Vương hơi xanh lam hơn | Hướng màu theo nghiên cứu Oxford 2024, chưa hiệu chuẩn quang phổ; bản đồ vẫn 2K, Vết Tối là lịch sử Voyager |
| Bề mặt đá/băng | Các đáp ứng khác nhau cho regolith, Io, băng tươi, băng tối nhiều hố va chạm, sương giá Pluto/Triton | Vi nhám dưới độ phân giải bản đồ là minh họa vật liệu; không phải độ cao đo đạc |
| Phobos, Deimos | Thay ảnh Mặt Trăng dùng nhầm bằng ảnh riêng 1440×720; hình ellipsoid theo kích thước NASA; normal và tọa độ ảnh được giữ đúng | Mô hình hình dạng tổng thể, chưa phải lưới địa hình chi tiết |
| Umbriel | Thay ảnh Mặt Trăng dùng nhầm bằng ảnh Voyager/USGS 1440×720 | Vùng chưa có ảnh dùng màu trơn, không bịa hố va chạm |
| Titan | Thay ảnh mặt đất hồng ngoại đang dùng như ảnh khả kiến bằng màn sương cam mượt | Trường sương là minh họa; mặt đất không lộ qua khí quyển |
| Vệ tinh có ảnh thiếu | Góc kiểm tra hướng vào phần được chụp của Miranda, Ariel, Umbriel, Titania, Oberon, Triton, Charon | Dùng ánh sáng quan sát; không thay thời gian, không khẳng định bán cầu này đang được Mặt Trời chiếu sáng |
| Vành đai | Bổ sung mô hình hướng tâm cho các vành chính của Mộc/Thiên Vương/Hải Vương | Bán kính và độ dày quang học NASA/PDS; vành mảnh được lấy trung bình theo pixel, không cố nới rộng để trông sáng hơn; màu/tán xạ là minh họa, không tái dựng đầy đủ các cung vành hoặc halo 3D |

Lưới các vệ tinh ở Cinematic tăng từ 64×32 lên 160×80. Lite/Balanced giữ độ chia lưới cũ; hai hình dạng Phobos/Deimos không tăng số đỉnh. Chất liệu mới lọc chi tiết nhỏ để giảm nhấp nháy khi đổi khoảng cách, chặn độ dốc bất thường ở cực/rìa cầu, và giảm ánh sáng tự bù không theo nhật thực. Chương trình Sun/star/corona và các module solar không bị sửa.

Hệ tải chỉ giữ **một bản đồ cận cảnh bổ sung** tại một thời điểm. Ảnh đến muộn được hủy, rời chế độ Atlas sẽ trả bản nền và giải phóng ảnh cận, lỗi tải thử mỗi tầng một lần. Cinematic có thể dùng 8K; Save-Data/Lite/Balanced không tự tải các ảnh mới này. Các bản đồ nền đã xem có cache riêng như trước.

## Vì sao các hành tinh nhìn gần nhau?

Dữ liệu vật lý và tọa độ vẽ là hai lớp riêng. 1 đơn vị cảnh vật lý = 1 triệu km; vị trí hành tinh dùng các phần tử Kepler xấp xỉ của JPL. Bán kính danh mục được làm tròn và phân biệt bán kính xích đạo với bán kính trung bình; đây không phải mô hình đo đạc chính xác từng mét.

| Chế độ | Kích thước | Khoảng cách hành tinh tới Mặt Trời | Quỹ đạo vệ tinh quanh thiên thể mẹ |
|---|---|---|---|
| Explore | Hành tinh/vệ tinh ×40; Mặt Trời ×5; các đĩa quá nhỏ còn được phóng thêm theo pixel | Giữ tỷ lệ vật lý | ×40, theo kích thước thiên thể mẹ |
| Diagram | Hành tinh/vệ tinh ×150; Mặt Trời ×8; có phóng thêm theo pixel | Nén phi tuyến: `6 × sqrt(r)` với `r` tính bằng đơn vị cảnh | ×45, làm hệ vệ tinh trông sát hơn tương đối với kích thước hành tinh |
| Real | ×1; bỏ phóng đại tối thiểu theo pixel | ×1 | ×1 |

Nút **Solar System / Hệ Mặt Trời** tự dùng Diagram nếu chưa chọn Real. Đây là nguyên nhân chính khi xem toàn hệ thấy mọi thứ gần nhau. Cả so sánh kích thước Mặt Trời với hành tinh và đo khoảng cách trên hình Explore/Diagram đều dễ gây hiểu nhầm.

Đã đưa lựa chọn **Tỷ lệ kích thước và khoảng cách** ra cạnh thanh thời gian, giải thích riêng từng chế độ và giữ đồng bộ với thiết lập cũ. `atlas.scale('real')` cũng dùng được cho công cụ quay.

Ví dụ: nếu đường kính xích đạo Trái Đất là **1 cm**, đường kính Mặt Trời khoảng **1,09 m** và khoảng cách 1 AU khoảng **117 m**. Trên cùng một khung hình toàn hệ đúng tỷ lệ, các hành tinh phần lớn chỉ còn những chấm nhỏ.

**Tỷ lệ đúng không đồng nghĩa quỹ đạo chính xác tuyệt đối.** Phần tử hành tinh hiện dùng bộ JPL cho 1800–2050; app vẫn cho chọn ngày xa hơn nên không nên dùng ngoài khoảng này để khẳng định cấu hình quan trắc chính xác. Mặt Trăng có chuỗi Meeus riêng; phần lớn vệ tinh khác dùng quỹ đạo tròn và pha gần đúng quanh mặt phẳng xích đạo hành tinh mẹ. Chúng phù hợp minh họa, không phải dự báo che khuất hoặc điều hướng tàu.

## Ảnh và bằng chứng

- [So sánh trước/sau](reviews/planet-graphics-2026-10-26/before-after.jpg).
- [Góc xem phần bề mặt đã được chụp](reviews/planet-graphics-2026-10-26/imaged-hemispheres.jpg).
- [Sao Thổ ở nguồn 2160×3840](reviews/planet-graphics-2026-10-26/saturn-2160x3840.jpg).
- [Các hành tinh và Mặt Trăng](reviews/planet-graphics-2026-10-26/planets.jpg).
- [20 vệ tinh tự nhiên còn lại — góc ánh sáng tự nhiên](reviews/planet-graphics-2026-10-26/moons.jpg). Các vùng trơn là nơi thiếu ảnh; xem thêm góc kiểm tra phía đã được chụp.
- [Dữ liệu runtime của 33 góc](reviews/planet-graphics-2026-10-26/runtime.json).
- [Kiểm kê 50 tàu/vệ tinh nhân tạo](reviews/planet-graphics-2026-10-26/spacecraft.md): 28 mục dùng 26 GLB có đủ dữ liệu; 22 mục chưa có mô hình riêng. Không thay bằng tàu tưởng tượng. ISS và Hubble đã tải mô hình thật trong kiểm tra trình duyệt.
- [Nguồn và giấy phép bản đồ hành tinh](../public/textures/PLANET-SOURCES.md); [nguồn ảnh, độ phủ và hình dạng vệ tinh](../public/textures/MOON-SOURCES.md); [hash ảnh tải mới](../public/textures/moons/source-manifest.json).

Chọn Cinematic, tìm thiên thể, rồi dùng nút **Xem…** trong thẻ thông tin để vào góc kiểm tra. Ẩn UI bằng H khi quay; các đường quỹ đạo có thể tắt trong Layers. Với công cụ tự động: `atlas.go(id)`, chờ `!atlas.state().flying`, rồi `atlas.inspect()`. Trạng thái `surface.inspection` cho biết khi nào đang dùng ánh sáng quan sát.

## Kiểm tra

- `npm run build`: đạt TypeScript và bản dựng Vite. Cảnh báo bundle lớn sẵn có vẫn còn.
- `npm run check:planet-graphics`: đạt kiểm tra vật liệu/tài sản, hình ellipsoid/normal/UV, bộ tải và giới hạn chất lượng, vành đai, solar, weather.
- `npm run check`: đạt bộ thiên văn/lịch hiện có.
- 82 biến thể GLSL ES 3 được biên dịch CPU bằng glslangValidator; kiểm tra giữ nguyên Sun/shared code đạt. Hai bảng màu ice giant là thay đổi có chủ đích ở mọi mức chất lượng; phần vi vật liệu mới chỉ bật ở Cinematic.
- 10 bài Playwright liên quan đồ họa/tỷ lệ đạt trên GPU thật, gồm 8 hành tinh + Mặt Trăng, đổi chất lượng/khôi phục trạng thái, offline, độ tương phản mây Sao Kim, 8K→4K→bản nền, tỷ lệ vật lý, bố cục điện thoại và 7 góc kiểm tra vùng có ảnh của các vệ tinh. Không chạy lại bài phát sinh ảnh địa hình qua mạng vì không đổi hệ tải tile.
- Lượt duyệt 33 góc không có lỗi JavaScript/shader và không có lỗi tải ảnh/mô hình nội bộ. `/api/usage` trả 404 khi chạy Vite độc lập vì không có backend thống kê; không phải lỗi đồ họa.
- Ở 720×1280, Cinematic trên RTX 3060 Ti, các bề mặt tự nhiên đạt nhịp RAF trung bình khoảng 16,66–17,26 ms; ISS/Hubble lần lượt 25,60/19,05 ms trong mẫu 28 khoảng. Đây là mẫu web ngắn, không phải bảo đảm tốc độ render video hoặc mọi góc máy.

Đã đo thêm 90 khoảng RAF/cảnh, cùng nội dung và GPU, kiểm tra trực tiếp kích thước drawing buffer. Ở 1080×1920, cả 6 cảnh mẫu khoảng 60 fps. Nguồn 2160×3840 có kết quả sau (không phải tốc độ xuất MP4):

| Cảnh | 1080×1920 | 2160×3840 |
|---|---:|---:|
| Sao Thủy | 60,0 fps | 60,0 fps |
| Sao Kim | 60,0 fps | 53,5 fps |
| Trái Đất | 60,0 fps | 49,5 fps |
| Mặt Trăng | 60,0 fps | 60,0 fps |
| Sao Thổ | 60,0 fps | 60,0 fps |
| Hải Vương | 60,0 fps | 46,2 fps |

[Thông số và trạng thái từng cảnh](reviews/planet-graphics-2026-10-26/benchmark.json). Lấy mẫu ngắn sau khi tải ảnh; thời gian tải, GPU khác, cảnh khác hoặc các mô hình tàu lớn có thể khác. Các cảnh 4K nặng nên quay/render từng khung nếu cần đầu ra 60 fps ổn định. Một lần thử ban đầu đổi DPR sau khi renderer đã khởi tạo vẫn giữ buffer 1080p; lần thử đó bị loại. Số liệu supersampling trong bảng lấy từ trình duyệt mới, đặt DPR trước khi app khởi tạo và xác nhận buffer 2160×3840 thật. Renderer GPU được xác minh là ANGLE / D3D12 / NVIDIA GeForce RTX 3060 Ti, không phải SwiftShader.

## Nguồn khoa học chính

- [NASA/JPL — thông số vật lý hành tinh](https://ssd.jpl.nasa.gov/planets/phys_par.html).
- [NASA/JPL — phần tử vị trí xấp xỉ, độ chính xác và khoảng hiệu lực](https://ssd.jpl.nasa.gov/planets/approx_pos.html).
- [NASA — CGI Moon Kit / LRO](https://svs.gsfc.nasa.gov/4720/).
- [NASA — kích thước Phobos/Deimos](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html).
- [Oxford 2024 — màu khả kiến Thiên Vương/Hải Vương](https://www.ox.ac.uk/news/2024-01-05-new-images-reveal-what-neptune-and-uranus-really-look-0).
- [NASA — vành Thiên Vương](https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranringfact.html); [PDS — vành Hải Vương](https://pds-rings.seti.org/neptune/neptune_rings_table.html); [PDS — vành Mộc](https://pds-rings.seti.org/jupiter/jupiter_rings_table.html).

Ghi chú tài sản cho sản xuất: bản đồ Blue Marble và các ảnh NASA có hồ sơ nguồn riêng. Tile cận cảnh Trái Đất hiện kế thừa nguồn EOX Sentinel-2 cloudless CC BY-NC-SA 4.0; không gộp nguồn này vào nhãn NASA/public domain khi chọn cảnh cho sản phẩm thương mại. Một số bản đồ vệ tinh kế thừa chưa có hồ sơ tác giả/giấy phép riêng đầy đủ; phần kiểm kê ghi rõ thay vì suy đoán.
