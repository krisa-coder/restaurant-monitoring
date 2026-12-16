# Restaurant Monitor

Система мониторинга складских остатков, сроков годности и стоп-листов для ресторана.

Автоматизирует учёт движения продуктов, контроль партий по срокам годности (FEFO), формирование стоп-листа блюд при нехватке ингредиентов и генерацию «горячих предложений» — списка блюд, которые рекомендуется готовить в первую очередь.

![.NET](https://img.shields.io/badge/.NET-9.0-512BD4?logo=dotnet)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss)

---

## Скриншоты

| Склад | Горячие предложения | Стоп-лист |
|---|---|---|
| ![Склад](docs/screenshots/warehouse.png) | ![Горячее](docs/screenshots/hot.png) | ![Стоп-лист](docs/screenshots/stoplist.png) |

| Создание заказа | История поставок | Настройки |
|---|---|---|
| ![Заказ](docs/screenshots/order.png) | ![Поставки](docs/screenshots/supplies.png) | ![Настройки](docs/screenshots/settings.png) |

---

## Ключевые возможности

### Управление поставками и партиями
- Регистрация поставок с автоматическим расчётом срока годности каждой партии (`Дата + Срок хранения`)
- Раздельный учёт продуктов одного типа из разных поставок с разными сроками
- Просмотр полной истории поставок со статусами партий: `ACTIVE` / `EXPIRED` / `EMPTY`
- Ручное удаление ошибочно введённых поставок

### Обработка заказов
- Проверка наличия ингредиентов перед оформлением
- **FEFO-списание** (First Expired, First Out) — списание из партий с наиболее ранним сроком годности
- Атомарные транзакции: при нехватке ингредиентов заказ отклоняется, списаний не происходит
- Детальный ответ с указанием, каких продуктов и на сколько не хватает

### Мониторинг склада
- Сводка остатков по продуктам с ближайшим сроком годности
- Детализация по партиям с цветовой индикацией (🟢 норма / 🟡 истекает ≤ 3 дней / 🔴 просрочено)

### Горячие предложения
- Алгоритм приоритизации блюд по минимальному сроку годности среди их ингредиентов
- Понятное объяснение причины рекомендации для каждого блюда
- Автоматическое обновление при изменении остатков

### Стоп-лист
- Автоматическое формирование при нехватке ингредиентов
- Визуальное выделение недоступных блюд в интерфейсе

### Справочники
- CRUD для продуктов и блюд через интерфейс
- Защита от удаления продукта, входящего в состав блюд
- Безопасное удаление блюд

---

## Технологии

**Backend:**
- C# / ASP.NET Core 9 (Web API)
- Entity Framework Core 9 + Npgsql (PostgreSQL)
- Swagger/OpenAPI для документации API

**Frontend:**
- React 18 + TypeScript
- Vite 8
- Tailwind CSS v4
- Lucide React (иконки)

**База данных:**
- PostgreSQL 16

---

## Запуск локально

### Предварительные требования

- [.NET 9 SDK](https://dotnet.microsoft.com/download/dotnet/9.0)
- [Node.js 20+](https://nodejs.org/)
- [PostgreSQL 16](https://www.postgresql.org/download/)

### 1. Backend

```bash
cd Backend

# Установка зависимостей
dotnet restore

# Настройка строки подключения в appsettings.json
# "DefaultConnection": "Host=localhost;Port=5432;Database=restaurant_monitoring;Username=postgres;Password=ваш_пароль;"

# Создание БД и применение миграций
dotnet tool restore
dotnet tool run dotnet-ef database update

# Запуск
dotnet run
```

### 1. Backend

```bash
cd frontend

# Установка зависимостей
npm install

# Запуск в режиме разработки
npm run dev
```