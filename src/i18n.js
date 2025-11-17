// Simple i18n utility with localStorage-backed language and nested strings

export const LANGS = ["en", "ru", "kk"];
export const STORAGE_LANG_KEY = "onpark_lang";

const T = {
  en: {
    status: { coffee: "Coffee", walk: "Walk", travel: "Travel", away: "Away" },
    map: {
      locateMe: "Locate Me",
      locating: "Locating…",
      sendRequest: "Send Request",
      promptPick: (s) => `Tap on the map to set your ${s} location`,
      inviteTitle: "Write an inviting message",
      inviteHelp: "Others will see this at your chosen spot.",
      cancel: "Cancel",
      save: "Save",
      viewProfile: "View profile",
    },
    profile: {
      name: "Name",
      age: "Age",
      gender: "Gender",
      male: "Male",
      female: "Female",
      anon: "Anonymous",
      interests: "Interests",
      changePhoto: "Change Photo",
      edit: "Edit profile",
      stopEdit: "Stop editing",
      save: "Save",
      saved: "Saved",
      placeholderName: "Your name",
      placeholderAge: "Your age",
      placeholderInterest: "Type an interest and press Enter",
      errName: "Name is required",
      errAge: "Age must be between 16 and 120",
      errInterests: "Add at least one interest",
      avatarAlt: "avatar",
      remove: "Remove",
      telegramAccount: "Telegram account",
      telegramId: "Telegram ID",
      username: "Username",
      firstName: "First name",
      lastName: "Last name",
      languageCode: "Language",
    },
    messages: {
      noMessages: "No messages yet",
      new: "NEW",
      messagePlaceholder: "Message",
      send: "Send",
      accept: "Accept",
      decline: "Decline",
      accepted: "Request accepted",
      declined: "Request declined",
      viewProfile: "View profile",
    },
  },
  ru: {
    status: { coffee: "Кофе", walk: "Прогулка", travel: "Путешествие", away: "Недоступен" },
    map: {
      locateMe: "Где я",
      locating: "Определение…",
      sendRequest: "Отправить запрос",
      promptPick: (s) => `Нажмите на карту, чтобы указать место для ${s}`,
      inviteTitle: "Напишите приглашение",
      inviteHelp: "Это увидят другие пользователи в выбранной точке.",
      cancel: "Отмена",
      save: "Сохранить",
      viewProfile: "Открыть профиль",
    },
    profile: {
      name: "Имя",
      age: "Возраст",
      gender: "Пол",
      male: "Мужской",
      female: "Женский",
      anon: "Анонимно",
      interests: "Интересы",
      changePhoto: "Изменить фото",
      edit: "Редактировать профиль",
      stopEdit: "Завершить редактирование",
      save: "Сохранить",
      saved: "Сохранено",
      placeholderName: "Ваше имя",
      placeholderAge: "Ваш возраст",
      placeholderInterest: "Введите интерес и нажмите Enter",
      errName: "Введите имя",
      errAge: "Возраст должен быть от 16 до 120",
      errInterests: "Добавьте хотя бы один интерес",
      avatarAlt: "аватар",
      remove: "Удалить",
      telegramAccount: "Телеграм-аккаунт",
      telegramId: "ID в Telegram",
      username: "Юзернейм",
      firstName: "Имя",
      lastName: "Фамилия",
      languageCode: "Язык",
    },
    messages: {
      noMessages: "Сообщений пока нет",
      new: "NEW",
      messagePlaceholder: "Сообщение",
      send: "Отправить",
      accept: "Принять",
      decline: "Отклонить",
      accepted: "Запрос принят",
      declined: "Запрос отклонён",
      viewProfile: "Открыть профиль",
    },
  },
  kk: {
    status: { coffee: "Кофе", walk: "Серуен", travel: "Саяхат", away: "Қолжетімсіз" },
    map: {
      locateMe: "Менің орным",
      locating: "Анықталуда…",
      sendRequest: "Сұраныс жіберу",
      promptPick: (s) => `Картаға түртіп, ${s} орнын көрсетіңіз`,
      inviteTitle: "Шақыру хабарламасы",
      inviteHelp: "Бұл хабарды таңдаған жерде басқалар көреді.",
      cancel: "Болдырмау",
      save: "Сақтау",
      viewProfile: "Профильді ашу",
    },
    profile: {
      name: "Есім",
      age: "Жасы",
      gender: "Жынысы",
      male: "Ер",
      female: "Әйел",
      anon: "Аноним",
      interests: "Қызығушылықтар",
      changePhoto: "Фотосуретті өзгерту",
      edit: "Профильді өңдеу",
      stopEdit: "Өңдеуді аяқтау",
      save: "Сақтау",
      saved: "Сақталды",
      placeholderName: "Атыңыз",
      placeholderAge: "Жасыңыз",
      placeholderInterest: "Қызығушылықты енгізіп, Enter басыңыз",
      errName: "Есім қажет",
      errAge: "Жас 16-дан 120-ға дейін",
      errInterests: "Кемінде бір қызығушылық қосыңыз",
      avatarAlt: "аватар",
      remove: "Жою",
      telegramAccount: "Telegram аккаунт",
      telegramId: "Telegram ID",
      username: "Пайдаланушы аты",
      firstName: "Аты",
      lastName: "Тегі",
      languageCode: "Тіл коды",
    },
    messages: {
      noMessages: "Әзірге хабарламалар жоқ",
      new: "NEW",
      messagePlaceholder: "Хабарлама",
      send: "Жіберу",
      accept: "Қабылдау",
      decline: "Бас тарту",
      accepted: "Сұраныс қабылданды",
      declined: "Сұраныс қабылданбады",
      viewProfile: "Профильді ашу",
    },
  },
};

export function getLang() {
  try {
    const v = localStorage.getItem(STORAGE_LANG_KEY) || "ru";
    return LANGS.includes(v) ? v : "ru";
  } catch {
    return "ru";
  }
}

export function setLang(lang) {
  const v = LANGS.includes(lang) ? lang : "ru";
  try { localStorage.setItem(STORAGE_LANG_KEY, v); } catch {}
  try { window.dispatchEvent(new CustomEvent("i18n:change", { detail: { lang: v } })); } catch {}
  return v;
}

export function getStrings(lang = getLang()) {
  return T[lang] || T.ru;
}
