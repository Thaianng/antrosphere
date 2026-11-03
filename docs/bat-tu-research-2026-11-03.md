**Nghiên cứu chức năng Bát tự cho Atlas Calendar**

Ngày nghiên cứu: 03/11/2026. Phạm vi: cơ chế lập Tứ trụ, các tầng luận giải, sai khác trường phái, khả năng tích hợp với mã nguồn hiện tại. Phần đầu ghi lại nghiên cứu ban đầu; tình trạng triển khai theo yêu cầu tiếp theo được cập nhật ở cuối tài liệu.

Kết quả chính: dự án có thể xây dựng Bát tự từ nền tảng TypeScript hiện có, nhưng cần một bộ tính riêng cho Bát tự. Hai vấn đề quan trọng nhất là ranh giới tiết khí và cách xử lý thời gian. Chưa nên biến dụng thần thành kết quả tự động chắc chắn trước khi xác định hệ quy tắc và có người am hiểu kiểm duyệt.

**Bát tự là gì và tính những gì?**

Bát tự, hay Tứ trụ, biểu diễn năm, tháng, ngày, giờ sinh bằng bốn cặp thiên can–địa chi, tổng cộng tám chữ. Can ngày được chọn làm Nhật chủ, là mốc để xét các quan hệ còn lại. Phần lịch pháp xác định lá số; phần mệnh lý diễn giải lá số theo quy tắc truyền thống. Hai việc này cần được phân biệt trong sản phẩm và trong kiểm thử. [HKO: hệ can chi](https://www.hko.gov.hk/en/gts/time/stemsandbranches.htm), [Joey Yap: giới thiệu Bát tự](https://home.joeyyap.com/article/bazi/what-is-bazi-astrology-a-beginners-complete-guide/).

Ví dụ minh họa dùng giờ dân dụng Việt Nam, không hiệu chỉnh giờ Mặt Trời: 12:00 ngày 16/02/2026 cho bốn trụ Bính Ngọ – Canh Dần – Tân Dậu – Giáp Ngọ. Nhật chủ là Tân, thuộc âm Kim. Đây là mẫu tính lịch, không phải hồ sơ người dùng hay lời luận đoán.

Ba khái niệm cần hiển thị riêng: **nạp âm năm sinh**, **ngũ hành Nhật chủ** và **dụng thần**. Chúng có thể khác nhau; lấy nạp âm năm làm Nhật chủ sẽ thay đổi bản chất phép luận.

**Luồng hoạt động được đề xuất**

```text
Dữ liệu sinh → chuẩn hóa thời gian → lập Tứ trụ
→ tra tàng can, ngũ hành, thập thần và quan hệ
→ tính đại vận, lưu niên → tạo các nhận định có căn cứ → hiển thị, diễn giải
```

| Dữ liệu đầu vào | Vai trò và xử lý đề xuất |
| --- | --- |
| Ngày sinh | Ưu tiên dương lịch; nếu nhập âm lịch phải biết hệ lịch và có phải tháng nhuận hay không. |
| Giờ, phút sinh | Lập trụ giờ và xét sinh gần thời điểm giao tiết; lưu cả độ chính xác hoặc khoảng giờ được biết. |
| Nơi sinh, múi giờ | Xác định thời điểm UTC; kinh độ cần khi chọn giờ Mặt Trời. Với dữ liệu lịch sử cần xử lý quy tắc múi giờ tại ngày sinh. |
| Giới tính theo quy tắc truyền thống | Dùng để chọn chiều đại vận trong hệ quy tắc nêu dưới đây; bốn trụ cơ bản không cần dữ liệu này. |
| Quy ước tính | Lưu rõ cách đổi ngày, cách tính giờ và cách khởi vận để kết quả có thể tái lập. |

Họ tên là dữ liệu trình bày, không phải đầu vào của phép lập bốn trụ. Khi không biết giờ, nên trả ba trụ hoặc tập phương án; không tự coi 12:00 là giờ sinh thật. Nếu khoảng giờ cắt qua giao tiết hay ranh giới đổi ngày, cả trụ năm, tháng hoặc ngày cũng cần được xét lại.

**Cách lập bốn trụ**

Quy ước chỉ số cho phần công thức: Giáp = 0 … Quý = 9; Tý = 0 … Hợi = 11. `mod` là phép chia lấy dư không âm.

| Trụ | Cách xác định |
| --- | --- |
| Năm | Theo quy ước Bát tự đang nghiên cứu, đổi năm đúng thời điểm Lập xuân. Gọi Y là năm dương lịch chứa lần Lập xuân gần nhất trước hoặc đúng thời điểm sinh: can = mod(Y − 4, 10), chi = mod(Y − 4, 12). |
| Tháng | Đổi tại 12 mốc **tiết**; không lấy số tháng âm lịch. Tháng Dần bắt đầu tại Lập xuân, tháng Mão tại Kinh trập, rồi tiếp tục theo thứ tự 12 chi. |
| Ngày | Theo chu kỳ can chi ngày liên tục và quy ước đổi ngày được chọn. Không đặt lại chu kỳ vào đầu tháng hoặc đầu năm. |
| Giờ | Chia một ngày thành 12 khoảng hai giờ. Tý là 23:00–01:00, Sửu là 01:00–03:00… Can giờ phụ thuộc can ngày dùng cho phép tính giờ. |

Mốc năm và tháng phải xét đến thời gian giao tiết, không chỉ ngày ghi trên lịch. Tài liệu thư viện mô tả trực tiếp các quy ước này và hai cách xử lý giờ Tý. [6tail: Bát tự và ranh giới thời gian](https://6tail.cn/calendar/lunar.bazi.html).

12 mốc đổi tháng là Lập xuân → Dần; Kinh trập → Mão; Thanh minh → Thìn; Lập hạ → Tỵ; Mang chủng → Ngọ; Tiểu thử → Mùi; Lập thu → Thân; Bạch lộ → Dậu; Hàn lộ → Tuất; Lập đông → Hợi; Đại tuyết → Tý; Tiểu hàn → Sửu. Chúng cách nhau 30° hoàng kinh Mặt Trời; 24 tiết khí nói chung cách nhau 15°. Lập xuân ứng với 315°. [HKO: tiết khí và hoàng kinh](https://www.hko.gov.hk/en/gts/time/24solarterms.htm).

Từ các bảng can tháng và can giờ của HKO có thể triển khai công thức sau. Với `m0` là số tháng tiết khí đếm từ Dần = 0, can tháng là `mod(2 × (canNăm mod 5) + 2 + m0, 10)`; chi tháng là `mod(m0 + 2, 12)`. Chi giờ là `floor((giờ + 1) / 2) mod 12`; can giờ là `mod(2 × (canNgàyDùngChoGiờ mod 5) + chiGiờ, 10)`. [HKO: bảng can tháng và can giờ](https://www.hko.gov.hk/en/gts/time/stemsandbranches.htm).

Trong mã hiện tại, can ngày là `mod(JDN + 9, 10)` và chi ngày là `mod(JDN + 1, 12)`. `JDN` ở đây lấy từ ngày lịch sau khi áp dụng quy ước tính, không phải lấy nguyên ngày UTC một cách máy móc. Đã đối chiếu sáu ngày mẫu với thư viện ở 12:00 và đều khớp; đây là kiểm tra mẫu, chưa phải xác nhận toàn bộ miền năm hỗ trợ.

**Từ lá số đến luận giải**

Tầng tra cứu có thể làm hoàn toàn bằng thuật toán: mỗi can có âm dương và ngũ hành; mỗi chi có các tàng can. Ví dụ Dần tàng Giáp, Bính, Mậu, nên chỉ gắn một nhãn Mộc cho Dần sẽ bỏ mất thông tin của phép luận. Bảng sau lấy Nhật chủ làm “mình”; cùng/khác âm dương được so với Nhật chủ. [6tail: bảng tàng can và thập thần](https://github.com/6tail/lunar-typescript/blob/master/src/lib/LunarUtil.ts).

| Quan hệ ngũ hành | Cùng âm dương | Khác âm dương |
| --- | --- | --- |
| Cùng hành | Tỷ kiên | Kiếp tài |
| Mình sinh ra | Thực thần | Thương quan |
| Mình khắc | Thiên tài | Chính tài |
| Khắc mình | Thất sát | Chính quan |
| Sinh mình | Thiên ấn | Chính ấn |

Sau đó mới xét vượng suy, cách cục, hỷ kỵ và dụng thần. Nguyệt lệnh, căn khí, sự trợ giúp và các quan hệ giữa can chi làm thay đổi cách đánh giá; đếm số chữ của năm hành chỉ là thống kê. Ngay trong tài liệu truyền thống, có phân biệt được mùa nhưng chưa chắc mạnh, cũng như hợp nhưng chưa chắc hóa. [Tử Bình Chân Thuyên bình chú: các chương về vượng suy, hợp và dụng thần](https://www.ncc.com.tw/fate/paleo/bg/bg_032.htm).

“Dụng thần” cần có định nghĩa theo hệ luận được chọn. Cách xét từ nguyệt lệnh/cách cục, cách phù ức theo mạnh yếu và cách điều hậu theo khí hậu không nên được gom thành một nhãn mà không giải thích. Bản văn và lời bình cũng cần được phân biệt khi chuyển thành quy tắc phần mềm. [Tử Bình Chân Thuyên bình chú: các cách lấy dụng thần](https://www.ncc.com.tw/fate/paleo/bg/bg_032.htm).

Hệ quả thiết kế: biểu đồ ngũ hành nếu có phải ghi rõ đang đếm can lộ, có tính tàng can hay dùng trọng số nào. Không gọi tỷ lệ đếm ký hiệu là tỷ lệ “năng lượng” đo được. “Khuyết hành” cũng không tự động tạo kết luận cần bổ sung hành đó. Nhận diện một cặp hợp/xung là dữ kiện; kết luận tác động và có hóa hay không là một bước luận riêng.

**Đại vận và lưu niên hoạt động như thế nào?**

Trong quy tắc truyền thống khảo sát: dương nam, âm nữ đi thuận; âm nam, dương nữ đi nghịch. Âm dương ở đây xét can năm. Từ trụ tháng, đi thuận hoặc nghịch trong chu kỳ can chi để tạo các đại vận; mỗi vận thường kéo dài mười năm. Tuổi khởi vận dựa trên khoảng thời gian tới tiết kế tiếp hoặc từ tiết trước tới lúc sinh, với quy đổi ba ngày thành một năm. Ví dụ khoảng cách chín ngày tương ứng khoảng ba tuổi khởi vận. Đây là quy ước của hệ luận. [Tam Mệnh Thông Hội, chương Luận đại vận, bản chép trong Cổ Kim Đồ Thư Tập Thành](https://zh.wikisource.org/wiki/欽定古今圖書集成/博物彙編/藝術典/第598卷).

Trong `lunar-typescript`, `getYun(gender, sect)` có lựa chọn cách quy đổi khoảng thời gian. Tham số `sect` này độc lập với `EightChar.setSect()`, vốn chọn cách đổi ngày. `getDaYun()` có mục chỉ số 0 cho giai đoạn trước đại vận, can chi rỗng; không được hiển thị nó như vận mười năm đầu tiên. [6tail: mã tính khởi vận](https://github.com/6tail/lunar-typescript/blob/master/src/lib/Yun.ts), [6tail: cấu trúc đại vận](https://github.com/6tail/lunar-typescript/blob/master/src/lib/DaYun.ts).

Đề xuất lưu cả tuổi khởi vận gồm năm/tháng/ngày và thời điểm bắt đầu vận. Giao diện cần nói rõ tuổi thực hay tuổi theo nhãn của thư viện. Nếu muốn xem vận “đang hiệu lực”, phải tính khoảng thời gian giao vận cụ thể; bảng nhãn năm không tự cung cấp độ chính xác đó. Lưu niên/lưu nguyệt cũng phải theo ranh giới năm/tháng của quy ước Bát tự đã chọn.

**Những lựa chọn thời gian phải công khai**

Đổi ngày lúc 23:00 và đổi ngày lúc 00:00 tạo hai lá số khác nhau cho một số ca giờ Tý. Đã xác nhận trong phiên bản đang cài: `setSect(1)` đổi trụ ngày lúc 23:00; `setSect(2)` giữ trụ ngày đến 00:00. Tuy nhiên, can giờ trong cả hai chế độ vẫn được tính theo can ngày đã tiến ở 23:00. Vì vậy, nếu hỗ trợ cách “giữ cả can ngày dùng cho giờ đến 00:00”, phải định nghĩa thêm quy tắc; thư viện không tự làm việc đó khi gọi `setSect(2)`. [6tail: EightChar](https://github.com/6tail/lunar-typescript/blob/master/src/lib/EightChar.ts), [6tail: tính ngày và giờ](https://github.com/6tail/lunar-typescript/blob/master/src/lib/Lunar.ts).

Giờ dân dụng, giờ Mặt Trời trung bình và giờ Mặt Trời thực là những lựa chọn khác nhau. Hiệu chỉnh kinh độ đơn thuần chưa bao gồm phương trình thời gian. Với kinh độ đông tính dương, tài liệu NOAA dùng độ lệch phút `EoT + 4 × kinhĐộ − 60 × múiGiờ`; cộng độ lệch vào giờ dân dụng để có giờ Mặt Trời thực, đồng thời xử lý việc vượt ngày. Việc chọn loại giờ nào để lập trụ là quy ước sản phẩm/trường phái, không phải kết luận từ công thức thiên văn. [NOAA: công thức vị trí Mặt Trời](https://gml.noaa.gov/grad/solcalc/solareqns.PDF).

Đề xuất kỹ thuật: giữ một thời điểm sinh UTC làm gốc. So sánh thời điểm đó với các giao tiết UTC để xác định năm/tháng. Tính ngày/giờ bằng hệ giờ đã chọn tại nơi sinh. Không cộng một giờ vào toàn bộ ngày sinh Việt Nam rồi lấy nguyên cả bốn trụ từ thư viện theo UTC+8: thao tác đó có thể sửa so sánh tiết khí nhưng làm đổi ngày hoặc chi giờ địa phương.

**Kết quả đọc mã nguồn dự án**

| Vị trí | Phát hiện và hệ quả |
| --- | --- |
| `package.json` | Đã khai báo `lunar-typescript` 1.8.6 và có bản cài trong `node_modules`. Chưa tìm thấy nơi sử dụng thư viện trong các luồng ứng dụng đã quét. |
| `src/lunar.ts` | Có `CAN`, `CHI`, `jdFromDate`, đổi âm–dương lịch Việt Nam và tiết khí. Lịch âm đang cố định UTC+7. `monthName()` là tên tháng âm lịch, không dùng làm trụ tháng Bát tự. |
| `src/tuvi.ts` | Lập Tử Vi bằng năm/tháng âm lịch; không thể dùng nguyên thuật toán này để lập Bát tự. |
| `src/almanac.ts` | `termMonthBranch()` xét tháng tiết khí ở cuối ngày; không phù hợp trực tiếp cho người sinh trước/sau giao tiết trong cùng ngày. |
| `lich/tuvi.ts` | Đã có giao diện thông tin sinh, khoảng giờ, quy ước và hiển thị can chi. Có thể tham khảo cấu trúc tương tác. |
| `src/tuvi-reading.ts` | Có mô hình tính lá số trước rồi chuẩn bị dữ kiện để diễn giải. Đây là cấu trúc có thể áp dụng cho Bát tự. |
| `worker/index.ts` | Có kiểm tra thông tin sinh và phân loại bài luận. Bát tự sẽ cần kiểu đầu vào, kiểm tra quy ước và nhánh xử lý riêng. |

Trong các tệp ứng dụng `src`, `lich`, `worker`, chưa tìm thấy một tính năng Bát tự/Tứ trụ độc lập. Không nên hiểu việc thư viện đã có trong dependency là tính năng đã hoàn thành.

**Các phép chạy thử và bằng chứng**

Đã chạy các đoạn kiểm tra Node trực tiếp với bản cài 1.8.6 và hàm lịch của dự án; các xác nhận so sánh mẫu đều qua. Bảng dưới là kết quả quan sát tại máy, không phải chứng minh độ chính xác cho toàn bộ thư viện.

| Ca | Kết quả quan sát |
| --- | --- |
| Lập xuân 2026 trong thư viện | 04/02/2026 04:02:08 ở UTC+8, tức 03:02:08 ở UTC+7. |
| Lập xuân theo `termsBetween()` hiện tại | 04/02/2026 khoảng 02:50:23 ở UTC+7; sớm hơn kết quả thư viện khoảng 11 phút 45 giây. |
| Sinh 04/02/2026 03:30 ở Việt Nam | Truyền trực tiếp 03:30 vào thư viện cho năm/tháng Ất Tỵ – Kỷ Sửu. So giao tiết theo đúng thời điểm UTC thì đã sang Bính Ngọ – Canh Dần. |
| Ngày 16/02/2026 | Lịch âm Việt Nam vẫn là 29/12 năm Ất Tỵ, trong khi trụ năm/tháng Bát tự đã là Bính Ngọ – Canh Dần. |
| 01/06/2026 23:30, dữ liệu đồng hồ đưa vào thư viện | `sect=1`: ngày Đinh Mùi; `sect=2`: ngày Bính Ngọ. Cả hai cùng trả giờ Canh Tý. |
| Sáu ngày kiểm tra công thức JDN ở 12:00 | 01/01/1900 Giáp Tuất; 02/09/1945 Giáp Tuất; 07/01/2000 Giáp Tý; 29/02/2024 Quý Hợi; 16/02/2026 Tân Dậu; 31/12/2099 Nhâm Dần. Khớp bản thư viện đang cài. |

Đối chứng độc lập: lịch tháng 2/2026 của HKO công bố Lập xuân ngày 04/02 lúc 04:02; HKO ghi rõ thời gian thiên văn theo UTC+8. Điều này phù hợp với thư viện ở độ phân giải phút và cho thấy hàm tiết khí hiện tại lệch khoảng 12 phút trong ca này. [HKO: lịch tháng 2/2026](https://www.hko.gov.hk/en/gts/astron2026/files/2026cal02.pdf), [HKO: quy ước múi giờ dữ liệu tiết khí](https://www.hko.gov.hk/en/gts/astronomy/Solar_Term.htm).

Trong mã thiên văn của thư viện, phần tính tiết khí cộng `1/3` ngày, tương ứng tám giờ. Đây cũng là căn cứ cho yêu cầu viết lớp chuyển đổi múi giờ thay vì truyền nguyên giờ Việt Nam vào phép so giao tiết. [6tail: ShouXingUtil](https://github.com/6tail/lunar-typescript/blob/master/src/lib/ShouXingUtil.ts).

Chú thích “tìm đến khoảng một phút” trong `termsBetween()` mô tả độ phân giải tìm nghiệm của thuật toán. Nó không bảo đảm mô hình vị trí Mặt Trời đúng đến một phút thời gian so với lịch đối chứng. Chưa khảo sát đầy đủ sai số qua các năm, chưa kết luận nguyên nhân hoặc ảnh hưởng lên mọi chức năng lịch hiện có.

**Phạm vi sản phẩm nên xây dựng trước**

1. Nhập dữ liệu sinh, kiểm tra múi giờ và độ chính xác giờ sinh; hiển thị các quy ước đang dùng.
2. Bảng bốn trụ với tên Việt, chữ Hán, can chi, Nhật chủ, tàng can, ngũ hành và thập thần. Có giải thích ngắn khi chọn từng mục.
3. Các quan hệ hợp/xung được chỉ rõ giữa những vị trí nào, cùng thống kê ngũ hành có ghi cách tính.
4. Dòng thời gian đại vận và lưu niên, hiển thị rõ tuổi khởi vận và khoảng hiệu lực.
5. Diễn giải cơ bản từ các nhận định đã tính, mỗi nhận định có dữ kiện dẫn chứng.

Phân tích vượng suy có trọng số, cách cục, dụng thần và điều hậu nên là giai đoạn sau khi có bộ quy tắc được duyệt cùng các lá số mẫu. Đề xuất mặc định ban đầu: năm theo Lập xuân, tháng theo tiết, giờ dân dụng tại nơi sinh; cung cấp lựa chọn đổi ngày 23:00/00:00 với mô tả cụ thể cả can giờ. Đây là lựa chọn triển khai đề xuất, chưa phải quyết định sản phẩm đã được người dùng chốt.

**Thiết kế phần mềm được đề xuất**

| Thành phần dự kiến | Trách nhiệm |
| --- | --- |
| `src/bazi-time.ts` | Chuẩn hóa giờ sinh, múi giờ, tùy chọn giờ Mặt Trời và nguồn thời điểm tiết khí. |
| `src/bazi.ts` | Lập bốn trụ và đại vận bằng các hàm xác định, có lưu phiên bản quy tắc. |
| `src/bazi-rules.ts` | Bảng tiếng Việt, tàng can, thập thần và quan hệ; tách nhận diện quan hệ khỏi kết luận hóa. |
| `src/bazi-reading.ts` | Chuyển kết quả thành nhận định có căn cứ, trạng thái chưa xác định và nội dung diễn giải. |
| `lich/bazi.ts` | Giao diện nhập liệu, bảng lá số, giải thích thuật ngữ và dòng thời gian vận. |
| Nhánh xử lý tại Worker | Kiểm tra đầu vào và tính lại lá số từ dữ liệu sinh trước khi tạo/lưu bài luận. |

Một hồ sơ kết quả nên lưu dữ liệu sinh gốc, thời điểm UTC, hệ giờ tính ngày/giờ, quy ước đổi ngày và can giờ, cách khởi vận, phiên bản thuật toán/thư viện và các giao tiết liên quan. Phần luận có thể dùng cấu trúc `claim + evidence + ruleVersion + status`; không nên đưa một lá số sai vào bộ viết văn rồi mong phần diễn giải sửa được.

Nếu dùng mô hình ngôn ngữ, vai trò đề xuất là viết lời giải thích từ dữ kiện đã tính. Các kết quả như can chi, thập thần hay thời điểm khởi vận phải được cung cấp sẵn. Những nội dung chưa đủ quy tắc như dụng thần cần giữ trạng thái chưa kết luận. Tính đúng lịch pháp và tính hợp lệ trong hệ luận truyền thống là hai tiêu chí; nghiên cứu này chưa kiểm chứng khả năng dự báo đời sống của Bát tự.

**Điều kiện kiểm chứng trước khi phát hành**

- Giao tiết: các mẫu trước, đúng và sau Lập xuân cùng 11 mốc đổi tháng còn lại; kiểm tra cả ở UTC+7, UTC+8 và múi giờ có thể làm đổi ngày.
- Ngày/giờ: các mốc 22:59, 23:00, 23:59, 00:00, 00:59, 01:00 theo từng quy ước; ngày nhuận và ranh giới năm.
- Nguồn lịch: đối chiếu thời điểm tiết khí với dữ liệu thiên văn độc lập trong miền năm định hỗ trợ. Dùng cùng thư viện để vừa sinh kết quả chuẩn vừa kiểm tra là chưa đủ.
- Khởi vận: bốn tổ hợp âm/dương–nam/nữ, hai chiều vận, sinh sát giao tiết, cách quy đổi tuổi và khoảng trước vận đầu.
- Dữ liệu thiếu: không rõ giờ, khoảng giờ cắt ranh giới, không rõ múi giờ lịch sử; không tạo một kết quả duy nhất khi đầu vào cho nhiều phương án.
- Luận giải: mỗi kết luận truy được về dữ kiện và quy tắc; bộ mẫu cần người am hiểu hệ luận đã chọn đánh giá riêng.

Các kiểm tra ở giai đoạn nghiên cứu chỉ bao gồm những mẫu ghi ở bảng bằng chứng; chưa kiểm chứng toàn miền năm.

**Cập nhật triển khai vào Calendar**

Đã thêm tab Bát tự tại `/cua-toi#bazi`, cùng lối vào từ trang lịch. Bộ tính nằm trong [src/bazi.ts](../src/bazi.ts); giao diện và bảng diễn giải dữ kiện nằm trong [lich/bazi.ts](../lich/bazi.ts), với giao diện Việt/Anh và bố cục điện thoại.

Các chức năng đã có: nhập ngày dương hoặc ngày âm Việt Nam, phút sinh hoặc không rõ giờ; múi giờ tại ngày sinh; đổi ngày 23:00/00:00; giờ dân dụng hoặc giờ Mặt Trời gần đúng; Tứ trụ, Nhật chủ, tàng can, thập thần, thống kê ngũ hành không trọng số, các quan hệ hợp/xung/hại/tam hợp, lưu niên và tám đại vận. Khi không rõ giờ, hệ thống chỉ hiển thị dữ kiện xác định và các khả năng của những trụ còn bất định. Có lưu biểu mẫu trên thiết bị, nhận hồ sơ tài khoản khi biểu mẫu trống, xóa dữ liệu đã lưu và xuất ảnh chia sẻ.

Phép tính giao tiết dùng thời điểm UTC từ thư viện; ngày và giờ được lập độc lập theo đồng hồ đã chọn. Khởi vận dùng cách quy đổi theo phút của Yun sect 2, bỏ phần giây của hai mốc trước khi trừ, rồi cộng tuổi khởi vận bằng năm/tháng/ngày/giờ lịch. Dụng thần, cách cục và đánh giá vượng suy có trọng số chưa được tự suy diễn từ số lượng ngũ hành. Mô-đun được tải khi mở tab Bát tự để trang lịch không phải tải thêm bộ lịch pháp này ngay từ đầu.

Kiểm tra thuật toán: `npm run check:bazi` hoặc `npm run check`. Các ca gồm lá số mẫu, trước/sau cả 12 giao tiết ở các năm 1900/2026/2099 với bốn múi giờ, hai quy ước giờ Tý, giờ Mặt Trời vượt ngày, đầu vào thiếu/không hợp lệ, thập thần và khởi vận đối chiếu thư viện. Múi giờ là độ lệch UTC do người dùng chọn tại thời điểm sinh; chưa tự tra cứu lịch sử múi giờ từ tên thành phố.

Kiểm tra trình duyệt: khởi động `npm run dev:lich`, sau đó chạy `npm run test:bazi`. Có thể dùng `BAZI_BASE_URL` để trỏ đến bản preview. Bộ kiểm tra bao phủ nhập liệu, giao tiết UTC+7, ngày âm/tháng nhuận sai, giờ chưa rõ, xuất PNG, lưu/xóa trên thiết bị, tiếng Anh, bàn phím, liên kết trực tiếp và bố cục 375px. Ảnh kiểm tra được xuất vào `out/bazi/`.

Đã mở rộng đối chứng độc lập bằng HKO và JPL DE440s, kiểm tra toàn bộ chu kỳ ngày 1900–2099 và sửa sai lệch phương trình thời gian có thể làm đổi trụ giờ. Chi tiết, số đo và giới hạn được ghi trong [báo cáo kiểm chứng độ chính xác](bat-tu-accuracy-2026-11-03.md).
