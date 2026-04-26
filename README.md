# Весёлый Могильщик

3D браузерный симулятор кладбища в духе тайм-менеджера. Древний эльф с собакой принимает заказы от родственников усопших, копает могилы, расставляет надгробия, цветы и дорожки — стараясь попасть в бюджет и нужный уровень пышности.

Стек: **Three.js + Vite**. Без сборки модельных ассетов — вся графика собрана из примитивов в коде.

## Управление

| Действие | Десктоп | Мобайл |
| --- | --- | --- |
| Двигать камеру | WASD / стрелки | — |
| Приближать/отдалять | Колесо мыши | Пинч-зум |
| Вращать вид | ПКМ + drag, Q/E | Один палец |
| Поставить предмет | ЛКМ по земле | Тап |
| Вписать имя на надгробии | Двойной ЛКМ | Двойной тап |
| Отменить выбор | Esc | — |

## Локальный запуск

```bash
npm install
npm run icons      # генерирует PWA-иконки
npm run dev        # http://localhost:5173
npm run build      # production-сборка в dist/
```

## PWA — установка на iOS / Android

После деплоя (например на GitHub Pages) открой страницу в Safari (iOS) или Chrome (Android):

* **iOS**: Поделиться → «На экран Домой».
* **Android**: меню Chrome → «Установить приложение».

Манифест и service worker уже настроены — приложение работает офлайн после первого запуска.

## Сборка APK для Android

GitHub Actions воркфлоу `Build Android APK` собирает APK при каждом push в `main` и публикует его как:

* **Artifact** на странице ран-а (`cheerful-gravedigger-apk.zip`).
* **Release** с тегом `latest` — постоянная ссылка на скачивание `.apk`.

Локальная сборка APK (нужен Android SDK и JDK 21):

```bash
npm install
npm run build
npx cap add android       # один раз
npx cap sync android
cd android && ./gradlew assembleDebug
# готовый файл: android/app/build/outputs/apk/debug/app-debug.apk
```

## Деплой превью

Воркфлоу `Deploy to GitHub Pages` собирает и публикует превью на GitHub Pages. Включи Pages в Settings → Pages → Source: GitHub Actions.

## Структура

```
src/
  main.js              — точка входа, главный цикл
  engine/
    scene.js           — рендерер, освещение, фог
    camera.js          — top-down камера, WASD/touch
  world/
    world.js           — земля, забор, деревья, часовня
    grid.js            — сетка размещения объектов
  entities/
    player.js          — эльф-могильщик
    dog.js             — собака-компаньон
  game/
    state.js           — деньги/день/кристаллы
    items.js           — каталог предметов
    models.js          — Three.js модели предметов
    placement.js       — логика размещения, ввод имени, raycast
    orders.js          — генерация заказов, оценка
    dayCycle.js        — день/ночь, освещение
  ui/
    ui.js              — HUD, каталог, заказы
    labels.js          — спрайты с именами на надгробиях
public/
  manifest.webmanifest — PWA манифест
  sw.js                — service worker
  skull.svg            — фавикон
scripts/
  gen-icons.mjs        — генерация PWA-иконок из SVG
.github/workflows/
  android-apk.yml      — сборка APK
  pages.yml            — деплой на GitHub Pages
```

## Лицензия

MIT
