export type Language = 'ru' | 'en' | 'uz';

export const translations = {
  ru: {
    common: {
      cancel: 'Отмена',
      save: 'Сохранить',
      confirm: 'Подтвердить',
      error: 'Ошибка',
      success: 'Успешно',
      currency: 'сум'
    },
    auth: {
      login: 'Вход',
      register: 'Регистрация',
      logout: 'Выйти',
      phone: 'Номер телефона (+998)',
      password: 'Пароль (минимум 6 символов)',
      firstName: 'Имя',
      lastName: 'Фамилия',
      submitLogin: 'Войти',
      submitRegister: 'Зарегистрироваться',
      noAccount: 'Нет аккаунта? Зарегистрироваться',
      hasAccount: 'Уже есть аккаунт? Войти',
      userNotFound: 'Аккаунт не найден. Пожалуйста, пройдите регистрацию',
      invalidPassword: 'Неверный пароль',
      phoneExists: 'Аккаунт с таким номером уже существует. Войдите в систему',
      phoneRequired: 'Введите полный номер телефона',
      profileSettings: 'Настройки профиля',
      oldPassword: 'Старый пароль',
      newPassword: 'Новый пароль',
      confirmPassword: 'Подтвердите пароль',
      passwordsDoNotMatch: 'Пароли не совпадают',
      networkError: 'Ошибка сети',
      requiredFields: 'Заполните все обязательные поля',
      changePassword: 'Сменить пароль'
    },
    booking: {
      title: 'Оформление бронирования',
      checkIn: 'Дата заезда',
      checkOut: 'Дата выезда',
      guests: 'Количество гостей',
      services: 'Дополнительные услуги',
      total: 'Итоговая стоимость',
      prepayment: 'Предоплата 20% (сейчас)',
      remaining: 'Остаток 80% (при заезде)',
      confirm: 'Подтвердить бронирование',
      authRequired: 'Для бронирования необходимо войти в аккаунт',
      rooms: 'номеров',
      select: 'Выбрать',
      fullName: 'ФИО гостя',
      guestPhone: 'Телефон гостя',
      roomCount: 'Количество номеров',
      nights: 'Ночей',
      accommodation: 'Проживание',
      servicesTotal: 'Доп. услуги',
      processing: 'Оформление...',
      nameRequired: 'Укажите ФИО гостя',
      phoneInvalid: 'Телефон: ровно 9 цифр после +998'
    },
    smartRoom: {
      title: 'Мой Умный Номер',
      welcome: 'Добро пожаловать',
      floor: 'Этаж',
      selfCheckout: 'Сдать номер и выехать',
      selfCheckoutConfirm: 'Вы уверены, что хотите сдать номер и выехать?',
      selfCheckoutSuccess: 'Вы успешно выехали из номера',
      checkIn: 'Заезд',
      checkOut: 'Выезд'
    },
    categories: {
      standard: 'Стандарт',
      business: 'Бизнес',
      lux: 'Люкс'
    },
    services: {
      breakfast: 'Завтрак',
      transfer: 'Трансфер',
      spa: 'SPA'
    },
    admin: {
      title: 'Панель администратора',
      room: 'НОМЕР',
      available: 'Свободен',
      occupied: 'Занят',
      cleaning: 'Уборка',
      maintenance: 'Обслуживание'
    }
  },
  en: {
    common: {
      cancel: 'Cancel',
      save: 'Save',
      confirm: 'Confirm',
      error: 'Error',
      success: 'Success',
      currency: 'UZS'
    },
    auth: {
      login: 'Login',
      register: 'Registration',
      logout: 'Logout',
      phone: 'Phone Number (+998)',
      password: 'Password (min 6 chars)',
      firstName: 'First Name',
      lastName: 'Last Name',
      submitLogin: 'Login',
      submitRegister: 'Register',
      noAccount: "Don't have an account? Register",
      hasAccount: 'Already have an account? Login',
      userNotFound: 'Account not found. Please register',
      invalidPassword: 'Invalid password',
      phoneExists: 'Account with this number already exists. Please log in',
      phoneRequired: 'Enter full phone number',
      profileSettings: 'Profile Settings',
      oldPassword: 'Old Password',
      newPassword: 'New Password',
      confirmPassword: 'Confirm Password',
      passwordsDoNotMatch: 'Passwords do not match',
      networkError: 'Network error',
      requiredFields: 'Please fill all required fields',
      changePassword: 'Change Password'
    },
    booking: {
      title: 'Booking',
      checkIn: 'Check-in Date',
      checkOut: 'Check-out Date',
      guests: 'Guests Count',
      services: 'Additional Services',
      total: 'Total Amount',
      prepayment: 'Prepayment 20% (now)',
      remaining: 'Remaining 80% (at check-in)',
      confirm: 'Confirm Booking',
      authRequired: 'Login required for booking',
      rooms: 'rooms',
      select: 'Select',
      fullName: 'Guest full name',
      guestPhone: 'Guest phone',
      roomCount: 'Number of rooms',
      nights: 'Nights',
      accommodation: 'Accommodation',
      servicesTotal: 'Additional services',
      processing: 'Processing...',
      nameRequired: 'Enter the guest full name',
      phoneInvalid: 'Phone: exactly 9 digits after +998'
    },
    smartRoom: {
      title: 'My Smart Room',
      welcome: 'Welcome',
      floor: 'Floor',
      selfCheckout: 'Check-out and Leave',
      selfCheckoutConfirm: 'Are you sure you want to check out?',
      selfCheckoutSuccess: 'Successfully checked out',
      checkIn: 'Check-in',
      checkOut: 'Check-out'
    },
    categories: {
      standard: 'Standard',
      business: 'Business',
      lux: 'Lux'
    },
    services: {
      breakfast: 'Breakfast',
      transfer: 'Transfer',
      spa: 'SPA'
    },
    admin: {
      title: 'Reception Dashboard',
      room: 'ROOM',
      available: 'Available',
      occupied: 'Occupied',
      cleaning: 'Cleaning',
      maintenance: 'Maintenance'
    }
  },
  uz: {
    common: {
      cancel: 'Bekor qilish',
      save: 'Saqlash',
      confirm: 'Tasdiqlash',
      error: 'Xato',
      success: 'Muvaffaqiyatli',
      currency: "so'm"
    },
    auth: {
      login: 'Kirish',
      register: "Ro'yxatdan o'tish",
      logout: 'Chiqish',
      phone: 'Telefon raqami (+998)',
      password: 'Parol (kamida 6 ta belgi)',
      firstName: 'Ism',
      lastName: 'Familiya',
      submitLogin: 'Kirish',
      submitRegister: "Ro'yxatdan o'tish",
      noAccount: "Hisobingiz yo'qmi? Ro'yxatdan o'ting",
      hasAccount: "Hisobingiz bormi? Tizimga kiring",
      userNotFound: "Hisob topilmadi. Iltimos, ro'yxatdan o'ting",
      invalidPassword: "Noto'g'ri parol",
      phoneExists: "Ushbu raqamli hisob allaqachon mavjud. Tizimga kiring",
      phoneRequired: "To'liq telefon raqamini kiriting",
      profileSettings: 'Profil sozlamalari',
      oldPassword: 'Eski parol',
      newPassword: 'Yangi parol',
      confirmPassword: 'Parolni tasdiqlang',
      passwordsDoNotMatch: 'Parollar mos kelmadi',
      networkError: 'Tarmoq xatosi',
      requiredFields: "Barcha majburiy maydonlarni to'ldiring",
      changePassword: 'Parolni oʻzgartirish'
    },
    booking: {
      title: 'Bron qilish',
      checkIn: 'Kirish sanasi',
      checkOut: 'Chiqish sanasi',
      guests: 'Mehmonlar soni',
      services: "Qo'shimcha xizmatlar",
      total: "Jami to'lov",
      prepayment: "Oldindan to'lov 20% (hozir)",
      remaining: "Qoldiq 80% (kirishda)",
      confirm: 'Bronni tasdiqlash',
      authRequired: 'Bron qilish uchun tizimga kirish kerak',
      rooms: 'xona',
      select: 'Tanlash',
      fullName: 'Mehmonning F.I.Sh.',
      guestPhone: 'Mehmon telefoni',
      roomCount: 'Xonalar soni',
      nights: 'Kecha',
      accommodation: 'Yashash',
      servicesTotal: "Qo'shimcha xizmatlar",
      processing: 'Rasmiylashtirilmoqda...',
      nameRequired: 'Mehmonning F.I.Sh. ni kiriting',
      phoneInvalid: "Telefon: +998 dan keyin aynan 9 ta raqam"
    },
    smartRoom: {
      title: 'Mening Aqlli Xonam',
      welcome: 'Xush kelibsiz',
      floor: 'Qavat',
      selfCheckout: 'Xonani topshirish va chiqish',
      selfCheckoutConfirm: 'Xonani topshirishga ishonchingiz komilmi?',
      selfCheckoutSuccess: 'Xonadan muvaffaqiyatli chiqdingiz',
      checkIn: 'Kirish',
      checkOut: 'Chiqish'
    },
    categories: {
      standard: 'Standart',
      business: 'Biznes',
      lux: 'Lyuks'
    },
    services: {
      breakfast: 'Nonushta',
      transfer: 'Transfer',
      spa: 'SPA'
    },
    admin: {
      title: 'Reception Dashboard',
      room: 'XONA',
      available: 'Bo\'sh',
      occupied: 'Band',
      cleaning: 'Tozalash',
      maintenance: 'Ta\'mirlash'
    }
  }
};
