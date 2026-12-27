import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  buildServerConsentMetadata,
  getCurrentGlobalDocCount,
  reserveAtomicGlobalDocId,
  commitOrConfirmGlobalDocId,
  processWebsiteBRelay,
  processOrdersMetadata,
  processOrdersOpsRequest
} from './lib/consentOrderServer.ts';
import {
  handlePhotoUploadConfig,
  handleSignedPhotoUpload,
  handlePhotoLink,
  handlePhotoSignedUrl
} from './lib/signedPhotoUpload.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const portArgIdx = process.argv.indexOf('--port');
const cliPort = portArgIdx !== -1 ? Number(process.argv[portArgIdx + 1]) : NaN;
const port = Number.isFinite(cliPort) && cliPort > 0
  ? cliPort
  : process.env.NODE_ENV === 'production'
    ? Number(process.env.PORT || 3000)
    : 3000;

app.get('/api/photos/config', handlePhotoUploadConfig);
app.post('/api/photos/signed-upload', handleSignedPhotoUpload);

app.use('/api/website-b/relay', express.json({ limit: '10mb' }));
app.use(express.json({ limit: '32kb' }));

app.post('/api/photos/link', handlePhotoLink);
app.get('/api/photos/signed-url', handlePhotoSignedUrl);
app.post('/api/photos/signed-url', handlePhotoSignedUrl);

// Initialize Google GenAI
const apiKey = process.env.GEMINI_API_KEY || '';
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    })
  : null;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

// Master Permitted Legal Documents
const ALLOWED_DOCUMENTS = [
  { id: 'used-electronics-gadget-sales-purchase', title: 'Used Electronics/Gadget Sales and Purchase Agreement', category: 'Used Gadget Agreement' },
  { id: 'rent-11-month', title: '11th Month Rent Agreement', category: 'Rent & Property' },
  { id: 'landlord-noc-business', title: 'Landlord NOC for Business', category: 'Rent & Property' },
  { id: 'landlord-noc-gst', title: 'Landlord NOC for GST', category: 'Rent & Property' },
  { id: 'brand-sponsorship-promo', title: 'Brand Sponsorship & Promotion Agreement', category: 'Creators and Freelancers' },
  { id: 'influencer-collab-agreement', title: 'Influencer Collaboration Agreement', category: 'Creators and Freelancers' },
  { id: 'content-rights-agreement', title: 'Content Rights Agreement', category: 'Creators and Freelancers' },
  { id: 'copyright-transfer-agreement', title: 'Copyright Transfer Agreement', category: 'Creators and Freelancers' },
  { id: 'freelancer-client-contract', title: 'Freelancer & Client Service Contract', category: 'Creators and Freelancers' },
  { id: 'nda-agreement', title: 'Non-Disclosure Agreement (NDA)', category: 'Creators and Freelancers' },
  { id: 'video-audio-release-form', title: 'Video/Audio Release Form', category: 'Creators and Freelancers' },
  { id: 'proprietorship-declaration-deed', title: 'Proprietorship Declaration Deed', category: 'Business and Partnerships' },
  { id: 'founder-co-founder-agreement', title: 'Founder and Co-Founder Agreement', category: 'Business and Partnerships' },
  { id: 'equipments-machinery-lease', title: 'Equipment & Machinery Lease Agreement', category: 'Business and Partnerships' },
  { id: 'vendor-supplier-agreement', title: 'Vendor & Supplier Agreement', category: 'Vendor, Supplier & IT' },
  { id: 'name-change-affidavit', title: 'Name Change Affidavit', category: 'Personal Affidavits' },
  { id: 'address-proof-affidavit', title: 'Address Proof Correction Affidavit', category: 'Personal Affidavits' },
  { id: 'dob-correction-affidavit', title: 'Date of Birth & Age Correction Affidavit', category: 'Personal Affidavits' },
  { id: 'loss-of-document-affidavit', title: 'Loss of Document Affidavit', category: 'Personal Affidavits' },
  { id: 'anti-ragging-affidavit', title: 'Anti-Ragging Affidavit', category: 'Education, Job & Government' },
  { id: 'gap-year-affidavit', title: 'Gap Year Affidavit', category: 'Education, Job & Government' },
  { id: 'income-affidavit', title: 'Income Affidavit', category: 'Education, Job & Government' },
  { id: 'unemployment-affidavit', title: 'Unemployment Affidavit', category: 'Education, Job & Government' },
  { id: 'first-child-affidavit', title: 'First Child Affidavit', category: 'Education, Job & Government' },
  { id: 'single-girl-child-affidavit', title: 'Single Girl Child Affidavit', category: 'Education, Job & Government' },
  { id: 'declaration-letter', title: 'Declaration Letter', category: 'Finance, HR & Vehicle' }
];

// Helper: check for forbidden categories
function checkForbiddenIntent(text: string): { isForbidden: boolean; category: string; legalReason: string } {
  const lower = text.toLowerCase();
  
  if (/\b(last will|wills|will and testament|testament|(?:need|want|make|create|prepare|draft|write)\s+(?:to\s+)?(?:a\s+)?will)\b/.test(lower) && !/\bwill\s+(?:rent|search|find|help|need)\b/.test(lower) || lower.includes('vasiyat') || lower.includes('wasiyat') || lower.includes('वसीयत')) {
    return {
      isForbidden: true,
      category: 'Wills & Testaments (वसीयत)',
      legalReason: 'A Will has specific execution and attestation requirements under Indian succession law, and registration is not universally mandatory. This platform does not generate Wills; please consult a qualified legal professional to confirm the correct execution and registration process for your circumstances.'
    };
  }

  if (lower.includes('power of attorney') || /\bpoa\b/.test(lower) || lower.includes('mukhtarnama') || lower.includes('power-of-attorney') || lower.includes('मुख्तारनामा')) {
    return {
      isForbidden: true,
      category: 'Power of Attorney (POA / मुख्तारनामा)',
      legalReason: 'Power of Attorney requirements depend on its purpose, state rules, and the transaction involved. This platform does not generate these instruments; please contact the relevant Sub-Registrar or a qualified legal professional to confirm execution, stamping, notarization, and registration requirements.'
    };
  }

  if (
    lower.includes('sale deed') ||
    lower.includes('property registry') ||
    lower.includes('land registry') ||
    lower.includes('conveyance deed') ||
    lower.includes('plot registry') ||
    lower.includes('flat registry') ||
    lower.includes('immovable property transfer') ||
    lower.includes('bainama') ||
    lower.includes('zameen registry') ||
    lower.includes('jameen registry') ||
    lower.includes('property bechna')
  ) {
    return {
      isForbidden: true,
      category: 'Real Estate Sale Deeds / Property Registry (बैनामा / रजिस्ट्री)',
      legalReason: 'Transfers of immovable property generally require a properly stamped and registered instrument, with procedure and fees depending on the transaction and state. Please contact the relevant Sub-Registrar office or a qualified legal professional; an online template alone does not complete a property transfer.'
    };
  }

  if (
    /\bfir\b/.test(lower) ||
    lower.includes('police complaint') ||
    lower.includes('criminal complaint') ||
    lower.includes('first information report') ||
    lower.includes('crime report') ||
    lower.includes('criminal case') ||
    lower.includes('criminal matter') ||
    lower.includes('criminal proceedings')
  ) {
    return {
      isForbidden: true,
      category: 'FIR & Criminal Legal Filings (प्रथम सूचना रिपोर्ट / पुलिस शिकायत)',
      legalReason: 'An FIR and criminal filings must follow the applicable police or judicial procedure; a private online agreement template cannot file an FIR or replace an official complaint process. Please contact the appropriate police station, court, or legal aid service.'
    };
  }

  return { isForbidden: false, category: '', legalReason: '' };
}

const SUPPORTED_AUDIO_LANGUAGES = new Set(['hi', 'en', 'mr', 'gu', 'ml', 'ta', 'te', 'bn', 'kn', 'pa']);
const MAX_QUERY_LENGTH = 2000;
const MAX_FIELD_COUNT = 80;
const MAX_FIELD_LENGTH = 180;
const MAX_UI_TRANSLATION_COUNT = 40;
const MAX_UI_TRANSLATION_LENGTH = 240;
const uiTranslationCache = new Map<string, string>();
const NO_MATCH_SPEECH: Record<string, string> = {
  hi: "हमारे पास आपके सवाल के मुताबिक चीजें हमें ढूंढने में नहीं मिली हैं। सही फॉर्म चुनने के लिए आप ऊपर दिए गए 'Call to Admin' विकल्प पर डायरेक्ट कॉल कर सकते हैं।",
  en: "I could not find a matching document in our list. To choose the right form, call directly using the existing 'Call to Admin' option above.",
  mr: "तुमच्या प्रश्नाशी जुळणारा दस्तऐवज यादीत सापडला नाही. योग्य फॉर्म निवडण्यासाठी वर दिलेल्या 'Call to Admin' पर्यायावर थेट कॉल करा.",
  gu: "તમારા પ્રશ્નને અનુરૂપ દસ્તાવેજ મળ્યો નથી. યોગ્ય ફોર્મ પસંદ કરવા માટે ઉપરના 'Call to Admin' વિકલ્પ પર સીધો કૉલ કરો.",
  pa: "ਤੁਹਾਡੇ ਸਵਾਲ ਨਾਲ ਮਿਲਦਾ ਦਸਤਾਵੇਜ਼ ਨਹੀਂ ਮਿਲਿਆ। ਸਹੀ ਫਾਰਮ ਚੁਣਨ ਲਈ ਉੱਪਰ ਦਿੱਤੇ 'Call to Admin' ਵਿਕਲਪ ਰਾਹੀਂ ਸਿੱਧਾ ਕਾਲ ਕਰੋ।",
  ml: "നിങ്ങളുടെ ചോദ്യത്തിന് അനുയോജ്യമായ രേഖ കണ്ടെത്താനായില്ല. ശരിയായ ഫോം തിരഞ്ഞെടുക്കാൻ മുകളിലുള്ള 'Call to Admin' ഓപ്ഷനിൽ നേരിട്ട് വിളിക്കാം.",
  ta: "உங்கள் கேள்விக்குப் பொருந்தும் ஆவணம் கிடைக்கவில்லை. சரியான படிவத்தைத் தேர்வு செய்ய மேலே உள்ள 'Call to Admin' விருப்பத்தின் மூலம் நேரடியாக அழைக்கலாம்.",
  te: "మీ ప్రశ్నకు సరిపోయే పత్రం దొరకలేదు. సరైన ఫారమ్ ఎంచుకోవడానికి పైన ఉన్న 'Call to Admin' ఎంపిక ద్వారా నేరుగా కాల్ చేయండి.",
  bn: "আপনার প্রশ্নের সঙ্গে মেলে এমন নথি পাওয়া যায়নি। সঠিক ফর্ম বেছে নিতে উপরের 'Call to Admin' বিকল্পে সরাসরি ফোন করুন।",
  kn: "ನಿಮ್ಮ ಪ್ರಶ್ನೆಗೆ ಹೊಂದುವ ದಾಖಲೆ ಸಿಗಲಿಲ್ಲ. ಸರಿಯಾದ ಫಾರ್ಮ್ ಆಯ್ಕೆ ಮಾಡಲು ಮೇಲಿನ 'Call to Admin' ಆಯ್ಕೆಗೆ ನೇರವಾಗಿ ಕರೆ ಮಾಡಿ."
};
function normalizeAudioLanguage(value: unknown): string {
  return typeof value === 'string' && SUPPORTED_AUDIO_LANGUAGES.has(value) ? value : 'hi';
}
function cleanText(value: unknown, maxLength = 500): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

async function localizedRefusal(category: string, audioLanguage: string): Promise<string> {
  const fallbacks: Record<string, string> = {
    hi: `माफ़ कीजिए, ${category} के लिए ऑनलाइन टेम्पलेट पर्याप्त नहीं है। कृपया सही प्रक्रिया और ज़रूरी दस्तावेज़ जानने के लिए संबंधित सब-रजिस्ट्रार कार्यालय, पुलिस या सरकारी प्राधिकरण से सीधे संपर्क करें।`,
    en: `Sorry, this request needs an official process rather than a simple online document. Please check with the relevant Sub-Registrar office or authority in person before proceeding.`,
    mr: `क्षमस्व, ${category} साठी फक्त ऑनलाइन टेम्पलेट पुरेसे नाही. योग्य प्रक्रिया आणि आवश्यक कागदपत्रांसाठी संबंधित सब-रजिस्ट्रार कार्यालय किंवा अधिकाऱ्यांशी प्रत्यक्ष संपर्क साधा.`,
    gu: `માફ કરશો, ${category} માટે માત્ર ઑનલાઇન નમૂનો પૂરતો નથી. યોગ્ય પ્રક્રિયા અને જરૂરી દસ્તાવેજો માટે સંબંધિત સબ-રજિસ્ટ્રાર કચેરી અથવા અધિકારીનો સંપર્ક કરો.`,
    pa: `ਮਾਫ਼ ਕਰਨਾ, ${category} ਲਈ ਸਿਰਫ਼ ਆਨਲਾਈਨ ਦਸਤਾਵੇਜ਼ ਕਾਫ਼ੀ ਨਹੀਂ ਹੈ। ਸਹੀ ਪ੍ਰਕਿਰਿਆ ਲਈ ਸੰਬੰਧਤ ਸਬ-ਰਜਿਸਟਰਾਰ ਦਫ਼ਤਰ ਜਾਂ ਅਧਿਕਾਰੀ ਨਾਲ ਸੰਪਰਕ ਕਰੋ।`,
    ml: `ക്ഷമിക്കണം, ${category} ന് ഒരു ഓൺലൈൻ മാതൃക മാത്രം മതിയാകില്ല. ശരിയായ നടപടിക്രമത്തിനും ആവശ്യമായ രേഖകൾക്കും ബന്ധപ്പെട്ട സബ് രജിസ്ട്രാർ ഓഫീസിനെയോ അധികാരിയെയോ നേരിട്ട് ബന്ധപ്പെടുക.`,
    ta: `மன்னிக்கவும், ${category} க்கு ஆன்லைன் மாதிரி மட்டும் போதாது. சரியான நடைமுறை மற்றும் தேவையான ஆவணங்களுக்கு சம்பந்தப்பட்ட சார் பதிவாளர் அலுவலகம் அல்லது அதிகாரியை நேரில் அணுகவும்.`,
    te: `క్షమించండి, ${category} కోసం ఆన్‌లైన్ నమూనా మాత్రమే సరిపోదు. సరైన ప్రక్రియ, అవసరమైన పత్రాల కోసం సంబంధిత సబ్-రిజిస్ట్రార్ కార్యాలయం లేదా అధికారిని సంప్రదించండి.`,
    bn: `দুঃখিত, ${category}-এর জন্য শুধু অনলাইন নথির নমুনা যথেষ্ট নয়। সঠিক প্রক্রিয়া ও প্রয়োজনীয় নথির জন্য সংশ্লিষ্ট সাব-রেজিস্ট্রার অফিস বা কর্তৃপক্ষের সঙ্গে সরাসরি যোগাযোগ করুন।`,
    kn: `ಕ್ಷಮಿಸಿ, ${category} ಗಾಗಿ ಆನ್‌ಲೈನ್ ಮಾದರಿ ಮಾತ್ರ ಸಾಕಾಗುವುದಿಲ್ಲ. ಸರಿಯಾದ ಕ್ರಮ ಮತ್ತು ಅಗತ್ಯ ದಾಖಲೆಗಳಿಗಾಗಿ ಸಂಬಂಧಿತ ಸಬ್-ರಿಜಿಸ್ಟ್ರಾರ್ ಕಚೇರಿ ಅಥವಾ ಅಧಿಕಾರಿಯನ್ನು ನೇರವಾಗಿ ಸಂಪರ್ಕಿಸಿ.`
  };
  const fallback = fallbacks[audioLanguage] || fallbacks.hi;
  if (!ai) return fallback;
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Write a short, polite refusal for an Indian user asking for this restricted service: ${category}. Explain in a practical, non-alarmist way that they should visit/contact the relevant official Sub-Registrar, police station, court, or government authority as applicable. Do not invent statutory section numbers or claim that every case legally requires biometric verification. Language code: ${audioLanguage}. If language code is en, use natural conversational Indian English/Hinglish, not formal British English. Return JSON only: {"spokenText":"one or two sentences"}.`,
      config: { responseMimeType: 'application/json' }
    });
    const parsed = JSON.parse(response.text || '{}');
    return cleanText(parsed.spokenText, 900) || fallback;
  } catch (error) {
    console.warn('Gemini refusal localization failed; using localized safe refusal.', error);
    return fallback;
  }
}

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'document-india', geminiConfigured: Boolean(apiKey) }));

// 1. AI Voice / Text Intent Search Bar Endpoint
app.post('/api/gemini/search', async (req, res) => {
  try {
    const { query } = req.body || {};
    const audioLanguage = normalizeAudioLanguage(req.body?.audioLanguage);

    if (typeof query !== 'string' || !query.trim()) {
      return res.status(400).json({ error: 'Search query is required' });
    }
    if (query.length > MAX_QUERY_LENGTH) return res.status(413).json({ error: 'Search query is too long.' });

    const trimmedQuery = query.trim();

    // Check strict refusal filter first
    const forbidden = checkForbiddenIntent(trimmedQuery);
    if (forbidden.isForbidden) {
      const spokenText = await localizedRefusal(forbidden.category, audioLanguage);

      return res.json({
        refusal: true,
        forbiddenCategory: forbidden.category,
        refusalReason: forbidden.legalReason,
        spokenText,
        matches: []
      });
    }

    // Call Gemini API to match against the allowed master documents
    const docInventorySummary = ALLOWED_DOCUMENTS.map(
      (d) => `- ID: "${d.id}", Title: "${d.title}", Category: "${d.category}"`
    ).join('\n');

    const prompt = `You are the Lead Legal Architect for "Document India" legal tech platform.
A citizen has spoken or typed the following request in an Indian regional language or English:
"${trimmedQuery}"

TARGET AUDIO LANGUAGE FOR SPOKEN EXPLANATION: "${audioLanguage}" (e.g. hi=Hindi, en=Hinglish/Conversational English, mr=Marathi, gu=Gujarati, ml=Malayalam, te=Telugu, bn=Bengali, pa=Punjabi, ta=Tamil, kn=Kannada).

ALLOWED MASTER LEGAL DOCUMENTS INVENTORY:
${docInventorySummary}

FORBIDDEN CATEGORIES (Strict Refusal):
1. Wills / Testaments (वसीयत)
2. Power of Attorney (POA / मुख्तारनामा)
3. Real Estate Sale Deeds / Property Registry / Immovable property transfer
4. FIR / Criminal filings

TASK:
1. First, check if the query relates to any of the 4 FORBIDDEN CATEGORIES. If yes, set refusal: true and explain the legal requirement for Sub-Registrar / Police Station appearance under Indian law.
2. If allowed and one or more inventory items genuinely match, identify the 1 to 3 best matching documents. Return an empty matches array when none is a reasonable match; never force an unrelated result.
3. If matches exist, provide a warm spokenText in the requested language that briefly names the recommendations, what each is for, and how to start using it. If there are no matches, say: "हमारे पास आपके सवाल के मुताबिक चीजें हमें ढूंढने में नहीं मिली हैं। सही फॉर्म चुनने के लिए आप ऊपर दिए गए 'Call to Admin' विकल्प पर डायरेक्ट कॉल कर सकते हैं।" in Hindi, or an equivalent natural message in the requested language. Do not invent a call control.

Respond ONLY with valid JSON in this exact structure:
{
  "refusal": false,
  "forbiddenCategory": "",
  "refusalReason": "",
  "matches": [
    {
      "id": "matched document id",
      "title": "matched document title",
      "category": "category name",
      "matchScore": 0.95,
      "explanation": "Why this document matches user's request"
    }
  ],
  "spokenText": "Spoken audio text in requested audioLanguage"
}`;

    if (!apiKey || !ai) {
      return res.status(503).json({ error: 'Gemini is not configured. Set GEMINI_API_KEY on the server.' });
    }

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const rawText = response.text || '{}';
    const parsed = JSON.parse(rawText);
    const allowedById = new Map(ALLOWED_DOCUMENTS.map((doc) => [doc.id, doc]));
    const safeMatches = Array.isArray(parsed.matches) ? parsed.matches.filter((item: any) => allowedById.has(item?.id)).slice(0, 3).map((item: any) => ({ ...allowedById.get(item.id), matchScore: Number.isFinite(Number(item.matchScore)) ? Math.max(0, Math.min(1, Number(item.matchScore))) : 0.5, explanation: cleanText(item.explanation, 500) })) : [];
    const refusal = Boolean(parsed.refusal);
    const spokenText = refusal ? cleanText(parsed.spokenText, 1800) : safeMatches.length ? cleanText(parsed.spokenText, 1800) : NO_MATCH_SPEECH[audioLanguage];
    return res.json({ refusal, forbiddenCategory: String(parsed.forbiddenCategory || ''), refusalReason: String(parsed.refusalReason || ''), matches: refusal ? [] : safeMatches, spokenText });
  } catch (error: any) {
    console.error('Gemini search error:', error);
    return res.status(502).json({ error: 'Gemini could not process this request. Please try again.' });
  }
});

// 2. Contextual Page-Level Audio Explainer
app.post('/api/gemini/explain-page', async (req, res) => {
  try {
    const { documentTitle, pageNumber, pageTitle } = req.body || {};
    const fields = Array.isArray(req.body?.fields) ? req.body.fields.filter((field: unknown) => typeof field === 'string').slice(0, MAX_FIELD_COUNT).map((field: string) => field.slice(0, MAX_FIELD_LENGTH)) : [];
    const audioLanguage = normalizeAudioLanguage(req.body?.audioLanguage);
    if (typeof documentTitle !== 'string' || !documentTitle.trim() || typeof pageTitle !== 'string' || !pageTitle.trim()) return res.status(400).json({ error: 'documentTitle and pageTitle are required.' });

    if (!apiKey || !ai) return res.status(503).json({ error: 'Gemini is not configured. Set GEMINI_API_KEY on the server.' });

    const prompt = `You are a warm, helpful legal assistant explaining a legal form wizard step to an Indian user.
Document: "${cleanText(documentTitle, 160)}"
Page Number: ${Number.isFinite(Number(pageNumber)) ? Math.max(1, Math.min(50, Number(pageNumber))) : 1}
Page Title: "${cleanText(pageTitle, 160)}"
Key fields on this page: ${fields.join(', ')}

TARGET AUDIO LANGUAGE: "${audioLanguage}" (hi=Hindi, en=Conversational Indian English/Hinglish, mr=Marathi, gu=Gujarati, ml=Malayalam, te=Telugu, bn=Bengali, pa=Punjabi, ta=Tamil, kn=Kannada).

Provide a warm, reassuring 2-3 sentence spoken script explaining what this page is for and how to complete it.
Tone: Respectful, simple, non-bureaucratic, conversational.
Respond ONLY with a JSON object: {"spokenText": "..."}`;

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    const spokenText = cleanText(parsed.spokenText, 1800);
    if (!spokenText) return res.status(502).json({ error: 'Gemini returned an empty explanation.' });
    return res.json({ spokenText });
  } catch (error: any) {
    console.error('Gemini explain-page error:', error);
    return res.status(502).json({ error: 'Gemini could not explain this page. Please try again.' });
  }
});

// 3. Field-Level Micro Contextual Explainer
app.post('/api/gemini/explain-field', async (req, res) => {
  try {
    const { documentTitle, fieldKey, fieldLabel } = req.body || {};
    const context = cleanText(req.body?.context, 1500);
    const audioLanguage = normalizeAudioLanguage(req.body?.audioLanguage);
    if (typeof documentTitle !== 'string' || !documentTitle.trim()) return res.status(400).json({ error: 'documentTitle is required.' });

    if (!apiKey || !ai) return res.status(503).json({ error: 'Gemini is not configured. Set GEMINI_API_KEY on the server.' });
    if (typeof fieldLabel !== 'string' || !fieldLabel.trim()) return res.status(400).json({ error: 'fieldLabel is required' });

    const prompt = `You are explaining a single input field on an Indian legal document form.
Document: "${cleanText(documentTitle, 160)}"
Field: "${cleanText(fieldLabel, 180)}" (Key: "${cleanText(fieldKey, 100)}")
Context: "${context}"

TARGET AUDIO LANGUAGE: "${audioLanguage}" (hi=Hindi, en=Conversational Indian English/Hinglish, mr=Marathi, gu=Gujarati, ml=Malayalam, te=Telugu, bn=Bengali, pa=Punjabi, ta=Tamil, kn=Kannada).

Provide exactly 1 warm, clear spoken sentence explaining what to enter in this field and why.
Do NOT use jargon.
Respond ONLY with a JSON object: {"spokenText": "..."}`;

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    const spokenText = cleanText(parsed.spokenText, 1800);
    if (!spokenText) return res.status(502).json({ error: 'Gemini returned an empty explanation.' });
    return res.json({ spokenText });
  } catch (error: any) {
    console.error('Gemini explain-field error:', error);
    return res.status(502).json({ error: 'Gemini could not explain this field. Please try again.' });
  }
});

app.post('/api/gemini/translate-ui', async (req, res) => {
  try {
    const { texts, language } = req.body || {};
    if (!Array.isArray(texts) || texts.length === 0 || texts.length > MAX_UI_TRANSLATION_COUNT) {
      return res.status(400).json({ error: `texts must contain 1-${MAX_UI_TRANSLATION_COUNT} items.` });
    }
    if (typeof language !== 'string' || !SUPPORTED_AUDIO_LANGUAGES.has(language)) {
      return res.status(400).json({ error: 'A supported language code is required.' });
    }
    const sourceTexts = texts.map((text: unknown) => cleanText(text, MAX_UI_TRANSLATION_LENGTH));
    if (sourceTexts.some((text: string) => !text)) return res.status(400).json({ error: 'Translation text cannot be empty.' });
    if (language === 'en') return res.json({ translations: sourceTexts });
    if (!ai) return res.status(503).json({ error: 'Gemini is not configured. Set GEMINI_API_KEY on the server.' });

    const keys = sourceTexts.map((text: string) => `${language}:${text}`);
    const missingIndices = keys.map((key: string, index: number) => uiTranslationCache.has(key) ? -1 : index).filter((index: number) => index >= 0);
    if (missingIndices.length) {
      const missingTexts = missingIndices.map((index: number) => sourceTexts[index]);
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Translate each UI text string into language code "${language}". Preserve meaning, punctuation, names, product terms, numbers, and placeholders. Return JSON only as {"translations":[...]} with exactly ${missingTexts.length} strings in input order. Do not add explanations. Input: ${JSON.stringify(missingTexts)}`,
        config: { responseMimeType: 'application/json' }
      });
      const parsed = JSON.parse(response.text || '{}');
      if (!Array.isArray(parsed.translations) || parsed.translations.length !== missingTexts.length) {
        return res.status(502).json({ error: 'Translation service returned an invalid response.' });
      }
      missingIndices.forEach((sourceIndex: number, index: number) => {
        const translation = cleanText(parsed.translations[index], MAX_UI_TRANSLATION_LENGTH * 2);
        if (translation) uiTranslationCache.set(keys[sourceIndex], translation);
      });
      while (uiTranslationCache.size > 5000) uiTranslationCache.delete(uiTranslationCache.keys().next().value!);
    }

    return res.json({ translations: keys.map((key: string, index: number) => uiTranslationCache.get(key) || sourceTexts[index]) });
  } catch (error) {
    console.error('Gemini UI translation error:', error);
    return res.status(502).json({ error: 'UI translation is temporarily unavailable.' });
  }
});

// In-memory cache for audio buffers to avoid re-fetching from Google
const ttsAudioCache = new Map<string, Buffer>();

function splitTtsText(str: string, maxLength = 200): string[] {
  const normalized = str
    .replace(/['"“”‘’]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (normalized.length <= maxLength) return [normalized];

  const chunks: string[] = [];
  // Split on sentence terminators: Hindi purna viram (।), period, exclamation, question mark
  const sentences = normalized.split(/(?<=[।!?.\n])\s+/);
  let cur = '';

  for (const sentence of sentences) {
    if (!sentence.trim()) continue;

    if ((cur + ' ' + sentence).trim().length <= maxLength) {
      cur = cur ? `${cur} ${sentence}` : sentence;
    } else {
      if (cur.trim()) chunks.push(cur.trim());
      if (sentence.length > maxLength) {
        // Fallback split by commas or words if single sentence exceeds 200 chars
        const subParts = sentence.split(/(?<=[,;])\s+/);
        let subCur = '';
        for (const part of subParts) {
          if ((subCur + ' ' + part).trim().length <= maxLength) {
            subCur = subCur ? `${subCur} ${part}` : part;
          } else {
            if (subCur.trim()) chunks.push(subCur.trim());
            subCur = part;
          }
        }
        cur = subCur;
      } else {
        cur = sentence;
      }
    }
  }

  if (cur.trim()) chunks.push(cur.trim());
  return chunks.length > 0 ? chunks : [normalized];
}

// Google TTS Audio Proxy - Handles chunking, POST+GET, Safari Range 206, & seamless stream concatenation
async function synthesizeGoogleTtsBuffer(trimmedText: string, tl: string): Promise<Buffer> {
  const cacheKey = `${tl}:${trimmedText}`;
  if (ttsAudioCache.has(cacheKey)) {
    return ttsAudioCache.get(cacheKey)!;
  }

  const chunks = splitTtsText(trimmedText, 200);

  // Fetch all chunks concurrently in parallel for zero buffering latency
  const audioResponses = await Promise.all(
    chunks.map(async (chunk) => {
      const clients = ['tw-ob', 'gtx'];
      let lastStatus = 500;

      for (const client of clients) {
        const host = client === 'gtx' ? 'https://translate.googleapis.com' : 'https://translate.google.com';
        const googleTTSUrl = `${host}/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunk)}&tl=${encodeURIComponent(tl)}&client=${client}`;
        const upstream = await fetch(googleTTSUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Referer': 'https://translate.google.com/'
          }
        });
        lastStatus = upstream.status;
        if (upstream.ok) {
          const ab = await upstream.arrayBuffer();
          if (ab.byteLength > 0) {
            return Buffer.from(ab);
          }
        }
      }

      throw new Error(`Upstream TTS failed: ${lastStatus}`);
    })
  );

  const finalBuffer = Buffer.concat(audioResponses);

  if (ttsAudioCache.size > 200) {
    const firstKey = ttsAudioCache.keys().next().value;
    if (firstKey) ttsAudioCache.delete(firstKey);
  }
  ttsAudioCache.set(cacheKey, finalBuffer);
  return finalBuffer;
}

function sendAudioBufferWithRange(req: express.Request, res: express.Response, buffer: Buffer) {
  const total = buffer.length;
  const range = req.headers.range;

  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
      if (start >= 0 && start <= end && start < total) {
        const chunk = buffer.subarray(start, end + 1);
        res.status(206).set({
          'Content-Type': 'audio/mpeg',
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Content-Length': chunk.length.toString(),
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'public, max-age=86400'
        });
        return res.end(chunk);
      }
    }
  }

  res.set({
    'Content-Type': 'audio/mpeg',
    'Content-Length': total.toString(),
    'Cache-Control': 'public, max-age=86400',
    'Accept-Ranges': 'bytes'
  });
  return res.end(buffer);
}

app.get('/api/tts-audio', async (req, res) => {
  try {
    const rawQ = typeof req.query.q === 'string' ? req.query.q : typeof req.query.text === 'string' ? req.query.text : '';
    const rawTl = typeof req.query.tl === 'string' ? req.query.tl : typeof req.query.lang === 'string' ? req.query.lang : 'hi';
    const trimmedQ = rawQ.trim();
    const safeTl = normalizeAudioLanguage(rawTl);

    if (!trimmedQ) {
      return res.status(400).json({ error: 'Text query (q) is required' });
    }
    if (trimmedQ.length > MAX_QUERY_LENGTH) {
      return res.status(400).json({ error: 'Text query exceeds maximum allowed length' });
    }

    const buffer = await synthesizeGoogleTtsBuffer(trimmedQ, safeTl);
    return sendAudioBufferWithRange(req, res, buffer);
  } catch (err) {
    console.error('TTS proxy error (GET):', err);
    return res.status(500).json({ error: 'Failed to stream TTS audio' });
  }
});

app.post('/api/tts-audio', async (req, res) => {
  try {
    const rawQ = typeof req.body?.q === 'string' ? req.body.q : typeof req.body?.text === 'string' ? req.body.text : '';
    const rawTl = typeof req.body?.tl === 'string' ? req.body.tl : typeof req.body?.lang === 'string' ? req.body.lang : 'hi';
    const trimmedQ = rawQ.trim();
    const safeTl = normalizeAudioLanguage(rawTl);

    if (!trimmedQ) {
      return res.status(400).json({ error: 'Text query (q) is required' });
    }
    if (trimmedQ.length > MAX_QUERY_LENGTH) {
      return res.status(400).json({ error: 'Text query exceeds maximum allowed length' });
    }

    const buffer = await synthesizeGoogleTtsBuffer(trimmedQ, safeTl);
    return sendAudioBufferWithRange(req, res, buffer);
  } catch (err) {
    console.error('TTS proxy error (POST):', err);
    return res.status(500).json({ error: 'Failed to stream TTS audio' });
  }
});

// Atomic Global Document Counter (cot_har_1, cot_har_2, ... race-safe across serverless instances)
app.get('/api/document-counter/next', async (_req, res) => {
  try {
    const currentCount = await getCurrentGlobalDocCount();
    const nextSeq = currentCount + 1;
    return res.json({
      success: true,
      currentCount,
      nextSeq,
      documentId: `cot_har_${nextSeq}`
    });
  } catch (err: any) {
    console.error('[Document Counter] next error:', err);
    return res.status(500).json({ success: false, error: 'Failed to read document counter' });
  }
});

app.post('/api/document-counter/reserve', async (req, res) => {
  try {
    const reserved = await reserveAtomicGlobalDocId();
    const serverMeta = buildServerConsentMetadata(
      req.headers,
      req.ip || req.socket?.remoteAddress
    );
    return res.json({
      success: true,
      seq: reserved.seq,
      documentId: reserved.documentId,
      source: reserved.source,
      ...serverMeta
    });
  } catch (err: any) {
    console.error('[Document Counter] atomic reserve error:', err);
    return res.status(500).json({ success: false, error: 'Failed to reserve sequential document ID' });
  }
});

app.post('/api/document-counter/commit', async (req, res) => {
  try {
    const reservedOrderId =
      typeof req.body?.reservedOrderId === 'string' ? req.body.reservedOrderId : undefined;
    const result = await commitOrConfirmGlobalDocId(reservedOrderId);
    return res.json({
      success: true,
      seq: result.seq,
      documentId: result.documentId,
      alreadyReserved: result.alreadyReserved
    });
  } catch (err: any) {
    console.error('[Document Counter] commit error:', err);
    return res.status(500).json({ success: false, error: 'Failed to commit document counter' });
  }
});

app.post('/api/orders/metadata', async (req, res) => {
  try {
    const result = await processOrdersMetadata(req.body || {});
    return res.status(result.statusCode).json(result.payload);
  } catch (error: any) {
    console.error('Error in /api/orders/metadata:', error);
    return res.status(500).json({ success: false, error: 'Failed to save order metadata.' });
  }
});

app.post('/api/orders/ops', async (req, res) => {
  try {
    const result = await processOrdersOpsRequest(req.body || {}, {
      headers: req.headers,
      remoteAddress: req.ip || req.socket?.remoteAddress
    });
    return res.status(result.statusCode).json(result.payload);
  } catch (error: any) {
    console.error('Error in /api/orders/ops:', error);
    return res.status(500).json({ success: false, error: 'Operations request failed.' });
  }
});

app.post('/api/website-b/relay', async (req, res) => {
  const result = await processWebsiteBRelay(req.body || {}, {
    headers: req.headers,
    remoteAddress: req.ip || req.socket?.remoteAddress
  });
  return res.status(result.statusCode).json(result.payload);
});

app.get('/api/consent/config', (req, res) => {
  const serverMeta = buildServerConsentMetadata(
    req.headers,
    req.ip || req.socket?.remoteAddress
  );
  return res.json({
    success: true,
    ...serverMeta
  });
});

app.get('/robots.txt', (_req, res) => {
  const publicRobotsPath = path.join(__dirname, 'public', 'robots.txt');
  const distRobotsPath = path.join(__dirname, 'dist', 'robots.txt');
  const robotsPath = fs.existsSync(publicRobotsPath)
    ? publicRobotsPath
    : fs.existsSync(distRobotsPath)
      ? distRobotsPath
      : null;

  res.status(200);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');

  if (robotsPath) {
    return res.send(fs.readFileSync(robotsPath, 'utf8'));
  }

  return res.send('User-agent: Google-Extended\nAllow: /\n\nUser-agent: *\nAllow: /\n');
});

app.post('/api/reorganize-story', async (req, res) => {
  try {
    const rawStory = typeof req.body?.story === 'string' ? req.body.story.trim() : '';
    const documentNames = cleanText(req.body?.documentNames, 300);
    const dateOfLoss = cleanText(req.body?.dateOfLoss, 40);
    const lostPlace = cleanText(req.body?.lostPlace, 200);

    if (!rawStory) {
      return res.status(400).json({ error: 'Please write your story first before clicking Reorganize.' });
    }
    if (rawStory.length > 4000) {
      return res.status(413).json({ error: 'Story text is too long. Please keep it under 4000 characters.' });
    }
    if (!ai) {
      return res.status(503).json({
        error: 'AI story reorganization is not configured. Please check GEMINI_API_KEY in Settings > Secrets.'
      });
    }

    const contextLines: string[] = [];
    if (documentNames) contextLines.push(`Lost Document(s): ${documentNames}`);
    if (dateOfLoss) contextLines.push(`Date of Loss: ${dateOfLoss}`);
    if (lostPlace) contextLines.push(`Place of Loss: ${lostPlace}`);

    const promptInput = [
      contextLines.length > 0 ? `Context:\n${contextLines.join('\n')}` : '',
      `User's raw story:\n"""\n${rawStory}\n"""`,
      'Rewrite this story cleanly for a Loss of Document Affidavit.'
    ]
      .filter(Boolean)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptInput,
      system_instruction:
        'You are a careful legal drafting editor for Indian affidavits. Rewrite the user\'s raw account of how their document was lost into clear, formal, first-person prose suitable for a Loss of Document Affidavit. Fix all grammar, spelling, punctuation, capitalization, and sentence flow. Keep it concise (1 short paragraph, around 2 to 5 sentences). CRITICAL RULES: (1) Only use facts explicitly stated by the user or provided context — NEVER invent dates, times, FIR numbers, police station names, vehicle numbers, or events. (2) Keep the same language style as the user (if the user wrote in Hindi Devanagari, return polished Hindi; if English or Hinglish, return polished clear English). (3) Output ONLY the rewritten narrative paragraph with no quotes, no headings, no explanations, and no markdown.',
      generation_config: { thinking_level: 'low' },
      store: false
    });

    const rewritten = (interaction.output_text || '').trim().replace(/^["']|["']$/g, '').trim();
    if (!rewritten) {
      return res.status(502).json({ error: 'Could not generate a rewritten story. Please try again.' });
    }

    return res.json({ success: true, reorganizedStory: rewritten });
  } catch (error: any) {
    console.error('Error in /api/reorganize-story:', error?.message || error);
    const status = Number(error?.status) || 502;
    if (status === 429) {
      return res.status(429).json({ error: 'AI service is busy right now. Please try again in a moment.' });
    }
    if (status === 400 || status === 403) {
      return res.status(502).json({ error: 'AI key error. Please check your GEMINI_API_KEY in Settings > Secrets.' });
    }
    return res.status(502).json({ error: 'Failed to reorganize story with AI. Please try again.' });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  const staticAssetsPath = path.join(__dirname, 'public', 'assets');
  if (fs.existsSync(staticAssetsPath)) {
    app.use('/assets', express.static(staticAssetsPath, { maxAge: '365d', immutable: true }));
  }

  if (process.env.NODE_ENV === 'production') {
    app.use('/assets', express.static(path.join(__dirname, 'dist', 'assets'), { maxAge: '365d', immutable: true }));
    app.use(express.static(path.join(__dirname, 'dist'), { maxAge: '1h' }));
    app.get('*', (req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  }

  app.listen(Number(port), '0.0.0.0', () => {
    console.log(`Document India Full-Stack server running on http://0.0.0.0:${port}`);
  });
}

startServer();
