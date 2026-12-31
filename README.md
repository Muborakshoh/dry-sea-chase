# Погоня по сухому морю

Шестиколёсный вездеход мчится по дну высохшего моря за второй машиной, камера летит следом. Одна HTML-страница на three.js.

![Обломки и молния](docs/step8.jpg)

## Запуск

Откройте `dist/index.html` в браузере: three.js вшит внутрь. Корневой `index.html` только перенаправляет туда (для GitHub Pages).

Сборка из исходников:

```sh
npm install
npm run build
```

`node build.mjs 3` соберёт версию только с первыми тремя шагами.

## Шаги

Включаются кнопками внизу или клавишами 0–8.

| Шаг | Файл | Кадр |
|---|---|---|
| 1. Domain Warping | `src/00-core.js`, `src/02-ground.js` | [step1](docs/step1.jpg) |
| 2. Voronoi Noise | `src/05-rocks.js` | [step2](docs/step2.jpg) |
| 3. Cascaded Shadow Maps | `src/01-material.js`, `src/30-shadows.js` | [step3](docs/step3.jpg) |
| 4. Atmospheric Scattering | `src/00-core.js` | [step4](docs/step4.jpg) |
| 5. GPU Particles | `src/50-sand.js` | [step5](docs/step5.jpg) |
| 6. Raymarching | `src/60-storm.js` | [step6](docs/step6.jpg) |
| 7. Молния | `src/70-lightning.js` | [step7](docs/step7.jpg) |
| 8. Обломки | `src/80-debris.js` | [step8](docs/step8.jpg) |

## Управление

Мышь поворачивает камеру, двойной щелчок возвращает её. Пробел — пауза, H прячет кнопки.

## Проверка

Скрипты в `tools/` запускаются из корня и требуют Playwright с Chromium; `tools/sheet.sh` склеивает кадры через ffmpeg.
