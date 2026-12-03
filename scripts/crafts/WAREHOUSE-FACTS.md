# The NK-33 store: numbers for `engine-warehouse.mjs`

Flags: **[S]** sourced, **[E]** modelled (label it MÔ HÌNH on screen).

## The story [S]
- The N1 was cancelled in May 1974. Kuznetsov's bureau was ordered to destroy the NK-33 engines that had been built for 8L and 9L. It stored them instead (RSW, Aerojet histories).
- **94 flight-ready engines** of all stages were kept, plus 50–60 experimental ones (Siddiqi, [NASA SP-4408 pt 2](https://history.nasa.gov/SP-4408pt2.pdf)); RSW counts ~80 NK-33. The "about 150" often quoted adds the experimental engines. The film's "gần một trăm chiếc" ("nearly a hundred") matches the 94 and stays (CDKG-04 `research/claims.json`). The model's 96 (`opts.count`) fits it.
- Aerojet bought 36 in the mid-1990s ("hàng chục" in the film).
- Engine size: about 3.7 m tall and 1.5 m across at the nozzle (see `NK33-FACTS.md`).

## The hall [E]
No photo of the real store is used here. The hall follows the standard Soviet single-storey industrial grid: precast concrete columns, 18 m spans, a 6 m column step, 10.8 m to the bottom of the trusses.
- **Size:** 2 bays × 14 steps = 36 × 84 m.
- **Roof:** steel trusses 2.4 m deep, 3 × 6 m ribbed roof slabs, and a glazed lantern 6 m wide down each bay.
- **Walls:** a band of ribbon windows from 4.8 to 8.4 m, and a 4.8 × 5.4 m sliding gate in the end wall of bay 1.
- **Crane:** a 10 t overhead crane on crane beams carried by column consoles, parked in bay 2.
- **Lamps:** 26 pendant dome lamps. Only 3 are lit by default (`opts.lampsOn`), to keep the hall dark.
- **Racks:** low steel racks with chequer-plate decks, 0.45 m high, 6 engines each at a 2.8 m pitch.
  - 2 rows per bay × 2 runs × 2 racks = 16 racks, 96 engines.
  - Each row has a stencilled plate: "НК-33 · РЯД n".
- **Engines:** `buildNK33Covered`, using 4 tarpaulin variants with different folds. Each copy gets a random turn. There is no engine under the cloth unless `opts.engineInside` is set.
