import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LanguageContext = createContext();

const translations = {
  en: {
    header: {
      bduCafe: "BDU Cafe",
      subtitle: "Student Meal Management",
      tagline: "Manage your meals efficiently"
    },
    nav: {
      dashboard: "Dashboard",
      mealStatus: "Meal Status",
      faceRegister: "Face Register",
      mealHistory: "History",
      todayMenu: "Today's Menu"
    },
    role: {
      Student: "Student"
    },
    action: {
      logout: "Logout",
      backToLogin: "Back to Login"
    },
    theme: {
      light: "Light",
      dark: "Dark"
    },
    language: {
      english: "English",
      amharic: "አማርኛ"
    },
    dashboard: {
      todayStatus: "Today Status",
      mealsThisWeek: "Meals This Week",
      accountStatus: "Account Status",
      active: "Active",
      noneReceived: "None received",
      lunchReceived: "Lunch received",
      lunchPending: "Lunch pending",
      fullAttendance: "Full attendance",
      cafeAccessEnabled: "Cafe access enabled",
      dailyMenu: "Daily Menu",
      notifications: "Notifications",
      viewMealStatus: "View Meal Status",
      todaysMealStatus: "Today's Meal Status",
      breakfast: "Breakfast",
      lunch: "Lunch",
      dinner: "Dinner",
      received: "Received",
      notReceived: "Not received",
      viewFullDetails: "View Full Details"
    },
    biometrics: {
      title: "Biometric Registration",
      face: "Register Face",
      fingerprint: "Register Fingerprint",
      description: "Register your biometric data for quick and secure cafe access.",
      statusTitle: "Your Biometric Status",
      faceRegistered: "Face Recognition: Registered",
      fingerprintNotRegistered: "Fingerprint (ZK): Not Registered",
      registerNow: "Register Now"
    }
  },
  am: {
    header: {
      bduCafe: "ቢዲዩ ካፌ",
      subtitle: "የተማሪ ምግብ አስተዳደር",
      tagline: "ምግብዎን በብቃት ያስተዳድሩ"
    },
    nav: {
      dashboard: "ዳሽቦርድ",
      mealStatus: "የምግብ ሁኔታ",
      faceRegister: "ፊት ምዝግባ",
      mealHistory: "ታሪክ",
      todayMenu: "የዛሬ ምናሌ"
    },
    role: {
      Student: "ተማሪ"
    },
    action: {
      logout: "ውጣ",
      backToLogin: "ወደ መግቢያ ተመለስ"
    },
    theme: {
      light: "ብርሃን",
      dark: "ጨለማ"
    },
    language: {
      english: "English",
      amharic: "አማርኛ"
    },
    dashboard: {
      todayStatus: "ዛሬ ሁኔታ",
      mealsThisWeek: "በዚህ ሳምንት የተቀበሉ ምግቦች",
      accountStatus: "የመለያ ሁኔታ",
      active: "ንቁ",
      noneReceived: "ምንም አልተቀበለም",
      lunchReceived: "ምሳ ተቀብለዋል",
      lunchPending: "ምሳ ቀርቷል",
      fullAttendance: "ሙሉ መገኘት",
      cafeAccessEnabled: "ወደ ካፌ መግባት ተከፍቷል",
      dailyMenu: "ዕለታዊ ምናሌ",
      notifications: "ማሳወቂያዎች",
      viewMealStatus: "የምግብ ሁኔታ ማየት",
      todaysMealStatus: "ዛሬ የምግብ ሁኔታ",
      breakfast: "ቁርስ",
      lunch: "ምሳ",
      dinner: "እራት",
      received: "ተቀብለዋል",
      notReceived: "አልተቀበለም",
      viewFullDetails: "ሙሉ ዝርዝር ማየት"
    },
    biometrics: {
      title: "የባዮሜትሪክ ምዝገባ",
      face: "ፊት ምዝገባ",
      fingerprint: "አሳቢ ምዝገባ",
      description: "ለፈጣን እና ደህና የካፌ መግቢያ የባዮሜትሪክ ዳታዎን ይመዝግቡ።",
      statusTitle: "የእርስዎ ባዮሜትሪክ ሁኔታ",
      faceRegistered: "የፊት ተመሳሳይነት: ተመዝግቧል",
      fingerprintNotRegistered: "የጣት አሻራ (ZK): አልተመዘገበም",
      registerNow: "አሁን ይመዝገቡ"
    }
  }
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState('en');

  useEffect(() => {
    loadStoredLanguage();
  }, []);

  const loadStoredLanguage = async () => {
    try {
      const storedLang = await AsyncStorage.getItem('language');
      if (storedLang) {
        setLang(storedLang);
      }
    } catch (error) {
      console.error('Error loading stored language:', error);
    }
  };

  const toggle = async () => {
    const newLang = lang === 'en' ? 'am' : 'en';
    setLang(newLang);
    try {
      await AsyncStorage.setItem('language', newLang);
    } catch (error) {
      console.error('Error saving language:', error);
    }
  };

  const t = (key) => {
    const keys = key.split('.');
    let value = translations[lang];
    for (const k of keys) {
      value = value?.[k];
    }
    return value || key;
  };

  const L = (enText, amText) => lang === 'am' ? amText : enText;

  const value = {
    lang,
    toggle,
    t,
    L
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};
