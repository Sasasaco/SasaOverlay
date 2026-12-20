# SasaOverlay v1.0 — starter

Тёмная панель управления и прозрачная OBS-страница. Сейчас это **локальный прототип интерфейса**: элементы добавляются и перемещаются в панели, но удалённая синхронизация между модераторами и OBS ещё не подключена.

## Запуск
1. Распакуйте архив.
2. Откройте `index.html` локально для проверки панели.
3. Для публикации загрузите содержимое репозитория в GitHub.
4. В GitHub откройте Settings → Pages → Deploy from a branch → `main` / root.
5. OBS → Sources → `+` → Browser → URL `https://ВАШ-НИК.github.io/ИМЯ-РЕПОЗИТОРИЯ/overlay.html`, включите Refresh browser when scene becomes active по желанию.

## Важно
GitHub Pages — только статический хостинг, он не является сервером. В текущем прототипе браузерные `blob:`-ссылки локальные и не доступны другим модераторам или OBS на другом устройстве. Для настоящего live-режима нужен общий realtime backend и файловое хранилище.

## Следующий этап: Supabase
Создайте проект Supabase и настройте:
- таблицу `overlay_items` (id uuid, room_id text, type text, payload jsonb, created_at timestamptz);
- Realtime для `overlay_items`;
- Storage bucket `overlay-media` с ограничением размера и MIME-типов;
- авторизацию и роли `owner` / `moderator`;
- RLS: только участники комнаты могут читать; модераторы могут создавать/изменять/удалять элементы; owner управляет участниками.

Не публикуйте `service_role` key в браузерном коде. Используйте только публичный anon/publishable key вместе с RLS.
