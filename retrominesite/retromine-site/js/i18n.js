/* ==========================================================================
   RetroMine — i18n.js
   Runtime language switching (RU default / EN / UK) with localStorage
   persistence. Replaces all interface text in place via data-i18n keys.
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'retromine.lang';
  var DEFAULT_LANG = 'ru';

  var DICT = {
    ru: {
      doc_title: 'RetroMine — военно-политический Minecraft-сервер',
      doc_description: 'RetroMine — военно-политический сервер Minecraft Java Edition 1.21.4+: реальная карта мира, политика, дипломатия, экономика и серверный ресурспак.',

      nav_donate: 'Донат',
      nav_docs: 'Документация',
      nav_map: 'Онлайн карта',
      nav_help: 'Помощь',
      nav_rules: 'Правила',

      aria_theme_toggle: 'Переключить тему',
      aria_menu_open: 'Открыть меню',
      aria_menu_close: 'Закрыть меню',
      aria_copy_ip: 'Скопировать IP сервера',
      aria_lang: 'Язык сайта',

      hero_lead: 'Военно-политический сервер Minecraft',
      hero_desc: 'Поддержка версий 1.21.4+, реальная карта мира и серверный ресурспак.',
      chip_rp: 'Серверный ресурспак',
      ip_label: 'IP сервера',
      cta_play: 'Играть',
      cta_map: 'Онлайн карта',
      cta_donate: 'Донат',
      copied: 'Скопировано',
      toast_placeholder: 'Ссылка появится после публикации в GitBook',

      shop_title: 'Донат',
      shop_sub: 'Привилегии, кейсы, валюта и другие товары.',
      tab_privileges: 'Привилегии',
      tab_cases: 'Кейсы',
      tab_currency: 'Валюта',
      tab_other: 'Другое',
      buy: 'Купить',
      noscript: 'Включите JavaScript, чтобы увидеть товары магазина.',

      prod_diplomat: 'Дипломат',
      prod_deputy: 'Депутат',
      prod_senator: 'Сенатор',
      prod_minister: 'Министр',
      prod_chancellor: 'Канцлер',
      prod_hegemon: 'Гегемон',
      prod_gold: 'Золото (за 1 шт.)',
      prod_case_silver: 'Кейс с серебром',
      prod_case_keys: 'Кейс с ключами',
      prod_case_mobs: 'Кейс с существами',
      prod_case_gold: 'Кейс с золотом',
      prod_case_ranks: 'Кейс с рангами',
      prod_case_allornothing: 'Кейс «Всё или ничего»',
      prod_farm: 'Майнинг ферма',
      prod_unban: 'Разбан',
      prod_unmute: 'Размут',

      ranks_title: 'Привилегии',
      ranks_sub: 'Шесть степеней — от Дипломата до Гегемона. Команды и бонусы каждой группы.',
      label_commands: 'Команды',
      label_bonuses: 'Бонусы',
      bonus_home: 'Точки дома',
      bonus_auction: 'Слоты на аукционе',
      bonus_inherit: 'все бонусы предыдущих групп',
      unlimited: 'Безлимит',
      cmd_kits_diplomat: 'наборы: дипломат и строитель',
      cmd_kits_deputy: 'наборы: депутат и строитель',
      cmd_kits_senator: 'наборы: сенатор и строитель',
      cmd_kits_minister: 'наборы: министр и строитель',
      cmd_kits_chancellor: 'наборы: канцлер и строитель',
      cmd_kits_hegemon: 'наборы: гегемон и строитель',
      cmd_chat_color: 'цветной чат (коды цветов в /msg)',
      cmd_chat_global: 'глобальный чат с цветными префиксами',
      cmd_other_player: 'игроку',
      cmd_back_anytp: 'после любого тп',
      cmd_burn_fx: 'визуальный эффект',
      cmd_fly_basic: 'базовый',
      cmd_fly_full: 'полноценный',

      tut_title: 'Как начать играть',
      tut_java_note: 'Minecraft Java Edition · поддерживаемые версии: 1.21.4+',
      tut_bedrock: 'RetroMine официально не поддерживает Bedrock Edition. Сервер работает только на Java Edition.',
      tut_pc_title: 'На компьютере',
      tut_pc_1: 'Установите Minecraft Java Edition.',
      tut_pc_2: 'Выберите версию 1.21.4 или более новую.',
      tut_pc_3: 'Запустите игру.',
      tut_pc_4: 'Откройте «Сетевая игра».',
      tut_pc_5: 'Нажмите «Добавить сервер».',
      tut_pc_6: 'Введите адрес: <code>play.retromine.fun</code>',
      tut_pc_7: 'Разрешите загрузку серверного ресурспака при подключении.',
      tut_phone_title: 'С телефона',
      tut_phone_launchers: 'Лаунчеры для телефонов:',
      tut_phone_1: 'Установите лаунчер.',
      tut_phone_2: 'Авторизуйтесь в Minecraft Java Edition.',
      tut_phone_3: 'Установите версию 1.21.4 или новее.',
      tut_phone_4: 'Запустите Java Edition.',
      tut_phone_5: 'Добавьте сервер.',
      tut_phone_6: 'Введите адрес: <code>play.retromine.fun</code>',
      tut_phone_7: 'Разрешите загрузку серверного ресурспака.',
      tut_rp_note: 'Сервер использует серверный ресурспак — при подключении разрешите его загрузку.',

      why_title: 'Про RetroMine',
      nav_updates: 'Обновления и Новости',

      cabinet_btn: 'Личный кабинет',
      cabinet_title: 'Личный кабинет',
      cabinet_login_hint: 'Войдите под своим игровым ником, чтобы увидеть статистику.',
      cabinet_nick: 'Ник',
      cabinet_password: 'Пароль',
      cabinet_login_btn: 'Войти',
      cabinet_bad_creds: 'Неверный ник или пароль',
      cabinet_logout: 'Выйти',
      cabinet_admin_note: 'Вы можете писать обновления в разделе «Обновления и Новости».',
      label_playtime: 'Наигранное время',
      label_kills: 'Убийства',
      label_deaths: 'Смерти',
      label_privilege: 'Привилегия',
      label_last_seen: 'Последний заход',
      label_2fa: '2FA',
      twofa_on: 'Включена',
      twofa_off: 'Выключена',
      status_online: 'Активен',
      status_offline: 'Неактивен',
      time_h: 'ч',
      time_m: 'мин',

      updates_title: 'Обновления и Новости',
      updates_sub: 'Чендж лог сервера: администраторы пишут обновления здесь.',
      updates_empty: 'Обновлений пока нет.',
      changelog_label: 'Чендж лог',
      composer_placeholder: 'Что изменилось в этом обновлении?',
      composer_add_photo: 'Добавить фото',
      composer_remove_photo: 'Убрать фото',
      composer_publish: 'Опубликовать',
      composer_hint: 'Черновик видят все в реальном времени.',
      composer_hint_format: 'Формат: «## Группа» и нумерация «01.», «02.» — как в чендж логе.',
      composer_hint_live: 'Администратор печатает — обновление появится после публикации.',
      toast_published: 'Обновление опубликовано',
      toast_admin_ready: 'Вход выполнен: блок «Чендж лог» доступен',

      why_1_t: 'Военно-политический формат',
      why_1_d: 'Политика, дипломатия, экономика и конфликты — всё в одном проекте.',
      why_2_t: 'Реальная карта мира',
      why_2_d: 'Игровой мир построен по реальной карте мира.',
      why_3_t: 'Версии 1.21.4+',
      why_3_d: 'Сервер работает на Minecraft Java Edition 1.21.4 и новее.',
      why_4_t: 'Серверный ресурспак',
      why_4_d: 'Применяется автоматически — просто разрешите загрузку при подключении.',
      why_5_t: 'Экономика и донат',
      why_5_d: 'Привилегии, кейсы и валюта в магазине.',
      why_6_t: 'Политические ранги',
      why_6_d: 'От Дипломата до Гегемона — шесть степеней власти.',

      footer_desc: 'Военно-политический Minecraft-сервер: политика, дипломатия, экономика и конфликты на реальной карте мира.',
      footer_nav_title: 'Навигация',
      footer_lang_title: 'Язык',
      copyright_rights: 'Все права защищены.',

      modal_close: 'Закрыть окно',
      modal_note: 'Платёжная система сейчас настраивается. Как только оплата заработает, заказ оформится прямо здесь.',
      modal_discord: 'Написать в Discord'
    },

    en: {
      doc_title: 'RetroMine — military-political Minecraft server',
      doc_description: 'RetroMine is a military-political Minecraft Java Edition 1.21.4+ server: a real world map, politics, diplomacy, economy and a server resource pack.',

      nav_donate: 'Shop',
      nav_docs: 'Documentation',
      nav_map: 'Live map',
      nav_help: 'Support',
      nav_rules: 'Rules',

      aria_theme_toggle: 'Toggle theme',
      aria_menu_open: 'Open menu',
      aria_menu_close: 'Close menu',
      aria_copy_ip: 'Copy server IP',
      aria_lang: 'Site language',

      hero_lead: 'A military-political Minecraft server',
      hero_desc: 'Java Edition 1.21.4+, a real world map and a server resource pack.',
      chip_rp: 'Server resource pack',
      ip_label: 'Server IP',
      cta_play: 'Play',
      cta_map: 'Live map',
      cta_donate: 'Shop',
      copied: 'Copied',
      toast_placeholder: 'The link will appear once published on GitBook',

      shop_title: 'Shop',
      shop_sub: 'Privileges, cases, currency and more.',
      tab_privileges: 'Privileges',
      tab_cases: 'Cases',
      tab_currency: 'Currency',
      tab_other: 'Other',
      buy: 'Buy',
      noscript: 'Enable JavaScript to browse the shop.',

      prod_diplomat: 'Diplomat',
      prod_deputy: 'Deputy',
      prod_senator: 'Senator',
      prod_minister: 'Minister',
      prod_chancellor: 'Chancellor',
      prod_hegemon: 'Hegemon',
      prod_gold: 'Gold (per 1)',
      prod_case_silver: 'Silver case',
      prod_case_keys: 'Keys case',
      prod_case_mobs: 'Mobs case',
      prod_case_gold: 'Gold case',
      prod_case_ranks: 'Ranks case',
      prod_case_allornothing: '«All or Nothing» case',
      prod_farm: 'Mining farm',
      prod_unban: 'Unban',
      prod_unmute: 'Unmute',

      ranks_title: 'Privileges',
      ranks_sub: 'Six ranks — from Diplomat to Hegemon. Commands and bonuses of each group.',
      label_commands: 'Commands',
      label_bonuses: 'Bonuses',
      bonus_home: 'Home points',
      bonus_auction: 'Auction slots',
      bonus_inherit: 'all bonuses of previous groups',
      unlimited: 'Unlimited',
      cmd_kits_diplomat: 'kits: diplomat and builder',
      cmd_kits_deputy: 'kits: deputy and builder',
      cmd_kits_senator: 'kits: senator and builder',
      cmd_kits_minister: 'kits: minister and builder',
      cmd_kits_chancellor: 'kits: chancellor and builder',
      cmd_kits_hegemon: 'kits: hegemon and builder',
      cmd_chat_color: 'colored chat (color codes in /msg)',
      cmd_chat_global: 'global chat with colored prefixes',
      cmd_other_player: 'for a player',
      cmd_back_anytp: 'after any tp',
      cmd_burn_fx: 'visual effect',
      cmd_fly_basic: 'basic',
      cmd_fly_full: 'full',

      tut_title: 'How to start playing',
      tut_java_note: 'Minecraft Java Edition · supported versions: 1.21.4+',
      tut_bedrock: 'RetroMine does not officially support Bedrock Edition. The server only works with Java Edition.',
      tut_pc_title: 'On a computer',
      tut_pc_1: 'Install Minecraft Java Edition.',
      tut_pc_2: 'Select version 1.21.4 or newer.',
      tut_pc_3: 'Launch the game.',
      tut_pc_4: 'Open Multiplayer.',
      tut_pc_5: 'Click “Add Server”.',
      tut_pc_6: 'Enter the address: <code>play.retromine.fun</code>',
      tut_pc_7: 'Allow the server resource pack when connecting.',
      tut_phone_title: 'On a phone',
      tut_phone_launchers: 'Phone launchers:',
      tut_phone_1: 'Install a launcher.',
      tut_phone_2: 'Sign in to Minecraft Java Edition.',
      tut_phone_3: 'Install version 1.21.4 or newer.',
      tut_phone_4: 'Launch Java Edition.',
      tut_phone_5: 'Add the server.',
      tut_phone_6: 'Enter the address: <code>play.retromine.fun</code>',
      tut_phone_7: 'Allow the server resource pack.',
      tut_rp_note: 'The server uses a server resource pack — allow it to load when connecting.',

      why_title: 'About RetroMine',
      nav_updates: 'Updates & News',

      cabinet_btn: 'My account',
      cabinet_title: 'Player account',
      cabinet_login_hint: 'Sign in with your in-game nick to see your stats.',
      cabinet_nick: 'Nick',
      cabinet_password: 'Password',
      cabinet_login_btn: 'Sign in',
      cabinet_bad_creds: 'Wrong nick or password',
      cabinet_logout: 'Sign out',
      cabinet_admin_note: 'You can write updates in the «Updates & News» section.',
      label_playtime: 'Time played',
      label_kills: 'Kills',
      label_deaths: 'Deaths',
      label_privilege: 'Privilege',
      label_last_seen: 'Last seen',
      label_2fa: '2FA',
      twofa_on: 'Enabled',
      twofa_off: 'Disabled',
      status_online: 'Active',
      status_offline: 'Inactive',
      time_h: 'h',
      time_m: 'min',

      updates_title: 'Updates & News',
      updates_sub: 'Server changelog: administrators write the updates here.',
      updates_empty: 'No updates yet.',
      changelog_label: 'Changelog',
      composer_placeholder: 'What changed in this update?',
      composer_add_photo: 'Add photo',
      composer_remove_photo: 'Remove photo',
      composer_publish: 'Publish',
      composer_hint: 'Everyone sees the draft in real time.',
      composer_hint_format: 'Format: «## Group» and numbering «01.», «02.» — like in a changelog.',
      composer_hint_live: 'An administrator is typing — the update appears once published.',
      toast_published: 'Update published',
      toast_admin_ready: 'Signed in as administrator — the changelog block is available',

      why_1_t: 'Military-political format',
      why_1_d: 'Politics, diplomacy, economy and conflicts — all in one project.',
      why_2_t: 'A real world map',
      why_2_d: 'The game world is built on a real world map.',
      why_3_t: 'Versions 1.21.4+',
      why_3_d: 'The server runs on Minecraft Java Edition 1.21.4 and newer.',
      why_4_t: 'Server resource pack',
      why_4_d: 'Applied automatically — just allow the download when connecting.',
      why_5_t: 'Economy and shop',
      why_5_d: 'Privileges, cases and currency in the shop.',
      why_6_t: 'Political ranks',
      why_6_d: 'From Diplomat to Hegemon — six degrees of power.',

      footer_desc: 'A military-political Minecraft server: politics, diplomacy, economy and conflicts on a real world map.',
      footer_nav_title: 'Navigation',
      footer_lang_title: 'Language',
      copyright_rights: 'All rights reserved.',

      modal_close: 'Close dialog',
      modal_note: 'The payment system is being set up. As soon as it goes live, the order will be completed right here.',
      modal_discord: 'Message us on Discord'
    },

    uk: {
      doc_title: 'RetroMine — військово-політичний Minecraft-сервер',
      doc_description: 'RetroMine — військово-політичний сервер Minecraft Java Edition 1.21.4+: реальна карта світу, політика, дипломатія, економіка і серверний ресурспак.',

      nav_donate: 'Донат',
      nav_docs: 'Документація',
      nav_map: 'Онлайн карта',
      nav_help: 'Допомога',
      nav_rules: 'Правила',

      aria_theme_toggle: 'Перемкнути тему',
      aria_menu_open: 'Відкрити меню',
      aria_menu_close: 'Закрити меню',
      aria_copy_ip: 'Скопіювати IP сервера',
      aria_lang: 'Мова сайту',

      hero_lead: 'Військово-політичний сервер Minecraft',
      hero_desc: 'Підтримка версій 1.21.4+, реальна карта світу і серверний ресурспак.',
      chip_rp: 'Серверний ресурспак',
      ip_label: 'IP сервера',
      cta_play: 'Грати',
      cta_map: 'Онлайн карта',
      cta_donate: 'Донат',
      copied: 'Скопійовано',
      toast_placeholder: 'Посилання з’явиться після публікації в GitBook',

      shop_title: 'Донат',
      shop_sub: 'Привілеї, кейси, валюта та інші товари.',
      tab_privileges: 'Привілеї',
      tab_cases: 'Кейси',
      tab_currency: 'Валюта',
      tab_other: 'Інше',
      buy: 'Купити',
      noscript: 'Увімкніть JavaScript, щоб побачити товари магазину.',

      prod_diplomat: 'Дипломат',
      prod_deputy: 'Депутат',
      prod_senator: 'Сенатор',
      prod_minister: 'Міністр',
      prod_chancellor: 'Канцлер',
      prod_hegemon: 'Гегемон',
      prod_gold: 'Золото (за 1 шт.)',
      prod_case_silver: 'Кейс із сріблом',
      prod_case_keys: 'Кейс із ключами',
      prod_case_mobs: 'Кейс із істотами',
      prod_case_gold: 'Кейс із золотом',
      prod_case_ranks: 'Кейс із рангами',
      prod_case_allornothing: 'Кейс «Все або нічого»',
      prod_farm: 'Майнінг-ферма',
      prod_unban: 'Розбан',
      prod_unmute: 'Розмут',

      ranks_title: 'Привілеї',
      ranks_sub: 'Шість ступенів — від Дипломата до Гегемона. Команди та бонуси кожної групи.',
      label_commands: 'Команди',
      label_bonuses: 'Бонуси',
      bonus_home: 'Точки дому',
      bonus_auction: 'Слоти на аукціоні',
      bonus_inherit: 'усі бонуси попередніх груп',
      unlimited: 'Безліміт',
      cmd_kits_diplomat: 'набори: дипломат і будівельник',
      cmd_kits_deputy: 'набори: депутат і будівельник',
      cmd_kits_senator: 'набори: сенатор і будівельник',
      cmd_kits_minister: 'набори: міністр і будівельник',
      cmd_kits_chancellor: 'набори: канцлер і будівельник',
      cmd_kits_hegemon: 'набори: гегемон і будівельник',
      cmd_chat_color: 'колірний чат (коди кольорів у /msg)',
      cmd_chat_global: 'глобальний чат з кольоровими префіксами',
      cmd_other_player: 'гравцю',
      cmd_back_anytp: 'після будь-якого тп',
      cmd_burn_fx: 'візуальний ефект',
      cmd_fly_basic: 'базовий',
      cmd_fly_full: 'повноцінний',

      tut_title: 'Як почати грати',
      tut_java_note: 'Minecraft Java Edition · підтримувані версії: 1.21.4+',
      tut_bedrock: 'RetroMine офіційно не підтримує Bedrock Edition. Сервер працює тільки на Java Edition.',
      tut_pc_title: 'На комп’ютері',
      tut_pc_1: 'Встановіть Minecraft Java Edition.',
      tut_pc_2: 'Оберіть версію 1.21.4 або новішу.',
      tut_pc_3: 'Запустіть гру.',
      tut_pc_4: 'Відкрийте «Мережева гра».',
      tut_pc_5: 'Натисніть «Додати сервер».',
      tut_pc_6: 'Введіть адресу: <code>play.retromine.fun</code>',
      tut_pc_7: 'Дозвольте завантаження серверного ресурспака при підключенні.',
      tut_phone_title: 'З телефона',
      tut_phone_launchers: 'Лаунчери для телефонів:',
      tut_phone_1: 'Встановіть лаунчер.',
      tut_phone_2: 'Увійдіть у Minecraft Java Edition.',
      tut_phone_3: 'Встановіть версію 1.21.4 або новішу.',
      tut_phone_4: 'Запустіть Java Edition.',
      tut_phone_5: 'Додайте сервер.',
      tut_phone_6: 'Введіть адресу: <code>play.retromine.fun</code>',
      tut_phone_7: 'Дозвольте завантаження серверного ресурспака.',
      tut_rp_note: 'Сервер використовує серверний ресурспак — під час підключення дозвольте його завантаження.',

      why_title: 'Про RetroMine',
      nav_updates: 'Оновлення та Новини',

      cabinet_btn: 'Особистий кабінет',
      cabinet_title: 'Особистий кабінет',
      cabinet_login_hint: 'Увійдіть під своїм ігровим ніком, щоб побачити статистику.',
      cabinet_nick: 'Нік',
      cabinet_password: 'Пароль',
      cabinet_login_btn: 'Увійти',
      cabinet_bad_creds: 'Невірний нік або пароль',
      cabinet_logout: 'Вийти',
      cabinet_admin_note: 'Ви можете писати оновлення в розділі «Оновлення та Новини».',
      label_playtime: 'Награний час',
      label_kills: 'Вбивства',
      label_deaths: 'Смерті',
      label_privilege: 'Привілей',
      label_last_seen: 'Останній захід',
      label_2fa: '2FA',
      twofa_on: 'Увімкнена',
      twofa_off: 'Вимкнена',
      status_online: 'Активний',
      status_offline: 'Неактивний',
      time_h: 'год',
      time_m: 'хв',

      updates_title: 'Оновлення та Новини',
      updates_sub: 'Чендж лог сервера: адміністратори пишуть оновлення тут.',
      updates_empty: 'Оновлень поки немає.',
      changelog_label: 'Чендж лог',
      composer_placeholder: 'Що змінилося в цьому оновленні?',
      composer_add_photo: 'Додати фото',
      composer_remove_photo: 'Прибрати фото',
      composer_publish: 'Опублікувати',
      composer_hint: 'Чернетку бачать усі в реальному часі.',
      composer_hint_format: 'Формат: «## Група» та нумерація «01.», «02.» — як у чендж лозі.',
      composer_hint_live: 'Адміністратор друкує — оновлення з’явиться після публікації.',
      toast_published: 'Оновлення опубліковано',
      toast_admin_ready: 'Вхід виконано: блок «Чендж лог» доступний',

      why_1_t: 'Військово-політичний формат',
      why_1_d: 'Політика, дипломатія, економіка та конфлікти — все в одному проєкті.',
      why_2_t: 'Реальна карта світу',
      why_2_d: 'Ігровий світ побудований за реальною картою світу.',
      why_3_t: 'Версії 1.21.4+',
      why_3_d: 'Сервер працює на Minecraft Java Edition 1.21.4 і новіших.',
      why_4_t: 'Серверний ресурспак',
      why_4_d: 'Застосовується автоматично — просто дозвольте завантаження при підключенні.',
      why_5_t: 'Економіка та донат',
      why_5_d: 'Привілеї, кейси та валюта в магазині.',
      why_6_t: 'Політичні ранги',
      why_6_d: 'Від Дипломата до Гегемона — шість ступенів влади.',

      footer_desc: 'Військово-політичний Minecraft-сервер: політика, дипломатія, економіка та конфлікти на реальній карті світу.',
      footer_nav_title: 'Навігація',
      footer_lang_title: 'Мова',
      copyright_rights: 'Усі права захищено.',

      modal_close: 'Закрити вікно',
      modal_note: 'Платіжна система зараз налаштовується. Щойно оплата запрацює, замовлення оформиться прямо тут.',
      modal_discord: 'Написати в Discord'
    }
  };

  var current = DEFAULT_LANG;

  function t(key) {
    var d = DICT[current] || DICT[DEFAULT_LANG];
    return d[key] !== undefined ? d[key] : (DICT[DEFAULT_LANG][key] !== undefined ? DICT[DEFAULT_LANG][key] : key);
  }

  function apply(lang) {
    if (!DICT[lang]) lang = DEFAULT_LANG;
    current = lang;

    var d = DICT[lang];

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (d[k] !== undefined) el.textContent = d[k];
    });

    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-html');
      if (d[k] !== undefined) el.innerHTML = d[k];
    });

    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-aria');
      if (d[k] !== undefined) el.setAttribute('aria-label', d[k]);
    });

    document.documentElement.setAttribute('lang', lang === 'uk' ? 'uk' : lang);
    document.title = d.doc_title;

    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', d.doc_description);

    document.querySelectorAll('select[data-lang-select]').forEach(function (s) {
      s.value = lang;
    });

    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (e) { /* private mode */ }

    window.dispatchEvent(new CustomEvent('retromine:lang', { detail: { lang: lang } }));
  }

  window.RetroMineI18n = {
    t: t,
    apply: apply,
    get lang() { return current; }
  };

  function init() {
    var stored = null;
    try { stored = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    var initial = (stored && DICT[stored]) ? stored : DEFAULT_LANG;

    // Bind all language selects
    document.querySelectorAll('select[data-lang-select]').forEach(function (s) {
      s.addEventListener('change', function () { apply(s.value); });
    });

    apply(initial);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
