# Одиссей v1.0

Локальный файловый менеджер с sci-fi интерфейсом. Built with FastAPI + Electron.

## Возможности

- Проводник по дискам и папкам
- Предпросмотр: фото, аудио, текст, PDF
- Кнопка "ОТКРЫТЬ В СИСТЕМЕ" — запуск файлов через систему
- Drag & drop — перетаскивание файлов между папками
- Мультиязычность: RU, EN, DE, FR, UA, ZH
- Splash-экран с чередованием языков
- Блокнот "Мои мысли" (sticky notes)
- Миниатюры для изображений
- Поиск файлов

## Установка

### Windows (Setup)
1. Скачайте `Одиссей Setup 1.0.0.exe` из [Releases](https://github.com/a3947vibecod/odyssey/releases)
2. Запустите установщик
3. Выберите папку установки
4. Нажмите "Install"

### Из исходников
```bash
pip install -r requirements.txt
python main.py
```
Откройте http://127.0.0.1:8234

## Горячие клавиши

| Клавиша | Действие |
|---------|----------|
| `/` | Фокус на поиск |
| `Escape` | Закрыть превью |
| Двойной клик | Открыть файл в системе |

## Технологии

- **Backend:** FastAPI, SQLite, Pillow
- **Frontend:** HTML5, CSS3, JavaScript
- **Desktop:** Electron 33

## Структура проекта

```
Odyssey/
  main.py           — FastAPI сервер
  electron_main.js  — Electron main process
  package.json      — Конфигурация сборки
  index.html        — Интерфейс (через шаблон)
  templates/        — Jinja2 шаблоны
  static/           — CSS, JS, иконки
  requirements.txt  — Python зависимости
```

## Лицензия

MIT
