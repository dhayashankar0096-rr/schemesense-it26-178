import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { IndianLanguage } from '../types'
import { api } from './api'

const FONT_LINKS: Record<string, string> = {
  Devanagari: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700&display=swap',
  Tamil: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;600;700&display=swap',
  Telugu: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Telugu:wght@400;600;700&display=swap',
  Kannada: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Kannada:wght@400;600;700&display=swap',
  Malayalam: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Malayalam:wght@400;600;700&display=swap',
  Bengali: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&display=swap',
  Gujarati: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Gujarati:wght@400;600;700&display=swap',
  Gurmukhi: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Gurmukhi:wght@400;600;700&display=swap',
  Oriya: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Oriya:wght@400;600;700&display=swap',
  Nastaliq: 'https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600;700&display=swap',
  Arabic: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;600;700&display=swap',
  MeeteiMayek: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Meetei+Mayek:wght@400;600;700&display=swap',
  OlChiki: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Ol+Chiki:wght@400;600;700&display=swap',
}

export const EN_STRINGS: Record<string, string> = {
  brand_sub: 'India · All 22 Languages',
  nav_home: 'Home',
  nav_portal: 'Portal',
  nav_upcoming: 'Upcoming',
  nav_funds: 'Funds',
  nav_ai: 'AI Match',
  nav_sim: 'Simulate',
  nav_saved: 'Saved',
  nav_stats: 'Stats',
  nav_more: 'More',
  install_app: 'Install App',
  install_free: 'Install App Free',
  hero_badge: 'Multilingual Civic Platform · 23 Languages',
  hero_title_1: 'One smart app for every',
  hero_student: 'Student',
  hero_farmer: 'Farmer',
  hero_title_2: '& Citizen scheme.',
  hero_subtitle: 'Ask by voice or text in any Indian language. Get strictly filtered eligibility checks, Upcoming Budget 2026–27 launches, and ₹ Cr fund allocations.',
  search_placeholder: 'e.g. B.Tech TN 84% or 2 acre paddy',
  find_schemes: 'Find My Schemes',
  voice_cta: 'AI Voice Assistant',
  voice_cta_sub: 'Speak in your language & hear full scheme details',
  install_banner_title: 'Install SchemeSense on Mobile & Laptop',
  install_banner_sub: 'One-tap app access from your browser — works offline for saved checklists.',
  quick_bento_label: 'Quick-Launch Bento',
  choose_portal: 'Choose your dedicated portal',
  enter_student: 'Enter Student View',
  enter_farmer: 'Enter Farmer View',
  upcoming_title: 'Upcoming Pipeline',
  funds_title: 'Fund & Budget Ledger',
  listen_scheme: 'Listen in Voice AI',
  voice_modal_title: 'AI Voice Scheme Assistant',
  voice_tap_speak: 'Tap mic & speak in',
  voice_listening: 'Listening… speak now',
  voice_thinking: 'Understanding & preparing detailed answer…',
  voice_placeholder: 'Or type your question in any Indian language…',
  voice_send: 'Ask',
  voice_replay: 'Replay Audio',
  voice_stop: 'Stop Audio',
  voice_auto_speak: 'Auto-speak answers',
  footer_left: 'SchemeSense · Ref: financialservices.gov.in · india.gov.in · myscheme.gov.in',
  loading_text: 'Loading SchemeSense...',
  loading_sub: 'Syncing 23 Indian languages, schemes & FY 2026–27 fund data',
}

// Instant zero-latency native dictionaries for major Indian languages
const NATIVE_PACKS: Record<string, Partial<typeof EN_STRINGS>> = {
  hi: {
    brand_sub: 'भारत · सभी 22 भाषाएँ',
    nav_home: 'होम',
    nav_portal: 'पोर्टल',
    nav_upcoming: 'आगामी',
    nav_funds: 'बजट',
    nav_ai: 'AI खोज',
    nav_sim: 'सिम्युलेट',
    nav_saved: 'सहेजे गए',
    nav_stats: 'आंकड़े',
    nav_more: 'अधिक',
    install_app: 'ऐप इंस्टॉल',
    install_free: 'मुफ़्त ऐप इंस्टॉल करें',
    hero_badge: 'बहुभाषी नागरिक मंच · 23 भाषाएँ',
    hero_title_1: 'हर',
    hero_student: 'छात्र',
    hero_farmer: 'किसान',
    hero_title_2: 'और नागरिक योजना के लिए एक स्मार्ट ऐप।',
    hero_subtitle: 'किसी भी भारतीय भाषा में बोलकर या लिखकर पूछें। पात्रता, आगामी बजट 2026–27 योजनाएँ और ₹ करोड़ फंड विवरण पाएँ।',
    search_placeholder: 'जैसे: B.Tech छात्र 2 लाख या 2 एकड़ धान किसान',
    find_schemes: 'मेरी योजनाएँ खोजें',
    voice_cta: 'AI वॉइस असिस्टेंट',
    voice_cta_sub: 'अपनी भाषा में बोलें और पूरी योजना विस्तार से सुनें',
    install_banner_title: 'मोबाइल और लैपटॉप पर SchemeSense इंस्टॉल करें',
    install_banner_sub: 'ब्राउज़र से एक क्लिक में ऐप पाएँ — चेकलिस्ट ऑफलाइन भी काम करती है।',
    choose_portal: 'अपना समर्पित पोर्टल चुनें',
    enter_student: 'छात्र पोर्टल खोलें',
    enter_farmer: 'किसान पोर्टल खोलें',
    upcoming_title: 'आगामी योजनाएँ',
    funds_title: 'बजट और फंड विवरण',
    listen_scheme: 'आवाज़ में सुनें',
    voice_modal_title: 'AI वॉइस योजना सहायक',
    voice_tap_speak: 'माइक दबाएँ और बोलें:',
    voice_listening: 'सुन रहा हूँ… अब बोलिए',
    voice_thinking: 'समझकर विस्तृत उत्तर तैयार किया जा रहा है…',
    voice_placeholder: 'या किसी भी भारतीय भाषा में लिखकर पूछें…',
    voice_send: 'पूछें',
    voice_replay: 'दोबारा सुनें',
    voice_stop: 'रोकें',
    voice_auto_speak: 'उत्तर अपने-आप बोलें',
  },
  ta: {
    brand_sub: 'இந்தியா · 22 மொழிகள்',
    nav_home: 'முகப்பு',
    nav_portal: 'தளம்',
    nav_upcoming: 'வரும் திட்டம்',
    nav_funds: 'நிதி',
    nav_ai: 'AI தேடல்',
    nav_sim: 'கணிப்பு',
    nav_saved: 'சேமித்தவை',
    nav_stats: 'புள்ளிவிவரம்',
    nav_more: 'மேலும்',
    install_app: 'ஆப் நிறுவு',
    install_free: 'இலவச ஆப் நிறுவுக',
    hero_badge: 'பன்மொழி குடிமக்கள் தளம் · 23 மொழிகள்',
    hero_title_1: 'ஒவ்வொரு',
    hero_student: 'மாணவர்',
    hero_farmer: 'விவசாயி',
    hero_title_2: 'மற்றும் குடிமக்களுக்கான ஸ்மார்ட் ஆப்.',
    hero_subtitle: 'எந்த இந்திய மொழியிலும் பேசி அல்லது தட்டச்சு செய்து கேளுங்கள். தகுதி, வரும் திட்டங்கள் மற்றும் ₹ கோடி நிதி விவரங்களை உடனே பெறுங்கள்.',
    search_placeholder: 'எ.கா: B.Tech TN 84% அல்லது 2 ஏக்கர் நெல்',
    find_schemes: 'திட்டங்களைக் காட்டு',
    voice_cta: 'AI குரல் உதவியாளர்',
    voice_cta_sub: 'உங்கள் மொழியில் பேசி முழு திட்ட விவரங்களைக் கேளுங்கள்',
    install_banner_title: 'மொபைல் & லேப்டாப்பில் SchemeSense ஆப் நிறுவவும்',
    install_banner_sub: 'ஒரே கிளிக்கில் ஆப் ஆக பயன்படுத்தலாம்.',
    choose_portal: 'உங்கள் தளத்தைத் தேர்ந்தெடுக்கவும்',
    enter_student: 'மாணவர் பகுதிக்குச் செல்',
    enter_farmer: 'விவசாயி பகுதிக்குச் செல்',
    upcoming_title: 'வரவிருக்கும் திட்டங்கள்',
    funds_title: 'நிதி & பட்ஜெட் விவரம்',
    listen_scheme: 'குரலில் கேட்க',
    voice_modal_title: 'AI குரல் திட்ட உதவியாளர்',
    voice_tap_speak: 'மைக்கை அழுத்திப் பேசுங்கள்:',
    voice_listening: 'கேட்கிறது… இப்போது பேசுங்கள்',
    voice_thinking: 'விரிவான பதில் தயாராகிறது…',
    voice_placeholder: 'அல்லது உங்கள் கேள்வியை இங்கே தட்டச்சு செய்யவும்…',
    voice_send: 'கேள்',
    voice_replay: 'மீண்டும் கேள்',
    voice_stop: 'நிறுத்து',
    voice_auto_speak: 'பதிலைத் தானாக வாசி',
  },
  te: {
    brand_sub: 'భారత్ · 22 భాషలు',
    nav_home: 'హోమ్',
    nav_portal: 'పోర్టల్',
    nav_upcoming: 'రాబోయేవి',
    nav_funds: 'నిధులు',
    nav_ai: 'AI శోధన',
    nav_sim: 'సిమ్యులేట్',
    nav_saved: 'సేవ్ చేసినవి',
    nav_stats: 'గణాంకాలు',
    nav_more: 'మరిన్ని',
    install_app: 'యాప్ ఇన్‌స్టాల్',
    install_free: 'ఉచిత యాప్ ఇన్‌స్టాల్',
    hero_student: 'విద్యార్థి',
    hero_farmer: 'రైతు',
    hero_title_1: 'ప్రతి',
    hero_title_2: 'మరియు పౌర పథకం కోసం ఒక స్మార్ట్ యాప్.',
    find_schemes: 'నా పథకాలు కనుగొనండి',
    voice_cta: 'AI వాయిస్ అసిస్టెంట్',
    voice_cta_sub: 'మీ భాషలో మాట్లాడి పూర్తి వివరాలు వినండి',
    listen_scheme: 'వాయిస్‌లో వినండి',
    voice_modal_title: 'AI వాయిస్ పథక సహాయకుడు',
    voice_listening: 'వింటోంది… ఇప్పుడు మాట్లాడండి',
    voice_send: 'అడగండి',
  },
  kn: {
    brand_sub: 'ಭಾರತ · 22 ಭಾಷೆಗಳು',
    nav_home: 'ಮುಖಪುಟ',
    nav_portal: 'ಪೋರ್ಟಲ್',
    nav_upcoming: 'ಮುಂಬರುವ',
    nav_funds: 'ನಿಧಿ',
    nav_ai: 'AI ಹುಡುಕಾಟ',
    nav_saved: 'ಉಳಿಸಿದವು',
    nav_more: 'ಇನ್ನಷ್ಟು',
    hero_student: 'ವಿದ್ಯಾರ್ಥಿ',
    hero_farmer: 'ರೈತ',
    find_schemes: 'ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ',
    voice_cta: 'AI ಧ್ವನಿ ಸಹಾಯಕ',
    voice_cta_sub: 'ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಿ ಪೂರ್ಣ ಮಾಹಿತಿ ಕೇಳಿ',
    listen_scheme: 'ಧ್ವನಿಯಲ್ಲಿ ಕೇಳಿ',
    voice_modal_title: 'AI ಧ್ವನಿ ಯೋಜನೆ ಸಹಾಯಕ',
    voice_listening: 'ಆಲಿಸುತ್ತಿದೆ… ಈಗ ಮಾತನಾಡಿ',
  },
  ml: {
    brand_sub: 'ഭാരതം · 22 ഭാഷകൾ',
    nav_home: 'ഹോം',
    nav_portal: 'പോർട്ടൽ',
    nav_upcoming: 'വരാനിരിക്കുന്നവ',
    nav_funds: 'ഫണ്ടുകൾ',
    nav_ai: 'AI തിരയൽ',
    nav_saved: 'സേവ് ചെയ്തവ',
    nav_more: 'കൂടുതൽ',
    hero_student: 'വിദ്യാർത്ഥി',
    hero_farmer: 'കർഷകൻ',
    find_schemes: 'പദ്ധതികൾ കണ്ടെത്തുക',
    voice_cta: 'AI വോയ്‌സ് അസിസ്റ്റന്റ്',
    voice_cta_sub: 'നിങ്ങളുടെ ഭാഷയിൽ സംസാരിച്ച് പൂർണ്ണ വിവരങ്ങൾ കേൾക്കൂ',
    listen_scheme: 'ശബ്ദത്തിൽ കേൾക്കൂ',
    voice_modal_title: 'AI വോയ്‌സ് പദ്ധതി സഹായി',
  },
  bn: {
    brand_sub: 'ভারত · ২২টি ভাষা',
    nav_home: 'হোম',
    nav_portal: 'পোর্টাল',
    nav_upcoming: 'আসন্ন',
    nav_funds: 'তহবিল',
    nav_ai: 'AI অনুসন্ধান',
    nav_saved: 'সংরক্ষিত',
    nav_more: 'আরও',
    hero_student: 'ছাত্র',
    hero_farmer: 'কৃষক',
    find_schemes: 'আমার প্রকল্প খুঁজুন',
    voice_cta: 'AI ভয়েস অ্যাসিস্ট্যান্ট',
    voice_cta_sub: 'আপনার ভাষায় বলুন এবং সম্পূর্ণ তথ্য শুনুন',
    listen_scheme: 'শুনুন',
    voice_modal_title: 'AI ভয়েস প্রকল্প সহায়ক',
  },
  mr: {
    brand_sub: 'भारत · २२ भाषा',
    nav_home: 'मुख्यपृष्ठ',
    nav_portal: 'पोर्टल',
    nav_upcoming: 'आगामी',
    nav_funds: 'निधी',
    nav_ai: 'AI शोध',
    nav_saved: 'जतन केलेले',
    nav_more: 'अधिक',
    hero_student: 'विद्यार्थी',
    hero_farmer: 'शेतकरी',
    find_schemes: 'योजना शोधा',
    voice_cta: 'AI व्हॉइस सहाय्यक',
    voice_cta_sub: 'तुमच्या भाषेत बोला आणि संपूर्ण माहिती ऐका',
    listen_scheme: 'ऐका',
  },
  gu: {
    brand_sub: 'ભારત · ૨૨ ભાષાઓ',
    nav_home: 'હોમ',
    nav_portal: 'પોર્ટલ',
    nav_upcoming: 'આગામી',
    nav_funds: 'ફંડ',
    nav_saved: 'સાચવેલ',
    nav_more: 'વધુ',
    hero_student: 'વિદ્યાર્થી',
    hero_farmer: 'ખેડૂત',
    find_schemes: 'યોજનાઓ શોધો',
    voice_cta: 'AI વૉઇસ સહાયક',
    listen_scheme: 'સાંભળો',
  },
  pa: {
    brand_sub: 'ਭਾਰਤ · 22 ਭਾਸ਼ਾਵਾਂ',
    nav_home: 'ਹੋਮ',
    nav_portal: 'ਪੋਰਟਲ',
    nav_upcoming: 'ਆਉਣ ਵਾਲੀਆਂ',
    nav_funds: 'ਫੰਡ',
    nav_saved: 'ਸੰਭਾਲੇ',
    nav_more: 'ਹੋਰ',
    hero_student: 'ਵਿਦਿਆਰਥੀ',
    hero_farmer: 'ਕਿਸਾਨ',
    find_schemes: 'ਯੋਜਨਾਵਾਂ ਲੱਭੋ',
    voice_cta: 'AI ਵੌਇਸ ਸਹਾਇਕ',
    listen_scheme: 'ਸੁਣੋ',
  },
  or: {
    brand_sub: 'ଭାରତ · ୨୨ ଭାଷା',
    nav_home: 'ହୋମ୍',
    nav_portal: 'ପୋର୍ଟାଲ୍',
    nav_upcoming: 'ଆଗାମୀ',
    nav_funds: 'ପାଣ୍ଠି',
    nav_saved: 'ସଂରକ୍ଷିତ',
    nav_more: 'ଅଧିକ',
    hero_student: 'ଛାତ୍ର',
    hero_farmer: 'ଚାଷୀ',
    find_schemes: 'ଯୋଜନା ଖୋଜନ୍ତୁ',
    voice_cta: 'AI ଭଏସ୍ ସହାୟକ',
    listen_scheme: 'ଶୁଣନ୍ତୁ',
  },
  as: {
    brand_sub: 'ভাৰত · ২২টা ভাষা',
    nav_home: 'হোম',
    nav_portal: 'পৰ্টেল',
    nav_upcoming: 'আগন্তুক',
    nav_funds: 'পুঁজি',
    voice_cta: 'AI ভইচ সহায়ক',
  },
  ur: {
    brand_sub: 'بھارت · 22 زبانیں',
    nav_home: 'ہوم',
    nav_portal: 'پورٹل',
    nav_upcoming: 'آنے والی',
    nav_funds: 'فنڈز',
    nav_ai: 'AI تلاش',
    nav_saved: 'محفوظ شدہ',
    nav_more: 'مزید',
    hero_student: 'طالب علم',
    hero_farmer: 'کسان',
    find_schemes: 'اسکیمیں تلاش کریں',
    voice_cta: 'AI وائس اسسٹنٹ',
    voice_cta_sub: 'اپنی زبان میں بولیں اور مکمل تفصیلات سنیں',
    listen_scheme: 'سنیں',
    voice_modal_title: 'AI وائس اسکیم اسسٹنٹ',
  },
}

const DEFAULT_LANG: IndianLanguage = {
  code: 'en',
  name: 'English',
  native_name: 'English (India)',
  speech_code: 'en-IN',
  translate_code: 'en',
  tts_code: 'en',
  script: 'Latin',
  font_family: 'Inter',
  rtl: false,
  region: 'Pan-India',
  sample_prompts: [
    'Tell me about PM-KISAN eligibility, benefits, documents and how to apply',
    'I am a B.Tech student with 2 lakh income, which scholarships fit me?',
  ],
}

interface LanguageContextValue {
  languages: IndianLanguage[]
  currentLang: IndianLanguage
  setLangCode: (code: string) => void
  t: (key: keyof typeof EN_STRINGS | string) => string
  translatingUI: boolean
}

const LanguageContext = createContext<LanguageContextValue>({
  languages: [DEFAULT_LANG],
  currentLang: DEFAULT_LANG,
  setLangCode: () => {},
  t: (k) => EN_STRINGS[k] || k,
  translatingUI: false,
})

function ensureScriptFont(script: string) {
  const href = FONT_LINKS[script]
  if (!href) return
  const id = `noto-font-${script}`
  if (document.getElementById(id)) return
  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = href
  document.head.appendChild(link)
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [languages, setLanguages] = useState<IndianLanguage[]>([DEFAULT_LANG])
  const [langCode, setLangCodeState] = useState<string>(() => localStorage.getItem('schemesense_lang') || 'en')
  const [dynamicPacks, setDynamicPacks] = useState<Record<string, Record<string, string>>>({})
  const [translatingUI, setTranslatingUI] = useState(false)

  useEffect(() => {
    api
      .getLanguages()
      .then((res) => {
        if (res.languages?.length) setLanguages(res.languages)
      })
      .catch(() => {})
  }, [])

  const currentLang = languages.find((l) => l.code === langCode) || languages[0] || DEFAULT_LANG

  useEffect(() => {
    document.documentElement.lang = currentLang.code
    document.documentElement.dir = currentLang.rtl ? 'rtl' : 'ltr'
    if (currentLang.script !== 'Latin') {
      ensureScriptFont(currentLang.script)
      document.body.style.fontFamily = `'${currentLang.font_family}', 'Inter', system-ui, sans-serif`
    } else {
      document.body.style.fontFamily = `'Inter', system-ui, -apple-system, sans-serif`
    }
  }, [currentLang])

  // Auto-translate missing UI keys via backend /api/translate for ANY of the 22 Indian languages
  useEffect(() => {
    if (currentLang.code === 'en') return
    if (dynamicPacks[currentLang.code]) return
    const native = NATIVE_PACKS[currentLang.code] || {}
    const missingKeys = Object.keys(EN_STRINGS).filter((k) => !native[k])
    if (missingKeys.length === 0) return

    setTranslatingUI(true)
    api
      .translateBatch({
        texts: missingKeys.map((k) => EN_STRINGS[k]),
        target_lang: currentLang.code,
        source_lang: 'en',
      })
      .then((res) => {
        if (!res.translated) return
        const patch: Record<string, string> = {}
        missingKeys.forEach((k, idx) => {
          if (res.items[idx]) patch[k] = res.items[idx]
        })
        setDynamicPacks((prev) => ({ ...prev, [currentLang.code]: patch }))
      })
      .catch(() => {})
      .finally(() => setTranslatingUI(false))
  }, [currentLang.code, dynamicPacks])

  const setLangCode = useCallback((code: string) => {
    setLangCodeState(code)
    try {
      localStorage.setItem('schemesense_lang', code)
    } catch {}
  }, [])

  const t = useCallback(
    (key: string) => {
      if (currentLang.code === 'en') return EN_STRINGS[key] || key
      return (
        NATIVE_PACKS[currentLang.code]?.[key] ||
        dynamicPacks[currentLang.code]?.[key] ||
        EN_STRINGS[key] ||
        key
      )
    },
    [currentLang.code, dynamicPacks]
  )

  return (
    <LanguageContext.Provider value={{ languages, currentLang, setLangCode, t, translatingUI }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}
