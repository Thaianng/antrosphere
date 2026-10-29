# Kính thiên văn và đài quan sát — 29/10/2026

Yêu cầu: bổ sung các kính/đài quan sát nổi tiếng, đặc biệt tên “Sphere”, đồng thời giữ các tính năng hành tinh, va chạm và cinematic hiện có.

## Nội dung

Thêm 16 mục không gian: SPHEREx, Roman, Euclid, Gaia, XMM-Newton, NuSTAR, IXPE, AstroSat, Insight-HXMT, WMAP, Planck, Herschel, WISE/NEOWISE, IRAS, XRISM và Einstein Probe. Bảy mục đã có tên trong atlas nay được gắn mô hình; các mục mới được tìm và mở trực tiếp qua bộ sưu tập, không tạo quỹ đạo giả.

Cả 26 địa điểm đài quan sát vốn có trên bản đồ đều nối tới mô hình 3D. Có thêm SPHERE, thiết bị trên VLT UT3, thành 27 mục mặt đất/thiết bị. Tổng bộ sưu tập: **124 mục, 120 mô hình riêng, 15 nhóm điểm đến**. Hai nhóm riêng là **Kính vũ trụ** và **Đài mặt đất**; những mục không gian đã có như Hubble, Webb, Chandra, TESS và Spitzer cũng nằm trong nhóm kính vũ trụ.

SPHEREx là tàu khảo sát hồng ngoại với 3 lớp chắn photon hình nón, gương 20 cm và 102 kênh phổ. SPHERE là thiết bị VLT với các phân hệ IRDIS, IFS, ZIMPOL. Không dùng cùng tên/mô hình cho hai thiết bị. Roman được ghi theo NASA là đã phóng 30/8/2026; ELT vẫn được ghi đang xây dựng, quan sát thử dự kiến năm 2029. Arecibo được ghi là tái dựng lịch sử trước sụp đổ năm 2020.

[Hồ sơ nguồn, cách tạo lại và giới hạn các bản minh họa](../public/models/OBSERVATORY-SOURCES.md). Roman/WMAP dùng mô hình NASA gốc, những mô hình còn lại của đợt này được ghi rõ là minh họa/cắt lớp, không phải CAD hay khảo sát địa điểm.

## Luồng dùng và UI

- Tìm `SPHEREx`, `SPHERE`, `Roman`, `Rubin`, `ALMA`, v.v. trong ô tìm kiếm; hàng **Mô hình 3D** mở trực tiếp bộ xem.
- Chọn điểm đài quan sát trên Trái Đất rồi mở **Tàu & đài quan sát 3D** để xem đúng địa điểm vừa chọn.
- Bộ sưu tập có nhóm kính không gian và đài mặt đất; bộ lọc phân biệt quang học, vô tuyến, đầu dò khác và thiết bị.
- Mô hình mặt đất dùng bệ trưng bày, không đặt một đài quan sát mặt đất lên quỹ đạo quanh địa cầu. Đóng bộ xem trả focus về ô tìm kiếm hoặc nút đã mở; mở trực tiếp từ tìm kiếm giữ thời gian/camera atlas.

Giữ hệ thiết kế tối/cyan, Space Grotesk và các ô chọn native hiện có. Đây là phần mở rộng màn hình làm việc, không đổi sang phong cách landing page. Giữ giới hạn 1,2 triệu pixel, DPR 1,5, renderer/GLTF loader dùng chung và giải phóng tài nguyên khi đóng/đổi. Gộp các đoạn khung, cảm biến và gương tĩnh để tránh hàng trăm draw call.

## Kiểm chứng

- `npm run check:spacecraft`: tính toàn vẹn GLB, nguồn chính thức, SHA-256 tài nguyên NASA, phân loại và giới hạn hình học; kiểm tra mọi nhãn đài quan sát trên bản đồ có mục 3D tương ứng.
- `scripts/observatories.check.mjs`: SPHEREx/SPHERE khác mô hình và khác môi trường, 3 lớp chắn SPHEREx, 7 mục kính atlas được gắn mô hình, dưới 150.000 tam giác cho các tài nguyên mới, dưới 100 mesh cho mỗi mô hình mặt đất.
- Playwright dựng đủ 124 mục, kiểm tra nguồn/bộ lọc, SPHEREx/SPHERE qua tìm kiếm, liên kết VLT từ vị trí Trái Đất, giữ trạng thái atlas, trả focus và các kích thước điện thoại/ngang. Bộ kiểm tra Sao Thủy hiện có được giữ lại.

Chrome DevTools MCP không có trong phiên; dùng Chromium/Playwright riêng với SwiftShader. Kết quả này kiểm chứng render và vòng đời tài nguyên, không phải đo FPS GPU trên mọi thiết bị. Ảnh kiểm tra nằm tại `/tmp/antrosphere-observatory-*.png` và `/tmp/antrosphere-spacecraft-tested-*.png`.
