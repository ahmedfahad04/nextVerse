import { Surah, ArabicAyah, VerseWithTranslation, Translation, VerseRecitation, VerseRecitationResponse, ChapterRecitation, Reciter, SurahText, Tafsir, Word } from "@/types/quran";

const ALQURAN_API = "https://api.alquran.cloud/v1";
const QURAN_COM_API = "https://api.quran.com/api/v4";

export async function getSurahs(): Promise<Surah[]> {
  const res = await fetch(`${ALQURAN_API}/surah`);
  const data = await res.json();
  if (data.code === 200) {
    return data.data;
  }
  throw new Error("Failed to fetch surahs");
}

export async function getArabicAyah(
  surah: number,
  ayah: number
): Promise<ArabicAyah> {
  const res = await fetch(`${ALQURAN_API}/ayah/${surah}:${ayah}/ar.alafasy`);
  const data = await res.json();
  if (data.code === 200) {
    return data.data;
  }
  throw new Error("Failed to fetch Arabic ayah");
}

export async function getTranslations(
  surah: number,
  ayah: number,
  translationIds: number[] = [161, 20]
): Promise<VerseWithTranslation | null> {
  const ids = translationIds.join(",");
  const res = await fetch(
    `${QURAN_COM_API}/verses/by_key/${surah}:${ayah}?translations=${ids}`
  );
  const data = await res.json();
  return data.verse || null;
}

export async function getAyahData(
  surah: number,
  ayah: number,
  translationIds: number[] = [161, 20]
): Promise<{
  arabic: ArabicAyah;
  translations: Translation[];
} | null> {
  try {
    const [arabic, verseData] = await Promise.all([
      getArabicAyah(surah, ayah),
      getTranslations(surah, ayah, translationIds),
    ]);

    return {
      arabic,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      translations: (verseData as any)?.translations || [],
    };
  } catch {
    return null;
  }
}

// Audio API Functions

/**
 * Get all available reciters from Quran.com API
 */
export async function getReciters(): Promise<Reciter[]> {
  try {
    const res = await fetch(`${QURAN_COM_API}/resources/recitations`);
    const data = await res.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data.recitations || []).map((reciter: any) => ({
      id: reciter.id,
      name: reciter.name,
      englishName: reciter.english_name || reciter.name || `Reciter ${reciter.id}`,
      format: reciter.format || "mp3",
      style: reciter.style,
    }));
  } catch (error) {
    console.error("Error fetching reciters:", error);
    // Return default reciters in case of error
    return [
      {
        id: 4,
        name: "مشاري بن راشد العفاسي",
        englishName: "Al-Afasy",
        format: "mp3",
      },
    ];
  }
}

/**
 * Get chapter audio recitation for a specific reciter
 * Default reciter: Al-Afasy (reciterId: 4)
 */
export async function getChapterRecitation(
  chapterId: number,
  reciterId: number = 4
): Promise<ChapterRecitation | null> {
  try {
    const res = await fetch(
      `${QURAN_COM_API}/chapter_recitations/${chapterId}?recitation_id=${reciterId}`
    );
    const data = await res.json();
    if (data.chapter_recitation) {
      return {
        id: data.chapter_recitation.id,
        chapterId: data.chapter_recitation.chapter_id,
        fileSize: data.chapter_recitation.file_size,
        format: data.chapter_recitation.format,
        audioUrl: data.chapter_recitation.audio_url,
        duration: data.chapter_recitation.duration,
        reciterId,
      };
    }
    return null;
  } catch (error) {
    console.error("Error fetching chapter recitation:", error);
    return null;
  }
}

/**
 * Get verse audio URL - uses direct audio URL from Quran.com
 * Default reciter: Al-Afasy (reciterId: 4)
 */
export async function getVerseAudioUrl(
  surah: number,
  ayah: number,
  reciterId: number = 4
): Promise<string | null> {
  try {
    // Format: https://audio.quran.com/[reciter]/[surah]_[ayah].mp3
    // Common reciters:
    // 4 = Al-Afasy
    // 1 = Abdullah al-Juhany
    // 5 = Abdul Basit Abdul Samad
    // 7 = Abdul Rahman As-Sudais
    const surahStr = String(surah).padStart(3, "0");
    const ayahStr = String(ayah).padStart(3, "0");
    
    // Map reciter IDs to audio names
    const reciterMap: { [key: number]: string } = {
      1: "abdul_basit_murattal",
      2: "abdul_basit_mujawwad",
      3: "abdul_wadud_hanif",
      4: "alafasy",
      5: "al_aydarous",
      6: "al_husary_mujawwad",
      7: "al_minshawi_murattal",
    };

    const reciterName = reciterMap[reciterId] || "alafasy";
    const audioUrl = `https://audio.quran.com/${reciterName}/${surahStr}_${ayahStr}.mp3`;

    return audioUrl;
  } catch (error) {
    console.error("Error constructing verse audio URL:", error);
    return null;
  }
}

/**
 * Get verse-by-verse audio recitations for a specific chapter
 * Default reciter: Al-Afasy (reciterId: 4)
 */
export async function getVerseRecitationsByChapter(
  chapterId: number,
  reciterId: number = 4
): Promise<VerseRecitationResponse> {
  try {
    const res = await fetch(
      `${QURAN_COM_API}/verse_recitations?chapter_number=${chapterId}&recitation_id=${reciterId}`
    );
    const data = await res.json();
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const audioFiles: VerseRecitation[] = (data.verse_recitations || []).map((item: any) => ({
      verseKey: item.verse_key,
      url: item.url,
      id: item.id,
      chapterId: item.chapter_id,
      format: item.format,
      duration: item.duration,
      segments: item.segments,
    }));

    return {
      audioFiles,
      pagination: data.pagination,
    };
  } catch (error) {
    console.error("Error fetching verse recitations by chapter:", error);
    return { audioFiles: [] };
  }
}

/**
 * Get verse audio recitation by verse key
 * Default reciter: Al-Afasy (reciterId: 4)
 */
export async function getVerseRecitationByKey(
  verseKey: string,
  reciterId: number = 4
): Promise<VerseRecitation | null> {
  try {
    const edition = reciterId === 4 ? "ar.alafasy" : "ar.alafasy";
    const res = await fetch(
      `${ALQURAN_API}/ayah/${verseKey}/${edition}`
    );
    const data = await res.json();

    if (data.code === 200 && data.data?.audio) {
      return {
        verseKey,
        url: data.data.audio,
        format: "mp3",
      };
    }

    return null;
  } catch (error) {
    console.error("Error fetching verse recitation by key:", error);
    return null;
  }
}

// Whole-surah text, used for recall and connected reading

const surahTextCache = new Map<string, Promise<SurahText>>();

async function getJson(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed (${res.status}): ${url}`);
  return res.json();
}

async function fetchSurahText(surah: number): Promise<SurahText> {
  const [arabic, bengali] = await Promise.all([
    getJson(`${ALQURAN_API}/surah/${surah}/quran-uthmani`),
    // The Arabic is still useful if only the translation is unavailable.
    getJson(`${QURAN_COM_API}/quran/translations/161?chapter_number=${surah}`).catch(
      () => null,
    ),
  ]);
  const translations: Translation[] = bengali?.translations ?? [];
  const ayahs: Array<{ numberInSurah: number; text: string }> =
    arabic.data.ayahs;

  // The API prefixes ayah 1 with the Bismillah, which is only an ayah of its
  // own in Al-Fatihah and is absent from At-Tawbah.
  let bismillah: string | null = null;
  const result = ayahs.map((ayah, index) => {
    let text = ayah.text.replace(/\uFEFF/g, "").trim();
    if (index === 0 && surah !== 1 && surah !== 9) {
      const words = text.split(/\s+/);
      bismillah = words.slice(0, 4).join(" ");
      text = words.slice(4).join(" ");
    }
    return {
      number: ayah.numberInSurah,
      text,
      bengali: translations[index] ? htmlToParagraphs(translations[index].text).join(" ") : null,
    };
  });
  return { surah, bismillah, ayahs: result };
}

export function getSurahText(surah: number): Promise<SurahText> {
  return cached(surahTextCache, String(surah), () => fetchSurahText(surah));
}

/** Plain-text paragraphs from API HTML, so no remote markup is ever injected. */
function htmlToParagraphs(html: string): string[] {
  const spaced = html
    .replace(/<sup[^>]*>.*?<\/sup>/gi, "")
    .replace(/<br\s*\/?>|<\/(p|div|li|h\d)>/gi, "\n");
  const text = new DOMParser().parseFromString(spaced, "text/html").body.textContent ?? "";
  return text.split("\n").map((line) => line.trim()).filter(Boolean);
}

/**
 * Bangla tafsirs on Quran.com. Fathul Majid (381) is left out because the API
 * returns empty text for most of its ayahs.
 */
export const BANGLA_TAFSIRS = [
  { id: 166, name: "তাফসীর আবু বকর যাকারিয়া", english: "Tafsir Abu Bakr Zakaria" },
  { id: 164, name: "তাফসীর ইবনে কাসীর", english: "Tafsir Ibn Kathir" },
  { id: 165, name: "তাফসীর আহসানুল বায়ান", english: "Tafsir Ahsanul Bayaan" },
];

const tafsirCache = new Map<string, Promise<Tafsir>>();
const wordCache = new Map<string, Promise<Word[]>>();
const audioCache = new Map<string, Promise<string[]>>();

/** Share one request per key, and forget it if it fails so a retry can work. */
function cached<T>(cache: Map<string, Promise<T>>, key: string, load: () => Promise<T>) {
  let request = cache.get(key);
  if (!request) {
    request = load();
    cache.set(key, request);
    request.catch(() => cache.delete(key));
  }
  return request;
}

/** Tafsir of one ayah. Some entries explain several ayahs; `ayahs` lists them all. */
export function getTafsir(tafsirId: number, surah: number, ayah: number): Promise<Tafsir> {
  return cached(tafsirCache, `${tafsirId}/${surah}:${ayah}`, async () => {
    const { tafsir } = await getJson(
      `${QURAN_COM_API}/tafsirs/${tafsirId}/by_ayah/${surah}:${ayah}`,
    );
    const ayahs = Object.keys(tafsir.verses ?? {})
      .map((key) => Number(key.split(":")[1]))
      .sort((a, b) => a - b);
    return {
      ayahs: ayahs.length ? ayahs : [ayah],
      paragraphs: htmlToParagraphs(tafsir.text ?? ""),
    };
  });
}

export type WordLanguage = "bn" | "en";

export function getWords(surah: number, ayah: number, language: WordLanguage): Promise<Word[]> {
  return cached(wordCache, `${language}/${surah}:${ayah}`, async () => {
    const { verse } = await getJson(
      `${QURAN_COM_API}/verses/by_key/${surah}:${ayah}?language=${language}&words=true&word_fields=text_uthmani`,
    );
    const words: Array<{
      char_type_name: string;
      text_uthmani: string;
      translation: { text: string | null };
    }> = verse.words;
    return words
      .filter((w) => w.char_type_name === "word")
      .map((w) => ({
        arabic: w.text_uthmani,
        // Quotes that open on one word and close on another read as noise here.
        meaning: (w.translation.text ?? "").replace(/["“”]/g, "").trim(),
      }));
  });
}

/** Qaris with ayah-by-ayah audio for the whole Quran (Quran.com recitation IDs) */
export const RECITERS = [
  { id: 7, name: "Mishari Rashid al-Afasy" },
  { id: 2, name: "AbdulBaset AbdulSamad (Murattal)" },
  { id: 1, name: "AbdulBaset AbdulSamad (Mujawwad)" },
  { id: 3, name: "Abdur-Rahman as-Sudais" },
  { id: 4, name: "Abu Bakr al-Shatri" },
  { id: 5, name: "Hani ar-Rifai" },
  { id: 6, name: "Mahmoud Khalil al-Husary" },
  { id: 12, name: "Mahmoud Khalil al-Husary (Muallim, for learning)" },
  { id: 9, name: "Mohamed Siddiq al-Minshawi (Murattal)" },
  { id: 8, name: "Mohamed Siddiq al-Minshawi (Mujawwad)" },
  { id: 11, name: "Mohamed al-Tablawi" },
  { id: 10, name: "Saud ash-Shuraym" },
];

export async function getAyahAudio(
  surah: number,
  ayah: number,
  reciterId: number,
): Promise<string> {
  const urls = await cached(audioCache, `${reciterId}/${surah}`, async () => {
    const { audio_files } = await getJson(
      `${QURAN_COM_API}/recitations/${reciterId}/by_chapter/${surah}?per_page=300`,
    );
    const files: Array<{ verse_key: string; url: string }> = audio_files;
    const byAyah: string[] = [];
    for (const { verse_key, url } of files) {
      byAyah[Number(verse_key.split(":")[1])] = url.startsWith("//")
        ? `https:${url}`
        : `https://verses.quran.com/${url}`;
    }
    return byAyah;
  });
  if (!urls[ayah]) throw new Error(`No audio for ${surah}:${ayah}`);
  return urls[ayah];
}
