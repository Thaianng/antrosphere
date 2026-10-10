# Antrosphere — Hướng phát triển và thiết kế đã chốt

**Cập nhật:** 02/10/2026, bổ sung bàn giao 24 đoạn cặp chính tinh `t3-v2`; giữ kết luận sau 10 vòng trao đổi. Hai người đánh giá không còn bất đồng; chủ dự án đã duyệt phạm vi T1–T6.
**Tài liệu gốc:** [Chiến lược sản phẩm](Antrosphere_GenZ_Product_Strategy.md).

## 1. Quyết định sản phẩm

**Mục tiêu:** có người dùng thật và tìm ra trải nghiệm họ cần. **Tử Vi là trải nghiệm dẫn đầu** trong đợt phát triển này; giữ Lịch làm tiện ích và Atlas làm không gian khám phá riêng.

Cơ sở: chủ dự án cho biết người dùng hiện chủ yếu dùng Tử Vi; một người bạn cảm nhận kết quả tương đương dịch vụ từng trả 500.000 đồng. Đây là tín hiệu giá trị cảm nhận, chưa phải bằng chứng dự đoán chính xác, tỷ lệ thị trường hay mức giá có thể thu.

**Luồng chính:** vào Tử Vi → nhập thông tin → tổng quan cơ bản và lá số miễn phí → đăng nhập để đọc sâu bằng AI → hỏi theo phần → lưu/mở lại.

**Phạm vi:** T1–T6 dưới đây; thứ tự ưu tiên T1–T3 → T4–T5 → T6, không bắt buộc tách lần phát hành. Tận dụng bộ tính, lá số 12 cung, tam phương tứ chính, cách cục, PDF, 5 phần AI, lưu/mở lại và hạn mức đang có.

**Chưa làm trong đợt này:** thanh toán, Together, quà số, Birth Sky Story, streak, Wrapped, chia sẻ chọn lọc, hệ thống lưu bài mới, quy tắc tính mới, so sánh nhiều lá số, AI khách vãng lai và app native. Giữ web/PWA; chưa chốt công nghệ app.

## 2. Thiết kế T1–T6

### T1 — Lối vào

- Ở `/cua-toi`, Tử Vi là ô đầu tiên. Người chưa dùng công cụ nào thì Tử Vi mở mặc định; người quay lại thì mở công cụ dùng gần nhất, như hiện nay.
- Link `/cua-toi#tuvi` (dùng cho dòng dẫn từ trang Lịch) **luôn mở Tử Vi**, kể cả khi công cụ dùng gần nhất là công cụ khác.
- Dòng giới thiệu: “Lá số 12 cung, tổng quan về bạn, và đọc sâu từng mặt: tính cách, tình cảm, công việc, vận năm. Phần đọc sâu bằng AI cần đăng nhập.”
- Phần phương pháp nằm trong mục bấm để mở “Cách lập lá số”, cỡ chữ bình thường.

### T2 — Giờ sinh

Có ba chế độ nhập: **Biết giờ cụ thể / Biết khoảng giờ / Không biết giờ**.

- **Ngày và giờ nhập là ngày giờ trên đồng hồ tại nơi sinh,** theo múi giờ đã chọn. Bộ tính hiện có đổi sang giờ Việt Nam (UTC+7) rồi lấy giờ chi.
- **Danh sách khoảng giờ có 13 lựa chọn, theo dạng nửa mở [đầu, cuối):**
  - “00:00 đến trước 01:00, đầu ngày đã chọn”;
  - “01:00 đến trước 03:00”, …, “21:00 đến trước 23:00”;
  - “23:00 đến trước 24:00, cuối ngày đã chọn”.
  - Khi múi giờ là UTC+7, tên chi được ghi kèm, ví dụ “(giờ Sửu)”. Khi múi giờ khác, danh sách chỉ ghi giờ số, và tên chi chỉ hiện sau khi đã đổi giờ.
- **Điều kiện lập lá số:** mọi thời điểm trong khoảng [đầu, cuối) sau khi đổi sang giờ Việt Nam phải cùng một giờ chi **và** cùng một ngày tính lá số (theo cách tính giờ Tý đang chọn).
  - Cách kiểm tra: xét thời điểm đầu và thời điểm “cuối − 1 phút”. Ranh giới giờ chi và ranh giới ngày đều rơi vào giờ tròn, nên kiểm hai điểm này là đủ.
  - Đủ điều kiện: lập lá số và hiện dòng “Lập theo khoảng giờ: lá số chỉ cần giờ chi, nên khoảng này đủ.”
  - Không đủ: không lập lá số. Câu báo: “{khoảng} ({múi giờ}) là {khoảng đã đổi} giờ Việt Nam, rơi vào hai giờ ({chi 1} và {chi 2}). Chọn giờ cụ thể để lập lá số.” Nếu lý do là khác ngày: “… rơi vào hai ngày tính lá số khác nhau. Chọn giờ cụ thể để lập lá số.”
- **Không biết giờ:** không lập lá số. Câu báo: “Lá số Tử Vi cần giờ sinh. [Xem Vận hạn năm →] Phần này chỉ cần ngày sinh; đây là nội dung khác và không thay cho lá số.”
- **Lưu, mở lại và gửi AI:** lưu cả chế độ nhập, khoảng giờ tại nơi sinh, ngày, múi giờ và trường phái. Với khoảng giờ, phần gửi AI dùng giờ chi chứ không dùng giờ phút. Hồ sơ và bài đã lưu theo giờ cụ thể vẫn mở được như cũ.
- **Không làm:** đoán múi giờ theo địa danh hay theo lịch sử, lấy giờ ở giữa khoảng, so sánh nhiều lá số. Gợi ý “UTC+8 (cả Sài Gòn 1960–1975)” là nhãn **đã có sẵn** trong danh sách múi giờ hiện nay và được giữ nguyên; câu báo lỗi không nhắc tới chuyện này.

### T3 — Tổng quan cơ bản và đi qua bước đăng nhập

- Tiêu đề **“Tổng quan cơ bản”**. Dòng đầu có `{vi_tri_cung_menh}` · `{ban_menh}` · `{cuc}`, ví dụ “Mệnh ở cung Tuất · Dương Liễu Mộc · Thủy Nhị Cục”.
- **Có tối đa 3 ý,** chọn theo quy tắc nội dung ở mục 3:
  1. chính tinh ở cung Mệnh (hoặc vô chính diệu);
  2. vị trí cung Thân;
  3. quan hệ giữa mệnh và cục.
- Mỗi ý có mục “Căn cứ” bấm để mở. Ý nào chưa có văn mẫu đã duyệt thì **bỏ qua ý đó**. Không ghép thêm nội dung để cho đủ ba ý.
- Không gọi AI. Bộ văn mẫu hiện tại là `t3-v1`.
- **Nút đăng nhập:** “Đăng nhập để đọc luận giải AI và lưu bài vào tài khoản. Thông tin vừa nhập sẽ được giữ để bạn tiếp tục.”
  - Trước khi chuyển sang trang đăng nhập, lưu tạm trong sessionStorage: các ô nhập, chế độ giờ, múi giờ, năm xem, trường phái.
  - Khi quay về, khôi phục một lần, xóa bản tạm, vẽ lại lá số và cuộn tới nút “Đọc sâu”. **Không tự gọi AI.**
  - Nếu đăng nhập bị hủy hoặc lỗi, vẫn khôi phục như trên.
  - Dòng giải thích: “Lưu tạm trong trình duyệt để tiếp tục sau đăng nhập.”

### T4 — Hỏi về phần đang đọc

- Mỗi thẻ có nút “Hỏi về phần này”. Bấm nút chỉ mở ô hỏi, có nhãn “Về phần {tên phần}:”; người dùng sửa câu rồi tự bấm gửi.
- Câu hỏi được lưu kèm tên phần. Câu hỏi và câu trả lời đều hiện nhãn phần. Khi mở lại bài, nhãn phần vẫn còn.
- Tên phần được gửi cho AI làm ngữ cảnh. Hạn mức giữ như hiện nay: 5 câu cho mỗi bài, cộng giới hạn theo ngày. Không tạo hội thoại riêng cho từng phần.

### T5 — Lỗi và thử lại

| Tình huống | Hiện trạng mã | Hiển thị |
|---|---|---|
| Đang xếp hàng / đang viết | Đã có | “Đang xếp hàng (vị trí {n})…” / “Đang viết…” |
| Lỗi hệ thống, đã biết bài bị lỗi | Bài lỗi không tính vào hạn mức (`status != 'failed'`) | “Chưa viết xong do lỗi hệ thống. Lượt này không bị tính.” [Thử lại] |
| Mất kết nối, chưa biết kết quả | — | Hỏi lại trạng thái bài trước. Còn chạy: tiếp tục chờ. Đã lỗi: như dòng trên. Chưa tạo: cho gửi lại. Không hiện câu “không bị tính” khi chưa biết kết quả |
| Bấm gửi lần hai | Máy chủ chỉ nhận một yêu cầu đang chờ cho mỗi người (`409 busy`) | Khóa nút khi đang gửi. Nếu máy chủ trả `busy`: chuyển sang trạng thái chờ bài đang chạy |
| Hết lượt | `429 limit` | “Hôm nay đã dùng hết {n} lượt. Bài đã lưu vẫn mở được.” |
| Hết phiên đăng nhập | `401` | Nút đăng nhập, giữ form theo T3 |

Dữ liệu đã nhập luôn được giữ nguyên trong mọi tình huống trên.

### T6 — Phản hồi từng phần

- Ba nút: **Hữu ích / Khó hiểu / Chưa đúng với tôi**, đặt dưới tổng quan cơ bản và dưới từng thẻ AI.
  - Đây là ba loại phản hồi độc lập, không phải một thang điểm.
  - Mỗi phần chọn được một loại trong mỗi lần xem, đổi được.
  - Không bắt buộc. Gửi lỗi thì không chặn việc đọc.
- **Bảng đếm:** `(ngày, phiên bản, nguồn: t3|ai, phần, loại) → số`. Không có cột nào về người dùng hay lá số.
- **Đổi lựa chọn:** trình duyệt nhớ `(ngày, loại)` của lần ghi trước, nhưng **chỉ sau khi máy chủ báo ghi thành công**, rồi gửi kèm trong yêu cầu đổi. Máy chủ giảm đúng dòng của ngày cũ (không xuống dưới 0) và tăng dòng mới. Nếu chưa biết lần trước đã ghi thành công thì không giảm.
- **Báo cáo:** chỉ ghi “số lượt”. Không dùng các cụm “số người”, “tỷ lệ chính xác” hay “điểm chất lượng”.
- **Quyền riêng tư:** thêm vào trang Quyền riêng tư: “Đếm số lần bấm phản hồi theo từng phần, không gắn với bạn hay lá số.” Theo báo cáo bên triển khai, Worker chỉ ghi log lỗi và không bật observability; chưa có đếm lượt vào khu hoặc lập lá số.

## 3. Bộ nội dung T3 đã bàn giao

- **Phiên bản:** `t3-v1` — nay đã nằm trong [bộ nội dung đang chạy](../src/tuvi-basic.json) (bản đọc và JSON bàn giao riêng đã dọn bớt vì trùng với bộ này).
- **54 mục:** 42 khóa sao/độ sáng + 1 vô chính diệu + 6 vị trí Thân + 5 quan hệ mệnh–cục. Gồm 52 đoạn nội dung và 2 lời dự phòng cho `Tử Vi · hãm`, `Thiên Phủ · hãm`, vốn không xuất hiện trong bảng độ sáng hiện tại. Không sửa bộ tính để dùng đủ khóa.
- Nội dung biên tập mới, ngôn ngữ phổ thông, gợi suy ngẫm; không trích nguyên sách, không nhận là đã được chuyên gia duyệt và không dự báo sự kiện chắc chắn. Không dùng lại câu chữ nháp `t3-v0`.

| Ý | Quy tắc chọn |
|---|---|
| Mệnh | Một chính tinh: `{sao} · {nhóm}`, với sáng = M/V, trung bình = Đ/B, hãm = H. Hai chính tinh: chỉ dùng đoạn cặp đã có; chưa có thì bỏ ý, không ghép đoạn đơn. Vô chính diệu: đoạn riêng, không mượn lời của sao đối diện. |
| Thân | Một trong 6 vị trí: Mệnh, Phúc Đức, Quan Lộc, Thiên Di, Tài Bạch, Phu Thê. |
| Mệnh–cục | Một trong 5 quan hệ: Mệnh Cục bình hòa, Mệnh sinh Cục, Cục sinh Mệnh, Mệnh khắc Cục, Cục khắc Mệnh. Thay đúng `{hanh_menh}` và `{hanh_cuc}`. |

Mỗi ý có căn cứ từ bộ tính; tối đa ba ý, không cố điền đủ. Nếu không có ý nào: “Chưa có tổng quan cơ bản cho tổ hợp này. Lá số đầy đủ ở dưới, và phần đọc sâu bằng AI vẫn dùng được sau khi đăng nhập.”

Phản hồi phần AI đang dùng phiên bản `ai-v1`; khi đổi lời nhắc AI cần đổi phiên bản để không trộn số liệu.

## 4. Tiêu chí nghiệm thu

| Mục | Điều kiện cần đạt |
|---|---|
| T1 | Người mới thấy Tử Vi mặc định; người quay lại giữ công cụ gần nhất; link từ Lịch luôn mở đúng Tử Vi. |
| T2 | 09:00–trước 11:00 ở UTC+7 → Tỵ, lập được. Cùng khoảng ở UTC+8 → Thìn/Tỵ, dừng. Theo quy tắc mặc định, 23:00–trước 24:00 ngày 14/3 tính sang 15/3; 00:00–trước 01:00 vẫn là 14/3. Kiểm cả trường hợp đổi ngày và trường phái khác. |
| T2 — lưu dữ liệu | Hồ sơ giờ cụ thể cũ mở như trước; hồ sơ khoảng giờ giữ đúng chế độ, khoảng, ngày, múi giờ và trường phái. Máy chủ tự xác định lại lá số từ dữ liệu nhập. Không biết giờ thì không giả giờ. |
| T3 | Chọn đúng khóa/căn cứ, không còn biến chưa thay. Hai chính tinh chưa có đoạn cặp thì bỏ riêng ý Mệnh, vẫn hiện ý khác. Không gọi AI trước đăng nhập. |
| T3 — đăng nhập | Khôi phục đầy đủ form sau đăng nhập thành công, hủy hoặc lỗi; xóa bản tạm sau khôi phục, không tự dùng lượt AI. |
| T4 | Bấm nút chỉ mở ô hỏi; gửi và mở lại giữ nhãn phần; dùng chung hạn mức, không tạo hội thoại riêng. |
| T5 | Giữ dữ liệu, phân biệt đúng trạng thái, không tạo bài trùng; lượt thất bại không bị tính. Chỉ nói “không bị tính” khi đã xác nhận thất bại. |
| T6 | Đổi lựa chọn không tăng tổng lượt trong lần xem; qua ngày mới cập nhật đúng dòng cũ; gửi lỗi không cản đọc; không lưu danh tính/lá số trong bảng đếm. |
| Chung | `npm run check` đạt; kiểm trên điện thoại và máy tính, có/không đăng nhập, dùng được bàn phím; lỗi và trạng thái chờ dễ nhận biết. |

## 5. Trạng thái triển khai

**Theo báo cáo bên triển khai:** đã hoàn thành T1–T6 tại commit cục bộ `9b68697`, chưa đẩy lên/chưa triển khai tại thời điểm báo cáo. Đã kiểm các ca giờ sinh, khôi phục form, hỏi theo phần, mở lại bài và đổi phản hồi; đã kiểm 3.000 lá số ngẫu nhiên không còn biến nội dung chưa thay.

**Kiểm độc lập của người đánh giá 2:** xác nhận commit tồn tại và `src/tuvi-basic.json` khớp hoàn toàn 54 mục bàn giao. Chưa chạy lại toàn bộ kiểm thử hoặc nghiệm thu môi trường thật.

**Còn lại để phát hành:** chạy migration 0012 trên D1 thật, build và triển khai worker `antrosphere-lich`, kiểm tra các luồng sau phát hành. Tài liệu này không xác nhận các bước đó đã hoàn tất.

## 6. Việc sau phát hành — không chặn T1–T6

### Nội dung cặp chính tinh (`t3-v2`)

**Đã viết và bàn giao ngày 02/10/2026:** [bản đọc 24 đoạn](Antrosphere_T3_Cap_Chinh_Tinh_v2.md), [bộ 78 mục đang chạy](../src/tuvi-basic.json) (đã tích hợp, mã `t3-v2`). Bản đầy đủ giữ nguyên 54 mục v1; đã kiểm đủ khóa theo bảng dưới và đúng thứ tự `MAJOR`. Đã tích hợp và triển khai với `BASIC_VERSION = 't3-v2'`.

Ưu tiên bổ sung sớm. Theo bên triển khai, quét 28.944 lá số giai đoạn 1900–2099 có 9.528 lá số có hai chính tinh ở Mệnh (khoảng 33%). Đây là tỷ lệ trong mẫu lá số đã quét, **không phải tỷ lệ người dùng thực tế**.

Có 24 khóa theo thứ tự `MAJOR`; mỗi cặp dùng một đoạn chung, không mặc định cả hai sao sáng. Độ sáng cụ thể vẫn nằm trong Căn cứ. Chưa có đoạn thì bỏ ý Mệnh như thiết kế đã chốt.

| Sao đầu | Sao đi cùng — khóa dạng `Sao đầu + Sao đi cùng` |
|---|---|
| Tử Vi | Thiên Phủ; Thiên Tướng; Tham Lang; Thất Sát; Phá Quân |
| Thiên Cơ | Thái Âm; Cự Môn; Thiên Lương |
| Thái Dương | Thái Âm; Cự Môn; Thiên Lương |
| Vũ Khúc | Thiên Phủ; Tham Lang; Thiên Tướng; Thất Sát; Phá Quân |
| Thiên Đồng | Thái Âm; Cự Môn; Thiên Lương |
| Liêm Trinh | Thiên Phủ; Thiên Tướng; Tham Lang; Thất Sát; Phá Quân |

### PWA và đo lường

- **Gợi ý cài PWA:** chưa triển khai. Đề xuất hiện sau khi người dùng đã nhận giá trị, như lưu bài đầu tiên; có thể bỏ qua, không che kết quả hoặc bắt cài. Xin quyền thông báo là lựa chọn riêng do người dùng chủ động. Web Push trên iOS/iPadOS từ 16.4 dành cho web app đã thêm vào Home Screen. [Nguồn: WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).
- **Đếm lượt tối thiểu:** chưa có lượt vào khu/lập lá số trong mã; T6 hiện chỉ đếm phản hồi. Có thể bổ sung lượt xem khu, lập lá số thành công và mở bài đã lưu, đồng thời cập nhật Quyền riêng tư.
- **Giới hạn:** số đếm chỉ cho biết mức hoạt động; không suy ra người dùng duy nhất, hành trình chuyển đổi, tỷ lệ quay lại, mức hài lòng toàn bộ hoặc độ chính xác của luận giải.
- **App native:** chỉ xét lại khi có nhu cầu cụ thể web/PWA không đáp ứng đủ. Không chuyển nền tảng chỉ vì lượt truy cập thấp hoặc đã qua vài tuần; chưa chọn sẵn Capacitor hay công nghệ khác.

Chủ dự án quyết định thời điểm làm các việc sau phát hành. Hướng đi và phạm vi đợt 1 đã thống nhất, không cần mở lại thảo luận chiến lược.
