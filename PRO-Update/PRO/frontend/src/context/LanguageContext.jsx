import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const LanguageContext = createContext(null);

const STORAGE_KEY = "lang";

const translations = {
  en: {
    // General
    "app.name.short": "BDU Cafe",
    "app.name.long": "Bahir Dar University",
    "app.subtitle": "University Cafe Management",
    "language.english": "English",
    "language.amharic": "Amharic",

    // Roles
    "role.Admin": "Admin",
    "role.CafeStaff": "Cafe Staff",
    "role.Student": "Student",

    // Layout / Nav
    "nav.dashboard": "Dashboard",
    "nav.students": "Students",
    "nav.userManagement": "User Management",
    "nav.dailyMenu": "Daily Menu",
    "nav.reports": "Reports",
    "nav.analytics": "Analytics",
    "nav.activity": "System Activity",
    "nav.faceVerify": "Face Verification",
    "nav.fingerprintVerify": "Fingerprint Verification",
    "nav.fingerprintStats": "Biometric Stats",
    "nav.registerSpecial": "Register Special Case",
    "nav.todayServed": "Served Today",
    "nav.mealStatus": "Meal Status",
    "nav.faceRegister": "Face Registration",
    "nav.fingerprintRegister": "Fingerprint Registration",
    "nav.mealHistory": "Meal History",
    "nav.todayMenu": "Today's Menu",
    "nav.notifications": "Notifications",
    "nav.store": "Store & Supplies",
    "action.logout": "Logout",
    "action.backToLogin": "Back to login",
    "theme.light": "Light",
    "theme.dark": "Dark",
    "header.bduCafe": "BDU Cafe",
    "header.subtitle": "University Cafe Management",
    "header.tagline": "Bahir Dar University • Cafe service overview",

    // Login
    "login.title": "Sign in",
    "login.email": "Email",
    "login.password": "Password",
    "login.signIn": "Sign in",
    "login.signingIn": "Signing in...",
    "login.quickAccounts": "Quick test accounts",
    "login.failed": "Login failed",
    "login.help": "After signing in, you will be redirected based on your role.",
    "login.roleMap": "Admin → Admin Dashboard, Cafe Staff → Staff Dashboard, Student → Student Dashboard.",
  },
  am: {
    // General
    "app.name.short": "ቢዲዩ ካፌ",
    "app.name.long": "ባሕር ዳር ዩኒቨርሲቲ",
    "app.subtitle": "የካፌ አስተዳደር ስርዓት",
    "language.english": "እንግሊዝኛ",
    "language.amharic": "አማርኛ",

    // Roles
    "role.Admin": "አስተዳዳሪ",
    "role.CafeStaff": "የካፌ ሰራተኛ",
    "role.Student": "ተማሪ",

    // Layout / Nav
    "nav.dashboard": "እይታ",
    "nav.students": "ተማሪዎች",
    "nav.userManagement": "የተጠቃሚ አስተዳደር",
    "nav.dailyMenu": "ዕለታዊ ምናሌ",
    "nav.reports": "ሪፖርቶች",
    "nav.analytics": "ትንተና",
    "nav.activity": "የስርዓት እንቅስቃሴ",
    "nav.faceVerify": "የፊት ማረጋገጫ",
    "nav.fingerprintVerify": "የጣት አሻራ ማረጋገጫ",
    "nav.fingerprintStats": "የባዮሜትሪክ ስታቲስቲክስ",
    "nav.registerSpecial": "ልዩ ጉዳይ መመዝገብ",
    "nav.todayServed": "ዛሬ የተሰራ",
    "nav.mealStatus": "የምግብ ሁኔታ",
    "nav.faceRegister": "የፊት ምዝገባ",
    "nav.fingerprintRegister": "የጣት አሻራ ምዝገባ",
    "nav.mealHistory": "የምግብ ታሪክ",
    "nav.todayMenu": "የዛሬ ምናሌ",
    "nav.notifications": "ማሳወቂያዎች",
    "nav.store": "መጋዘን እና አቅርቦቶች",
    "action.logout": "መውጣት",
    "action.backToLogin": "ወደ መግቢያ ተመለስ",
    "theme.light": "ብርሃን",
    "theme.dark": "ጨለማ",
    "header.bduCafe": "ቢዲዩ ካፌ",
    "header.subtitle": "የዩኒቨርሲቲ ካፌ አስተዳደር",
    "header.tagline": "ባሕር ዳር ዩኒቨርሲቲ • የካፌ አገልግሎት በቅርብ እይታ",

    // Login
    "login.title": "መግቢያ",
    "login.email": "ኢሜይል",
    "login.password": "የይለፍ ቃል",
    "login.signIn": "መግቢያ",
    "login.signingIn": "በመግባት ላይ...",
    "login.quickAccounts": "ፈጣን ሙከራ መለያዎች",
    "login.failed": "መግቢያ አልተሳካም",
    "login.help": "ወደ ዳሽቦርድ መመለስ በሚያገለግል ሚናህ መሠረት በራሱ ይሄዳል።",
    "login.roleMap": "አስተዳዳሪ → የአስተዳዳሪ ዳሽቦርድ፣ የካፌ ሰራተኛ → የሰራተኛ ዳሽቦርድ፣ ተማሪ → የተማሪ ዳሽቦርድ።",
  },
};

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "en" || saved === "am" ? saved : "en";
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang === "am" ? "am" : "en";
  }, [lang]);

  const value = useMemo(() => {
    const dict = translations[lang] || translations.en;
    const t = (key) => dict[key] ?? translations.en[key] ?? key;
    const toggle = () => setLang((l) => (l === "am" ? "en" : "am"));
    return { lang, setLang, toggle, t };
  }, [lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
};

