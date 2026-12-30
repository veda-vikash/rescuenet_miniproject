import { createContext, useContext, useState } from 'react';

const translations = {
  en: {
    brand: 'RescueNet',
    heroTitle: 'Together We Respond. Together We Recover.',
    heroSubtitle:
      'A real-time disaster response and coordination platform connecting citizens, volunteers, NGOs, and emergency administrators.',
    emergencySOS: 'Emergency SOS',
    sendSOS: 'Send Emergency SOS',
    activeAlerts: 'Active Disaster Alerts',
    availableShelters: 'Available Emergency Shelters',
    howItWorks: 'How RescueNet Works',
    coordination: 'NGO & Volunteer Coordination',
    login: 'Login',
    register: 'Register',
    logout: 'Logout',
    dashboard: 'Dashboard',
    noData: 'No records available right now.',
    findShelters: 'Find Nearby Shelters',
    missingPersons: 'Missing Persons',
    aidRequests: 'Aid Requests',
    language: 'Language',
  },
  ta: {
    brand: 'ரெஸ்க்யூநெட் (RescueNet)',
    heroTitle: 'ஒன்றாகப் பதிலளிப்போம். ஒன்றாக மீண்டெழுவோம்.',
    heroSubtitle:
      'குடிமக்கள், தன்னார்வலர்கள், தன்னார்வ தொண்டு நிறுவனங்கள் மற்றும் அவசரகால நிர்வாகிகளை இணைக்கும் நேரடி பேரிடர் மேலாண்மை தளம்.',
    emergencySOS: 'அவசர SOS உதவி',
    sendSOS: 'அவசர SOS அனுப்பவும்',
    activeAlerts: 'செயலில் உள்ள பேரிடர் எச்சரிக்கைகள்',
    availableShelters: 'அருகிலுள்ள அவசர முகாம்கள்',
    howItWorks: 'RescueNet செயல்படும் விதம்',
    coordination: 'தன்னார்வலர் மற்றும் NGO ஒருங்கிணைப்பு',
    login: 'உள்நுழைக',
    register: 'பதிவு செய்க',
    logout: 'வெளியேறு',
    dashboard: 'டாஷ்போர்டு',
    noData: 'தற்போது தகவல்கள் இல்லை.',
    findShelters: 'அருகிலுள்ள முகாம்களைக் காண்க',
    missingPersons: 'காணாமல் போனவர்கள்',
    aidRequests: 'உதவி கோரிக்கைகள்',
    language: 'மொழி',
  },
  hi: {
    brand: 'रेस्क्यूनेट (RescueNet)',
    heroTitle: 'साथ मिलकर जवाब दें। साथ मिलकर उबरें।',
    heroSubtitle:
      'नागरिकों, स्वयंसेवकों, गैर-सरकारी संगठनों (NGO) और आपातकालीन प्रशासकों को जोड़ने वाला एक रीयल-टाइम आपदा प्रतिक्रिया और समन्वय मंच।',
    emergencySOS: 'आपातकालीन SOS',
    sendSOS: 'आपातकालीन SOS भेजें',
    activeAlerts: 'सक्रिय आपदा चेतावनियाँ',
    availableShelters: 'उपलब्ध आपातकालीन आश्रय स्थल',
    howItWorks: 'RescueNet कैसे काम करता है',
    coordination: 'NGO और स्वयंसेवक समन्वय',
    login: 'लॉगिन',
    register: 'पंजीकरण',
    logout: 'लॉगआउट',
    dashboard: 'डैशबोर्ड',
    noData: 'अभी कोई जानकारी उपलब्ध नहीं है।',
    findShelters: 'निकटतम आश्रय स्थल खोजें',
    missingPersons: 'लापता व्यक्ति',
    aidRequests: 'सहायता अनुरोध',
    language: 'भाषा',
  },
};

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => localStorage.getItem('rescuenet_lang') || 'en');

  const changeLanguage = (newLang) => {
    setLang(newLang);
    localStorage.setItem('rescuenet_lang', newLang);
  };

  const t = (key) => translations[lang]?.[key] || translations.en[key] || key;

  return (
    <LanguageContext.Provider value={{ lang, changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
