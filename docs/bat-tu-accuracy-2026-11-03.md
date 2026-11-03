**Kiểm chứng độ chính xác Bát tự — 03/11/2026**

Đã bổ sung bộ kiểm tra độc lập, tìm được và sửa một sai lệch có thể làm đổi trụ giờ khi dùng giờ Mặt Trời. Mã hiện tại có phiên bản `bazi-1.0.1/lunar-typescript-1.8.6`.

**Nguồn đối chứng**

Các thời điểm giao tiết được đối chiếu trực tiếp với 60 mốc đổi tháng của HKO trong các năm 2024–2028. Bảng chính thức làm tròn tới phút và dùng múi giờ UTC+8. Đã đọc đường dẫn XML mà trang HKO sử dụng; dữ liệu và mã băm của từng nguồn được lưu trong bộ mẫu. [HKO: ngày giờ tiết khí](https://www.hko.gov.hk/en/gts/astronomy/Solar_Term.htm).

Đối chứng thiên văn riêng dùng dữ liệu **JPL DE440s** và Skyfield 1.55. Trình tạo mẫu tìm nghiệm hoàng kinh biểu kiến địa tâm của Mặt Trời trong hệ hoàng đạo/xuân phân thật tại thời điểm xét. Nó không nhập bộ tính Bát tự hay `lunar-typescript`. DE440s bao phủ 1849–2150, đủ cho miền ngày sinh đang hỗ trợ. [JPL: hệ thiên thể DE440](https://ssd.jpl.nasa.gov/planets/eph_export.html), [Skyfield: dữ liệu JPL](https://rhodesmill.org/skyfield/planets.html), [Skyfield: hệ tọa độ hoàng đạo](https://rhodesmill.org/skyfield/coordinates.html#ecliptic-coordinates).

Chu kỳ can chi ngày lấy mốc từ lịch tháng 2/2026 của HKO: 01/02 là Bính Ngọ, 04/02 Kỷ Dậu, 09/02 Giáp Dần, 16/02 Tân Dậu, 17/02 Nhâm Tuất, 28/02 Quý Dậu. Đã xem trực tiếp bản PDF vì chữ được vẽ dưới dạng đường nét, không trích được thành văn bản. Quy tắc can giờ kiểm tra theo năm hàng của bảng HKO, đồng thời áp dụng rõ hai quy ước giờ Tý mà ứng dụng hỗ trợ. [Lịch HKO tháng 2/2026](https://www.hko.gov.hk/en/gts/astron2026/files/2026cal02.pdf), [HKO: bảng can giờ](https://www.hko.gov.hk/en/gts/time/stemsandbranches.htm).

**Kết quả đo và kiểm tra**

| Hạng mục | Phạm vi | Kết quả |
| --- | --- | --- |
| Giao tiết đối chiếu HKO | 60 mốc, 2024–2028 | Sai khác lớn nhất 31 giây so với giá trị đã làm tròn tới phút; nằm trong ngưỡng 35 giây của kiểm tra. |
| Giao tiết đối chiếu JPL trên thang TT | 2.400 mốc, 1900–2099 | Sai khác lớn nhất khoảng 2,684 giây; kiểm tra dùng cùng mô hình Delta T khi đổi thời gian ứng dụng sang TT để tách riêng sai số vị trí Mặt Trời. |
| Giao tiết đối chiếu JPL trên thang UTC gần hiện tại | 60 mốc, 2024–2028 | Sai khác lớn nhất khoảng 2,234 giây. |
| Can chi ngày | Toàn bộ 73.049 ngày trong 1900–2099 | Khớp chu kỳ liên tục đã neo bằng lịch HKO. |
| Ngày và giờ | 60 ngày liên tiếp × 1.440 phút × 2 quy ước | 172.800 lá số khớp trụ ngày và bảng can giờ tham chiếu. |
| Không rõ giờ | 60 ngày × 2 quy ước | 120 ca trả đúng tập trụ có thể xảy ra so với phép quét từng phút; không tự dựng trụ giờ hay đại vận. |
| Trước/sau giao tiết | 2.400 mốc × 4 múi giờ × 2 phía | 19.200 ca qua, lấy cách mốc JPL/UT1 ba phút để bao phủ chênh lệch mô hình giờ trong tương lai. |
| Đúng giao tiết biểu diễn được ở phút nguyên | 43 mốc | Trụ tháng mới có hiệu lực ngay tại thời điểm giao tiết. |
| Thập thần | Toàn bộ 100 cặp can | Khớp bảng tra của thư viện; đây là kiểm tra tuân thủ quy tắc, không phải đối chứng thiên văn. |
| Khởi vận và đại vận | 2.400 ca, đủ năm 1900–2099 và hai giới tính | Khớp chiều vận, tuổi khởi vận, thời điểm giao vận và tám can chi đại vận theo Yun sect 2. Có thêm hai ca tính tay với khoảng cách ba ngày tương ứng một năm. |
| Phương trình thời gian sau sửa | 2.400 mẫu ngày 15 hằng tháng, 1900–2099 | Sai khác lớn nhất khoảng 3,528 giây, trung vị khoảng 0,878 giây so với đồng hồ Mặt Trời biểu kiến tính từ JPL. |

Số đo đầy đủ được máy xuất vào `out/bazi-audit/summary.json` mỗi lần chạy kiểm tra. Các con số trên mô tả đúng những phép đo và tập mẫu đã thực hiện; không phải tuyên bố chính xác tuyệt đối ở mọi thời điểm.

**Lỗi đã tái hiện và sửa**

Công thức phương trình thời gian ban đầu dùng chuỗi Fourier theo ngày trong năm. Trên 2.400 mẫu đối chiếu JPL, sai khác lớn nhất là **62,158 giây**. Đây không chỉ là sai khác hiển thị: với ngày 15/01/2026 lúc 13:09, UTC+7, kinh độ 105°Đ, công thức cũ đưa đồng hồ Mặt Trời qua 13:00 và trả giờ Mùi; đồng hồ đối chứng vẫn trước 13:00, thuộc giờ Ngọ.

Đã thay bằng công thức NOAA/Meeus dựa trên thế kỷ Julian, có xét độ lệch tâm quỹ đạo và độ nghiêng hoàng đạo. Mẫu trên hiện trả **Canh Ngọ**, với giờ sau hiệu chỉnh khoảng 12:59:40. Đã thêm cả kiểm tra thuật toán lẫn kiểm tra trình duyệt cho trường hợp này. [NOAA: mã tính phương trình thời gian](https://gml.noaa.gov/grad/solcalc/main.js).

**Giới hạn của kết luận**

- TT, UT1 và UTC là các thang thời gian khác nhau. So sánh 2.400 mốc trên TT cô lập độ chính xác mô hình Mặt Trời; nó không xác nhận giờ UTC trong tương lai tới vài giây.
- Giữa mô hình Delta T của thư viện và dự báo UT1 của Skyfield, chênh lệch lớn nhất trong các mốc 2029–2099 được đo là khoảng **91,874 giây**. Không sửa một dự báo thành dự báo khác chỉ để phép kiểm tra qua. Giây nhuận và tốc độ quay Trái Đất trong tương lai chưa biết chắc.
- HKO công bố phút đã làm tròn; không dùng `HH:mm` của HKO làm một thời điểm chính xác ở giây `00`.
- Mẫu phương trình thời gian gồm ngày 15 của mỗi tháng qua 200 năm, không phải toàn bộ mọi giây. Giờ Mặt Trời trong giao diện vẫn được mô tả là gần đúng. Sinh sát ranh giới cần xét độ chính xác thời gian ghi nhận.
- Múi giờ là độ lệch UTC người dùng chọn tại ngày sinh. Chưa có tra cứu tự động lịch sử múi giờ/giờ mùa hè theo thành phố.
- Các kiểm tra xác nhận phép lập lịch và việc tuân thủ quy ước. Chúng không kiểm chứng khả năng dự báo đời sống của phần luận mệnh.

**Cách chạy lại**

`npm run check:bazi` chạy bộ mẫu thông thường và kiểm chứng độc lập, hoàn toàn ngoại tuyến. `npm run check` cũng bao gồm cả hai để tránh hồi quy. Bộ mẫu cố định nằm ở [src/bazi.golden.json](../src/bazi.golden.json), kiểm tra ở [src/bazi.accuracy.check.ts](../src/bazi.accuracy.check.ts).

Để tạo lại dữ liệu đối chứng, chạy [scripts/bazi-reference.py](../scripts/bazi-reference.py) với các gói kiểm chứng được ghi ở đầu tệp. Nó tải DE440s và XML HKO vào `out/bazi-audit`, sinh `reference.json` tại đó; không tự ghi đè bộ mẫu đã duyệt trong `src`. Dữ liệu thiên văn và các gói Python chỉ phục vụ kiểm chứng, không được thêm vào mã chạy trên trình duyệt.

Kiểm tra giao diện bằng `npm run test:bazi` với server Calendar hoặc bản preview đang chạy. Có thể đặt `BAZI_BASE_URL` để chọn bản preview.
