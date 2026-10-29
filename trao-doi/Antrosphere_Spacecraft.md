# Tàu thăm dò và bộ sưu tập 3D — 29/10/2026

## Phạm vi và kết quả rà soát

Yêu cầu: rà tàu Mặt Trời, Sao Kim, Mặt Trăng và các tàu đã có, cải thiện đồ họa (đặc biệt Voyager), giữ chế độ cinematic/video hiện tại.

Danh mục chính có 50 tàu/trạm/đài quan sát. Trước đợt này, 28 mục có mô hình. Nay 34 mục có mô hình trong atlas; BepiColombo có thêm cấu hình hành trình lịch sử trong bộ xem 3D, không gán cấu hình cũ này cho vị trí hiện tại. Bộ sưu tập gồm **46 mục, 44 mô hình riêng, 9 nhóm điểm đến**. Đây là tuyển tập các nhiệm vụ tiêu biểu, không phải toàn bộ lịch sử thám hiểm không gian.

| Nhóm | Nội dung 3D |
| --- | --- |
| Mặt Trời | Parker, Solar Orbiter, SDO, Hinode, IRIS, Ulysses, SOHO, STEREO, ACE, Wind |
| Sao Kim | Magellan, Venus Express, Akatsuki; các tàu bay ngang Mariner 10, Parker, Solar Orbiter, Galileo |
| Mặt Trăng | LRO, mô-đun đổ bộ Apollo, LADEE, Clementine |
| Sao Thủy | Mariner 10, MESSENGER, BepiColombo |
| Sao Hỏa | MRO, MAVEN, Mars Odyssey |
| Các nhóm khác | Voyager 1/2, Pioneer 10/11, New Horizons, Juno, Cassini, Galileo, Rosetta, Dawn, NEAR, Stardust, Deep Impact, OSIRIS-REx; ISS và các đài quan sát có mô hình |

Các mục trong danh mục chính vẫn chưa có mô hình riêng: Tiangong, XMM-Newton, NuSTAR, IXPE, AstroSat, Insight-HXMT, Gaia, Euclid, JUICE, Europa Clipper, Lucy, Psyche, Mars Express, Hayabusa2, DART. Không thay bằng một hình tàu chung rồi coi đó là đúng thiết kế.

## Đồ họa và dữ liệu

- Voyager và LRO chuyển sang bản NASA B có ảnh bề mặt; hình học nhẹ hơn bản cũ. MAVEN dùng bản B 44.915 tam giác, loại bỏ bản A 1,75 triệu tam giác.
- Mô hình gốc giữ bản đồ màu, pháp tuyến, kim loại và độ nhám. Các vật liệu cũ chỉ có màu và có tên rõ ràng như gold/silver/solar face được bổ sung phản xạ theo loại bề mặt. Mô-đun Apollo có hiệu chỉnh lớp kim loại ở các vật liệu tương ứng.
- Một bản đồ phản xạ dùng chung cho mỗi renderer. Bộ xem dùng ánh sáng trưng bày; atlas dùng phản xạ yếu, với Mặt Trời là nguồn sáng chính.
- Venus Express, Akatsuki, Solar Orbiter và IRIS được dựng minh họa theo sơ đồ/mô tả của ESA, JAXA và NASA. Giao diện ghi rõ chúng không phải mô hình kỹ thuật. Akatsuki có ăng-ten phẳng; Solar Orbiter có tấm chắn nhiệt đen và các cửa quan sát.
- Tấm chắn nhiệt Solar Orbiter luôn hướng về Mặt Trời trong atlas. Tư thế các tàu là định hướng minh họa, không phải luồng dữ liệu attitude trực tiếp.
- Mốc thời gian chỉ mô tả lịch sử/phóng tàu. Không tự tạo vị trí hiện tại cho tàu đã kết thúc nhiệm vụ. Akatsuki ghi 2010–2025, không gọi là đang hoạt động.
- [Nguồn mô hình và cách tạo lại](../public/models/SPACECRAFT-SOURCES.md); [URL, SHA-256 và kích thước từng tài nguyên NASA](../public/models/SPACECRAFT-ASSETS.json).

## Giao diện và giới hạn tài nguyên

Mở từ bảng thông tin của Mặt Trời, hành tinh hoặc tàu: **Khám phá tàu vũ trụ 3D**. Chọn điểm đến rồi chọn tàu; có nút tàu trước/sau, xoay, thu phóng, đặt lại góc nhìn và liên kết nguồn. Dùng hệ thiết kế tối/cyan, Space Grotesk và IBM Plex Mono hiện có. Hai ô chọn thay thế dãy tab dài. Trên điện thoại phần thông tin ở dưới, trên desktop ở bên phải; khung mô hình tự căn theo khoảng trống giữa các điều khiển.

Chỉ tải mô hình được chọn. Dùng renderer và GLTF/Draco loader chung của atlas; không tạo thêm WebGL context hay nhóm decoder cho mỗi lần mở. Bản đồ nền tối đa 2K, DPR tối đa 1,5 và ngân sách 1,2 triệu pixel. Hủy bỏ kết quả tải muộn khi đã đổi tàu/đóng. Giải phóng hình học, vật liệu, texture và render target khi chuyển cảnh. Thời gian và camera atlas giữ nguyên khi xem bộ sưu tập.

Tham chiếu UI đã xem trực tiếp: `/tmp/antrosphere-spacecraft-voyager1.png`, `/tmp/antrosphere-spacecraft-magellan.png`, `/tmp/antrosphere-spacecraft-apollo-lm.png`, `/tmp/antrosphere-spacecraft-solarorbiter.png`, `/tmp/antrosphere-mission-phone.png`. Bản chụp kiểm thử cập nhật lưu tại `/tmp/antrosphere-spacecraft-tested-*.png` và `/tmp/antrosphere-spacecraft-phone-*.png`.

## Kiểm tra

- `npm run check:spacecraft`: danh mục, nguồn, SHA-256 tài nguyên gốc, ảnh nhúng, hình học, vật liệu nhiều phần và đường dẫn nền.
- `node scripts/mercury-missions.check.ts`: giữ kiểm tra ba tàu Sao Thủy, gồm bốn atlas gốc của ESA.
- `npm run test:cinematic -- --grep 'Spacecraft collection|Mercury'`: dựng mọi mục trong bộ sưu tập, khôi phục trạng thái atlas, đổi tàu nhiều lần, Lite trên điện thoại/tablet/ngang, lỗi tải và thử lại, phím điều khiển, texture Sao Thủy và đóng khi decoder đang tải.

Chrome DevTools MCP không được cấu hình trong phiên này; kiểm tra trình duyệt dùng Playwright/Chromium riêng với SwiftShader. Đây là kiểm chứng render và vòng đời tài nguyên, không phải đo FPS GPU trên thiết bị người dùng.
