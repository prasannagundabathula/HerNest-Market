import { createContext, useContext, useState } from 'react';

const translations = {
  en: {
    promo_strip: 'HerNest Market • Supporting Women Home Entrepreneurs Across India',
    nav_home: 'Home',
    nav_explore: 'Explore Marketplace',
    nav_nearby: 'Nearby Home Makers',
    nav_categories: 'Categories',
    nav_become_seller: 'Become a Seller',
    nav_login: 'Login / Register',
    hero_badge: 'Her Home. Her Talent. Her Business.',
    hero_headline: 'Where Her Passion Becomes Her Business.',
    hero_sub:
      'Discover authentic homemade delicacies, handloom sarees, silk-thread jewellery, and handcrafted gifts made with love by talented women entrepreneurs.',
    cta_explore: 'Explore Marketplace',
    cta_become_seller: 'Become a Seller',
    showcase_kicker: 'Interactive 3D Showcase',
    showcase_title: 'Curated Homegrown Creations',
    showcase_sub: 'Hover to tilt each card in 3D space, save favourites, or add directly to your cart.',
    categories_kicker: 'Dimensional Category Worlds',
    categories_title: 'Explore by Craft & Kitchen',
    empower_kicker: 'Women Home Entrepreneurs',
    empower_title: 'Your Home Is Your First Business Place.',
    empower_sub:
      'Launch your digital storefront from your kitchen or craft table. Set daily order limits, accept custom requests, and reach local customers—with zero shop rent.',
  },
  te: {
    promo_strip: 'హర్‌నెస్ట్ మార్కెట్ • భారతదేశం అంతటా మహిళా గృహ వ్యాపారవేత్తలకు మద్దతు',
    nav_home: 'హోమ్',
    nav_explore: 'మార్కెట్‌ప్లేస్',
    nav_nearby: 'సమీప తయారీదారులు',
    nav_categories: 'వర్గాలు',
    nav_become_seller: 'విక్రేత అవ్వండి',
    nav_login: 'లాగిన్ / నమోదు',
    hero_badge: 'ఆమె ఇల్లు. ఆమె ప్రతిభ. ఆమె వ్యాపారం.',
    hero_headline: 'ఆమె అభిరుచే ఆమె వ్యాపారంగా మారే వేదిక.',
    hero_sub:
      'మీ చుట్టూ ఉన్న ప్రతిభావంతులైన మహిళా వ్యాపారవేత్తలు ప్రేమతో తయారు చేసిన ఇంట్లో చేసిన ఆహారం, చేనేత చీరలు, ఆభరణాలు మరియు హస్తకళా ఉత్పత్తులను కనుగొనండి.',
    cta_explore: 'మార్కెట్‌ప్లేస్ చూడండి',
    cta_become_seller: 'విక్రేత అవ్వండి',
    showcase_kicker: 'ఇంటరాక్టివ్ 3D షోకేస్',
    showcase_title: 'ఎంపిక చేసిన గృహ ఉత్పత్తులు',
    showcase_sub: 'ప్రతి కార్డ్‌ను 3Dలో చూడండి, ఇష్టమైన వాటిని సేవ్ చేయండి లేదా నేరుగా కార్ట్‌లో చేర్చండి.',
    categories_kicker: 'వర్గాల ప్రపంచం',
    categories_title: 'కళ మరియు వంటగది వారీగా అన్వేషించండి',
    empower_kicker: 'మహిళా గృహ వ్యాపారవేత్తలు',
    empower_title: 'మీ ఇల్లే మీ మొదటి వ్యాపార కేంద్రం.',
    empower_sub:
      'మీ వంటగది లేదా కళా వేదిక నుండే మీ డిజిటల్ స్టోర్‌ను ప్రారంభించండి. అద్దె లేకుండా స్థానిక కస్టమర్లను చేరుకోండి.',
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState('en');
  const t = (key) => translations[lang]?.[key] || translations.en[key] || key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
