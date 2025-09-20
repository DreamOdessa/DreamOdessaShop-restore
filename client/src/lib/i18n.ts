export type Language = 'en' | 'ru' | 'ua';

export interface Translations {
  // Navigation
  search_placeholder: string;
  favorites: string;
  login: string;
  logout: string;
  register: string;
  
  // Hero section
  hero_title: string;
  hero_subtitle: string;
  shop_now: string;
  
  // Categories
  shop_by_category: string;
  category_subtitle: string;
  products_count: string;
  
  // Products
  featured_products: string;
  featured_subtitle: string;
  quick_view: string;
  order_now: string;
  add_to_favorites: string;
  remove_from_favorites: string;
  
  // Newsletter
  newsletter_title: string;
  newsletter_subtitle: string;
  email_placeholder: string;
  subscribe: string;
  
  // Footer
  company_description: string;
  company_name: string;
  products_section: string;
  support_section: string;
  contact_us: string;
  shipping_info: string;
  returns: string;
  faq: string;
  rights_reserved: string;
  
  // Auth
  welcome_back: string;
  auth_subtitle: string;
  sign_in: string;
  create_account: string;
  email_address: string;
  password: string;
  confirm_password: string;
  or_continue_with: string;
  
  // Order
  place_order: string;
  order_subtitle: string;
  full_name: string;
  phone_number: string;
  comment: string;
  send_order_request: string;
  order_confirmation: string;
  
  // Admin
  admin_panel: string;
  products: string;
  categories: string;
  orders: string;
  users: string;
  languages: string;
  product_management: string;
  add_product: string;
  edit: string;
  delete: string;
  
  // Common
  loading: string;
  error: string;
  save: string;
  cancel: string;
  close: string;
  name: string;
  description: string;
  price: string;
  image: string;
  status: string;
  active: string;
  inactive: string;
  
  // Admin form fields
  slug: string;
  category: string;
  image_url: string;
  short_description: string;
  seo_title: string;
  seo_description: string;
  featured: string;
  sort_order: string;
  translations: string;
  available_packages: string;
  package_size: string;
  
  // Package sizes
  package_50g: string;
  package_100g: string;
  package_500g: string;
  package_1kg: string;
  
  // Cart
  cart: string;
  review_items: string;
  cart_empty: string;
  package: string;
  total: string;
  checkout: string;
  clear_cart: string;
  add_to_cart: string;
  quantity: string;
  view_category: string;
}

export const translations: Record<Language, Translations> = {
  en: {
    // Navigation
    search_placeholder: "Search products...",
    favorites: "Favorites",
    login: "Login",
    logout: "Logout",
    register: "Register",
    
    // Hero section
    hero_title: "Elevate Your Cocktails",
    hero_subtitle: "Premium decorative chips and garnishments for the perfect cocktail presentation",
    shop_now: "Shop Now",
    
    // Categories
    shop_by_category: "Shop by Category",
    category_subtitle: "Discover our curated collection of decorative chips and cocktail garnishments",
    products_count: "products",
    
    // Products
    featured_products: "Featured Products",
    featured_subtitle: "Handpicked favorites from our collection",
    quick_view: "Quick View",
    order_now: "Order Now",
    add_to_favorites: "Add to Favorites",
    remove_from_favorites: "Remove from Favorites",
    
    // Newsletter
    newsletter_title: "Stay Updated",
    newsletter_subtitle: "Get notified about new products and exclusive offers",
    email_placeholder: "Enter your email",
    subscribe: "Subscribe",
    
    // Footer
    company_description: "Premium decorative chips and cocktail garnishments for professional bartenders and enthusiasts worldwide.",
    company_name: "Dream",
    products_section: "Products",
    support_section: "Support",
    contact_us: "Contact Us",
    shipping_info: "Shipping Info",
    returns: "Returns",
    faq: "FAQ",
    rights_reserved: "All rights reserved.",
    
    // Auth
    welcome_back: "Welcome Back",
    auth_subtitle: "Sign in to your account or create a new one",
    sign_in: "Sign In",
    create_account: "Create Account",
    email_address: "Email address",
    password: "Password",
    confirm_password: "Confirm Password",
    or_continue_with: "Or continue with",
    
    // Order
    place_order: "Place Order",
    order_subtitle: "Fill out the form below and we'll contact you via Telegram",
    full_name: "Full Name",
    phone_number: "Phone Number",
    comment: "Comment",
    send_order_request: "Send Order Request",
    order_confirmation: "We'll contact you within 24 hours via Telegram to confirm your order details.",
    
    // Admin
    admin_panel: "Admin Panel",
    products: "Products",
    categories: "Categories",
    orders: "Orders",
    users: "Users",
    languages: "Languages",
    product_management: "Product Management",
    add_product: "Add Product",
    edit: "Edit",
    delete: "Delete",
    
    // Common
    loading: "Loading...",
    error: "Error",
    save: "Save",
    cancel: "Cancel",
    close: "Close",
    name: "Name",
    description: "Description",
    price: "Price",
    image: "Image",
    status: "Status",
    active: "Active",
    inactive: "Inactive",
    
    // Admin form fields
    slug: "Slug",
    category: "Category",
    image_url: "Image URL",
    short_description: "Short Description",
    seo_title: "SEO Title",
    seo_description: "SEO Description",
    featured: "Featured",
    sort_order: "Sort Order",
    translations: "Translations",
    available_packages: "Available Packages",
    package_size: "Package Size",
    
    // Package sizes
    package_50g: "50g",
    package_100g: "100g",
    package_500g: "500g",
    package_1kg: "1kg",
    
    // Cart
    cart: "Shopping Cart",
    review_items: "Review your items before checkout",
    cart_empty: "Your cart is empty",
    package: "Package",
    total: "Total",
    checkout: "Checkout",
    clear_cart: "Clear Cart",
    add_to_cart: "Add to Cart",
    quantity: "Quantity",
    view_category: "View Category",
  },
  ru: {
    // Navigation
    search_placeholder: "Поиск товаров...",
    favorites: "Избранное",
    login: "Вход",
    logout: "Выход",
    register: "Регистрация",
    
    // Hero section
    hero_title: "Украсьте Ваши Коктейли",
    hero_subtitle: "Премиальные декоративные чипсы и украшения для идеальной подачи коктейлей",
    shop_now: "Купить сейчас",
    
    // Categories
    shop_by_category: "Покупки по категориям",
    category_subtitle: "Откройте для себя нашу тщательно отобранную коллекцию декоративных чипсов и украшений для коктейлей",
    products_count: "товаров",
    
    // Products
    featured_products: "Рекомендуемые товары",
    featured_subtitle: "Лучшие продукты из нашей коллекции",
    quick_view: "Быстрый просмотр",
    order_now: "Заказать сейчас",
    add_to_favorites: "Добавить в избранное",
    remove_from_favorites: "Удалить из избранного",
    
    // Newsletter
    newsletter_title: "Будьте в курсе",
    newsletter_subtitle: "Получайте уведомления о новых продуктах и эксклюзивных предложениях",
    email_placeholder: "Введите ваш email",
    subscribe: "Подписаться",
    
    // Footer
    company_description: "Премиальные декоративные чипсы и украшения для коктейлей для профессиональных барменов и энтузиастов по всему миру.",
    company_name: "Dream",
    products_section: "Товары",
    support_section: "Поддержка",
    contact_us: "Связаться с нами",
    shipping_info: "Информация о доставке",
    returns: "Возврат",
    faq: "Часто задаваемые вопросы",
    rights_reserved: "Все права защищены.",
    
    // Auth
    welcome_back: "Добро пожаловать",
    auth_subtitle: "Войдите в свой аккаунт или создайте новый",
    sign_in: "Войти",
    create_account: "Создать аккаунт",
    email_address: "Адрес электронной почты",
    password: "Пароль",
    confirm_password: "Подтвердите пароль",
    or_continue_with: "Или продолжите с",
    
    // Order
    place_order: "Оформить заказ",
    order_subtitle: "Заполните форму ниже, и мы свяжемся с вами через Telegram",
    full_name: "Полное имя",
    phone_number: "Номер телефона",
    comment: "Комментарий",
    send_order_request: "Отправить заказ",
    order_confirmation: "Мы свяжемся с вами в течение 24 часов через Telegram для подтверждения деталей заказа.",
    
    // Admin
    admin_panel: "Панель администратора",
    products: "Товары",
    categories: "Категории",
    orders: "Заказы",
    users: "Пользователи",
    languages: "Языки",
    product_management: "Управление товарами",
    add_product: "Добавить товар",
    edit: "Редактировать",
    delete: "Удалить",
    
    // Common
    loading: "Загрузка...",
    error: "Ошибка",
    save: "Сохранить",
    cancel: "Отмена",
    close: "Закрыть",
    name: "Название",
    description: "Описание",
    price: "Цена",
    image: "Изображение",
    status: "Статус",
    active: "Активный",
    inactive: "Неактивный",
    
    // Admin form fields
    slug: "Слаг",
    category: "Категория",
    image_url: "URL изображения",
    short_description: "Краткое описание",
    seo_title: "SEO заголовок",
    seo_description: "SEO описание",
    featured: "Рекомендуемый",
    sort_order: "Порядок сортировки",
    translations: "Переводы",
    available_packages: "Доступная фасовка",
    package_size: "Размер фасовки",
    
    // Package sizes
    package_50g: "50г",
    package_100g: "100г",
    package_500g: "500г",
    package_1kg: "1кг",
    
    // Cart
    cart: "Корзина",
    review_items: "Проверьте товары перед оформлением заказа",
    cart_empty: "Ваша корзина пуста",
    package: "Упаковка",
    total: "Итого",
    checkout: "Оформить заказ",
    clear_cart: "Очистить корзину",
    add_to_cart: "В корзину",
    quantity: "Количество",
    view_category: "Просмотр категории",
  },
  ua: {
    // Navigation
    search_placeholder: "Пошук товарів...",
    favorites: "Обране",
    login: "Вхід",
    logout: "Вихід",
    register: "Реєстрація",
    
    // Hero section
    hero_title: "Прикрасьте Ваші Коктейлі",
    hero_subtitle: "Преміальні декоративні чіпси та прикраси для ідеальної подачі коктейлів",
    shop_now: "Купити зараз",
    
    // Categories
    shop_by_category: "Покупки за категоріями",
    category_subtitle: "Відкрийте для себе нашу ретельно відібрану колекцію декоративних чіпсів та прикрас для коктейлів",
    products_count: "товарів",
    
    // Products
    featured_products: "Рекомендовані товари",
    featured_subtitle: "Кращі продукти з нашої колекції",
    quick_view: "Швидкий перегляд",
    order_now: "Замовити зараз",
    add_to_favorites: "Додати до обраного",
    remove_from_favorites: "Видалити з обраного",
    
    // Newsletter
    newsletter_title: "Будьте в курсі",
    newsletter_subtitle: "Отримуйте сповіщення про нові продукти та ексклюзивні пропозиції",
    email_placeholder: "Введіть ваш email",
    subscribe: "Підписатися",
    
    // Footer
    company_description: "Преміальні декоративні чіпси та прикраси для коктейлів для професійних барменів та ентузіастів по всьому світу.",
    company_name: "Dream",
    products_section: "Товари",
    support_section: "Підтримка",
    contact_us: "Зв'язатися з нами",
    shipping_info: "Інформація про доставку",
    returns: "Повернення",
    faq: "Поширені питання",
    rights_reserved: "Усі права захищено.",
    
    // Auth
    welcome_back: "Ласкаво просимо",
    auth_subtitle: "Увійдіть до свого облікового запису або створіть новий",
    sign_in: "Увійти",
    create_account: "Створити обліковий запис",
    email_address: "Адреса електронної пошти",
    password: "Пароль",
    confirm_password: "Підтвердіть пароль",
    or_continue_with: "Або продовжіть з",
    
    // Order
    place_order: "Оформити замовлення",
    order_subtitle: "Заповніть форму нижче, і ми зв'яжемося з вами через Telegram",
    full_name: "Повне ім'я",
    phone_number: "Номер телефону",
    comment: "Коментар",
    send_order_request: "Відправити замовлення",
    order_confirmation: "Ми зв'яжемося з вами протягом 24 годин через Telegram для підтвердження деталей замовлення.",
    
    // Admin
    admin_panel: "Панель адміністратора",
    products: "Товари",
    categories: "Категорії",
    orders: "Замовлення",
    users: "Користувачі",
    languages: "Мови",
    product_management: "Управління товарами",
    add_product: "Додати товар",
    edit: "Редагувати",
    delete: "Видалити",
    
    // Common
    loading: "Завантаження...",
    error: "Помилка",
    save: "Зберегти",
    cancel: "Скасувати",
    close: "Закрити",
    name: "Назва",
    description: "Опис",
    price: "Ціна",
    image: "Зображення",
    status: "Статус",
    active: "Активний",
    inactive: "Неактивний",
    
    // Admin form fields
    slug: "Слаг",
    category: "Категорія",
    image_url: "URL зображення",
    short_description: "Короткий опис",
    seo_title: "SEO заголовок",
    seo_description: "SEO опис",
    featured: "Рекомендований",
    sort_order: "Порядок сортування",
    translations: "Переклади",
    available_packages: "Доступна фасовка",
    package_size: "Розмір фасовки",
    
    // Package sizes
    package_50g: "50г",
    package_100g: "100г",
    package_500g: "500г",
    package_1kg: "1кг",
    
    // Cart
    cart: "Кошик",
    review_items: "Перевірте товари перед оформленням замовлення",
    cart_empty: "Ваш кошик порожній",
    package: "Упаковка",
    total: "Разом",
    checkout: "Оформити замовлення",
    clear_cart: "Очистити кошик",
    add_to_cart: "До кошика",
    quantity: "Кількість",
    view_category: "Переглянути категорію",
  },
};

export function getTranslation(language: Language, key: keyof Translations): string {
  return translations[language][key] || translations.en[key];
}
