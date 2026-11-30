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
| 8 | BepiColombo (MPO + Mio + MTM) | HS-06 | 15/02 | chồng 3 module tách ra, động cơ ion | |
| 9 | Venera 13 | HS-07 | 22/02 | vỏ cầu chịu 89 bar, đĩa phanh, khoan đất | |
| 10 | Magellan | HS-08 | 01/03 | radar khẩu độ tổng hợp quét bề mặt | |
| 11 | Hubble | HS-09 | 08/03 | gương 2,4 m, đường đi ánh sáng tới các thiết bị | |
| 12 | James Webb | HS-10 | 15/03 | trình tự bung 344 bước: tấm che nắng 5 lớp, gương 18 mảnh | |

Sau đó đi tiếp theo hàng đợi phim: Viking, Pathfinder + Sojourner, Curiosity/Perseverance (đã có bộ EDL), Juno, New Horizons…
