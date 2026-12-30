# Character Studio handoff

## Shared repository

Start with README.md and prompts/examples/README.md. The checked-in examples are Iskorka, Lumen Zombie and Stillson wrench. Verified on a clean checkout with uv, npm, Vite and Playwright Chromium. The two workflow tests use temporary copies of supplied assets. All three examples passed offline checks and packaging. No remote generation credentials or private inputs are required. Historical references to local archives, concept studies, drafts and generation history apply only to the original workspace.

## Current workflow

Use the root AGENTS.md. AGENT.md points to the same file. Read prompts/character.md for characters or prompts/object.md for objects. New character and object IDs share one namespace. The respective commands are `uv run studio.py new <id>` and `uv run studio.py new-object <id>`. Both use the same viewer template and separate briefs.

Verified the locked Python environment and offline Chromium checks for Iskorka and Lumen. Tested both creation commands, four-angle capture, builds, ZIP checks, missing models and duplicate IDs with tools/smoke.py. Reviewed the three-quarter renders of Lumen and the detachable saddlebags. Stillson was an empty draft at the time of inspection and was left intact. Architecture, hand grips, collision and external engines require per-asset checks.

## Historical notes

### Передача Character Studio

30 декабря 2026. Отдельный каталог и собственный Git. Python-проект создан через uv, версия 3.12, lock-файл и локальное окружение готовы. Исходные файлы The Last Mint и Zombie-Hoodie оставлены на месте. Публикации и коммитов не было.

## Что открывать в новом чате

Правила в AGENTS.md. Для нового героя смотри prompts/character.md, docs/ART_DIRECTION.md и бриф в references/<id>. Если папки нет, создай её через uv run studio.py new с новым идентификатором. Примеры автономны, материалы старой игры в контекст подгружать не требуется.

## Скопированные материалы

- В characters/iskorka использован автономный комплект с обновлённым генератором и анимацией из актуальной версии игры. Внешние точки интереса заменяют объекты игровых залов. BLEND создан при локальной пересборке. У модели 17 194 треугольника и 40 костей. Анимация программная, клипов в файле нет. Сумки хранятся отдельно. Файл drake-meshopt.glb сравнили с игровым побайтно.
- В characters/lumen-zombie находятся сценарий Blender, сцена, GLB, FBX с палитрой, скрипты проверки геометрии, клипы и материалы презентации. Исходный рисунок из старого чата отдельным файлом в папке Lumen не найден. Ориентиры для разбора модели находятся в preview/Turnaround.png. Это вид готовой модели, а не исходная иллюстрация.
- В archive лежат неизменённые старые ZIP. В references/iskorka — исходные ракурсы, концепты и отклонённые образцы. Эти каталоги локальные и не попадают в Git и новые ZIP. Исторические оплаченные опыты отмечены отдельно в GENERATION_LOG.json. Затраты при переносе 0. Локальные секреты не переносились.
- Новый шаблон создаёт собственный просмотрщик под один GLB. Экспорт из Blender подготавливается под конкретную анатомию вручную или скриптом агента. Шаблон не привязан к фирменному шейдеру зомби или игровому коду.

## Проверки

Проверены uv lock, две сборки npm ci, TypeScript, Vite, скрипты check.mjs, браузерные сценарии, повторный импорт GLB и FBX зомби в Blender, ZIP и запуск после распаковки. В тестовой папке создан новый герой с GLB зомби, проверены сборка, четыре ракурса и упаковка шаблона. Vite предупреждает о размере JS, поскольку в автономный HTML встроены модель и Three.js. Для запуска демо сервер не требуется.

Следующая задача — новый персонаж по брифу владельца. Проверки в сторонних игровых движках не проводились. Для Lumen при изменении экспорта обновляй preview и характеристики в MANIFEST.json. Новое нажатие pack обновляет контрольные суммы, художественное содержание проверяется отдельно.

## Stillson wrench · 2026-12-30

The finished object is in objects/stillson-wrench. Use reports/stillson-wrench.zip for transfer and Viewer.html for offline review. The earlier empty character draft named stillson is separate. Keep the protected character sources unchanged. The private brief lives in references/stillson-wrench. No external generation or credit spend.

Run npm ci inside the object package before regenerating in a copy. Blender 5.3.1 runs blender/wrench.py and invokes src/compress.js through Node to preserve small bevels and clip samples. Keep the lossless encoder. Run qa/reimport.py in Blender and use the root studio.py build and pack commands with stillson-wrench. preview.mjs uses Playwright and FFmpeg. Grip.png is a separate attachment test capture.

Checked the Blender source, standard and compact GLB, FBX, rig motion, Lumen fit, offline browser controls, PNG export, MP4 and ZIP contents with manifest hashes. Godot 4.8 headless loaded the standard GLB, found all three sockets and played the clips. In-engine graphics, physics and other rigs require target-specific testing. The thread coupling is animated and no physics bodies are supplied. Pending owner review.
