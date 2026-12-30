# Просмотр персонажей

30 декабря 2026. Локальные HTML в Chromium 160.0.8195.19 через Playwright без подключения к интернету. Осмотрены реальные кадры двух просмотрщиков 1180×808 и ракурс ¾ базового шаблона 1024×900. Измерений частоты кадров не проводилось.

- Искорка. Виден силуэт вееров, глаза, лапы и перепонка крыльев. Проверены реакции, переключение сумок и их положение при сборе. Из 18 монет сданы 17, последняя сохранена игроку. Обе версии GLB загружены через Three.js. Сцена изолирована от игры, фон и освещение упрощены.
- Lumen. Читаются наклон головы, глаз, края рукавов, капюшон и накладные карманы. Проверены шесть клипов, смена вида, пауза, изменение скорости, вращение, мобильная раскладка в эмуляции и сохранение PNG. В Blender повторно импортированы FBX и обычный GLB, 17 костей и 6 действий. На физическом телефоне не проверено.
- Новый шаблон. Проверены снимки спереди, сбоку, сзади и ¾ в одной фазе клипа и переключение режима сетки. Стандартные материалы из GLB заметно отличаются от отдельного шейдера Lumen. При переносе стиля нужно включить соответствующий код в проект получателя.

Для следующего заказа фиксируй ракурс, разрешение, освещение, клип и фазу, расхождение с рисунком, что исправлено и что проверить в целевом движке.

## Stillson wrench · 2026-12-30

Reviewed Three.js views from the actual GLB in offline Chromium 160.0.8195.19, ANGLE Metal on Apple M5 Max. Compared the draft at 900 × 610 with the revised silhouette, then compared matching 1024 × 900 viewer views at the illustrated 12.7 mm opening. Mobile layout was emulated at 390 × 844. No frame rate benchmark.

The first tapered extrusion covered the hanger. Cutting the hanger and side pockets before tapering restored a genuine opening. The body field inherited a metal slot during construction, corrected to a lower gloss red enamel. Increased the outer bevel, separated the ground lands, added milled shaft cheeks and recessed slot beds. Inspected both faces, top, three-quarter, profile, wireframe, the two stops and the middle pose. Inspected the transparent render, four-view sheet and frames from the full 8 s turntable.

A temporary copy of Lumen held Grip_Primary at Hand.L. Checked 100 Idle, 40 Walk and 34 Grab frames for mesh contacts and reviewed close, gameplay-distance and first-person arm views. The first-person test hides the head and torso. Hand geometry stays stylized and rigid. The borrowed rig and working captures are excluded from distribution. Grip.png is a still from the attachment test.

No moving-to-fixed overlaps in the 49-position Blender sweep. Reimported both GLBs and FBX and evaluated all three actions at 30 Hz. Blender's default Meshopt quantization affected fine surfaces and motion. Switched to lossless buffer coding and rechecked triangle areas, normals, palette, distance and rotation. Vite's large chunk warning is expected for the embedded standalone file.
