const WORD_DICTIONARY_TA = {
  ayyappa: 'ஐயப்ப',
  seva: 'சேவா',
  sangam: 'சங்கம்',
  kondal: 'கொண்டல்',
  gurusamy: 'குருசாமி',
  swami: 'சுவாமி',
  sabarimala: 'சபரிமலை',
  temple: 'கோவில்',
  trip: 'பயணம்',
  fund: 'நிதி',
  bus: 'பஸ்',
  rent: 'வாடகை',
  advance: 'முன்பணம்',
  annadanam: 'அன்னதானம்',
  food: 'உணவு',
  breakfast: 'காலை உணவு',
  lunch: 'மதிய உணவு',
  dinner: 'இரவு உணவு',
  tea: 'டீ',
  coffee: 'காபி',
  snacks: 'சிற்றுண்டி',
  water: 'தண்ணீர்',
  pooja: 'பூஜை',
  puja: 'பூஜை',
  items: 'பொருட்கள்',
  garland: 'மாலை',
  flowers: 'பூக்கள்',
  camphor: 'கற்பூரம்',
  coconut: 'தேங்காய்',
  oil: 'எண்ணெய்',
  ghee: 'நெய்',
  rice: 'அரிசி',
  milk: 'பால்',
  prasadam: 'பிரசாதம்',
  room: 'அறை',
  cottage: 'தங்குமிடம்',
  stay: 'தங்குமிடம்',
  accommodation: 'தங்குமிடம்',
  diesel: 'டீசல்',
  petrol: 'பெட்ரோல்',
  fuel: 'எரிபொருள்',
  toll: 'சுங்கச்சாவடி',
  parking: 'பார்க்கிங்',
  irumudi: 'இருமுடி',
  kit: 'பொருட்கள்',
  bag: 'பை',
  medical: 'மருத்துவம்',
  medicine: 'மருந்து',
  driver: 'ஓட்டுநர்',
  ticket: 'டிக்கெட்',
  groceries: 'மளிகை',
  vegetables: 'காய்கறிகள்',
  deva: 'தேவா',
  murugan: 'முருகன்',
  karthik: 'கார்த்திக்',
  senthil: 'செந்தில்',
  babu: 'பாபு',
  raja: 'ராஜா',
  siva: 'சிவா',
  shiva: 'சிவா',
  ravi: 'ரவி',
  mani: 'மணி',
  kumar: 'குமார்',
  kumaran: 'குமரன்',
  ramesh: 'ரமேஷ்',
  suresh: 'சுரேஷ்',
  ganesh: 'கணேஷ்',
  vijay: 'விஜய்',
  ajith: 'அஜித்',
  aravind: 'அரவிந்த்',
  prakash: 'பிரகாஷ்',
  selvam: 'செல்வம்',
  velu: 'வேலு',
  nathan: 'நாதன்',
  sundar: 'சுந்தர்',
  kannan: 'கண்ணன்',
  krishna: 'கிருஷ்ணா',
  balaji: 'பாலாஜி',
  saravanan: 'சரவணன்',
  dinesh: 'தினேஷ்',
  vignesh: 'விக்னேஷ்',
  deepak: 'தீபக்',
  anand: 'ஆனந்த்',
};

const CONSONANTS = [
  ['nch', 'ஞ்ச்'],
  ['nth', 'ந்த்'],
  ['ndr', 'ன்ட்ர்'],
  ['ng', 'ங்'],
  ['nj', 'ஞ்'],
  ['nd', 'ண்ட்'],
  ['nt', 'ன்ட்'],
  ['sh', 'ஷ்'],
  ['ch', 'ச்'],
  ['th', 'த்'],
  ['dh', 'த்'],
  ['bh', 'ப்'],
  ['ph', 'ப்'],
  ['gh', 'க்'],
  ['kh', 'க்'],
  ['zh', 'ழ்'],
  ['gn', 'க்ஞ'],
  ['k', 'க்'],
  ['g', 'க்'],
  ['c', 'ச்'],
  ['s', 'ஸ்'],
  ['j', 'ஜ்'],
  ['t', 'ட்'],
  ['d', 'ட்'],
  ['n', 'ன்'],
  ['p', 'ப்'],
  ['b', 'ப்'],
  ['m', 'ம்'],
  ['y', 'ய்'],
  ['r', 'ர்'],
  ['l', 'ல்'],
  ['v', 'வ்'],
  ['w', 'வ்'],
  ['z', 'ழ்'],
  ['h', 'ஹ்'],
  ['f', 'ஃப்'],
];

const VOWELS = [
  ['aa', { standalone: 'ஆ', sign: 'ா' }],
  ['ee', { standalone: 'ஈ', sign: 'ீ' }],
  ['ii', { standalone: 'ஈ', sign: 'ீ' }],
  ['oo', { standalone: 'ஊ', sign: 'ூ' }],
  ['uu', { standalone: 'ஊ', sign: 'ூ' }],
  ['ai', { standalone: 'ஐ', sign: 'ை' }],
  ['ae', { standalone: 'ஏ', sign: 'ே' }],
  ['au', { standalone: 'ஔ', sign: 'ௌ' }],
  ['ou', { standalone: 'ஔ', sign: 'ௌ' }],
  ['a', { standalone: 'அ', sign: '' }],
  ['i', { standalone: 'இ', sign: 'ி' }],
  ['u', { standalone: 'உ', sign: 'ு' }],
  ['e', { standalone: 'எ', sign: 'ெ' }],
  ['o', { standalone: 'ஒ', sign: 'ொ' }],
];

// Consonants whose base Unicode letter precedes the virama '்'
const BASE_FROM_PULLI = Object.fromEntries(
  CONSONANTS.map(([, pulli]) => [pulli, pulli.slice(0, -1)])
);

function matchToken(str, index, table) {
  for (const [latin, value] of table) {
    if (str.startsWith(latin, index)) {
      return [latin, value];
    }
  }
  return null;
}

function transliterateWordToTamil(rawWord) {
  const lower = rawWord.toLowerCase();
  if (WORD_DICTIONARY_TA[lower]) {
    return WORD_DICTIONARY_TA[lower];
  }

  let out = '';
  let i = 0;

  while (i < lower.length) {
    const ch = lower[i];
    if (!/[a-z]/.test(ch)) {
      out += rawWord[i];
      i += 1;
      continue;
    }

    // Handle doubled consonants like kk, pp, tt, mm, nn, ll
    if (
      i + 1 < lower.length &&
      lower[i] === lower[i + 1] &&
      !'aeiou'.includes(ch)
    ) {
      const cMatch = matchToken(lower, i, CONSONANTS);
      if (cMatch) {
        out += cMatch[1];
        i += cMatch[0].length;
        continue;
      }
    }

    const cMatch = matchToken(lower, i, CONSONANTS);
    if (cMatch) {
      const [cLatin, cPulli] = cMatch;
      i += cLatin.length;
      const vMatch = matchToken(lower, i, VOWELS);
      if (vMatch) {
        const [vLatin, vInfo] = vMatch;
        i += vLatin.length;
        // Strip trailing virama and attach vowel sign
        if (cPulli.endsWith('்')) {
          out += cPulli.slice(0, -1) + vInfo.sign;
        } else {
          out += cPulli + vInfo.sign;
        }
      } else {
        // Handle nasal assimilation (n before th/d/k/g/p/b)
        if (cLatin === 'n' && i < lower.length) {
          if (lower.startsWith('th', i) || lower.startsWith('dh', i)) {
            out += 'ந்';
            continue;
          }
          if (lower[i] === 't' || lower[i] === 'd') {
            out += 'ண்';
            continue;
          }
        }
        out += BASE_FROM_PULLI[cPulli] ? cPulli : cPulli;
      }
      continue;
    }

    const vMatch = matchToken(lower, i, VOWELS);
    if (vMatch) {
      out += vMatch[1].standalone;
      i += vMatch[0].length;
      continue;
    }

    out += rawWord[i];
    i += 1;
  }

  return out;
}

const TAMIL_TO_LATIN_BASE = {
  அ: 'a',
  ஆ: 'aa',
  இ: 'i',
  ஈ: 'ee',
  உ: 'u',
  ஊ: 'oo',
  எ: 'e',
  ஏ: 'ae',
  ஐ: 'ai',
  ஒ: 'o',
  ஓ: 'oo',
  ஔ: 'au',
  க: 'k',
  ங: 'ng',
  ச: 's',
  ஜ: 'j',
  ஞ: 'nj',
  ட: 't',
  ண: 'n',
  த: 'th',
  ந: 'n',
  ன: 'n',
  ப: 'p',
  ம: 'm',
  ய: 'y',
  ர: 'r',
  ற: 'r',
  ல: 'l',
  ள: 'l',
  ழ: 'zh',
  வ: 'v',
  ஷ: 'sh',
  ஸ: 's',
  ஹ: 'h',
};

const TAMIL_SIGNS = {
  'ா': 'a',
  'ி': 'i',
  'ீ': 'ee',
  'ு': 'u',
  'ூ': 'oo',
  'ெ': 'e',
  'ே': 'e',
  'ை': 'ai',
  'ொ': 'o',
  'ோ': 'o',
  'ௌ': 'au',
  '்': '',
};

export function hasTamilChars(text) {
  return /[\u0B80-\u0BFF]/.test(String(text || ''));
}

export function toTamilDisplay(text, explicitTa = '') {
  if (explicitTa && explicitTa.trim()) return explicitTa.trim();
  const str = String(text || '').trim();
  if (!str) return '';
  if (hasTamilChars(str)) return str;

  return str
    .split(/(\s+|[,/&+-]+)/)
    .map((part) => {
      if (!part || /^[\s,/&+-]+$/.test(part)) return part;
      return transliterateWordToTamil(part);
    })
    .join('');
}

export function toEnglishDisplay(text) {
  const str = String(text || '').trim();
  if (!str) return '';
  if (!hasTamilChars(str)) return str;

  let out = '';
  const chars = Array.from(str);
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (TAMIL_TO_LATIN_BASE[ch]) {
      const base = TAMIL_TO_LATIN_BASE[ch];
      const next = chars[i + 1];
      if (next && TAMIL_SIGNS[next] !== undefined) {
        out += base + TAMIL_SIGNS[next];
        i += 1;
      } else {
        out += `${base}a`;
      }
    } else if (TAMIL_SIGNS[ch] !== undefined) {
      out += TAMIL_SIGNS[ch];
    } else {
      out += ch;
    }
  }

  return out.replace(/\b\w/g, (m) => m.toUpperCase());
}

export function localizeUserText(text, explicitTa, lang) {
  if (lang === 'ta') {
    return toTamilDisplay(text, explicitTa);
  }
  return toEnglishDisplay(text);
}
