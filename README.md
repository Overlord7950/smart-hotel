# Smart Hotel

## Установка

### 1. Установка зависимостей

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
cd frontend
npm install
```

### 2. Настройка базы данных

**Создание базы данных:**
```bash
psql -U postgres -c "CREATE DATABASE smarthotel;"
```

**Применение миграций:**
```bash
psql -U postgres -d smarthotel -f database/schema.sql
```

### 3. Настройка переменных окружения

Файл `backend/.env` уже создан с настройками по умолчанию.

### 4. Запуск

**Backend (порт 5000):**
```bash
cd backend
npm run dev
```

**Frontend (порт 3000):**
```bash
cd frontend
npm run dev
```

## Автоматический запуск

**Linux/Mac:**
```bash
chmod +x setup.sh
./setup.sh
```

**Windows:**
```cmd
setup.bat
```

## Стек технологий

- PostgreSQL 14+
- Node.js 18+
- React 18
- TypeScript
- Express
- Socket.io
- Tailwind CSS
- Zustand

## API Endpoints

- `POST /api/v1/auth/register` - Регистрация
- `POST /api/v1/auth/login` - Авторизация
- `GET /api/v1/rooms` - Список номеров
- `GET /api/v1/bookings/available` - Свободные номера
- `POST /api/v1/bookings` - Создать бронирование
- `GET /api/v1/bookings/my` - Мои бронирования
- `DELETE /api/v1/bookings/:id` - Отменить бронирование
- `GET /api/v1/services` - Список услуг

## WebSocket Events

- `room:status:updated` - Обновление статуса номера
- `booking:created` - Новое бронирование
- `booking:cancelled` - Отмена бронирования
- `admin:notification` - Уведомления для админов
