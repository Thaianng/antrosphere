# Compact Atlas header

The old independent left/right absolute blocks let the growing action row cover the celestial path. Keep the existing Space Grotesk/mono, dark glass, cyan and warm Cinematic styling; extend the current UI without a new component library or animation.

The header is one responsive grid. Identity and the current celestial path have a reserved column; search, Explore, Cinematic graphics and icon-labelled settings occupy the toolbar. On phones the context and toolbar use separate rows. Long names wrap without ellipsis or truncation. Secondary actions retain their existing IDs and handlers in a native auto popover: Night sky, Events, Calendar when configured, Tour, Impact, Fullscreen and About. Every menu action keeps a visible name, including on phones.

Use native popover light dismissal, keyboard focus and Escape. Focus the visible opener before dispatching actions so modal scenes return there. Side panels also return to the opener when their original action is now inside the closed menu. Header button Space activates its native action; hidden-tour HUD shortcuts retain their existing behavior. Escape in a dialog or open popover must not also navigate the background Atlas.

Search suggestions anchor to the field's left edge so they remain on screen on narrow devices. Sky controls follow the measured header bottom. ResizeObserver caches the context/tool rectangles for the existing label declutter pass: background object names keep their dots while their text would overlap the header. This avoids per-frame layout measurements and leaves the empty space between header groups available to the scene.

Verification uses the existing Playwright harness. English and Vietnamese tests cover 320, 390, 768, 1024, 1440 and 2048 px, a deliberately long-name layout fixture, visible menu names, no overlap/overflow, keyboard activation, Escape/focus restoration, search selection, settings, About and guided-tour keyboard behavior. Existing impact entry, phone controls and Cinematic graphics/camera preservation also passed. The long-name fixture is test-only; it does not change catalogue data.

Visual references: user-supplied header crop and the existing Atlas product. Runtime captures: `/tmp/antrosphere-header-updated.png` and `/tmp/antrosphere-header-menu-updated.png` use a real Earth selection; `/tmp/antrosphere-header-<language>-<width>.png` are stress-test fixture captures.
