export const STATE_CITIES_MAP: Record<string, string[]> = {
  'Uttar Pradesh': [
    'Noida',
    'Greater Noida',
    'Lucknow',
    'Kanpur',
    'Agra',
    'Varanasi',
    'Prayagraj',
    'Ghaziabad',
    'Meerut',
    'Bareilly',
    'Aligarh',
    'Moradabad',
    'Gorakhpur',
    'Saharanpur',
    'Jhansi',
    'Muzaffarnagar',
    'Mathura',
    'Ayodhya',
    'Firozabad',
    'Rampur'
  ],
  'Delhi (NCT)': [
    'New Delhi',
    'Central Delhi',
    'South Delhi',
    'North Delhi',
    'East Delhi',
    'West Delhi',
    'Dwarka',
    'Rohini',
    'Connaught Place',
    'Saket',
    'Laxmi Nagar',
    'Janakpuri',
    'Karol Bagh',
    'Vasant Kunj'
  ],
  'Maharashtra': [
    'Mumbai',
    'Pune',
    'Nagpur',
    'Thane',
    'Nashik',
    'Aurangabad (Chhatrapati Sambhajinagar)',
    'Navi Mumbai',
    'Solapur',
    'Kolhapur',
    'Amravati',
    'Nanded',
    'Sangli',
    'Jalgaon',
    'Akola'
  ],
  'Karnataka': [
    'Bengaluru',
    'Mysuru',
    'Hubballi-Dharwad',
    'Mangaluru',
    'Belagavi',
    'Kalaburagi',
    'Davanagere',
    'Ballari',
    'Vijayapura',
    'Shivamogga',
    'Tumakuru',
    'Udupi'
  ],
  'Gujarat': [
    'Ahmedabad',
    'Surat',
    'Vadodara',
    'Rajkot',
    'Bhavnagar',
    'Jamnagar',
    'Gandhinagar',
    'Junagadh',
    'Anand',
    'Navsari',
    'Morbi',
    'Bharuch',
    'Vapi'
  ],
  'Haryana': [
    'Gurugram',
    'Faridabad',
    'Panipat',
    'Ambala',
    'Yamunanagar',
    'Rohtak',
    'Hisar',
    'Karnal',
    'Sonipat',
    'Panchkula',
    'Bhiwani',
    'Sirsa',
    'Bahadurgarh'
  ],
  'Rajasthan': [
    'Jaipur',
    'Jodhpur',
    'Kota',
    'Bikaner',
    'Ajmer',
    'Udaipur',
    'Bhilwara',
    'Alwar',
    'Bharatpur',
    'Sikar',
    'Pali',
    'Sri Ganganagar'
  ],
  'Madhya Pradesh': [
    'Bhopal',
    'Indore',
    'Jabalpur',
    'Gwalior',
    'Ujjain',
    'Sagar',
    'Dewas',
    'Satna',
    'Ratlam',
    'Rewa',
    'Katni',
    'Singrauli'
  ],
  'Punjab': [
    'Ludhiana',
    'Amritsar',
    'Jalandhar',
    'Patiala',
    'Bathinda',
    'Mohali (SAS Nagar)',
    'Hoshiarpur',
    'Pathankot',
    'Moga',
    'Abohar'
  ],
  'Bihar': [
    'Patna',
    'Gaya',
    'Bhagalpur',
    'Muzaffarpur',
    'Purnia',
    'Darbhanga',
    'Bihar Sharif',
    'Arrah',
    'Begusarai',
    'Katihar'
  ],
  'West Bengal': [
    'Kolkata',
    'Howrah',
    'Siliguri',
    'Durgapur',
    'Asansol',
    'Bardhaman',
    'Malda',
    'Kharagpur',
    'Haldia'
  ],
  'Tamil Nadu': [
    'Chennai',
    'Coimbatore',
    'Madurai',
    'Tiruchirappalli',
    'Salem',
    'Tirunelveli',
    'Tiruppur',
    'Erode',
    'Vellore',
    'Thoothukudi'
  ],
  'Telangana': [
    'Hyderabad',
    'Warangal',
    'Nizamabad',
    'Khammam',
    'Karimnagar',
    'Ramagundam',
    'Mahbubnagar'
  ],
  'Andhra Pradesh': [
    'Visakhapatnam',
    'Vijayawada',
    'Guntur',
    'Nellore',
    'Kurnool',
    'Rajahmundry',
    'Tirupati',
    'Kakinada'
  ],
  'Uttarakhand': [
    'Dehradun',
    'Haridwar',
    'Roorkee',
    'Haldwani',
    'Rudrapur',
    'Rishikesh',
    'Kashipur'
  ],
  'Goa': [
    'Panaji',
    'Margao',
    'Vasco da Gama',
    'Mapusa',
    'Ponda'
  ]
};

export const INDIAN_STATES_LIST = Object.keys(STATE_CITIES_MAP).concat([
  'Odisha',
  'Himachal Pradesh',
  'Jharkhand',
  'Chhattisgarh',
  'Assam',
  'Kerala',
  'All Other States / UTs'
]);

const EXTRA_CITY_STATE_ALIASES: Record<string, string> = {
  // Aliases & additional major cities across all 28 States & 8 UTs
  delhi: 'Delhi (NCT)',
  'new delhi': 'Delhi (NCT)',
  ncr: 'Delhi (NCT)',
  gurgaon: 'Haryana',
  bangalore: 'Karnataka',
  mysore: 'Karnataka',
  mangalore: 'Karnataka',
  belgaum: 'Karnataka',
  hubli: 'Karnataka',
  dharwad: 'Karnataka',
  bombay: 'Maharashtra',
  poona: 'Maharashtra',
  aurangabad: 'Maharashtra',
  'chhatrapati sambhajinagar': 'Maharashtra',
  kalyan: 'Maharashtra',
  dombivli: 'Maharashtra',
  vasai: 'Maharashtra',
  virar: 'Maharashtra',
  madras: 'Tamil Nadu',
  trichy: 'Tamil Nadu',
  tuticorin: 'Tamil Nadu',
  calcutta: 'West Bengal',
  allahabad: 'Uttar Pradesh',
  banaras: 'Uttar Pradesh',
  benares: 'Uttar Pradesh',
  faizabad: 'Uttar Pradesh',
  cawnpore: 'Uttar Pradesh',
  hapur: 'Uttar Pradesh',
  bulandshahr: 'Uttar Pradesh',
  sitapur: 'Uttar Pradesh',
  baroda: 'Gujarat',
  bhuj: 'Gujarat',
  mohali: 'Punjab',
  'sas nagar': 'Punjab',
  ferozepur: 'Punjab',
  zirakpur: 'Punjab',
  // Odisha
  bhubaneswar: 'Odisha',
  cuttack: 'Odisha',
  rourkela: 'Odisha',
  puri: 'Odisha',
  sambalpur: 'Odisha',
  berhampur: 'Odisha',
  balasore: 'Odisha',
  // Kerala
  kochi: 'Kerala',
  cochin: 'Kerala',
  thiruvananthapuram: 'Kerala',
  trivandrum: 'Kerala',
  kozhikode: 'Kerala',
  calicut: 'Kerala',
  thrissur: 'Kerala',
  kollam: 'Kerala',
  kannur: 'Kerala',
  palakkad: 'Kerala',
  alappuzha: 'Kerala',
  kottayam: 'Kerala',
  // Himachal Pradesh
  shimla: 'Himachal Pradesh',
  manali: 'Himachal Pradesh',
  dharamshala: 'Himachal Pradesh',
  solan: 'Himachal Pradesh',
  mandi: 'Himachal Pradesh',
  kullu: 'Himachal Pradesh',
  hamirpur: 'Himachal Pradesh',
  una: 'Himachal Pradesh',
  // Jharkhand
  ranchi: 'Jharkhand',
  jamshedpur: 'Jharkhand',
  dhanbad: 'Jharkhand',
  bokaro: 'Jharkhand',
  deoghar: 'Jharkhand',
  hazaribagh: 'Jharkhand',
  // Chhattisgarh
  raipur: 'Chhattisgarh',
  bilaspur: 'Chhattisgarh',
  bhilai: 'Chhattisgarh',
  durg: 'Chhattisgarh',
  korba: 'Chhattisgarh',
  // Assam & North-East
  guwahati: 'Assam',
  gauhati: 'Assam',
  silchar: 'Assam',
  dibrugarh: 'Assam',
  jorhat: 'Assam',
  tezpur: 'Assam',
  itanagar: 'Arunachal Pradesh',
  imphal: 'Manipur',
  shillong: 'Meghalaya',
  aizawl: 'Mizoram',
  kohima: 'Nagaland',
  dimapur: 'Nagaland',
  gangtok: 'Sikkim',
  agartala: 'Tripura',
  // Telangana & AP extras
  secunderabad: 'Telangana',
  vizag: 'Andhra Pradesh',
  // Union Territories
  chandigarh: 'Chandigarh',
  puducherry: 'Puducherry',
  pondicherry: 'Puducherry',
  srinagar: 'Jammu and Kashmir',
  jammu: 'Jammu and Kashmir',
  anantnag: 'Jammu and Kashmir',
  leh: 'Ladakh',
  kargil: 'Ladakh',
  'port blair': 'Andaman and Nicobar Islands',
  daman: 'Dadra and Nagar Haveli and Daman and Diu',
  diu: 'Dadra and Nagar Haveli and Daman and Diu',
  silvassa: 'Dadra and Nagar Haveli and Daman and Diu',
  kavaratti: 'Lakshadweep'
};

const CITY_TO_STATE_INDEX: Map<string, string> = (() => {
  const map = new Map<string, string>();
  for (const [state, cities] of Object.entries(STATE_CITIES_MAP)) {
    for (const city of cities) {
      const normalized = city.trim().toLowerCase();
      map.set(normalized, state);
      const base = normalized.replace(/\s*\([^)]*\)\s*/g, '').trim();
      if (base) map.set(base, state);
    }
  }
  for (const [alias, state] of Object.entries(EXTRA_CITY_STATE_ALIASES)) {
    map.set(alias.trim().toLowerCase(), state);
  }
  return map;
})();

export const ALL_SUGGESTED_INDIAN_CITIES: string[] = Array.from(
  new Set([
    ...Object.values(STATE_CITIES_MAP).flat(),
    'Bhubaneswar',
    'Cuttack',
    'Rourkela',
    'Kochi',
    'Thiruvananthapuram',
    'Kozhikode',
    'Thrissur',
    'Shimla',
    'Dharamshala',
    'Ranchi',
    'Jamshedpur',
    'Dhanbad',
    'Raipur',
    'Bilaspur',
    'Guwahati',
    'Chandigarh',
    'Puducherry',
    'Srinagar',
    'Jammu',
    'Leh',
    'Agartala',
    'Imphal',
    'Shillong',
    'Gangtok',
    'Itanagar',
    'Aizawl',
    'Kohima',
    'Port Blair'
  ])
).sort();

export function findStateByCity(cityInput: string): string | null {
  const cleaned = (cityInput || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  if (!cleaned) return null;

  const direct = CITY_TO_STATE_INDEX.get(cleaned);
  if (direct) return direct;

  // Also check if user typed "City, State" or "City - Area" -> extract first segment
  const firstSegment = cleaned.split(',')[0].trim();
  if (firstSegment && CITY_TO_STATE_INDEX.has(firstSegment)) {
    return CITY_TO_STATE_INDEX.get(firstSegment) || null;
  }

  return null;
}

