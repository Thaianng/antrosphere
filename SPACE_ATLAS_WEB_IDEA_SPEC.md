# SPACE ATLAS — Interactive 3D Solar System Web Experience

> Tài liệu đặc tả ý tưởng cho một website khám phá không gian 3D thời gian thực, tập trung vào Hệ Mặt Trời, hành tinh, vệ tinh tự nhiên, vệ tinh nhân tạo, tiểu hành tinh, sao chổi, quỹ đạo và dữ liệu thiên văn.

---

# 1. Product Vision

## 1.1. Ý tưởng cốt lõi

SPACE ATLAS là một website 3D tương tác cho phép người dùng khám phá Hệ Mặt Trời như đang điều khiển một “kính thiên văn / mission control” trong trình duyệt.

Thay vì trình bày nội dung theo dạng:

- trang bài viết;
- gallery ảnh;
- sơ đồ Hệ Mặt Trời tĩnh;
- các mô hình 3D rời rạc;

website được xây dựng như một **không gian 3D liên tục**.

Người dùng có thể:

1. nhìn toàn cảnh Hệ Mặt Trời;
2. xoay, zoom và di chuyển camera;
3. focus vào một hành tinh;
4. xem vệ tinh tự nhiên của hành tinh đó;
5. xem quỹ đạo;
6. thay đổi thời gian;
7. xem vị trí tương đối của các thiên thể;
8. zoom sâu xuống Earth;
9. xem vệ tinh nhân tạo quanh Earth;
10. xem asteroid belt, comet hoặc near-Earth object;
11. bật/tắt các lớp dữ liệu khác nhau.

Mục tiêu là tạo cảm giác gần với:

- SpaceEngine;
- NASA Eyes;
- một digital planetarium;
- một interactive scientific atlas;
- một cinematic space explorer;

nhưng tối ưu cho web, trực quan và dễ tiếp cận hơn.

---

# 2. Design Philosophy

Website cần giữ 4 nguyên tắc chính.

## 2.1. Continuous Exploration

Không chuyển trang mỗi khi người dùng chọn một hành tinh.

Ví dụ:

```text
Solar System
    ↓
Earth
    ↓
Moon
    ↓
ISS
```

Toàn bộ quá trình là một camera transition liên tục.

---

## 2.2. Scientific Enough, Visually Beautiful

Hệ thống nên có dữ liệu và mô hình quỹ đạo tương đối chính xác, nhưng không bắt buộc mọi scale hiển thị phải hoàn toàn vật lý.

Cần tách:

```text
Physical Space
```

và:

```text
Visual Space
```

Physical Space dùng để tính toán.

Visual Space dùng để render đẹp và dễ quan sát.

---

## 2.3. Layered Complexity

Người dùng mới có thể chỉ:

- kéo;
- zoom;
- click hành tinh.

Người dùng nâng cao có thể bật:

- orbital elements;
- satellites;
- asteroid belt;
- scientific labels;
- physical scale;
- ephemeris data.

---

## 2.4. Cinematic First

Website phải có “wow factor”.

Các yếu tố quan trọng:

- Sun glow;
- planetary atmosphere;
- rings;
- Earth clouds;
- starfield;
- camera fly-to;
- smooth zoom;
- orbital trails;
- subtle bloom;
- depth và scale.

---

# 3. Target Users

## 3.1. Casual Explorer

Người muốn khám phá Hệ Mặt Trời trực quan.

Cần:

- UI đơn giản;
- visual đẹp;
- ít số liệu;
- transition mượt.

---

## 3.2. Astronomy Enthusiast

Muốn xem:

- quỹ đạo;
- ngày giờ;
- orbital elements;
- vị trí thật của hành tinh;
- vệ tinh;
- asteroid;
- comet.

---

## 3.3. Student / Education

Dùng website để hiểu:

- khoảng cách;
- scale;
- chuyển động hành tinh;
- loại hành tinh;
- vệ tinh;
- cấu trúc Hệ Mặt Trời.

---

## 3.4. Developer / Game Designer

Website có thể trở thành:

- mission-control interface;
- companion app;
- world map;
- solar-system map;

cho một game space exploration.

---

# 4. Main Experience

## 4.1. Landing Scene

Trang mở đầu tối giản.

Ví dụ:

```text
                   ✦

          T H E   S O L A R
               S Y S T E M


                   ☀


             START EXPLORING
```

Background:

- star field;
- faint Milky Way;
- distant Sun;
- minimal ambient movement.

Khi nhấn:

```text
START EXPLORING
```

camera bay dần vào Hệ Mặt Trời.

---

# 5. Main Solar System View

## 5.1. Default Scene

Scene bao gồm:

- Sun;
- Mercury;
- Venus;
- Earth;
- Mars;
- asteroid belt;
- Jupiter;
- Saturn;
- Uranus;
- Neptune.

Optional:

- Pluto;
- dwarf planets;
- Kuiper Belt.

---

## 5.2. UI Layout

### Top-left

```text
SPACE ATLAS
SOLAR SYSTEM
```

### Top-right

```text
Search
Settings
About
Fullscreen
```

### Bottom-center

```text
◀  SEP 23 2026 14:30  ▶

[1x] [10x] [100x] [1000x]
```

### Bottom-left

```text
LAYERS

☑ Orbits
☑ Labels
☑ Moons
☐ Asteroids
☐ Satellites
☐ Grid
```

### Bottom-right

```text
SCALE

● Exploration
○ Real
○ Diagram
```

---

# 6. Navigation System

## 6.1. Camera Modes

### Free Orbit

Người dùng:

- drag để xoay;
- scroll để zoom;
- pan;
- rotate quanh một tâm.

---

### Focus Mode

Click một thiên thể.

Camera:

1. lấy target;
2. di chuyển;
3. xoay hướng;
4. lock orbit quanh target.

---

### Fly-To Mode

Search:

```text
Europa
```

Camera tự:

```text
Solar System
→ Jupiter
→ Europa
```

---

### Surface Mode

Optional cho:

- Earth;
- Moon;
- Mars.

Camera có thể xuống gần bề mặt.

---

# 7. Planet Information Panel

Khi click Earth:

```text
EARTH

Type            Terrestrial
Radius          6,371 km
Mass            5.972 × 10²⁴ kg
Gravity         9.81 m/s²
Day             23 h 56 m
Year            365.25 days
Moons           1
Distance Sun    1 AU

[EXPLORE]
[ORBIT]
[COMPARE]
```

Có thể chia panel thành:

```text
OVERVIEW
PHYSICAL
ORBIT
ATMOSPHERE
MOONS
MISSIONS
```

---

# 8. Planet Rendering

## 8.1. Base Mesh

Mỗi hành tinh có:

```text
Sphere Geometry
+
Planet Material
+
Textures
```

---

## 8.2. Texture Layers

Ví dụ Earth:

```text
Earth
├── diffuse map
├── normal map
├── roughness map
├── specular ocean
├── night lights
├── clouds
└── atmosphere
```

---

## 8.3. Atmosphere

Atmosphere nên dùng custom shader.

Các hiệu ứng:

- Rayleigh scattering;
- Mie scattering;
- rim lighting;
- light-dependent atmosphere.

---

## 8.4. Earth Clouds

Cloud layer là sphere riêng.

Ví dụ:

```text
Earth Surface
radius = 1.0

Cloud Layer
radius = 1.008
```

Cloud layer rotate chậm hơn hoặc khác tốc độ với surface.

---

# 9. Sun Rendering

Sun không nên chỉ là sphere với emissive texture.

Nên có:

```text
Sun Core
+
Animated Plasma Surface
+
Glow
+
Corona
+
Bloom
```

Shader có thể dùng:

- noise;
- FBM;
- animated UV;
- procedural plasma.

---

# 10. Saturn Ring System

Saturn gồm:

```text
Planet
+
Ring Mesh
+
Ring Texture
+
Transparency
+
Planet Shadow
```

Ring cần thể hiện:

- Cassini Division;
- opacity variation;
- sunlight;
- shadow của Saturn.

---

# 11. Orbital Simulation

## 11.1. Orbital Elements

Mỗi object có:

```text
a  = semi-major axis
e  = eccentricity
i  = inclination
Ω  = longitude of ascending node
ω  = argument of periapsis
M  = mean anomaly
```

---

## 11.2. Kepler Equation

```math
M = E - e sin(E)
```

Dùng numerical solver để tìm E.

Sau đó tính vị trí object trong quỹ đạo.

---

# 12. Time Simulation

Người dùng có thể:

```text
Pause
1×
10×
100×
1000×
10000×
```

Có timeline:

```text
2026 ────────────●──────────── 2030
```

Kéo timeline làm toàn bộ hệ hành tinh thay đổi vị trí.

---

# 13. Scale System

Đây là một trong những vấn đề quan trọng nhất.

## 13.1. Real Scale

Giữ:

- bán kính thật;
- khoảng cách thật.

Dùng cho educational mode.

Nhược điểm:

- hành tinh gần như không nhìn thấy khi zoom rộng.

---

## 13.2. Exploration Scale

Default.

Ví dụ:

```text
Planet radius × 10–50
Moon radius   × 20
Satellite     × 1000
```

Khoảng cách vẫn giữ tương đối.

---

## 13.3. Diagram Scale

Dùng để giải thích.

Ví dụ:

```text
Sun ─ Mercury ─ Venus ─ Earth ─ Mars
```

Các orbit nén lại.

---

# 14. Moon Systems

Mỗi hành tinh có hệ vệ tinh.

Ví dụ Jupiter:

```text
Jupiter
├── Io
├── Europa
├── Ganymede
└── Callisto
```

Click Jupiter:

camera chuyển sang:

```text
JUPITER SYSTEM
```

Orbital paths của moons xuất hiện.

---

# 15. Artificial Satellites

## 15.1. Earth Satellite View

Khi zoom Earth:

có thể bật:

```text
SATELLITES
```

Layer này hiển thị:

- ISS;
- Hubble;
- GPS;
- Galileo;
- Starlink;
- weather satellites;
- research satellites.

---

## 15.2. Satellite Categories

Filter:

```text
LEO
MEO
GEO
Navigation
Communication
Scientific
Weather
```

---

## 15.3. Orbit Propagation

Satellite orbit có thể dùng:

```text
TLE
+
SGP4
```

---

# 16. Asteroid Belt

Không render từng asteroid bằng mesh riêng.

Dùng:

```text
InstancedMesh
```

hoặc GPU instancing.

Ví dụ:

```text
50,000 – 500,000 particles/asteroids
```

LOD:

```text
Far:
particle

Medium:
low poly mesh

Close:
high detail asteroid model
```

---

# 17. Individual Asteroids

Các asteroid nổi tiếng có thể là entity riêng.

Ví dụ:

```text
Ceres
Vesta
Pallas
Eros
Bennu
Ryugu
Apophis
```

Click asteroid:

```text
BENNU

Type        Near-Earth asteroid
Diameter    ...
Orbit       ...
Mission     OSIRIS-REx
```

---

# 18. Comets

Comet gồm:

```text
Nucleus
+
Coma
+
Dust Tail
+
Ion Tail
```

Tail phải luôn:

```text
point away from Sun
```

Có thể thêm:

- Halley;
- Hale-Bopp;
- NEOWISE.

---

# 19. Starfield

Không nên dùng một ảnh background duy nhất.

Nên kết hợp:

```text
Far Starfield
+
Milky Way
+
Bright Stars
```

Stars có:

- magnitude;
- size;
- subtle color;
- brightness variation.

---

# 20. Search System

Search bar:

```text
Search celestial objects...
```

Ví dụ:

```text
Earth
Europa
ISS
Bennu
Halley
Jupiter
Titan
```

Sau khi chọn:

```text
camera.flyTo(target)
```

---

# 21. Object Tree

Có thể có sidebar:

```text
SOLAR SYSTEM

Sun

Mercury

Venus

Earth
 └ Moon

Mars
 ├ Phobos
 └ Deimos

Jupiter
 ├ Io
 ├ Europa
 ├ Ganymede
 └ Callisto

Saturn
 ├ Titan
 ├ Enceladus
 └ ...
```

---

# 22. Comparison Mode

Người dùng chọn:

```text
Earth
Mars
Venus
```

UI hiện:

```text
          Earth       Mars       Venus

Radius    6371        3389       6051
Gravity   9.81        3.71       8.87
Day       24 h        24.6 h     243 d
```

Có thể hiển thị cả 3 sphere cạnh nhau.

---

# 23. Education Mode

Các preset:

```text
Why seasons happen
Why eclipses happen
Moon phases
Planet sizes
Orbital speed
Retrograde motion
```

Website tự set:

- camera;
- time speed;
- labels;
- guide text.

---

# 24. Mission Mode

Optional nhưng rất tiềm năng.

Ví dụ chọn:

```text
Voyager 1
```

Website hiện:

```text
Earth
   ↓
Jupiter
   ↓
Saturn
   ↓
Interstellar Space
```

Có thể replay mission timeline.

Các mission:

- Apollo 11;
- Voyager 1;
- Voyager 2;
- Cassini;
- Juno;
- New Horizons;
- Perseverance;
- OSIRIS-REx.

---

# 25. Cinematic Mode

Hide toàn bộ UI.

Camera tự chạy.

Ví dụ:

```text
Sun
→ Mercury
→ Venus
→ Earth
→ Moon
→ Mars
→ Jupiter
→ Saturn
```

Dùng cho:

- demo;
- presentation;
- landing page;
- trailer.

---

# 26. Technical Stack

## Frontend

```text
Next.js
TypeScript
React
```

---

## 3D

```text
Three.js
React Three Fiber
Drei
```

---

## Rendering

Primary:

```text
WebGPU
```

Fallback:

```text
WebGL2
```

---

## UI

```text
Tailwind CSS
shadcn/ui
```

---

## State

```text
Zustand
```

---

## Animation

```text
GSAP
React Spring
R3F animation loop
```

---

# 27. Proposed Architecture

```text
APP
│
├── UI
│   ├── Search
│   ├── Timeline
│   ├── Object Info
│   ├── Settings
│   └── Layer Control
│
├── Scene
│   │
│   ├── Starfield
│   ├── SolarSystem
│   ├── Planets
│   ├── Moons
│   ├── Asteroids
│   └── Satellites
│
├── Simulation
│   ├── Clock
│   ├── Kepler Solver
│   ├── Ephemeris
│   └── SGP4
│
├── Renderer
│   ├── LOD
│   ├── Materials
│   ├── Shaders
│   └── Post Processing
│
├── Camera
│   ├── Orbit
│   ├── Focus
│   ├── FlyTo
│   └── Surface
│
└── Data
    ├── planets.json
    ├── moons.json
    ├── asteroids.json
    ├── missions.json
    └── satellites
```

---

# 28. Object Data Model

Ví dụ:

```ts
interface CelestialBody {
    id: string
    name: string

    type:
        | "star"
        | "planet"
        | "moon"
        | "asteroid"
        | "comet"

    physical: {
        radius: number
        mass: number
        gravity?: number
        density?: number
    }

    orbit?: {
        semiMajorAxis: number
        eccentricity: number
        inclination: number
        longitudeAscendingNode: number
        argumentPeriapsis: number
        meanAnomaly: number
    }

    rotation?: {
        period: number
        axialTilt: number
    }

    rendering: {
        texture: string
        normalMap?: string
        atmosphere?: boolean
        rings?: boolean
    }
}
```

---

# 29. Suggested Folder Structure

```text
src/
│
├── app/
│
├── components/
│
├── ui/
│
├── space/
│   │
│   ├── scene/
│   ├── planets/
│   ├── moons/
│   ├── satellites/
│   ├── asteroids/
│   ├── camera/
│   ├── shaders/
│   └── simulation/
│
├── data/
│
├── workers/
│
├── hooks/
│
└── stores/
```

---

# 30. Performance Strategy

Website này cần performance architecture ngay từ đầu.

## LOD

Planet mesh thay đổi tùy khoảng cách.

---

## Texture Streaming

Ví dụ:

```text
Far:
512px

Medium:
2K

Close:
8K
```

---

## GPU Instancing

Dùng cho:

- stars;
- asteroids;
- satellites.

---

## Web Workers

Tách:

- orbital calculations;
- satellite propagation;
- ephemeris processing;

khỏi main render thread.

---

## Frustum Culling

Không render object ngoài camera.

---

## Distance Culling

Không render moon/satellite quá nhỏ ở khoảng cách xa.

---

# 31. Progressive Loading

Initial bundle chỉ load:

```text
Sun
8 planets
basic textures
starfield
```

Khi user zoom Earth:

```text
load Earth HD
load cloud textures
load Moon
```

Khi bật satellites:

```text
load TLE data
```

Khi bật asteroid belt:

```text
load asteroid instances
```

---

# 32. Visual Style

## Background

Deep black-blue:

```text
#02040A
```

UI:

- dark glass panels;
- thin white text;
- subtle cyan accents.

---

## Typography

Có thể dùng:

```text
Inter
Space Grotesk
IBM Plex Sans
```

Scientific values có thể dùng:

```text
IBM Plex Mono
```

---

# 33. Interaction Style

Không dùng button lớn kiểu dashboard truyền thống.

Ưu tiên:

- floating panels;
- minimal labels;
- hover markers;
- contextual UI.

Ví dụ label:

```text
        EARTH
        ●
```

Hover:

```text
EARTH
3rd planet from Sun
149.6 million km
```

---

# 34. Sound Design

Optional.

Có thể có:

- ambient low-frequency space soundtrack;
- subtle UI sounds;
- camera transition sound;
- satellite ping.

Không nên dùng “space sound” quá sci-fi.

---

# 35. MVP

Phiên bản đầu tiên chỉ cần:

```text
Sun
8 planets
Moon
planet textures
orbit lines
camera controls
focus object
time simulation
info panel
search
```

Không cần:

- asteroid belt;
- satellites;
- Earth terrain;
- missions.

---

# 36. MVP Milestone

## Phase 1 — Renderer

- Three.js scene;
- Sun;
- Earth;
- camera;
- starfield.

---

## Phase 2 — Solar System

- 8 planets;
- orbit paths;
- rotation;
- labels.

---

## Phase 3 — Interaction

- click object;
- fly-to;
- search;
- info panel.

---

## Phase 4 — Time

- simulation clock;
- orbital movement;
- speed control.

---

# 37. V2

Thêm:

```text
moons
rings
atmosphere
Earth cloud
asteroid belt
dwarf planets
```

---

# 38. V3

Thêm:

```text
satellites
TLE
SGP4
missions
comets
near-Earth objects
```

---

# 39. V4

Thêm:

```text
Earth terrain
Moon terrain
Mars terrain
surface exploration
```

Có thể tích hợp Cesium hoặc terrain tile system.

---

# 40. Advanced Features

## Event Timeline

Ví dụ:

```text
Solar Eclipse
Lunar Eclipse
Mars Opposition
Meteor Shower
Planet Conjunction
```

---

## Observation Mode

User nhập:

```text
location
date
time
```

Website hiển thị bầu trời tương ứng.

---

## Telescope Mode

Hiển thị field-of-view như telescope.

---

# 41. Future Extension: Beyond Solar System

Sau này có thể thêm:

```text
Solar System
      ↓
Nearby Stars
      ↓
Milky Way
```

Ví dụ:

- Alpha Centauri;
- Sirius;
- Proxima Centauri;
- TRAPPIST-1.

---

# 42. Game Integration Idea

Nếu dùng cùng một game space exploration, website có thể biến thành:

```text
MISSION CONTROL
```

Các hành tinh có thêm:

```text
Explored
Scanned
Unknown
Colonized
```

---

## Resource Overlay

Ví dụ Moon:

```text
Iron
Titanium
Helium-3
Water Ice
```

---

## Satellite Network

Hiển thị satellite người chơi đã phóng.

```text
SAT-001
SAT-002
SAT-003
```

---

## Trade Routes

```text
Earth
   ──────────→ Moon
        cargo

Moon
   ──────────→ Mars
```

---

# 43. Possible Game State Visualization

```text
EARTH
Research Hub

   │
   │ Cargo Route
   ↓

MOON
Mining Colony

   │
   │ Helium-3
   ↓

MARS
Outpost
```

Website khi đó vừa là:

- solar system viewer;
- strategic map;
- mission planner;
- data visualization tool.

---

# 44. Final Product Direction

Hướng phù hợp nhất là:

```text
Interactive Space Atlas
+
Scientific Simulation
+
Cinematic Exploration
```

Không nên làm theo hướng:

```text
Wikipedia + 3D model
```

mà nên coi toàn bộ website là một **real-time space engine chạy trong browser**.

Mục tiêu cuối:

```text
open website
      ↓
see Solar System
      ↓
click Earth
      ↓
fly to Earth
      ↓
zoom Moon
      ↓
show satellites
      ↓
change time
      ↓
watch orbit evolve
```

trong một trải nghiệm 3D liên tục.

---

# 45. Recommended First Prototype

Prototype đầu tiên chỉ nên gồm:

```text
Sun
Earth
Moon
Mars
Jupiter
Saturn
```

nhưng cần làm thật đẹp.

Ưu tiên:

1. camera;
2. lighting;
3. planetary shader;
4. atmosphere;
5. orbit;
6. time simulation;
7. UI;
8. fly-to animation.

Khi core này đạt chất lượng tốt, mở rộng thêm thiên thể là tương đối dễ.

---

# 46. Definition of Success

Website đạt mục tiêu khi người dùng mở trang và trong vòng vài giây cảm thấy:

> “Mình đang thực sự nhìn vào một Hệ Mặt Trời sống.”

Thay vì:

> “Đây là một trang web có vài mô hình 3D.”

Trải nghiệm phải tạo được cảm giác:

- scale;
- chiều sâu;
- chuyển động;
- không gian;
- khám phá;
- tò mò.

Đó là nền tảng quan trọng nhất của toàn bộ sản phẩm.
