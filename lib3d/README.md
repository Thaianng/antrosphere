# lib3d — thư viện cảnh và vật dựng sẵn (Blender, dùng lại giữa các phim)

Mỗi mục là **code dựng** (Python cho Blender, JS cho nền Trái Đất), không phải file .blend: sửa một chỗ thì mọi phim dùng sau đều được hưởng, và git theo dõi được.
Ảnh texture lớn nằm cạnh code nhưng không commit (`.gitignore`); cột "Nguồn texture" ghi cách lấy lại. Tải asset Poly Haven (CC0): `python lib3d/polyhaven.py --dest <thư mục> <id> ...`.

Chạy mọi cảnh Blender bằng GPU qua `lib3d/gpu.py` (OptiX, không bao giờ CPU):

    blender -b -P lib3d/gpu.py -P lib3d/scenes/<cảnh>.py -- (--frames f.json | --t <giây> --out x.png) [--res W H] [--spp N]

`f.json` = `[{"T": giây, "out": "đường/dẫn/f0001.png"}, ...]`; khung đã có thì bỏ qua (chạy lại được giữa chừng).

## Nền

| Mục | File | Dùng để | Ghi chú |
|---|---|---|---|
| Trái Đất thật | `earth/earthplate.py` (+ `plates.mjs`, `plate.html`) | Nền Trái Đất từ quỹ đạo thấp tới toàn cầu: ảnh vệ tinh VIIRS + Blue Marble + mây, khí quyển Rayleigh/Mie | Toạ độ ECEF km. Ảnh nền đặt tên theo hash camera nên không bao giờ dùng nhầm ảnh cũ. `holdout()` thêm quả cầu che vô hình bán kính 6371 km để vật sau Trái Đất bị khuất đúng. Texture: `earth/tex/` (chép từ `videos/_lab/saturn-staging/tex`). Mảng ảnh VIIRS nét theo vùng: `region=None` = Florida (18–44°B, 90–28°T), `region='eu'` = Biển Bắc (45–60°B, 12°T–16°Đ, NOAA-20 ngày 11/8/2025). Vùng mới: tải bằng `python lib3d/earth/gibs.py --bbox <lat_s lat_n lon_w lon_e> --mpp 250 --date <ngày một vệ tinh> --out earth/tex/<tên>.webp` rồi thêm vào `REGIONS` trong `plate.html` |

## Tàu và tên lửa

| Mục | File | Trạng thái | Ghi chú |
|---|---|---|---|
| Saturn V (Apollo 11) | `craft/saturn_v.py`, `craft/livery.py` | Đã duyệt (MX-01, bộ cảnh bay lên quỹ đạo) | `saturn_v.build()` trả về Empty cha. Tách tầng, luồng phụt F-1/J-2, tháp thoát hiểm: xem `videos/_lab/saturn-staging/*.py` (chưa tách thành module) |
| Sputnik 1 | `craft/sputnik1.py` | Look-dev xong 26/11 (so ảnh NASM) | Quả cầu 58 cm bóng gương, vòng nối 36 bu lông, 4 ăng-ten 2,4/2,9 m vuốt 35° |
| V-2 (A-4) | `craft/v2.py` | Look-dev xong 26/11 (so ảnh Meillerwagen) | `scheme='test'` sọc đen trắng 1942–43, `'olive'` tác chiến 1944–45; trạm thân theo sổ tay A-4 |
| R-7 8K71 / 8K71PS | `craft/r7.py` | Look-dev xong 26/11 (so bản vẽ 8K71PS) | `variant='ps'` (Sputnik), `'icbm'` hoặc `'soyuz'` (giàn nối 12 thanh, tầng Block I xám + vòi RD-0110, chụp mũi trắng 4 cánh lưới gập, tháp cứu hộ SAS 6 vòi; cao ~46 m, cùng tầng dưới R-7); lõi + 4 khối nón, RD-107/108 = 20 vòi chính + 12 vòi lái, cánh ổn định |
| Vanguard TV-3 | `craft/vanguard.py` | Look-dev xong 26/11 (so ảnh bệ LC-18A) | Không cánh; sơn trắng, vạch lăn đen; `build_satellite()` = vệ tinh 16,3 cm, 6 ăng-ten |
| Voyager 1 + 2 (three.js) | `teardown/voyager-shared/craft.js` (hồ sơ hành trình: `teardown/voyagerN-shared/profile.js`) | Dựng 27/11 (so GLB NASA, ảnh `teardown/voyager-ref/ref.py`) | Mô hình web, không phải Blender: chảo 3,66 m, thân 10 khoang + bình hydrazine, 3 RTG (72 viên Pu-238 khi cắt lớp), cần khoa học + bệ quét 2 trục, Astromast 13 m, 2 roi 10 m, đĩa vàng nhấc nắp. Trang mổ xẻ + phim: `teardown/README.md` |
| Titan IIIE-Centaur TC-7 (three.js) | `teardown/titan-shared/rocket.js` | Dựng 28/11 (so ảnh NASA 9141931/9141932 + bản vẽ trạm TC-6/7) | Mô hình web: 2 tầng đẩy rắn UA1205 (thuốc cháy lùi khi cắt lớp), tầng 1 LR87 + tầng 2 LR91 (bình N₂O₄/A-50 cạn dần), Centaur D-1T (LOX/LH2), chụp mũi CSS 2 nửa bật bản lề, Voyager 2 gập cần bên trong. Trang mổ xẻ + phim: `teardown/README.md` |

Helper chung: `craft/common.py` (lathe có tâm trôi, vòi phun, vật liệu + bẩn). Look-dev: `lib3d/lookdev.py --craft <tên> --kw k=v`. Số đo + ảnh tham chiếu: `craft/REFERENCES.md`.

Mọi tàu dựng ở đây cũng phải đăng ký vào Antrosphere, theo luật kênh: xuất glb bằng

    blender -b -P lib3d/gpu.py -P lib3d/export_glb.py -- --craft v2 --kw scheme=olive --out public/models/v2.glb

(sơn/bẩn procedural được nướng vào một atlas 4096 px; vật liệu kim loại nướng như phi kim rồi trả lại metallic), thêm một dòng `mission(...)` vào `src/planetary-missions.ts` (nguồn phải thuộc danh sách host chính thức), ghi nguồn vào `public/models/PLANETARY-SPACECRAFT-SOURCES.md`, chạy `node scripts/spacecraft-catalogue.check.mjs`.
Đã đăng ký 26/11: `sputnik-1`, `r7-8k71ps`, `v2` (ô liu), `vanguard-tv3` (điểm đến Trái Đất).

## Cảnh

| Mục | File | Dùng trong | Ghi chú |
|---|---|---|---|
| Núi Newton (ném đá → quỹ đạo) | `scenes/newton_mountain.py` | CDKG-01 cảnh 4.1 | Núi tưởng tượng cao 200 km (minh hoạ), 4 hòn đá theo quỹ đạo hai vật thật (2 / 5 / 7 / 7,79 km/s), máy kéo từ chân núi ra toàn cầu, nghiêng 35° cho quỹ đạo thành elip. Thời gian theo timeline giọng CDKG-01 (262,4–289,5 s); phim khác đổi `STONES` và `CK_T` |
| V-2 phóng từ đường rừng (Wassenaar 8/9/1944) | `scenes/v2_launch.py` | CDKG-01 cảnh 1.1 | Rừng thông quét Poly Haven (instance, dày quanh bãi, chừa đường), bệ Brennstand thép, lửa cồn/LOX có vòng sốc mờ, bụi hắt từ côn chắn, nắng thật 15,5° hướng 255°. `--shot A` máy trên đường nhìn ngước theo, `B` tiêu cự dài qua rừng. Tải cây: `videos/CDKG/CDKG-01/assets/dl` (`--assets`). Khối thể tích không được có mặt trùng mặt đất (ra mảng tối nhìn xuyên đất) |
| V-2 rơi xuống phố London (Chiswick 8/9/1944, tái dựng) | `scenes/v2_impact.py` | CDKG-01 cảnh 1.2 | Phố nhà liền kề gạch thời Edward dựng bằng code (4 biến thể: gạch đỏ/vàng, tầng trên trát vữa; cửa sổ sash, bay window, ống khói có chụp), cây lá rộng quét Poly Haven, sương khói than. Tên lửa tới 800 m/s nghiêng 80°: chỉ thấy 3 khung vệt nhoè (motion blur); chớp lửa 0,1 s, cột bụi gạch ~80 m, sóng bụi sát đất, 260 mảnh vỡ bay đạn đạo; máy rung khi sóng nổ tới ở `T = khoảng cách/343` (~0,65 s; tâm nổ cách máy 220 m), tiếng nổ đặt đúng chỗ đó. Tải texture/cây: `python lib3d/polyhaven.py --dest <dl> red_brick_03 yellow_bricks roof_slates_02 asphalt_02 concrete_pavement island_tree_01 island_tree_02 shrub_01 shrub_03` |
| V-2 ở rìa vũ trụ (bay đạn đạo trên Biển Bắc) | `scenes/v2_space.py` | CDKG-01 cảnh 1.4 | Quỹ đạo thật trong mặt phẳng vòng lớn Wassenaar → Chiswick: tắt máy 30 km, 1,64 km/s, 40° → đỉnh ~86 km → rơi; tua nhanh ×13,5 (ghi "tua nhanh"). Không khí và cánh lái hết tác dụng nên tên lửa giữ tư thế lúc tắt máy qua đỉnh, xuống dưới ~52 km mới bị không khí xoay mũi theo hướng bay. Nền Trái Đất `earthplate` vùng `eu`, Mặt Trời 8/9/1944 16:40 UTC |
| R-7 trên bệ "tulip" Tyuratam + V-2 cạnh để so cỡ | `scenes/r7_pad.py` | CDKG-01 cảnh 3.2 | Bệ bê tông có miệng hố lửa sâu 20 m dốc ra rãnh phía nam, 4 càng giàn đỡ kẹp đầu khối phụ (kích thước [E]), thảo nguyên cỏ khô quét Poly Haven (cỏ nhuộm màu rơm), nắng 21/8/1957 12:25 UTC. `--shot A` máy thấp ngước dọc thân; `B` từ đáy hố nhìn lên 20 buồng đốt chính + 12 vòi lái (có đèn hắt từ đáy hố); `C` cảnh toàn R-7 cạnh V-2 cùng khoảng cách. Mặt đất phải khoét lỗ quanh bệ, không thì nó lợp kín miệng hố; `--shot L` (cảnh 3.3) rời bệ: 4 càng đỡ xoay ra quanh bản lề, lửa 5 khối (thể tích phát sáng dưới mỗi cụm vòi), mây khói trào khỏi rãnh nam, ống 135 mm từ 600 m; `--shot S --variant ps|soyuz` (cảnh 6.2) cùng một góc máy cho R-7 và Soyuz để hòa hình (ẩn V-2 và người) |
| Cung đạn R-7 Tyuratam → Kamchatka trên địa cầu thật | `scenes/r7_globe_path.py`, `r7_globe.py`, `r7_globe_overlay.py` | CDKG-01 cảnh 3.3 | Toán dùng chung (Python thuần): elip năng lượng tối thiểu cho tầm 6.260 km (đỉnh ~1.130 km), cung V-2 320 km cùng bệ để so, Mặt Trời 21/8/1957, đường máy. Blender chỉ dựng nền `earthplate` (AgX); cung, đầu đạn, nhãn vẽ 2-D bằng cùng camera (lấy mẫu siêu 2×, kiểm che khuất bằng hình cầu). Nửa đêm nâng sáng mờ ánh trăng (trợ thị, không phải vật lý) để điểm đến trong bóng tối không như treo giữa không gian. Có sẵn nhãn Hoàng Sa, Trường Sa tự hiện khi lọt khung |

## Thêm mục mới

1. Viết builder trong `craft/` hoặc `scenes/` theo kiểu các mục trên (đơn vị rõ ràng, tham số dòng lệnh, không phụ thuộc thư mục phim).
2. Render cận cảnh đặt cạnh ảnh thật (look-dev) rồi mới dùng.
3. Thêm một dòng vào bảng này: file, trạng thái, phim đã dùng, ghi chú.
| Đầu đạn R-7 trở lại khí quyển rồi vỡ | `scenes/rv_reentry.py` | CDKG-01 cảnh 3.4 | Hệ quy chiếu bay cùng đầu đạn. Lớp sóng xung kích = thể tích phát sáng hình paraboloid sát mũi (sáng nhất ở điểm dừng, mỏng dần xuống sườn), vệt lửa = thể tích dài có nhiễu trôi ngược. Thân cắt sẵn bằng 3 mặt phẳng (bmesh bisect + holes_fill) thành 8 mảnh; mặt gãy vật liệu riêng. Mọi hộp thể tích phải mờ về 0 trước thành hộp (cả đầu và đuôi), không thì lộ cạnh thẳng |
| Đêm Kamchatka: núi lửa + bầu trời thật + mảnh cháy | `scenes/kamchatka_path.py`, `kamchatka_night.py`, `kamchatka_overlay.py`; `sky/sky_pano.py` | CDKG-01 cảnh 3.4 | Toạ độ, độ cao thật cụm Klyuchevskaya, độ cong Trái Đất; máy phải đặt trên mặt đất (`height(0,0)` + 2 m). `sky_pano.py` dựng bầu trời đêm cho bất kỳ nơi/giờ nào từ ảnh Ngân Hà 8k (toạ độ thiên hà → xích đạo → giờ sao địa phương), ghi .hdr phẳng; trục Cycles: u = 0,5 − atan2(y, x)/2π (đã kiểm bằng Pleiades/Andromeda). Nền mờ của ảnh webp có ô 8×8: làm mịn phần nền, giữ sao sắc. Mảnh cháy vẽ 2-D cùng camera, vệt nguội dần sang đỏ |
| Quỹ đạo và cung đạn liên lục địa từ cùng một bệ | `scenes/orbit_icbm_path.py`, `orbit_icbm_overlay.py` (nền: `r7_globe.py --path orbit_icbm_path`) | CDKG-01 cảnh 4.2 | Quỹ đạo tròn 200 km nghiêng 65,1° qua Tyuratam; lớp `Arc(lat, lon)` cho elip năng lượng tối thiểu tới bất kỳ thành phố nào (v0, đỉnh, thời gian bay Kepler). `r7_globe.py --path <module>` nhận mọi module có LENS, SUN, MID, cam(T); module đặt `REGION = 'none'` để tắt mảng ảnh vệ tinh vùng (mép mảng Vịnh Mexico lộ giữa Đại Tây Dương khi nhìn cả quả cầu). Hướng máy tìm bằng cách quét góc tới pháp tuyến hai mặt phẳng quỹ đạo |
| R-7 phóng Sputnik trong đêm | `scenes/r7_pad.py --shot N` | CDKG-01 cảnh 4.3 | 8K71PS, trăng thật (cao 24°, hướng 226°) làm nguồn sáng duy nhất ngoài lửa, sao thật Tyuratam 19:28:34 UTC (`sky/sky_pano.py`), phơi sáng kiểu chụp đêm |
| Sputnik tách khỏi tầng lõi trên quỹ đạo | `scenes/sputnik_sep.py`; `craft/sputnik1.py` có `fold(k)` | CDKG-01 cảnh 4.3 | Trái Đất tỉ lệ 1/1000 (cùng góc nhìn, không lỗi số thực), trăng thật tại điểm vào quỹ đạo, sao `sky_pano.py --heading` (chế độ không gian). Chóp mũi cắt đôi bằng bisect + solidify, bung quanh bản lề đáy. Ăng-ten gập về phía trước, bật ra khi quả cầu đã cách ~0,5 m (sớm hơn sẽ xuyên qua nón đỡ). Lưu ý: vật liệu `R7_Skin` phủ muội theo z vật thể < 3 m, chi tiết mới gắn ở mũi phải dùng vật liệu riêng |
| Quỹ đạo thật ngày đầu của Sputnik + vệt đường bay | `scenes/sputnik_orbit_path.py`, `sputnik_orbit_overlay.py` (nền `r7_globe.py --path sputnik_orbit_path`) | CDKG-01 cảnh 4.3 | Elip 215 × 939 km, nghiêng 65,1°, Kepler; vệt mỗi vòng = quỹ đạo quán tính xoay ngược theo Trái Đất. Quỹ đạo thấp nhìn gần chính diện thì ôm sát mép cầu, nhìn ngang thì thành một vạch: chọn vòng lệch ~35° khỏi mặt phẳng quỹ đạo |
| Một lần bay qua trên nước Mỹ lúc rạng sáng (15/10/1957) | `scenes/us_pass_path.py` (hình học: quỹ đạo + J2, az/el từ người quan sát), `us_dawn.py` (trang trại Nebraska, trời chạng vạng tán xạ nhiều lần + glow.hdr + sao thật, chấm sáng chớp theo vòng lộn) | CDKG-01 cảnh 4.4 | Lần bay qua chạng vạng đầu tiên trên Mỹ rơi vào khoảng 12–15/10 lúc rạng sáng, khớp với nhân chứng. Mô hình bỏ qua lực cản: ghi "tái dựng" |
| Tầng lõi R-7 / Sputnik trên quỹ đạo trước nền Trái Đất thật | `scenes/orbit_stage.py --shot B1\|B2\|B3`, overlay `us_pass_overlay.py` | CDKG-01 cảnh 4.4 | Lúc rạng đông, mặt đất ngay bên dưới còn là đêm (đen kịt): hướng máy về phía mặt trời ~70–75° (mặt trời bên phải) để viền rạng đông vào khung mà vật vẫn sáng một nửa; `--envk 4` cho ánh Trái Đất hắt lên (plate ghép trong compositor nên không đổi). Vỏ Sputnik đánh bóng gương phản chiếu khoảng đen: nhám 0,16–0,30 mới đọc được khối |
| Viền quốc gia trên địa cầu (Mỹ, Liên Xô gộp 15 nước…) | `earth/borders.py` (`outline(names)` bỏ cạnh chung trong nhóm; Natural Earth 1:110m, `earth/countries-110m.json`) | CDKG-01 cảnh 5.2 | Dữ liệu là đường biên thực tế: khi Việt Nam vào khung vẫn phải tự thêm nhãn Hoàng Sa, Trường Sa |
| "Tự do không gian" + vệt Sputnik qua Mỹ 92 ngày | `scenes/freedom_path.py`, `freedom_overlay.py` (nền `r7_globe.py --path freedom_path`) | CDKG-01 cảnh 5.2 | Quỹ đạo thấp: đặt máy lệch ~35° khỏi mặt phẳng quỹ đạo, không thì thành một vạch; ~558 lần qua Mỹ (mô hình, ghi "ước tính") |
| "7,8 ≈ 7,2": quỹ đạo và cung tới Washington từ cùng một bệ, hai thẻ số chập lại | `scenes/answer_path.py`, `answer_overlay.py` (nền `r7_globe.py --path answer_path`) | CDKG-01 cảnh 6.1 | Dùng lại PAD/MAIN/FAN của `orbit_icbm_path`; máy lùi xa ở cuối cho thẻ "12 năm". Chữ HUD vẽ từng khối trên lớp riêng rồi ghép (ImageDraw thay điểm ảnh RGBA: dòng chữ đã mờ về 0 vẽ đè lên sẽ đục lỗ chữ khác) |
| Ảnh / phim tư liệu chuyển động chậm | `post/photo_shots.py` (danh sách cú JSON: lớp ảnh hoặc chuỗi khung phim `vid`, thẻ số, nhãn, thẻ chương, credit có nền tối, vệt lia vào/ra) | CDKG-01 cảnh 5.1, 5.3 | Ảnh dọc nằm trên bản mờ tối của chính nó; khung có thẻ thì đẩy ảnh sang phải; phim 720×480 cần `aspect` 4:3 và `trim` mép |
