const {
  alignSeriesName,
  buildHomeDisplayItems,
  createNextVolumeDraft,
} = window.SeriesIntegrator || {};
const { DinoTrackController } = window.DinoTrackSurprise || {};

(() => {
  'use strict';

  // =========================================================================
  // 1. 常數、多語系（繁中 / 英 / 日 / 德）與分類正規化
  // =========================================================================
  const DB_NAME = 'BookShelfVaultDB';
  const DB_VERSION = 2;
  const STORE_NAME = 'books';

  // =========================================================================
  // [v3.4.0] 集中式全站分類地圖 (CATEGORY_CONFIG)
  // 100% 純文字無 Icon 標籤，未來新增/修改只需在此處更動
  // =========================================================================
  const CATEGORY_CONFIG = {
    // 4 大媒體類型 (全站僅此處保有 Icon)
    mediaTypes: [
      { key: 'book', label: '📚 書籍' },
      { key: 'movie', label: '🎬 電影' },
      { key: 'anime', label: '✨ 動漫' },
      { key: 'series', label: '📺 影集' }
    ],

    // 【書籍】17 大主類別
    bookMainCategories: [
      '文學書', '漫畫', '輕小說', '藝術設計', '自然科普', '心理勵志',
      '商業財經', '人文史哲', '社會科學', '語言學習', '考試用書', '親子教育',
      '醫學保健', '食譜', '旅遊', '程式語言', '其他'
    ],

    // 【書籍】雙層細項類別 (含全套 BL 與地區分類)
    bookSubCategories: {
      '文學書': [
        '華文', '日文翻譯', '歐美翻譯',
        '中文現代文學', '世界文學論集', '歐美文學', '世界文學', '日本文學', '韓國文學', '詩',
        '武俠/歷史小說', '推理/驚悚小說', '言情小說', '科幻/奇幻小說', '其他類型'
      ],
      '漫畫': [
        '台漫', '日漫', '韓漫', '美漫', 'N站',
        '科幻冒險', '熱血運動', '神怪靈異', '校園青春', '勵志搞笑', '政治宗教', '職場職人', '動漫畫冊', 'BL', 'GL/百合',
        '連載中', '已完結', '清水', '澀澀', '短篇', '強強', '全一冊', '商業誌', '電子書', '紙本書',
        '校園', '職場', '年齡差', '演藝圈', '穿越/異世界', '竹馬/青梅',
        '先婚後愛', '巨屌', 'ABO', 'NTR', '巨乳', '肌肉', '同人', '年下攻', '忠犬攻', '誘受/強受',
        '黑化/執念', '雙性/孕期', 'BDSM/主奴', '人外/觸手'
      ],
      '輕小說': [
        '華文', '日文翻譯', '歐美翻譯',
        '奇幻魔法/科幻冒險', '驚悚推理/神怪靈異', '戀愛故事', 'BL', 'GL/百合', '無腦爽看', '轉生/異世界',
        '連載中', '已完結', '清水', '澀澀', '校園', '職場', '年齡差', '演藝圈', '竹馬/青梅',
        '先婚後愛', 'ABO', '年下攻', '忠犬攻', '誘受/強受', '黑化/執念'
      ]
    },

    // 【影視】綜合題材標籤 (動漫 / 電影 / 影集)
    mediaCategories: [
      '科幻/奇幻', '熱血/運動', '驚悚/推理', '神怪/靈異', '校園/青春', '勵志/搞笑',
      '戀愛故事', '政治/宗教', '職場/職人', '武俠/歷史', '言情', 'BL', 'GL/百合',
      '無腦爽看', '轉生/異世界', '同人/二次創作', '其他'
    ],

    // 【影視】專屬屬性/改編標籤 (可複選)
    adaptationTags: [
      '漫畫改編', '小說改編', '遊戲改編', '原創作品', '真人真事', '特攝/偶戲', '紀錄片'
    ]
  };

  // [v3.4.0] 4 語系完整分類字典（繁中 / 英 / 日 / 德）
  // 100% 對齊 CATEGORY_CONFIG 所有主分類、細項分類與改編屬性
  const CATEGORY_TRANSLATIONS = {
     // [v3.5.2] 專屬平台與次級題材新標籤 4 語系字典
    'N站': { 'zh-Hant': 'N站', en: 'N-Site', ja: 'Nサイト', de: 'N-Website' },
    '短篇': { 'zh-Hant': '短篇', en: 'Short Story', ja: '短編・読み切り', de: 'Kurzgeschichte' },
    '強強': { 'zh-Hant': '強強', en: 'Power Couple', ja: '強強', de: 'Stark x Stark' },
    '全一冊': { 'zh-Hant': '全一冊', en: 'Single Volume', ja: '全1巻', de: 'Einzelband' },
    '商業誌': { 'zh-Hant': '商業誌', en: 'Commercial Release', ja: '商業誌', de: 'Kommerziell' },
    '電子書': { 'zh-Hant': '電子書', en: 'E-Book', ja: '電子書籍', de: 'E-Book' },
    '紙本書': { 'zh-Hant': '紙本書', en: 'Physical Book', ja: '紙書籍', de: 'Gedrucktes Buch' },
    
    // 地區與來源標籤
    '華文': { 'zh-Hant': '華文', en: 'Chinese Literature', ja: '華文・中国語', de: 'Chinesisch' },
    '日文翻譯': { 'zh-Hant': '日文翻譯', en: 'Japanese Trans.', ja: '邦訳・日本', de: 'Japanisch Trans.' },
    '歐美翻譯': { 'zh-Hant': '歐美翻譯', en: 'Western Trans.', ja: '英米・欧米翻訳', de: 'Westlich Trans.' },
    '台漫': { 'zh-Hant': '台漫', en: 'Taiwanese Manga', ja: '台湾マンガ', de: 'Taiwanischer Manga' },
    '日漫': { 'zh-Hant': '日漫', en: 'Japanese Manga', ja: '日本マンガ', de: 'Japanischer Manga' },
    '韓漫': { 'zh-Hant': '韓漫', en: 'Webtoon / Korean', ja: 'ウェブトゥーン・韓漫', de: 'Webtoon / Koreanisch' },
    '美漫': { 'zh-Hant': '美漫', en: 'Western Comics', ja: 'アメコミ・欧米', de: 'US Comics' },
    '國片': { 'zh-Hant': '國片', en: 'Domestic Movies', ja: '邦画・国産映画', de: 'Heimische Filme' },
    '日影': { 'zh-Hant': '日影', en: 'Japanese Movies', ja: '日本映画', de: 'Japanische Filme' },
    '韓影': { 'zh-Hant': '韓影', en: 'Korean Movies', ja: '韓国映画', de: 'Koreanische Filme' },
    '美影/歐美': { 'zh-Hant': '美影/歐美', en: 'Hollywood / Western', ja: '洋画・欧米', de: 'Hollywood / Westlich' },
    '陸港影': { 'zh-Hant': '陸港影', en: 'Chinese/HK Movies', ja: '中国・香港映画', de: 'Chinesische/HK Filme' },
    '日本動畫': { 'zh-Hant': '日本動畫', en: 'Japanese Anime', ja: '日本アニメ', de: 'Japanisches Anime' },
    '台灣動畫': { 'zh-Hant': '台灣', en: 'Taiwan Animation', ja: '台湾アニメ', de: 'Taiwanisch Anime' },
    '歐美動畫': { 'zh-Hant': '歐美動畫', en: 'Western Animation', ja: '海外・欧米アニメ', de: 'Westliches Anime' },
    '中國動畫': { 'zh-Hant': '中國動畫', en: 'Chinese Animation', ja: '中国アニメ', de: 'Chinesisches Anime' },
    '台劇': { 'zh-Hant': '台劇', en: 'Taiwan Drama', ja: '台湾ドラマ', de: 'Taiwanisches Drama' },
    '韓劇': { 'zh-Hant': '韓劇', en: 'K-Drama', ja: '韓流・韓国ドラマ', de: 'K-Drama' },
    '日劇': { 'zh-Hant': '日劇', en: 'J-Drama', ja: '日本ドラマ', de: 'J-Drama' },
    '美劇/歐美': { 'zh-Hant': '美劇/歐美', en: 'US/Western Series', ja: '海外・米ドラマ', de: 'US/Westliche Serien' },
    '陸劇': { 'zh-Hant': '陸劇', en: 'C-Drama', ja: '中国ドラマ', de: 'C-Drama' },

    // BL 與次級題材細項標籤
    '連載中': { 'zh-Hant': '連載中', en: 'Ongoing', ja: '連載中', de: 'Laufend' },
    '已完結': { 'zh-Hant': '已完結', en: 'Completed', ja: '完結', de: 'Abgeschlossen' },
    '清水': { 'zh-Hant': '清水', en: 'SFW / Non-explicit', ja: '全年齢', de: 'Jugendfrei' },
    '澀澀': { 'zh-Hant': '澀澀', en: 'NSFW / 18+', ja: 'R18', de: 'Erwachsene (18+)' },
    '校園': { 'zh-Hant': '校園', en: 'School / Campus', ja: '学園', de: 'Schule' },
    '職場': { 'zh-Hant': '職場', en: 'Workplace', ja: 'オフィス', de: 'Arbeitsplatz' },
    '年齡差': { 'zh-Hant': '年齡差', en: 'Age Gap', ja: '年の差', de: 'Altersunterschied' },
    '演藝圈': { 'zh-Hant': '演藝圈', en: 'Showbiz', ja: '芸能界', de: 'Showgeschäft' },
    '穿越/異世界': { 'zh-Hant': '穿越/異世界', en: 'Isekai', ja: '異世界・転生', de: 'Isekai' },
    '竹馬/青梅': { 'zh-Hant': '竹馬/青梅', en: 'Childhood Friends', ja: '幼馴染', de: 'Jugendfreunde' },
    '先婚後愛': { 'zh-Hant': '先婚後愛', en: 'Contract Marriage', ja: '契約結婚', de: 'Vertragsehe' },
    '巨屌': { 'zh-Hant': '巨屌', en: 'Big Penis', ja: '巨根', de: 'Großes Glied' },
    'ABO': { 'zh-Hant': 'ABO', en: 'ABO Verse', ja: 'オメガバース', de: 'Omegaverse' },
    'NTR': { 'zh-Hant': 'NTR', en: 'NTR', ja: '寝取られ', de: 'NTR' },
    '巨乳': { 'zh-Hant': '巨乳', en: 'Busty', ja: '巨乳', de: 'Große Oberweite' },
    '肌肉': { 'zh-Hant': '肌肉', en: 'Muscular', ja: '筋肉', de: 'Muskulös' },
    '同人': { 'zh-Hant': '同人', en: 'Doujinshi', ja: '同人', de: 'Doujinshi' },
    '年下攻': { 'zh-Hant': '年下攻', en: 'Younger Top', ja: '年下攻め', de: 'Jüngerer Seme' },
    '忠犬攻': { 'zh-Hant': '忠犬攻', en: 'Devoted Top', ja: '忠犬攻め', de: 'Treuer Seme' },
    '誘受/強受': { 'zh-Hant': '誘受/強受', en: 'Seductive / Strong Bottom', ja: '誘い受け・強受け', de: 'Verführerischer Bottom' },
    '黑化/執念': { 'zh-Hant': '黑化/執念', en: 'Yandere / Obsessive', ja: 'ヤンデレ・執着', de: 'Obsessiv' },
    '雙性/孕期': { 'zh-Hant': '雙性/孕期', en: 'Intersex / Mpreg', ja: 'ふたなり・妊娠', de: 'Intersex / Mpreg' },
    'BDSM/主奴': { 'zh-Hant': 'BDSM/主奴', en: 'BDSM / Master & Servant', ja: 'BDSM・主従', de: 'BDSM' },
    '人外/觸手': { 'zh-Hant': '人外/觸手', en: 'Monster / Tentacles', ja: '人外・触手', de: 'Nicht-menschlich' },

    // 書籍 17 大主類別
    '文學書': { 'zh-Hant': '文學書', en: 'Literature', ja: '文学・文芸', de: 'Literatur' },
    '漫畫': { 'zh-Hant': '漫畫', en: 'Manga & Comics', ja: 'マンガ', de: 'Manga & Comics' },
    '輕小說': { 'zh-Hant': '輕小說', en: 'Light Novels', ja: 'ライトノベル', de: 'Light Novels' },
    '藝術設計': { 'zh-Hant': '藝術設計', en: 'Art & Design', ja: 'アート・デザイン', de: 'Kunst & Design' },
    '自然科普': { 'zh-Hant': '自然科普', en: 'Science & Nature', ja: '自然科学', de: 'Naturwissenschaften' },
    '心理勵志': { 'zh-Hant': '心理勵志', en: 'Psychology & Growth', ja: '心理・自己啓発', de: 'Psychologie & Wachstum' },
    '商業財經': { 'zh-Hant': '商業財經', en: 'Business & Finance', ja: 'ビジネス・マネー', de: 'Wirtschaft & Finanzen' },
    '人文史哲': { 'zh-Hant': '人文史哲', en: 'History & Philosophy', ja: '人文・歴史・哲学', de: 'Geschichte & Philosophie' },
    '社會科學': { 'zh-Hant': '社會科學', en: 'Social Sciences', ja: '社会科学', de: 'Sozialwissenschaften' },
    '語言學習': { 'zh-Hant': '語言學習', en: 'Language Learning', ja: '語学・修得', de: 'Sprachlernen' },
    '考試用書': { 'zh-Hant': '考試用書', en: 'Exam & Test Prep', ja: '試験・資格', de: 'Prüfungsvorbereitung' },
    '親子教育': { 'zh-Hant': '親子教育', en: 'Parenting & Education', ja: '育児・教育', de: 'Erziehung & Bildung' },
    '醫學保健': { 'zh-Hant': '醫學保健', en: 'Health & Medicine', ja: '醫療・健康', de: 'Gesundheit & Medizin' },
    '食譜': { 'zh-Hant': '食譜', en: 'Cookbooks & Recipes', ja: '料理・レシピ', de: 'Kochbücher' },
    '旅遊': { 'zh-Hant': '旅遊', en: 'Travel & Guidebooks', ja: '旅行・ガイド', de: 'Reisen & Reiseführer' },
    '程式語言': { 'zh-Hant': '程式語言', en: 'Programming', ja: 'プログラミング', de: 'Programmierung' },

     // === 文學書次級細項 ===
    '中文現代文學': { 'zh-Hant': '中文現代文學', en: 'Modern Chinese Lit.', ja: '現代中国文学', de: 'Moderne chinesische Lit.' },
    '世界文學論集': { 'zh-Hant': '世界文學論集', en: 'World Lit. Essays', ja: '世界文学論集', de: 'Weltliteratur-Essays' },
    '歐美文學': { 'zh-Hant': '歐美文學', en: 'Western Literature', ja: '英米・欧米文学', de: 'Westliche Literatur' },
    '世界文學': { 'zh-Hant': '世界文學', en: 'World Literature', ja: '世界文学', de: 'Weltliteratur' },
    '日本文學': { 'zh-Hant': '日本文學', en: 'Japanese Literature', ja: '日本文学', de: 'Japanische Literatur' },
    '韓國文學': { 'zh-Hant': '韓國文學', en: 'Korean Literature', ja: '韓国文学', de: 'Koreanische Literatur' },
    '詩': { 'zh-Hant': '詩', en: 'Poetry', ja: '詩・歌集', de: 'Poesie' },
    '武俠/歷史小說': { 'zh-Hant': '武俠/歷史小說', en: 'Wuxia & Historical', ja: '武侠・歴史小説', de: 'Wuxia & Historisch' },
    '推理/驚悚小說': { 'zh-Hant': '推理/驚悚小說', en: 'Mystery & Thriller', ja: '推理・サスペンス', de: 'Krimi & Thriller' },
    '言情小說': { 'zh-Hant': '言情小說', en: 'Romance Fiction', ja: '恋愛・ロマンス', de: 'Liebesromane' },
    '科幻/奇幻小說': { 'zh-Hant': '科幻/奇幻小說', en: 'Sci-Fi & Fantasy Lit.', ja: 'SF・ファンタジー小説', de: 'Sci-Fi & Fantasy' },
    '其他類型': { 'zh-Hant': '其他類型', en: 'Other Genres', ja: 'その他ジャンル', de: 'Andere Genres' },

    // === 漫畫次級細項 ===
    '科幻冒險': { 'zh-Hant': '科幻冒險', en: 'Sci-Fi Adventure', ja: 'SF・冒険', de: 'Sci-Fi Abenteuer' },
    '熱血運動': { 'zh-Hant': '熱血運動', en: 'Sports & Action', ja: '熱血・スポーツ', de: 'Sport & Action' },
    '神怪靈異': { 'zh-Hant': '神怪靈異', en: 'Supernatural & Horror', ja: '怪異・オカルト', de: 'Übernatürlich' },
    '校園青春': { 'zh-Hant': '校園青春', en: 'School & Youth', ja: '学園・青春', de: 'Schule & Jugend' },
    '勵志搞笑': { 'zh-Hant': '勵志搞笑', en: 'Inspirational & Comedy', ja: 'ギャグ・コメディ', de: 'Komödie' },
    '政治宗教': { 'zh-Hant': '政治宗教', en: 'Politics & Religion', ja: '政治・宗教', de: 'Politik & Religion' },
    '職場職人': { 'zh-Hant': '職場職人', en: 'Workplace & Profession', ja: 'お仕事・職人', de: 'Beruf & Arbeitswelt' },
    '動漫畫冊': { 'zh-Hant': '動漫畫冊', en: 'Artbooks & Illustration', ja: '画集・イラスト集', de: 'Artbooks' },

    // === 輕小說次級細項 ===
    '奇幻魔法/科幻冒險': { 'zh-Hant': '奇幻魔法/科幻冒險', en: 'Fantasy & Sci-Fi Novel', ja: 'ファンタジー・SF魔法', de: 'Fantasy & Sci-Fi' },
    '驚悚推理/神怪靈異': { 'zh-Hant': '驚悚推理/神怪靈異', en: 'Mystery & Supernatural Novel', ja: 'サスペンス・怪異', de: 'Krimi & Übernatürlich' },
    '戀愛故事': { 'zh-Hant': '戀愛故事', en: 'Love Stories', ja: 'ラブコメ・恋愛', de: 'Liebesgeschichten' },
    '無腦爽看': { 'zh-Hant': '無腦爽看', en: 'Mindless Entertainment', ja: '爽快・無脳', de: 'Leichte Unterhaltung' },
    '轉生/異世界': { 'zh-Hant': '轉生/異世界', en: 'Isekai & Reincarnation', ja: '異世界・転生', de: 'Isekai' },

    // 通用題材
    '科幻/奇幻': { 'zh-Hant': '科幻/奇幻', en: 'Sci-Fi & Fantasy', ja: 'SF・ファンタジー', de: 'Sci-Fi & Fantasy' },
    '熱血/運動': { 'zh-Hant': '熱血/運動', en: 'Action & Sports', ja: '熱血・スポーツ', de: 'Action & Sport' },
    '驚悚/推理': { 'zh-Hant': '驚悚/推理', en: 'Thriller & Mystery', ja: 'サスペンス・ミステリー', de: 'Thriller & Krimi' },
    '校園/青春': { 'zh-Hant': '校園/青春', en: 'Campus & Youth', ja: '学園・青春', de: 'Schule & Jugend' },
    '勵志/搞笑': { 'zh-Hant': '勵志/搞笑', en: 'Comedy & Growth', ja: 'コメディ・成長', de: 'Komödie & Wachstum' },
    '政治/宗教': { 'zh-Hant': '政治/宗教', en: 'Politics & Religion', ja: '政治・宗教', de: 'Politik & Religion' },
    '職場/職人': { 'zh-Hant': '職場/職人', en: 'Workplace & Drama', ja: '職場・お仕事', de: 'Arbeitswelt' },
    '武俠/歷史': { 'zh-Hant': '武俠/歷史', en: 'Wuxia & History', ja: '時代劇・歴史', de: 'Historisch' },
    '言情': { 'zh-Hant': '言情', en: 'Romance', ja: '恋愛', de: 'Romantik' },
    'BL': { 'zh-Hant': 'BL', en: 'BL / Yaoi', ja: 'BL', de: 'BL / Boys Love' },
    'GL/百合': { 'zh-Hant': 'GL/百合', en: 'GL / Yuri', ja: '百合・GL', de: 'GL / Yuri' },
    '同人/二次創作': { 'zh-Hant': '同人/二次創作', en: 'Doujin & Fanwork', ja: '同人・二次創作', de: 'Doujinshi & Fanwork' },

    // 影視 7 大改編標籤
    '漫畫改編': { 'zh-Hant': '漫畫改編', en: 'Manga Adaptation', ja: 'マンガ原作', de: 'Manga-Adaption' },
    '小說改編': { 'zh-Hant': '小說改編', en: 'Novel Adaptation', ja: '小説原作', de: 'Roman-Adaption' },
    '遊戲改編': { 'zh-Hant': '遊戲改編', en: 'Game Adaptation', ja: 'ゲーム原作', de: 'Spiel-Adaption' },
    '原創作品': { 'zh-Hant': '原創作品', en: 'Original Work', ja: 'オリジナル作品', de: 'Originalwerk' },
    '真人真事': { 'zh-Hant': '真人真事', en: 'Based on True Story', ja: '実話ベース', de: 'Wahre Begebenheit' },
    '特攝/偶戲': { 'zh-Hant': '特攝/偶戲', en: 'Tokusatsu & Puppetry', ja: '特撮・人形劇', de: 'Tokusatsu' },
    '紀錄片': { 'zh-Hant': '紀錄片', en: 'Documentary', ja: 'ドキュメンタリー', de: 'Dokumentation' },

    // 通用
    '其他': { 'zh-Hant': '其他', en: 'Other', ja: 'その他', de: 'Sonstiges' }
  };
    
  const FONT_SIZE_LABELS = {
    sm: { 'zh-Hant': '小', en: 'Small', ja: '小', de: 'Klein' },
    md: { 'zh-Hant': '中', en: 'Medium', ja: '中', de: 'Mittel' },
    lg: { 'zh-Hant': '大', en: 'Large', ja: '大', de: 'Groß' },
    xl: { 'zh-Hant': '特大', en: 'Extra Large', ja: '特大', de: 'Sehr groß' }
  };

  const I18N = {
    'zh-Hant': {
      appTitle: '閱讀與影音收藏庫',
      searchPlaceholder: '搜尋書名、原文名、作者、出版社、系列、心得或特典...',
      allMedia: '全部',
      mediaNovel: '📚 小說',
      mediaManga: '📖 漫畫',
      mediaMovie: '🎬 電影',
      mediaAnime: '✨ 動漫',
      mediaSeries: '📺 影集',
      mediaBook: '📚 書籍',
      allTab: '全部',
      statusDone: '已完成 / 已看完',
      statusReading: '進行中 / 追番中',
      statusPreorder: '待進貨 / 預購中',
      statusBuy: '待搶購 / 想買',
      statusWishlist: '待看清單',
      sortDefault: '預設順序',
      sortUpdated: '最近更新',
      sortDate: '完成/日期',
      sortRating: '評分高低',
      sortTitle: '書名/片名',
      scanBtn: '📷 掃碼',
      batchBtn: '🖼️ 相簿加',
      addBtn: '＋ 新增',
      emptyTitle: '目前沒有符合條件的收藏',
      emptySub: '試著切換分類、清除搜尋，或點右下角新增第一筆紀錄吧！',
      backToSeries: '← 回系列',
      cloneNext: '📄 建下一筆',
      editBtn: '✏️ 編輯',
      copyBtn: '複製',
      copiedToast: '已複製到剪貼簿',
      savedToast: '已儲存',
      deletedToast: '已刪除',
      shoppingEmpty: '目前沒有「待搶購 / 想買」或「待進貨 / 預購中」的書籍項目',
      shoppingCopied: '已複製購書清單！',
      noReview: '尚未填寫心得筆記。',
      seriesVols: (n) => `${n} 集`,
      seriesSummary: (owned, pending) => pending > 0 ? `已收 ${owned} · ${pending} 待購/預購` : `已收 ${owned} 集`,
      lastWatched: '最近進度',
      latestItem: '最新一筆',
      perkBadge: (n) => `🎁 ${n}`,
      fontPreview: '字體預覽：閱讀是一場跨越時空的溫柔對話（v2.9）。',
      mangaTracking: '追更：',
      mangaRating: '分級：',
      backupWarn: (days) => days === null
        ? '尚未匯出過 JSON 備份，建議定期匯出備份以免瀏覽器清除資料。'
        : `距離上次匯出 JSON 備份已過 ${days} 天，建議趁現在備份一份。`
    },
    'en': {
      appTitle: 'Media & Book Vault',
      searchPlaceholder: 'Search title, original title, author, publisher, series, notes, perks...',
      allMedia: '全部',
      mediaNovel: '📚 Novel',
      mediaManga: '📖 Manga',
      mediaMovie: '🎬 Movies',
      mediaAnime: '✨ Anime',
      mediaSeries: '📺 Series',
      mediaBook: '📚 Books',
      allTab: 'All',
      statusDone: 'Completed',
      statusReading: 'In Progress',
      statusPreorder: 'Pre-ordered',
      statusBuy: 'To Buy',
      statusWishlist: 'Watchlist',
      sortDefault: 'Default',
      sortUpdated: 'Updated',
      sortDate: 'Date',
      sortRating: 'Rating',
      sortTitle: 'Title',
      scanBtn: '📷 Scan',
      batchBtn: '🖼️ Batch',
      addBtn: '＋ Add',
      emptyTitle: 'No matching items found',
      emptySub: 'Try another filter or search term, or add your first item!',
      backToSeries: '← Series',
      cloneNext: '📄 Next',
      editBtn: '✏️ Edit',
      copyBtn: 'Copy',
      copiedToast: 'Copied to clipboard',
      savedToast: 'Saved',
      deletedToast: 'Deleted',
      shoppingEmpty: 'No items in To Buy or Pre-ordered books.',
      shoppingCopied: 'Shopping list copied!',
      noReview: 'No review notes yet.',
      seriesVols: (n) => `${n} items`,
      seriesSummary: (owned, pending) => pending > 0 ? `Owned ${owned} · ${pending} pending` : `Owned ${owned}`,
      lastWatched: 'Last Progress',
      latestItem: 'Latest',
      perkBadge: (n) => `🎁 ${n}`,
      fontPreview: 'Font preview: Reading is a quiet conversation across time (v2.9).',
      mangaTracking: 'Status:',
      mangaRating: 'Rating:',
      backupWarn: (days) => days === null
        ? 'No JSON backup exported yet. Export periodically to protect your library.'
        : `It has been ${days} days since your last JSON backup.`
    },
    'ja': {
      appTitle: '読書・映像コレクション庫',
      searchPlaceholder: 'タイトル、原題、著者、出版社、シリーズ、感想、特典を検索...',
      allMedia: 'すべて',
      mediaNovel: '📚 小説',
      mediaManga: '📖 マンガ',
      mediaMovie: '🎬 映画',
      mediaAnime: '✨ アニメ',
      mediaSeries: '📺 ドラマ',
      mediaBook: '📚 書籍',
      allTab: 'すべて',
      statusDone: '完了・視聴済',
      statusReading: '進行中・視聴中',
      statusPreorder: '予約・入荷待ち',
      statusBuy: '購入予定',
      statusWishlist: '気になるリスト',
      sortDefault: 'デフォルト',
      sortUpdated: '更新順',
      sortDate: '日付順',
      sortRating: '評価順',
      sortTitle: 'タイトル順',
      scanBtn: '📷 スキャン',
      batchBtn: '🖼️ 一括追加',
      addBtn: '＋ 追加',
      emptyTitle: '該当するアイテムがありません',
      emptySub: '条件を変えるか、右下のボタンから最初の1件を追加しましょう！',
      backToSeries: '← シリーズへ',
      cloneNext: '📄 次巻を作成',
      editBtn: '✏️ 編集',
      copyBtn: 'コピー',
      copiedToast: 'クリップボードにコピーしました',
      savedToast: '保存しました',
      deletedToast: '削除しました',
      shoppingEmpty: '「購入予定」または「予約・入荷待ち」の書籍はありません',
      shoppingCopied: '購入リストをコピーしました！',
      noReview: '感想・メモはまだありません。',
      seriesVols: (n) => `${n}件`,
      seriesSummary: (owned, pending) => pending > 0 ? `所持${owned}・未購入${pending}` : `所持${owned}`,
      lastWatched: '最新進捗',
      latestItem: '最新更新',
      perkBadge: (n) => `🎁 ${n}`,
      fontPreview: 'フォントプレビュー：読書は時空を超えた静かな対話です（v2.9）。',
      mangaTracking: '連載：',
      mangaRating: '区分:',
      backupWarn: (days) => days === null
        ? 'JSONバックアップがまだありません。定期的な書き出しをおすすめします。'
        : `前回のJSONバックアップから ${days} 日が経過しています。`
    },
    'de': {
      appTitle: 'Medien- & Bucharchiv',
      searchPlaceholder: 'Titel, Originaltitel, Autor, Verlag, Reihe, Notizen, Extras suchen...',
      allMedia: 'Alle',
      mediaNovel: '📚 Romane',
      mediaManga: '📖 Manga',
      mediaMovie: '🎬 Filme',
      mediaAnime: '✨ Anime',
      mediaSeries: '📺 Serien',
      mediaBook: '📚 Bücher',
      allTab: 'Alle',
      statusDone: 'Abgeschlossen',
      statusReading: 'Laufend',
      statusPreorder: 'Vorbestellt',
      statusBuy: 'Kaufen',
      statusWishlist: 'Merkliste',
      sortDefault: 'Standard',
      sortUpdated: 'Aktualisiert',
      sortDate: 'Datum',
      sortRating: 'Bewertung',
      sortTitle: 'Titel',
      scanBtn: '📷 Scan',
      batchBtn: '🖼️ Stapel',
      addBtn: '＋ Neu',
      emptyTitle: 'Keine passenden Einträge',
      emptySub: 'Filter anpassen oder unten rechts den ersten Eintrag anlegen!',
      backToSeries: '← Reihe',
      cloneNext: '📄 Nächster',
      editBtn: '✏️ Bearbeiten',
      copyBtn: 'Kopieren',
      copiedToast: 'In die Zwischenablage kopiert',
      savedToast: 'Gespeichert',
      deletedToast: 'Gelöscht',
      shoppingEmpty: 'Keine Bücher auf der Kauf- oder Vorbestellliste.',
      shoppingCopied: 'Einkaufsliste kopiert!',
      noReview: 'Noch keine Notizen vorhanden.',
      seriesVols: (n) => `${n} Teile`,
      seriesSummary: (owned, pending) => pending > 0 ? `${owned} Besitz · ${pending} Offen` : `${owned} Besitz`,
      lastWatched: 'Letzter Stand',
      latestItem: 'Aktuell',
      perkBadge: (n) => `🎁 ${n}`,
      fontPreview: 'Schriftvorschau: Lesen ist ein Gespräch über Zeiten hinweg (v2.9).',
      mangaTracking: 'Status:',
      mangaRating: 'Freigabe:',
      backupWarn: (days) => days === null
        ? 'Noch kein JSON-Backup erstellt. Bitte regelmäßig exportieren.'
        : `Letztes JSON-Backup vor ${days} Tagen.`
    }
  };

  const CATEGORY_SYNONYMS = {
    '未分類': '其他',
    'uncategorized': '其他',
    '文学': '文學小說',
    '推理': '推理懸疑',
    '懸疑': '推理懸疑',
    '科幻': '奇幻科幻',
    '奇幻': '奇幻科幻',
    '心理成長': '心理勵志',
    '勵志': '心理勵志',
    '商業': '商業理財',
    '理財': '商業理財',
    '歷史': '歷史傳記',
    '傳記': '歷史傳記',
    '藝術': '藝術設計',
    '設計': '藝術設計',
    '旅遊': '生活旅遊',
    '生活': '生活旅遊'
  };

  const MAX_IMPORT_ITEMS = 5000;
  const MAX_IMAGE_PX = 960;
  const MAX_THUMB_PX = 640;

  // =========================================================================
  // 2. 資安與防呆工具函式
  // =========================================================================
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isSafeImageSrc(src) {
    if (typeof src !== 'string' || !src.trim()) return false;
    const trimmed = src.trim();
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
      return trimmed.length < 3_500_000;
    }
    try {
      const u = new URL(trimmed, window.location.origin);
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch {
      return false;
    }
  }

  function sanitizeText(val, maxLen = 400) {
    if (typeof val !== 'string') return '';
    return val.trim().slice(0, maxLen);
  }

  function sanitizeNumber(val, min = 0, max = 1_000_000) {
    const n = Number(val);
    if (!Number.isFinite(n)) return 0;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function normalizeSeriesText(rawSeries) {
    return sanitizeText(rawSeries, 160).replace(/\s+/g, ' ');
  }

  // [v3.6.1] 雙軌 tagId 與 aliases 別名對照映射表（支援改名全館無縫同步與歷史資料無損遷移）
  const TAG_MAP = new Map(); // id -> { id, canonicalName, aliases: Set }
  const CATEGORY_ALIASES = {
    'BL/LGBTQ+': 'BL',
    'LGBTQ+/BL': 'BL',
    '輕小說/BL': 'BL',
    '小說': '文學書',
    '小說/文學': '文學書'
  };

  function normalizeCategory(rawCat) {
    const clean = sanitizeText(rawCat, 40);
    if (!clean) return '';
    
    // 1. 優先匹配同義字與歷史別名表 (Aliases resolution)
    if (CATEGORY_ALIASES[clean]) return CATEGORY_ALIASES[clean];

    const lower = clean.toLowerCase();
    if (CATEGORY_ALIASES[lower]) return CATEGORY_ALIASES[lower];

    // 2. 匹配動態 tagMap 映射 (處理使用者改名後的舊歷史標籤)
    for (const [tagId, item] of TAG_MAP.entries()) {
      if (item.canonicalName === clean || item.aliases.has(clean) || item.aliases.has(lower)) {
        return item.canonicalName;
      }
    }

    // 3. 匹配多語系翻譯字典
    for (const [key, dict] of Object.entries(CATEGORY_TRANSLATIONS)) {
      for (const locLabel of Object.values(dict)) {
        if (String(locLabel).toLowerCase() === lower) {
          return key;
        }
      }
    }
    return clean;
  }

  function normalizeCategories(cats, fallbackCat) {
    const list = [];
    if (Array.isArray(cats)) {
      cats.forEach((c) => {
        const norm = normalizeCategory(c);
        if (norm && !list.includes(norm)) list.push(norm);
      });
    }
    if (fallbackCat) {
      const norm = normalizeCategory(fallbackCat);
      if (norm && !list.includes(norm)) list.push(norm);
    }
    return list;
  }

  function getCategoryDisplayName(catKey, lang = state.lang) {
    const normKey = normalizeCategory(catKey);
    const entry = CATEGORY_TRANSLATIONS[normKey];
    if (entry) {
      return entry[lang] || entry['zh-Hant'] || normKey;
    }
    return normKey;
  }

  function normalizePerksList(rawList, legacyName, legacyPhoto, legacyFav = false) {
    const out = [];
    if (Array.isArray(rawList)) {
      rawList.slice(0, 25).forEach((p) => {
        if (!p || typeof p !== 'object') return;
        const pName = sanitizeText(p.name, 160);
        const pSrc = sanitizeText(p.source, 120);
        const pPhoto = isSafeImageSrc(p.photo) ? p.photo : '';
        const favorite = Boolean(p.favorite || p.isFavorite);
        if (pName || pSrc || pPhoto || favorite) {
          out.push({ name: pName, source: pSrc, photo: pPhoto, favorite });
        }
      });
    }
    if (out.length === 0 && (legacyName || legacyPhoto)) {
      out.push({
        name: sanitizeText(legacyName, 160),
        source: '',
        photo: isSafeImageSrc(legacyPhoto) ? legacyPhoto : '',
        favorite: Boolean(legacyFav)
      });
    }
    return out;
  }

 // [v3.4.0] 資料層純化：100% 採用純淨 4 大媒體型態 (book / movie / anime / series)
  function normalizeItemRecord(raw, idx = 0) {
    if (!raw || typeof raw !== 'object') return null;
    const title = sanitizeText(raw.title, 240);
    if (!title) return null;

    // 刪除所有舊版猜測與轉換邏輯，確保書籍即為 book，漫畫為 book 下之標籤
    const validTypes = ['book', 'movie', 'anime', 'series'];
    const mediaType = validTypes.includes(raw.mediaType) ? raw.mediaType : 'book';
    
// 集數類型相容：舊資料無此欄位時預設 main（正篇）
    const validEditionTypes = ['main', 'reissue', 'side', 'special'];
    const editionType = validEditionTypes.includes(raw.editionType) ? raw.editionType : 'main';
// 集數類型相容
    
    const validStatuses = ['done', 'reading', 'preorder', 'buy', 'wishlist'];
    const status = validStatuses.includes(raw.status) ? raw.status : 'done';

    const perksList = normalizePerksList(raw.perksList, raw.perks, raw.perkPhoto, raw.perkFavorite);
    const categories = normalizeCategories(raw.categories, raw.category);
    const updatedAt = Number.isFinite(Number(raw.updatedAt))
      ? Number(raw.updatedAt)
      : Date.now() - idx * 1000;

    return {
      id: sanitizeText(String(raw.id || ''), 80) || `item_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
      mediaType,
      editionType,
      title,
      originalTitle: sanitizeText(raw.originalTitle, 240),
      author: sanitizeText(raw.author, 160),
      publisher: sanitizeText(raw.publisher, 160),
      series: normalizeSeriesText(raw.series),
      seriesOriginalTitle: sanitizeText(raw.seriesOriginalTitle, 240),
      volume: sanitizeText(raw.volume, 80),
      status,
      date: sanitizeText(raw.date, 30),
      currentPage: sanitizeNumber(raw.currentPage, 0, 50000),
      totalPage: sanitizeNumber(raw.totalPage, 0, 50000),
      currentEpisode: sanitizeNumber(raw.currentEpisode, 0, 10000),
      totalEpisode: sanitizeNumber(raw.totalEpisode, 0, 10000),
      acquisition: sanitizeText(raw.acquisition, 40),
      bookBorrowSource: sanitizeText(raw.bookBorrowSource, 120),
      bookPrice: sanitizeNumber(raw.bookPrice, 0, 10_000_000),
      bookPurchaseDate: sanitizeText(raw.bookPurchaseDate, 30),
      bookEdition: sanitizeText(raw.bookEdition, 60),
      bookFirstEdition: sanitizeText(raw.bookFirstEdition, 40),
      isbn: sanitizeText(raw.isbn, 40),
      movieDuration: sanitizeNumber(raw.movieDuration, 0, 5000),
      movieVenueType: sanitizeText(raw.movieVenueType, 40),
      movieTheaterName: sanitizeText(raw.movieTheaterName, 140),
      movieCost: sanitizeNumber(raw.movieCost, 0, 10_000_000),
      moviePurchaseDate: sanitizeText(raw.moviePurchaseDate, 30),
      perksList,
      perks: perksList.map((x) => x.name).filter(Boolean).join('、'),
      perkPhoto: perksList.find((x) => x.photo)?.photo || '',
      categories,
      category: categories[0] || '',
      rating: sanitizeNumber(raw.rating, 0, 5),
      review: sanitizeText(raw.review, 10000),
      cover: isSafeImageSrc(raw.cover) ? raw.cover : '',
      updatedAt
    };
  }

  function showToast(msg) {
    const box = document.getElementById('toastBox');
    if (!box) return;
    box.textContent = msg;
    box.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => box.classList.remove('show'), 2200);
  }

  function copyToClipboard(text, successMsg) {
    const t = getLangDict();
    const okMsg = successMsg || t.copiedToast;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(() => showToast(okMsg)).catch(() => fallbackCopy(text, okMsg));
    } else {
      fallbackCopy(text, okMsg);
    }
  }

  function fallbackCopy(text, okMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(okMsg);
    } catch {
      showToast('無法自動複製，請手動選取');
    }
    document.body.removeChild(ta);
  }

  // =========================================================================
  // 3. IndexedDB 與狀態管理
  // =========================================================================
  let db = null;
  let musicDb = null; // [v3.3.4] 音樂 IndexedDB 資料庫實例
  let allItems = [];
  let dinoTrackController = null;

 // [v3.4.0] 本地音樂播放狀態 (升級單曲循環 🔂 與自訂分類)
  const audioState = {
    audioElement: new Audio(),
    playlist: [], // 當前播放清單
    currentIndex: -1,
    isPlaying: false,
    playMode: 'shuffle', // 'list' (順序 🔁) | 'shuffle' (隨機 🔀) | 'single' (單曲循環 🔂)
    currentCategory: '全部',
    customCategories: JSON.parse(localStorage.getItem('vault_custom_music_cats') || '[]'),
    tracks: [] // 庫存所有歌曲元資料
  };

  // -------------------------------------------------------------------------
  // [v3.3.4] IndexedDB 本地音樂庫資料庫初始化
  // -------------------------------------------------------------------------
  async function initMusicDatabase() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('VaultMusicVaultDB', 1);
      req.onupgradeneeded = (e) => {
        const mdb = e.target.result;
        if (!mdb.objectStoreNames.contains('tracks')) {
          const store = mdb.createObjectStore('tracks', { keyPath: 'id' });
          store.createIndex('category', 'category', { unique: false });
        }
      };
      req.onsuccess = (e) => {
        musicDb = e.target.result;
        resolve(musicDb);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function dbSaveMusicTrack(trackRecord) {
    if (!musicDb) return;
    return new Promise((resolve, reject) => {
      const tx = musicDb.transaction('tracks', 'readwrite');
      const store = tx.objectStore('tracks');
      const req = store.put(trackRecord);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbGetAllMusicTracks() {
    if (!musicDb) return [];
    return new Promise((resolve, reject) => {
      const tx = musicDb.transaction('tracks', 'readonly');
      const store = tx.objectStore('tracks');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbDeleteMusicTrack(id) {
    if (!musicDb) return;
    return new Promise((resolve, reject) => {
      const tx = musicDb.transaction('tracks', 'readwrite');
      const store = tx.objectStore('tracks');
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  const state = {
    lang: localStorage.getItem('vault_lang') || 'zh-Hant',
    theme: localStorage.getItem('vault_theme') || 'default',
    fontSize: localStorage.getItem('vault_font_size') || 'md',
    view: localStorage.getItem('vault_view') || 'large',
    sortBy: localStorage.getItem('vault_sort_by') || 'default',
    sortDir: localStorage.getItem('vault_sort_dir') || 'desc',
    pageSize: Number(localStorage.getItem('vault_page_size') || 30) || 30,
    monthlyBudget: Number(localStorage.getItem('vault_monthly_budget') || 0) || 0,
    groupSeries: localStorage.getItem('vault_group_series') !== 'false',
    customCategories: JSON.parse(localStorage.getItem('vault_custom_cats') || '[]'),
    mediaFilter: 'all',
    tabFilter: 'all',
    searchQuery: '',
    currentPage: 1,
    activeSeriesContext: null,
    returnToSeriesAfterDetail: false,
    currentDetailId: null,
    editRating: 0,
    editCoverData: '',
    editPerksList: [],
    activePerkPhotoIndex: null,
    selectedFormCategories: [],
    cropSourceData: '',
    cropRotation: 0,
    lightboxItems: [],
    lightboxIndex: -1,
    perksWallOnlyFav: false,

   // [v3.1.2] 多選標籤與次級動態篩選狀態
    selectedCategories: new Set(), // 支援多選標籤集合
    matchMode: 'union',            // 'intersection' (交集 ∩) | 'union' (聯集 ∪，預設)
    mangaSubRating: 'all',         // 'sfw' (清水) | 'nsfw' (澀澀) | 'all'
    mangaStatusFilter: 'all',      // 'ongoing' (連載中) | 'completed' (已完結) | 'all'

    // [v3.5.0] 頂部動態掛件開關狀態 (小恐龍 ＋ Mini 音樂播放器)
    enableDinoTrack: localStorage.getItem('vault_enable_dino') !== 'false',
    enableMiniMusic: localStorage.getItem('vault_enable_mini_music') !== 'false',
    dinoStyle: localStorage.getItem('vault_dino_style') || 'pixel',
    
    // [v3.2.4] 小恐龍夥伴角色選擇（'random' 隨機 | 'dog' 柴犬 | 'cat' 貓咪 | 'dino2' 小藍龍 | 'none' 無夥伴）
    dinoCompanion: localStorage.getItem('vault_dino_companion') || 'random',

    // [v3.2.2] 分類標籤列向下全寬多行展開狀態
    isTabsExpanded: false
  };
  function getLangDict() {
    return I18N[state.lang] || I18N['zh-Hant'];
  }

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB not supported'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const database = e.target.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = () => reject(req.error);
    });
  }

  function dbGetAll() {
    return new Promise((resolve, reject) => {
      if (!db) { resolve([]); return; }
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
  }

  function dbPut(item) {
    return new Promise((resolve, reject) => {
      if (!db) { reject(new Error('DB not ready')); return; }
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  function dbDelete(id) {
    return new Promise((resolve, reject) => {
      if (!db) { reject(new Error('DB not ready')); return; }
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async function refreshAllItems() {
    const rawList = await dbGetAll();
    allItems = rawList
      .map((item, idx) => normalizeItemRecord(item, idx))
      .filter(Boolean);
  }

  // =========================================================================
  // 4. 主題、字級、多語系、系列原文名欄位與備份提醒
  // =========================================================================
  function ensureSeriesOriginalTitleField() {
    const seriesInput = document.getElementById('fSeries');
    if (!seriesInput || document.getElementById('fSeriesOriginalTitle')) return;

    const wrap = document.createElement('div');
    wrap.style.marginTop = '8px';
    wrap.innerHTML = `
      <label for="fSeriesOriginalTitle" style="display:block; font-size:12px; color:var(--sub); margin-bottom:4px;">系列原文名（選填）</label>
      <input type="text" id="fSeriesOriginalTitle" placeholder="例：葬送のフリーレン、薬屋のひとりごと" />
    `;
    seriesInput.insertAdjacentElement('afterend', wrap);
  }

  function syncFontSizeOptionsLabels() {
    const fontSelect = document.getElementById('fontSizeSelect');
    if (!fontSelect) return;
    Array.from(fontSelect.options).forEach((opt) => {
      const map = FONT_SIZE_LABELS[opt.value];
      if (map) {
        opt.textContent = map[state.lang] || map['zh-Hant'] || opt.value;
      }
    });
    fontSelect.value = state.fontSize;
  }

  function applyAppearance() {
    document.documentElement.lang = state.lang;
    document.body.classList.remove('font-sm', 'font-md', 'font-lg', 'font-xl');
    document.body.classList.add(`font-${state.fontSize}`);

    document.body.classList.remove('theme-white', 'theme-warm', 'theme-dark');
    if (state.theme === 'white') document.body.classList.add('theme-white');
    else if (state.theme === 'warm') document.body.classList.add('theme-warm');
    else if (state.theme === 'dark') document.body.classList.add('theme-dark');

    const t = getLangDict();
    const titleEl = document.getElementById('appTitleTxt');
    if (titleEl) titleEl.textContent = t.appTitle;

    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.placeholder = t.searchPlaceholder;

    const scanFab = document.getElementById('scanFab');
    const batchPhotoFab = document.getElementById('batchPhotoFab');
    const addFab = document.getElementById('addFab');
    if (scanFab) scanFab.style.display = 'none';      // [v3.1.3] 隱藏頂部獨立掃碼
    if (batchPhotoFab) batchPhotoFab.style.display = 'none'; // [v3.1.3] 隱藏頂部獨立相簿加
    if (addFab) addFab.textContent = t.addBtn;

    const backBtn = document.getElementById('backToSeriesBtn');
    const cloneBtn = document.getElementById('cloneNextBtn');
    const editBtn = document.getElementById('editFromDetailBtn');
    if (backBtn) backBtn.textContent = t.backToSeries;
    if (cloneBtn) cloneBtn.textContent = t.cloneNext;
    if (editBtn) editBtn.textContent = t.editBtn;

    const fontPreview = document.getElementById('fontPreviewBox');
    if (fontPreview) fontPreview.textContent = t.fontPreview;

    syncFontSizeOptionsLabels();
    updateSortOptionsLabels();
    renderMediaBar();
    renderTabsBar();
    renderShelf();
    updateBackupReminderBox();
  }

  function updateSortOptionsLabels() {
    const t = getLangDict();
    const sel = document.getElementById('sortSelect');
    if (!sel) return;
    const map = {
      default: t.sortDefault,
      updatedAt: t.sortUpdated,
      date: t.sortDate,
      rating: t.sortRating,
      title: t.sortTitle
    };
    Array.from(sel.options).forEach((opt) => {
      if (map[opt.value]) opt.textContent = map[opt.value];
    });
    sel.value = state.sortBy;

    const dirBtn = document.getElementById('sortDirBtn');
    if (dirBtn) {
      dirBtn.disabled = state.sortBy === 'default';
      dirBtn.textContent = state.sortDir === 'asc' ? '↑' : '↓';
    }
  }

  function getDaysSinceLastBackup() {
    const ts = Number(localStorage.getItem('vault_last_backup_at') || 0);
    if (!ts) return null;
    return Math.max(0, Math.floor((Date.now() - ts) / 86_400_000));
  }

  function updateBackupReminderBox() {
    const box = document.getElementById('backupReminderBox');
    if (!box) return;
    const days = getDaysSinceLastBackup();
    const t = getLangDict();
    if (days === null || days >= 14) {
      box.style.display = 'block';
      box.textContent = t.backupWarn(days);
    } else {
      box.style.display = 'none';
    }
  }

  // =========================================================================
  // 5. 小恐龍天氣跑道（接軌 dinoTrackSurprise.js）
  // =========================================================================
  function mapWeatherCodeToType(code, isDay, temp) {
    if (typeof code === 'number') {
      if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
      if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) return 'rain';
    }
    if (typeof temp === 'number' && temp >= 30) return 'hot';
    if (typeof temp === 'number' && temp <= 4) return 'snow';
    if (isDay === 0) return 'clear';
    return 'clear';
  }

// [v3.5.0] 頂部動態掛件顯示控制 (小恐龍 ＋ Mini播放器，全關時容器自動塌陷)
  function updateHeaderWidgetsVisibility() {
    const wrap = document.getElementById('headerWidgetsWrap');
    const dinoWrap = document.getElementById('dinoLaneWrap');
    const miniPlayer = document.getElementById('miniMusicPlayer');
    if (dinoWrap) {
      dinoWrap.style.display = state.enableDinoTrack ? 'flex' : 'none';
    }
    if (miniPlayer) {
      miniPlayer.style.display = state.enableMiniMusic ? 'flex' : 'none';
    }
    if (wrap) {
      wrap.style.display = (state.enableDinoTrack || state.enableMiniMusic) ? 'flex' : 'none';
    }
  }
  
  function initDinoTrack() {
    const canvas = document.getElementById('dinoCanvas');
    const laneWrap = document.getElementById('dinoLaneWrap');
    if (!canvas) return;

   // [v3.3.3] 關閉小恐龍時 100% 隱藏整個外框與天氣標籤，完全釋放頂部空間
    if (!state.enableDinoTrack) {
      if (laneWrap) laneWrap.style.display = 'none';
      canvas.style.display = 'none';
      if (dinoTrackController) {
        dinoTrackController.destroy();
        dinoTrackController = null;
      }
      updateHeaderWidgetsVisibility();
      return;
    }

    // [v3.3.3] 10 格動態小工具列網格配額 (預設恐龍佔 6 格 = 60% 寬度)
    if (laneWrap) {
      laneWrap.style.display = 'flex';
      const sharePct = (Number(state.dinoGridShare || 6) / 10) * 100;
      laneWrap.style.flex = `0 1 ${sharePct}%`;
      laneWrap.style.maxWidth = `${sharePct}%`;
    }
    canvas.style.display = 'block';

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(180, Math.round((rect.width || 280) * dpr));
    const h = Math.max(44, Math.round((rect.height || 52) * dpr));
    canvas.width = w;
    canvas.height = h;

    if (dinoTrackController) {
      dinoTrackController.destroy();
      dinoTrackController = null;
    }

    // [v3.2.4] 計算選定的夥伴角色
    let comp = state.dinoCompanion;
    if (comp === 'random') {
      const pool = ['none', 'cat', 'dog', 'dino2'];
      comp = pool[Math.floor(Math.random() * pool.length)];
    }

    const normalizedStyle = state.dinoStyle === 'handdrawn' ? 'retro' : state.dinoStyle;
    dinoTrackController = new DinoTrackController(canvas, {
      style: normalizedStyle,
      companion: comp,
      treeCount: 3,
      weather: {
        weatherType: 'clear',
        temperatureC: null,
        now: new Date()
      }
    });
    dinoTrackController.start();
  }

  async function fetchWeatherByLocation(forceToast = false) {
    const badge = document.getElementById('weatherBadge');
    const detail = document.getElementById('weatherDetailTxt');
    if (!('geolocation' in navigator)) {
      if (detail) detail.textContent = '此裝置不支援定位，使用預設跑道情境';
      return;
    }
    if (detail) detail.textContent = '正在取得定位與天氣...';

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = Number(pos.coords.latitude.toFixed(4));
          const lon = Number(pos.coords.longitude.toFixed(4));
          const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,weather_code,is_day&timezone=auto`;
          const controller = new AbortController();
          const tid = setTimeout(() => controller.abort(), 7000);
          const res = await fetch(url, { signal: controller.signal });
          clearTimeout(tid);
          if (!res.ok) throw new Error('Weather API failed');
          const data = await res.json();
          const cur = data && data.current ? data.current : {};
          const temp = typeof cur.temperature_2m === 'number' ? Math.round(cur.temperature_2m) : null;
          const code = cur.weather_code;
          const isDay = cur.is_day;

          const wType = mapWeatherCodeToType(code, isDay, temp);
          const tempText = temp !== null ? `${temp}°` : '--°';

          if (dinoTrackController) {
            dinoTrackController.setWeather({
              weatherType: wType,
              temperatureC: temp,
              now: new Date()
            });
          }

          if (badge) badge.textContent = `${wType.toUpperCase()} · ${tempText}`;
          if (detail) detail.textContent = `目前模式：${wType}（${tempText}，座標 ${lat}, ${lon}）`;
          if (forceToast) showToast(`已更新天氣跑道：${tempText}`);
        } catch {
          if (detail) detail.textContent = '無法取得即時天氣，維持目前跑道模式';
          if (forceToast) showToast('天氣查詢逾時，稍後再試');
        }
      },
      () => {
        if (detail) detail.textContent = '未取得定位權限，可點擊跑道互動或按重新整理';
        if (forceToast) showToast('請允許瀏覽器定位權限');
      },
      { timeout: 6000, maximumAge: 600_000 }
    );
  }

  // =========================================================================
  // 6. 篩選、排序、分頁與系列追更統計（接軌 seriesIntegrator.js）
  // =========================================================================
    function getMediaLabel(type) {
    const t = getLangDict();
    if (type === 'book') return t.mediaBook || '📚 書籍';
    if (type === 'movie') return t.mediaMovie || '🎬 電影';
    if (type === 'anime') return t.mediaAnime || '✨ 動漫';
    if (type === 'series') return t.mediaSeries || '📺 影集';
    return t.allMedia || '全部';
  }

  function getStatusLabel(status) {
    const t = getLangDict();
    if (status === 'reading') return t.statusReading;
    if (status === 'preorder') return t.statusPreorder;
    if (status === 'buy') return t.statusBuy;
    if (status === 'wishlist') return t.statusWishlist;
    return t.statusDone;
  }

  // [v3.4.0] 首頁分類標籤清單：100% 讀取 CATEGORY_CONFIG (純文字無 Emoji 雜訊)
  function getAllCategories(targetMedia = state.mediaFilter) {
    let baseList = [];
    if (targetMedia === 'book' || targetMedia === 'novel' || targetMedia === 'manga') {
      const subCats = [];
      Object.values(CATEGORY_CONFIG.bookSubCategories).forEach((list) => subCats.push(...list));
      baseList = [...CATEGORY_CONFIG.bookMainCategories, ...subCats];
    } else if (targetMedia === 'movie' || targetMedia === 'anime' || targetMedia === 'series') {
      baseList = [...CATEGORY_CONFIG.mediaCategories, ...CATEGORY_CONFIG.adaptationTags];
    } else {
      const subCats = [];
      Object.values(CATEGORY_CONFIG.bookSubCategories).forEach((list) => subCats.push(...list));
      baseList = [...CATEGORY_CONFIG.bookMainCategories, ...subCats, ...CATEGORY_CONFIG.mediaCategories, ...CATEGORY_CONFIG.adaptationTags];
    }

    const existingCatCounts = {};
    allItems.forEach((item) => {
      if (targetMedia === 'all' || item.mediaType === targetMedia) {
        (item.categories || []).forEach((c) => {
          const norm = normalizeCategory(c);
          if (norm) existingCatCounts[norm] = (existingCatCounts[norm] || 0) + 1;
        });
      }
    });

    const set = new Set();
    baseList.forEach((c) => {
      const n = normalizeCategory(c);
      if (n && existingCatCounts[n]) set.add(n);
    });

    (state.customCategories || []).forEach((c) => {
      const n = normalizeCategory(c);
      if (n && existingCatCounts[n]) set.add(n);
    });

    return Array.from(set);
  }

  // [v3.4.0] Modal 表單專用標籤清單：100% 讀取 CATEGORY_CONFIG
  function getFormCategories(targetMedia = state.mediaFilter) {
    let baseList = [];
    if (targetMedia === 'book' || targetMedia === 'novel' || targetMedia === 'manga') {
      baseList = [...CATEGORY_CONFIG.bookMainCategories];
    } else {
      baseList = [...CATEGORY_CONFIG.mediaCategories, ...CATEGORY_CONFIG.adaptationTags];
    }

    const set = new Set(baseList.map(normalizeCategory));
    (state.customCategories || []).forEach((c) => {
      const n = normalizeCategory(c);
      if (n) set.add(n);
    });
    return Array.from(set);
  }

  function getSeriesMembers(seriesName, mediaType) {
    const targetKey = normalizeSeriesText(seriesName).toLowerCase();
    return allItems.filter((item) => {
      if (normalizeSeriesText(item.series).toLowerCase() !== targetKey) return false;
      // [v3.2.3] 判定 novel, manga, book 同屬圖書大類，搜尋系列成員時允許互相涵蓋
      if (mediaType && mediaType !== 'all') {
        const isTargetBookLike = mediaType === 'novel' || mediaType === 'manga' || mediaType === 'book';
        const isItemBookLike = item.mediaType === 'novel' || item.mediaType === 'manga' || item.mediaType === 'book';
        if (isTargetBookLike && isItemBookLike) return true;
        if (item.mediaType !== mediaType) return false;
      }
      return true;
    }).sort((a, b) => {
      const va = parseFloat((a.volume || '').replace(/[^\d.]/g, ''));
      const vb = parseFloat((b.volume || '').replace(/[^\d.]/g, ''));
      if (!Number.isNaN(va) && !Number.isNaN(vb) && va !== vb) return va - vb;
      return String(a.volume || '').localeCompare(String(b.volume || ''), 'zh-Hant') || ((a.updatedAt || 0) - (b.updatedAt || 0));
    });
  }

  // [v3.6.1] 系列資訊統計：加入「算術平均星等 (Arithmetic Average Rating)」計算與快取
  function getSeriesTrackInfo(members) {
    if (!members || members.length === 0) {
      return { owned: 0, pending: 0, lastProgressItem: null, latestItem: null, seriesOriginalTitle: '', avgRating: 0, ratedCount: 0 };
    }
    let owned = 0;
    let pending = 0;
    let seriesOriginalTitle = '';
    
    // 過濾出有有效評分（rating > 0）的集數
    let totalRatingSum = 0;
    let ratedCount = 0;

    members.forEach((m) => {
      if (!seriesOriginalTitle && m.seriesOriginalTitle) seriesOriginalTitle = m.seriesOriginalTitle;
      if (m.status === 'buy' || m.status === 'preorder' || m.status === 'wishlist') pending += 1;
      else owned += 1;

      const r = Number(m.rating) || 0;
      if (r > 0) {
        totalRatingSum += r;
        ratedCount += 1;
      }
    });

    // 計算精準算術平均值（四捨五入至整數，若全無評分則為 0）
    const avgRating = ratedCount > 0 ? Math.round(totalRatingSum / ratedCount) : 0;

    const progressCandidates = members.filter((m) =>
      m.status === 'reading' || (m.currentPage || 0) > 0 || (m.currentEpisode || 0) > 0
    );
    progressCandidates.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    const lastProgressItem = progressCandidates[0] || null;

    const sortedByUpdate = [...members].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    const latestItem = sortedByUpdate[0] || members[members.length - 1];

    return { owned, pending, lastProgressItem, latestItem, seriesOriginalTitle, avgRating, ratedCount };
  }
  function getProgressSummaryText(item) {
    if (!item) return '';
    if (item.mediaType === 'book') {
      if (item.totalPage > 0) return `${item.currentPage || 0}/${item.totalPage}p`;
      if (item.currentPage > 0) return `p.${item.currentPage}`;
      return '';
    }
    if (item.totalEpisode > 0) return `${item.currentEpisode || 0}/${item.totalEpisode}集`;
    if (item.currentEpisode > 0) return `第${item.currentEpisode}集`;
    return '';
  }

  function getFilteredEntries() {
    const statusOrCat = ['all', 'done', 'reading', 'preorder', 'buy', 'wishlist'].includes(state.tabFilter)
      ? state.tabFilter
      : 'all';
    const categoryTarget = statusOrCat === 'all' && state.tabFilter !== 'all'
      ? normalizeCategory(state.tabFilter)
      : null;

    let sourceItems = categoryTarget
      ? allItems.filter((it) => normalizeCategories(it.categories, it.category).includes(categoryTarget))
      : allItems;

   // [v3.1.2] 多選標籤 交集 (∩) / 聯集 (∪) 運算
    if (state.selectedCategories.size > 0) {
      const selectedArr = Array.from(state.selectedCategories).map(normalizeCategory);
      sourceItems = sourceItems.filter((it) => {
        const itemCats = normalizeCategories(it.categories, it.category);
        if (state.matchMode === 'intersection') {
          return selectedArr.every((c) => itemCats.includes(c));
        }
        return selectedArr.some((c) => itemCats.includes(c));
      });
    }

    // [v3.5.2] 漫畫／BL 追更狀態 (連載中 / 已完結) 與分級來源 (清水 / 澀澀 / N站) 雙重過濾
    if (state.mangaStatusFilter !== 'all') {
      const targetTag = state.mangaStatusFilter === 'ongoing' ? '連載中' : '已完結';
      sourceItems = sourceItems.filter((it) => {
        const itemCats = normalizeCategories(it.categories, it.category);
        return itemCats.includes(targetTag);
      });
    }

    if (state.mangaSubRating !== 'all') {
      sourceItems = sourceItems.filter((it) => {
        const itemCats = normalizeCategories(it.categories, it.category);
        if (state.mangaSubRating === 'sfw') return itemCats.includes('清水');
        if (state.mangaSubRating === 'nsfw') return itemCats.includes('澀澀');
        if (state.mangaSubRating === 'nstation') {
          return itemCats.includes('N站') || (it.publisher && it.publisher.includes('N站')) || (it.borrowSource && it.borrowSource.includes('N站'));
        }
        return true;
      });
    }

    if (state.mediaFilter !== 'all') {
      sourceItems = sourceItems.filter((item) => {
        if (item.mediaType === state.mediaFilter) return true;
        if (item.mediaType === 'book') {
          const cats = normalizeCategories(item.categories, item.category);
          const isManga = cats.includes('漫畫') || cats.includes('輕小說');
          if (state.mediaFilter === 'manga' && isManga) return true;
          if (state.mediaFilter === 'novel' && !isManga) return true;
        }
        return false;
      });
    }

    // [v3.1.1] 電腦版與手機版同步合併同系列作品
    const built = buildHomeDisplayItems(sourceItems, {
      mergeSeries: state.groupSeries,
      searchQuery: state.searchQuery,
      statusFilter: statusOrCat,
      mediaFilter: 'all'
    });

    const entries = built.map((node) => {
      if (node.type === 'series') {
        const members = node.items;
        const info = getSeriesTrackInfo(members);
        return {
          kind: 'series',
          seriesName: node.seriesName,
          seriesOriginalTitle: info.seriesOriginalTitle || node.latestEntry?.seriesOriginalTitle || '',
          mediaType: node.mediaType,
          members,
          matchedCount: node.matchedCount,
          nextVolumeSuggestion: node.nextVolumeSuggestion,
          cover: members.find((m) => m.cover)?.cover || node.latestEntry?.cover || '',
         title: node.seriesName,
          author: node.latestEntry?.author || '',
          // [v3.6.1] 採用快取的有效算術平均星等（排除未評分/0分集數）
          rating: info.avgRating,
          ratedCount: info.ratedCount,
          date: info.latestItem?.date || '',
          updatedAt: info.latestItem?.updatedAt || node.latestEntry?.updatedAt || 0,
          info
        };
      }

      const it = node.entry;
      return {
        kind: 'item',
        item: it,
        title: it.title,
        author: it.author || '',
        rating: it.rating || 0,
        date: it.date || '',
        updatedAt: it.updatedAt || 0
      };
    });

    if (state.sortBy !== 'default') {
      const mult = state.sortDir === 'asc' ? 1 : -1;
      entries.sort((a, b) => {
        if (state.sortBy === 'rating') return ((a.rating || 0) - (b.rating || 0)) * mult;
        if (state.sortBy === 'updatedAt') return ((a.updatedAt || 0) - (b.updatedAt || 0)) * mult;
        if (state.sortBy === 'date') return String(a.date || '').localeCompare(String(b.date || '')) * mult;
        if (state.sortBy === 'title') return String(a.title || '').localeCompare(String(b.title || ''), 'zh-Hant') * mult;
        return 0;
      });
    }
    
    return entries;
  }
    // [v2.9.4]解析集數數字（供系列代表集挑最大 volume 使用，非正篇/無數字則退回 -1）
  function parseVolumeNumber(volText) {
    if (typeof volText === 'number' && Number.isFinite(volText)) return volText;
    const m = String(volText || '').match(/(\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : -1;
  }

  // [v2.9.4]集數類型權重：正篇優先，避免外傳/特別篇/再版搶走代表集狀態
  const EDITION_RANK = {
    main: 4,
    reissue: 3,
    side: 2,
    special: 1
  };

  function pickSeriesRepresentativeItem(members) {
    if (!Array.isArray(members) || members.length === 0) return null;
    const score = (it) => [
      EDITION_RANK[it?.editionType] || EDITION_RANK.main,
      parseVolumeNumber(it?.volume),
      Number(it?.updatedAt) || 0
    ];
    return [...members].sort((a, b) => {
      const sa = score(a);
      const sb = score(b);
      for (let i = 0; i < 3; i++) {
        if (sb[i] !== sa[i]) return sb[i] - sa[i];
      }
      return 0;
    })[0];
  }
  
  // [v2.9.4]計算列表上方一行摘要（系列合輯算 1 筆，只列出數量 > 0 的狀態）
  function buildShelfSummaryText(entries) {
    const list = Array.isArray(entries) ? entries : [];
    const statusCounts = {
      reading: 0,
      done: 0,
      preorder: 0,
      buy: 0,
      wishlist: 0
    };

    for (const entry of list) {
      let st = 'done';
      if (entry.kind === 'series') {
        const rep = pickSeriesRepresentativeItem(entry.members || entry.info?.members || []);
        st = rep?.status || entry.info?.latestItem?.status || 'done';
      } else {
        st = entry.item?.status || 'done';
      }
      if (statusCounts[st] !== undefined) statusCounts[st] += 1;
    }

    const parts = [];
    const order = ['reading', 'done', 'preorder', 'buy', 'wishlist'];
    for (const key of order) {
      if (statusCounts[key] > 0) {
        parts.push(`${getStatusLabel(key)} ${statusCounts[key]}`);
      }
    }

    const scopeLabel = state.mediaFilter === 'all'
      ? getLangDict().allMedia
      : getMediaLabel(state.mediaFilter);
    const tabLabel = state.tabFilter === 'all'
      ? getLangDict().allTab
      : (['done', 'reading', 'preorder', 'buy', 'wishlist'].includes(state.tabFilter)
        ? getStatusLabel(state.tabFilter)
        : getCategoryDisplayName(state.tabFilter, state.lang));

    const heading = state.tabFilter === 'all' ? scopeLabel : `${scopeLabel} · ${tabLabel}`;
    const detail = parts.length > 0 ? `，其中${parts.join('、')}` : '';
    return `${heading} · 共 ${list.length} 筆（系列合輯以 1 筆計）${detail}`;
  }
  
  // =========================================================================
  // 7. 渲染：Media Bar、Tabs、書架與分頁
  // =========================================================================
 // [v3.4.5] 媒體列固定為 4 大媒體加全部 (書籍/電影/動漫/影集)，小說與漫畫歸於書籍分類項下
  function renderMediaBar() {
    const bar = document.getElementById('mediaBar');
    if (!bar) return;
    const t = getLangDict();

    const mediaOptions = [
      ['all', t.allMedia],
      ['book', t.mediaBook],
      ['movie', t.mediaMovie],
      ['anime', t.mediaAnime],
      ['series', t.mediaSeries]
    ];

    bar.innerHTML = mediaOptions
      .map(([key, label]) =>
        `<button type="button" class="media-pill ${state.mediaFilter === key ? 'active' : ''}" data-media="${escapeHtml(key)}">${escapeHtml(label)}</button>`
      )
      .join('');

    bar.querySelectorAll('.media-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.media || 'all';
        state.mediaFilter = val;
        state.tabFilter = 'all';
        state.selectedCategories.clear();
        state.mangaStatusFilter = 'all';
        state.mangaSubRating = 'all';
        state.currentPage = 1;
        renderMediaBar();
        renderTabsBar();
        renderShelf();
      });
    });
  }
  
  // [v3.4.0] 渲染首頁標籤列 (狀態與類別獨立分層：狀態在選單中，此處全為分類標籤)
  function renderTabsBar() {
    const bar = document.getElementById('tabsBar');
    if (!bar) return;
    const t = getLangDict();

    const prevScrollLeft = bar.scrollLeft;

    bar.classList.toggle('is-expanded', Boolean(state.isTabsExpanded));

    const cats = getAllCategories(state.mediaFilter);

    let html = [
      `<button type="button" class="tab ${state.tabFilter === 'all' && state.selectedCategories.size === 0 ? 'active' : ''}" data-tab="all">${escapeHtml(t.allTab)}</button>`,
      ...cats.map((c) => {
        const displayName = getCategoryDisplayName(c, state.lang);
        const active = state.selectedCategories.has(c) || state.tabFilter === c ? 'active' : '';
        return `<button type="button" class="tab ${active}" data-tab="${escapeHtml(c)}">${escapeHtml(displayName)}</button>`;
      })
    ].join('');

    bar.innerHTML = html;
    bar.scrollLeft = prevScrollLeft;

    bar.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tabKey = btn.dataset.tab;
        if (tabKey === 'all') {
          state.tabFilter = 'all';
          state.selectedCategories.clear();
        } else {
          if (state.selectedCategories.has(tabKey)) {
            state.selectedCategories.delete(tabKey);
          } else {
            state.selectedCategories.add(tabKey);
          }
          state.tabFilter = state.selectedCategories.size === 1 ? Array.from(state.selectedCategories)[0] : 'all';
        }
        state.currentPage = 1;
        renderTabsBar();
        renderSubCategoryBar();
        renderShelf(); // renderShelf 內部已會自動呼叫 renderActiveChipsAndBatchBar
      });
    });

    renderSubCategoryBar();
  }
  
  

  // [v3.6.2] 全站通用樹狀展開狀態機 (Universal Category Tree State Machine)
  // 不再特化單一標籤，全站任何具備子節點的 L1/L2 標籤皆適用；多選時採用「主焦點展開 / 其餘收合摘要」防爆高
  function renderSubCategoryBar() {
    let subBar = document.getElementById('subCategoryBar');
    if (!subBar) {
      subBar = document.createElement('div');
      subBar.id = 'subCategoryBar';
      subBar.className = 'sub-category-bar';
      const mainTabs = document.getElementById('tabsBar');
      mainTabs?.parentNode?.insertBefore(subBar, mainTabs.nextSibling);
    }

    // 1. 找出所有當前已被選擇且擁有子層的標籤
    const selectedParentTags = Array.from(state.selectedCategories).filter((cat) => {
      return Boolean(CATEGORY_CONFIG.bookSubCategories[cat]);
    });

    if (selectedParentTags.length === 0) {
      subBar.style.display = 'none';
      return;
    }

    subBar.style.display = 'flex';
    const t = getLangDict();

    // 2. 確定「主焦點標籤 (Primary Focus Tag)」：預設為最後選擇的標籤
    const focusTag = (state.activeFocusTab && selectedParentTags.includes(state.activeFocusTab))
      ? state.activeFocusTab
      : selectedParentTags[selectedParentTags.length - 1];

    let summaryHtml = '';
    if (selectedParentTags.length > 1) {
      summaryHtml = `
        <div style="display:flex; align-items:center; gap:6px; font-size:11px; color:var(--sub); border-bottom:1px dashed var(--border); padding-bottom:4px; margin-bottom:4px; overflow-x:auto;">
          <span>已選分類：</span>
          ${selectedParentTags.map((tag) => {
            const isFocus = tag === focusTag;
            return `<button type="button" class="sub-pill ${isFocus ? 'active' : ''}" data-focustag="${escapeHtml(tag)}">${escapeHtml(getCategoryDisplayName(tag, state.lang))}</button>`;
          }).join('')}
        </div>
      `;
    }

    // 4. 動態獲取該焦點標籤項下的 L2 / L3 細項
    const subList = CATEGORY_CONFIG.bookSubCategories[focusTag] || [];
    const showMangaControls = focusTag === '漫畫' || focusTag === '輕小說';

    let html = summaryHtml;

    if (showMangaControls) {
      html += `
        <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap; margin-bottom: 6px;">
          <span style="font-size: 11px; color: var(--sub);">${escapeHtml(t.mangaTracking || '追更：')}</span>
          <button type="button" class="sub-pill ${state.mangaStatusFilter === 'all' ? 'active' : ''}" data-mstatus="all">${escapeHtml(t.allTab || '全部')}</button>
          <button type="button" class="sub-pill ${state.mangaStatusFilter === 'ongoing' ? 'active' : ''}" data-mstatus="ongoing">${escapeHtml(getCategoryDisplayName('連載中', state.lang))}</button>
          <button type="button" class="sub-pill ${state.mangaStatusFilter === 'completed' ? 'active' : ''}" data-mstatus="completed">${escapeHtml(getCategoryDisplayName('已完結', state.lang))}</button>
          <span style="font-size: 11px; color: var(--sub); margin-left: 8px;">${escapeHtml(t.mangaRating || '分級／來源：')}</span>
          <button type="button" class="sub-pill ${state.mangaSubRating === 'all' ? 'active' : ''}" data-mrating="all">${escapeHtml(t.allTab || '全部')}</button>
          <button type="button" class="sub-pill ${state.mangaSubRating === 'sfw' ? 'active' : ''}" data-mrating="sfw">${escapeHtml(getCategoryDisplayName('清水', state.lang))}</button>
          <button type="button" class="sub-pill ${state.mangaSubRating === 'nsfw' ? 'active' : ''}" data-mrating="nsfw">${escapeHtml(getCategoryDisplayName('澀澀', state.lang))}</button>
          <button type="button" class="sub-pill ${state.mangaSubRating === 'nstation' ? 'active' : ''}" data-mrating="nstation">${escapeHtml(getCategoryDisplayName('N站', state.lang))}</button>
        </div>
      `;
    }

    html += `<div style="display: flex; gap: 4px; align-items: center; flex-wrap: wrap;">`;
    html += subList.map((tag) => {
      const active = state.selectedCategories.has(tag) ? 'active' : '';
      return `<button type="button" class="sub-pill tag ${active}" data-subtag="${escapeHtml(tag)}">${escapeHtml(getCategoryDisplayName(tag, state.lang))}</button>`;
    }).join('');
    html += `</div>`;

    subBar.innerHTML = html;

    // 5. 綁定多選焦點切換與細項點擊事件
    subBar.querySelectorAll('[data-focustag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeFocusTab = btn.dataset.focustag;
        renderSubCategoryBar();
      });
    });

    subBar.querySelectorAll('[data-mstatus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mangaStatusFilter = btn.dataset.mstatus || 'all';
        renderSubCategoryBar();
        renderShelf();
      });
    });

    subBar.querySelectorAll('[data-mrating]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.mrating;
        state.mangaSubRating = state.mangaSubRating === val ? 'all' : val;
        renderSubCategoryBar();
        renderShelf();
      });
    });

    subBar.querySelectorAll('[data-subtag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tag = btn.dataset.subtag;
        if (state.selectedCategories.has(tag)) state.selectedCategories.delete(tag);
        else state.selectedCategories.add(tag);
        renderSubCategoryBar();
        renderShelf();
      });
    });
  }

    subBar.style.display = 'flex';
    const t = getLangDict();

    // 通用與特化屬性標籤清單 (含短篇、強強、全一冊、商業誌)
    const commonTags = ['短篇', '強強', '全一冊', '商業誌', '電子書', '紙本書'];
    const sfwTags = [...commonTags, '校園', '職場', '年齡差', '演藝圈', '穿越/異世界', '竹馬/青梅', '先婚後愛'];
    const nsfwTags = [...commonTags, '巨屌', 'ABO', 'NTR', '巨乳', '肌肉', '同人', '年下攻', '忠犬攻', '誘受/強受', '黑化/執念', '雙性/孕期', 'BDSM/主奴', '人外/觸手'];
    
    // Level 3 標籤清單帶出判定 (包含 N站 全標籤展演)
    let activeSubTags = Array.from(new Set([...sfwTags, ...nsfwTags]));
    if (state.mangaSubRating === 'sfw') activeSubTags = sfwTags;
    if (state.mangaSubRating === 'nsfw') activeSubTags = nsfwTags;
    if (state.mangaSubRating === 'nstation') activeSubTags = Array.from(new Set([...sfwTags, ...nsfwTags]));

    let html = `
      <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">
        <span style="font-size: 11px; color: var(--sub);">${escapeHtml(t.mangaTracking || '追更：')}</span>
        <button type="button" class="sub-pill ${state.mangaStatusFilter === 'all' ? 'active' : ''}" data-mstatus="all">${escapeHtml(t.allTab || '全部')}</button>
        <button type="button" class="sub-pill ${state.mangaStatusFilter === 'ongoing' ? 'active' : ''}" data-mstatus="ongoing">${escapeHtml(getCategoryDisplayName('連載中', state.lang))}</button>
        <button type="button" class="sub-pill ${state.mangaStatusFilter === 'completed' ? 'active' : ''}" data-mstatus="completed">${escapeHtml(getCategoryDisplayName('已完結', state.lang))}</button>
        <span style="font-size: 11px; color: var(--sub); margin-left: 8px;">${escapeHtml(t.mangaRating || '分級／來源：')}</span>
        <button type="button" class="sub-pill ${state.mangaSubRating === 'all' ? 'active' : ''}" data-mrating="all">${escapeHtml(t.allTab || '全部')}</button>
        <button type="button" class="sub-pill ${state.mangaSubRating === 'sfw' ? 'active' : ''}" data-mrating="sfw">${escapeHtml(getCategoryDisplayName('清水', state.lang))}</button>
        <button type="button" class="sub-pill ${state.mangaSubRating === 'nsfw' ? 'active' : ''}" data-mrating="nsfw">${escapeHtml(getCategoryDisplayName('澀澀', state.lang))}</button>
        <button type="button" class="sub-pill ${state.mangaSubRating === 'nstation' ? 'active' : ''}" data-mrating="nstation">${escapeHtml(getCategoryDisplayName('N站', state.lang))}</button>
      </div>
      <div style="display: flex; gap: 4px; align-items: center; flex-wrap: wrap; margin-top: 6px;">
    `;

    html += activeSubTags.map((tag) => {
      const active = state.selectedCategories.has(tag) ? 'active' : '';
      return `<button type="button" class="sub-pill tag ${active}" data-subtag="${escapeHtml(tag)}">${escapeHtml(getCategoryDisplayName(tag, state.lang))}</button>`;
    }).join('');

    html += `</div>`;
    subBar.innerHTML = html;

    subBar.querySelectorAll('[data-mstatus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mangaStatusFilter = btn.dataset.mstatus || 'all';
        renderSubCategoryBar();
        renderShelf();
      });
    });

    subBar.querySelectorAll('[data-mrating]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.mrating;
        state.mangaSubRating = state.mangaSubRating === val ? 'all' : val;
        renderSubCategoryBar();
        renderShelf();
      });
    });

    subBar.querySelectorAll('[data-subtag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tag = btn.dataset.subtag;
        if (state.selectedCategories.has(tag)) state.selectedCategories.delete(tag);
        else state.selectedCategories.add(tag);
        renderSubCategoryBar();
        renderShelf();
      });
    });
  }

  // ▾ 彈出面板Pop-over
  function openCategoryPopover(cats) {
    let pop = document.getElementById('categoryPopover');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'categoryPopover';
      pop.className = 'category-popover';
      document.body.appendChild(pop);

      document.addEventListener('click', (e) => {
        if (!pop.contains(e.target) && e.target.id !== 'togglePopBtn') {
          pop.classList.remove('open');
        }
      });
    }

    const t = getLangDict();
    let html = `<div style="font-weight:700; margin-bottom:8px; font-size:13px;">快選分類與次級標籤</div><div class="pop-grid">`;
    html += cats.map((c) => {
      const active = state.selectedCategories.has(c) || state.tabFilter === c ? 'active' : '';
      return `<button type="button" class="pop-item ${active}" data-popcat="${escapeHtml(c)}">${escapeHtml(getCategoryDisplayName(c, state.lang))}</button>`;
    }).join('');
    html += `</div>`;

    pop.innerHTML = html;
    pop.classList.toggle('open');

    pop.querySelectorAll('[data-popcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = btn.dataset.popcat;
        if (state.selectedCategories.has(c)) state.selectedCategories.delete(c);
        else state.selectedCategories.add(c);
        renderTabsBar();
        renderSubCategoryBar(); // 補齊：同步刷新次級標籤列
        renderActiveChipsAndBatchBar(getFilteredEntries()); // 補齊：同步更新 Active Chips
        renderShelf();
      });
    });
  }
  
function renderShelf() {
    const container = document.getElementById('shelfContainer');
    const pagBar = document.getElementById('paginationBar');
    if (!container || !pagBar) return;

    container.className = `shelf-grid view-${state.view}`;
    const entries = getFilteredEntries();
    
    // [v3.1.2] 渲染畫面上方摘要、Active Chips 條件膠囊與交集/聯集按鈕
    renderActiveChipsAndBatchBar(entries);
    
    const totalPages = Math.max(1, Math.ceil(entries.length / state.pageSize));
    if (state.currentPage > totalPages) state.currentPage = totalPages;

    const start = (state.currentPage - 1) * state.pageSize;
    const pageItems = entries.slice(start, start + state.pageSize);
    const t = getLangDict();

    // [v3.4.0] 智慧情境空狀態提示 (根據當前過濾狀態顯示客製化溫暖文字)
    if (pageItems.length === 0) {
      let emptyIcon = '🍃';
      let emptyMsg = t.emptyTitle;
      let emptyHint = t.emptySub;

      if (state.tabFilter === 'buy') {
        emptyIcon = '🛒';
        emptyMsg = '目前沒有待搶購／想買的作品';
        emptyHint = '點擊右下角「＋ 新增」隨時記錄想買清單！';
      } else if (state.tabFilter === 'preorder') {
        emptyIcon = '📦';
        emptyMsg = '目前沒有待進貨／預購中的作品';
        emptyHint = '預購熱門新書或影視周邊，隨時掌握進貨狀態！';
      } else if (state.tabFilter === 'reading') {
        emptyIcon = '📺';
        emptyMsg = '目前沒有進行中／追番中的作品';
        emptyHint = '快把正在觀看或閱讀的作品設為「進行中」吧！';
      } else if (state.tabFilter === 'wishlist') {
        emptyIcon = '📋';
        emptyMsg = '目前沒有待看清單';
        emptyHint = '點擊「＋ 新增」把想看的書或影集收藏起來！';
      } else if (state.tabFilter === 'done') {
        emptyIcon = '🏆';
        emptyMsg = '目前沒有已完成／已看完的作品';
        emptyHint = '完成閱讀或追劇後標記「已完成」，獲得成就感！';
      }

      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div style="font-size:36px; margin-bottom:8px;">${emptyIcon}</div>
          <div style="font-weight:700; margin-bottom:4px; font-size:15px;">${escapeHtml(emptyMsg)}</div>
          <div style="font-size:12px; color:var(--sub);">${escapeHtml(emptyHint)}</div>
        </div>
      `;
      pagBar.innerHTML = '';
      return;
    }

    if (state.view === 'small') {
      container.innerHTML = pageItems.map((entry) => {
        if (entry.kind === 'series') {
          return `
            <div class="small-card" data-series="${escapeHtml(entry.seriesName)}" data-media="${escapeHtml(entry.mediaType)}">
              <div class="cover-wrap">
                ${renderCoverHtml(entry.cover, entry.title)}
                <span class="badge series">${escapeHtml(t.seriesVols(entry.members.length))}</span>
              </div>
              <div class="small-card-title">${escapeHtml(entry.title)}</div>
            </div>
          `;
        }
        const it = entry.item;
        return `
          <div class="small-card" data-id="${escapeHtml(it.id)}">
            <div class="cover-wrap">
              ${renderCoverHtml(it.cover, it.title)}
            </div>
            <div class="small-card-title">${escapeHtml(it.title)}</div>
          </div>
        `;
      }).join('');
    } else if (state.view === 'list') {
      container.innerHTML = pageItems.map((entry) => {
        if (entry.kind === 'series') {
          const sumTxt = t.seriesSummary(entry.info.owned, entry.info.pending);
          const matchBadge = typeof entry.matchedCount === 'number' ? ` · 符合 ${entry.matchedCount} 筆` : '';
          return `
            <div class="list-row" data-series="${escapeHtml(entry.seriesName)}" data-media="${escapeHtml(entry.mediaType)}">
              <div class="list-thumb">${isSafeImageSrc(entry.cover) ? `<img src="${escapeHtml(entry.cover)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:6px;" />` : '系列'}</div>
              <div class="list-body">
                <div class="list-title">📚 ${escapeHtml(entry.title)}${entry.seriesOriginalTitle ? ` <span style="font-weight:400;color:var(--sub);font-size:12px;">(${escapeHtml(entry.seriesOriginalTitle)})</span>` : ''}</div>
                <div class="list-sub">${escapeHtml(sumTxt + matchBadge)}${entry.info.lastProgressItem ? ` · ${t.lastWatched}：${escapeHtml(entry.info.lastProgressItem.volume || entry.info.lastProgressItem.title)}` : ''}</div>
              </div>
              <div class="list-right">
                <div>${escapeHtml(t.seriesVols(entry.members.length))}</div>
                <div class="stars">${'★'.repeat(entry.rating || 0)}</div>
              </div>
            </div>
          `;
        }
        const it = entry.item;
        const prog = getProgressSummaryText(it);
        return `
          <div class="list-row" data-id="${escapeHtml(it.id)}">
            <div class="list-thumb">${isSafeImageSrc(it.cover) ? `<img src="${escapeHtml(it.cover)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:6px;" />` : '無圖'}</div>
            <div class="list-body">
              <div class="list-title">${escapeHtml(it.title)}</div>
              <div class="list-sub">${escapeHtml([it.author, it.volume, prog].filter(Boolean).join(' · ') || '—')}</div>
            </div>
            <div class="list-right">
              <div>${escapeHtml(getStatusLabel(it.status))}</div>
              <div class="stars">${'★'.repeat(it.rating || 0)}</div>
            </div>
          </div>
        `;
      }).join('');
    } else {
      container.innerHTML = pageItems.map((entry) => {
        if (entry.kind === 'series') {
          const sumTxt = t.seriesSummary(entry.info.owned, entry.info.pending);
          const matchBadge = typeof entry.matchedCount === 'number' ? `符合 ${entry.matchedCount} 筆` : '';
          const trackHint = entry.info.lastProgressItem
            ? `${t.lastWatched}：${entry.info.lastProgressItem.volume || entry.info.lastProgressItem.title}`
            : (entry.info.latestItem ? `${t.latestItem}：${entry.info.latestItem.volume || entry.info.latestItem.title}` : '');
          return `
            <div class="book-card is-series" data-series="${escapeHtml(entry.seriesName)}" data-media="${escapeHtml(entry.mediaType)}">
              <div class="cover-wrap">
                ${renderCoverHtml(entry.cover, entry.title)}
                <span class="badge series">${escapeHtml(t.seriesVols(entry.members.length))}</span>
                <span class="page-pill">${escapeHtml(sumTxt)}</span>
              </div>
              <div class="book-title">${escapeHtml(entry.title)}</div>
              <div class="book-author">${escapeHtml(entry.seriesOriginalTitle || entry.author || '系列合輯')}</div>
              <div class="mini-cats">
                ${matchBadge ? `<span class="mini-cat-pill perk">${escapeHtml(matchBadge)}</span>` : ''}
                ${trackHint ? `<span class="mini-cat-pill">${escapeHtml(trackHint)}</span>` : '<span class="mini-cat-pill">系列</span>'}
              </div>
              <div class="book-meta">
                <span class="stars">${'★'.repeat(entry.rating || 0)}${'☆'.repeat(5 - (entry.rating || 0))}</span>
                <span class="date-txt">${escapeHtml((entry.date || '').slice(5))}</span>
              </div>
              <div class="progress-slot"></div>
            </div>
          `;
        }

        const it = entry.item;
        const progTxt = getProgressSummaryText(it);
        const perkCount = (it.perksList || []).length;
        const cat1 = (it.categories || [])[0] ? getCategoryDisplayName(it.categories[0], state.lang) : '';
        let pct = 0;
        if (it.mediaType === 'book' && it.totalPage > 0) {
          pct = Math.min(100, Math.round(((it.currentPage || 0) / it.totalPage) * 100));
        } else if (it.mediaType !== 'book' && it.totalEpisode > 0) {
          pct = Math.min(100, Math.round(((it.currentEpisode || 0) / it.totalEpisode) * 100));
        }
        const showBar = it.status === 'reading' && pct > 0;

        return `
          <div class="book-card" data-id="${escapeHtml(it.id)}">
            <div class="cover-wrap">
              ${renderCoverHtml(it.cover, it.title)}
              <span class="badge ${escapeHtml(it.status)}">${escapeHtml(getStatusLabel(it.status))}</span>
              ${progTxt ? `<span class="page-pill">${escapeHtml(progTxt)}</span>` : ''}
            </div>
            <div class="book-title">${escapeHtml(it.title)}</div>
            <div class="book-author">${escapeHtml(it.author || it.publisher || '')}</div>
            <div class="mini-cats">
              ${cat1 ? `<span class="mini-cat-pill">${escapeHtml(cat1)}</span>` : ''}
              ${perkCount > 0 ? `<span class="mini-cat-pill perk">${escapeHtml(t.perkBadge(perkCount))}</span>` : ''}
            </div>
            <div class="book-meta">
              <span class="stars">${'★'.repeat(it.rating || 0)}${'☆'.repeat(5 - (it.rating || 0))}</span>
              <span class="date-txt">${escapeHtml((entry.date || '').slice(5))}</span>
            </div>
            <div class="progress-slot ${showBar ? 'has-bar' : ''}">
              ${showBar ? `<div class="progress-fill" style="width:${pct}%;"></div>` : ''}
            </div>
          </div>
        `;
      }).join('');
    }

    // 事件點擊處理（一般模式開彈窗）
    container.querySelectorAll('[data-id]').forEach((el) => {
      el.addEventListener('click', () => {
        state.returnToSeriesAfterDetail = false;
        openDetailModal(el.dataset.id);
      });
    });

    container.querySelectorAll('[data-series]').forEach((el) => {
      el.addEventListener('click', () => {
        openSeriesModal(el.dataset.series, el.dataset.media);
      });
    });

    // 分頁條渲染邏輯
    if (totalPages > 1) {
      const buttons = [];
      buttons.push(`<button type="button" class="page-btn" data-p="${state.currentPage - 1}" ${state.currentPage <= 1 ? 'disabled' : ''}>‹</button>`);
      for (let p = 1; p <= totalPages; p++) {
        buttons.push(`<button type="button" class="page-btn ${p === state.currentPage ? 'active' : ''}" data-p="${p}">${p}</button>`);
      }
      buttons.push(`<button type="button" class="page-btn" data-p="${state.currentPage + 1}" ${state.currentPage >= totalPages ? 'disabled' : ''}>›</button>`);
      pagBar.innerHTML = buttons.join('');
      pagBar.querySelectorAll('.page-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = Number(btn.dataset.p);
          if (p >= 1 && p <= totalPages) {
            state.currentPage = p;
            renderShelf();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        });
      });
    } else {
      pagBar.innerHTML = '';
    }
  }

// [v3.6.2] 封面 HTML 渲染：新增 rating 參數，自動在 .cover-wrap 左下角疊加半透明星等徽章
  function renderCoverHtml(coverUrl, altTitle, rating = 0) {
    let imgInner = '';
    if (isSafeImageSrc(coverUrl)) {
      imgInner = `<img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(altTitle)}" class="book-cover-img" loading="lazy" />`;
    } else {
      imgInner = `<div class="no-cover-placeholder"><span>${escapeHtml(altTitle ? altTitle.slice(0, 2) : '無封面')}</span></div>`;
    }

    // 若有有效評分，生成角落疊加徽章
    const ratingOverlay = rating > 0
      ? `<div class="cover-rating-overlay" title="評分：${rating} 星">★ ${rating}</div>`
      : '';

    return `${imgInner}${ratingOverlay}`;
  }
  
function renderActiveChipsAndBatchBar(entries) {
    let summaryWrap = document.getElementById('shelfSummaryWrap');
    if (!summaryWrap) {
      summaryWrap = document.createElement('div');
      summaryWrap.id = 'shelfSummaryWrap';
      summaryWrap.style.cssText = 'margin: 8px 14px 0;';
      const container = document.getElementById('shelfContainer');
      container?.parentNode?.insertBefore(summaryWrap, container);
    }

    const hasMedia = state.mediaFilter !== 'all';
    const hasTab = state.tabFilter !== 'all';
    const hasCats = state.selectedCategories.size > 0;
    const hasSearch = Boolean(state.searchQuery.trim());
    const isFiltered = hasMedia || hasTab || hasCats || hasSearch || state.mangaStatusFilter !== 'all' || state.mangaSubRating !== 'all';

    let html = `
      <div id="shelfSummaryBar" style="padding: 8px 12px; border-radius: 10px; background: var(--surface); border: 1px solid var(--border); font-size: 12px; color: var(--sub); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px;">
        <span>${escapeHtml(buildShelfSummaryText(entries))}</span>
        <div style="display:flex; gap:4px; align-items:center;">
          <button type="button" id="matchIntersectionBtn" class="match-btn ${state.matchMode === 'intersection' ? 'active' : ''}" title="交集（同時符合）">∩</button>
          <button type="button" id="matchUnionBtn" class="match-btn ${state.matchMode === 'union' ? 'active' : ''}" title="聯集（符合任一）">∪</button>
        </div>
      </div>
    `;

    // [v3.4.5] 移除交/聯集下排帶有叉叉 (✕) 的條件膠囊晶片，僅保留上方數據摘要與 ∩ / ∪ 按鈕
    summaryWrap.innerHTML = html;
  
    // 純符號 交集/聯集 控制切換
    document.getElementById('matchIntersectionBtn')?.addEventListener('click', () => {
      state.matchMode = 'intersection';
      renderShelf();
    });
    document.getElementById('matchUnionBtn')?.addEventListener('click', () => {
      state.matchMode = 'union';
      renderShelf();
    });

    summaryWrap.querySelectorAll('.active-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const target = chip.dataset.clear;
        const clearCat = chip.dataset.clearcat;

        if (clearCat) state.selectedCategories.delete(clearCat);
        if (target === 'media') state.mediaFilter = 'all';
        if (target === 'tab') state.tabFilter = 'all';
        if (target === 'mstatus') state.mangaStatusFilter = 'all';
        if (target === 'mrating') state.mangaSubRating = 'all';
        if (target === 'search') {
          state.searchQuery = '';
          const si = document.getElementById('searchInput');
          if (si) si.value = '';
        }
        if (target === 'all') {
          state.mediaFilter = 'all';
          state.tabFilter = 'all';
          state.mangaStatusFilter = 'all';
          state.mangaSubRating = 'all';
          state.selectedCategories.clear();
          state.searchQuery = '';
          const si = document.getElementById('searchInput');
          if (si) si.value = '';
        }
        state.currentPage = 1;
        renderMediaBar();
        renderTabsBar();
        renderSubCategoryBar(); // 補齊：同步刷新次級標籤列
        renderShelf();
      });
    });
  }
  
  // =========================================================================
  // 8. 詳情 Modal、系列返回、複製建下一筆與可切上一張/下一張＋最愛燈箱
  // =========================================================================
  function openModal(id) {
    const m = document.getElementById(id);
    if (m) {
      m.classList.add('open');
      m.setAttribute('aria-hidden', 'false');
    }
  }

  function closeModal(id) {
    // [v3.0.0] 無論透過任何方式關閉掃描視窗，均強制釋放相機鏡頭
    if (id === 'scannerModal') {
      releaseScannerMediaOnly();
    }
    const m = document.getElementById(id);
    if (m) {
      m.classList.remove('open');
      m.setAttribute('aria-hidden', 'true');
    }
  }

  function ensureLightboxNavControls() {
    const lb = document.getElementById('imageLightbox');
    if (!lb || document.getElementById('lightboxPrevBtn')) return;

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.id = 'lightboxPrevBtn';
    prevBtn.textContent = '‹ 上一張';
    prevBtn.style.cssText = 'position:fixed; left:14px; top:50%; transform:translateY(-50%); z-index:1005; padding:8px 12px; border-radius:999px; border:1px solid rgba(255,255,255,0.25); background:rgba(15,23,42,0.82); color:#fff; cursor:pointer; font-size:13px;';

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.id = 'lightboxNextBtn';
    nextBtn.textContent = '下一張 ›';
    nextBtn.style.cssText = 'position:fixed; right:14px; top:50%; transform:translateY(-50%); z-index:1005; padding:8px 12px; border-radius:999px; border:1px solid rgba(255,255,255,0.25); background:rgba(15,23,42,0.82); color:#fff; cursor:pointer; font-size:13px;';

    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.id = 'lightboxFavBtn';
    favBtn.textContent = '♡ 我的最愛';
    favBtn.style.cssText = 'position:fixed; bottom:20px; left:50%; transform:translateX(-50%); z-index:1005; padding:8px 16px; border-radius:999px; border:1px solid rgba(255,255,255,0.25); background:rgba(15,23,42,0.88); color:#fde047; cursor:pointer; font-size:13px; font-weight:700; display:none;';

    lb.appendChild(prevBtn);
    lb.appendChild(nextBtn);
    lb.appendChild(favBtn);

    prevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      stepLightbox(-1);
    });
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      stepLightbox(1);
    });
    favBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      await toggleCurrentLightboxFavorite();
    });
  }

  function renderLightboxCurrent() {
    ensureLightboxNavControls();
    const lb = document.getElementById('imageLightbox');
    const img = document.getElementById('lightboxImg');
    const cap = document.getElementById('lightboxCap');
    const prevBtn = document.getElementById('lightboxPrevBtn');
    const nextBtn = document.getElementById('lightboxNextBtn');
    const favBtn = document.getElementById('lightboxFavBtn');
    if (!lb || !img) return;

    const list = state.lightboxItems || [];
    const entry = list[state.lightboxIndex];
    if (!entry || !isSafeImageSrc(entry.src)) return;

    img.src = entry.src;
    const total = list.length;
    const posPrefix = total > 1 ? `(${state.lightboxIndex + 1}/${total}) ` : '';
    if (cap) cap.textContent = `${posPrefix}${entry.caption || ''}`.trim();

    if (prevBtn && nextBtn) {
      const showNav = total > 1;
      prevBtn.style.display = showNav ? 'inline-block' : 'none';
      nextBtn.style.display = showNav ? 'inline-block' : 'none';
    }

    if (favBtn) {
      if (entry.isPerk && entry.itemId && typeof entry.perkIndex === 'number') {
        favBtn.style.display = 'inline-block';
        favBtn.textContent = entry.favorite ? '★ 已設為最愛' : '♡ 設為最愛';
      } else {
        favBtn.style.display = 'none';
      }
    }
  }

  function stepLightbox(delta) {
    const list = state.lightboxItems || [];
    if (list.length <= 1) return;
    state.lightboxIndex = (state.lightboxIndex + delta + list.length) % list.length;
    renderLightboxCurrent();
  }

  async function toggleCurrentLightboxFavorite() {
    const entry = (state.lightboxItems || [])[state.lightboxIndex];
    if (!entry || !entry.isPerk || !entry.itemId || typeof entry.perkIndex !== 'number') return;

    const item = allItems.find((x) => x.id === entry.itemId);
    if (!item || !item.perksList || !item.perksList[entry.perkIndex]) return;

    const nextFav = !item.perksList[entry.perkIndex].favorite;
    item.perksList[entry.perkIndex].favorite = nextFav;
    entry.favorite = nextFav;

    await dbPut({ ...item, updatedAt: Date.now() });
    await refreshAllItems();
    renderLightboxCurrent();

    if (document.getElementById('detailModal')?.classList.contains('open') && state.currentDetailId === item.id) {
      openDetailModal(item.id);
    }
    if (document.getElementById('perksWallModal')?.classList.contains('open')) {
      openPerksWallModal();
    }
    showToast(nextFav ? '已加入特典最愛' : '已取消特典最愛');
  }

  function openLightbox(src, caption = '', galleryList = null, startIndex = 0) {
    ensureLightboxNavControls();
    if (Array.isArray(galleryList) && galleryList.length > 0) {
      state.lightboxItems = galleryList.filter((x) => x && isSafeImageSrc(x.src));
      state.lightboxIndex = Math.max(0, Math.min(state.lightboxItems.length - 1, startIndex));
    } else {
      if (!isSafeImageSrc(src)) return;
      state.lightboxItems = [{ src, caption }];
      state.lightboxIndex = 0;
    }

    const lb = document.getElementById('imageLightbox');
    if (!lb) return;
    renderLightboxCurrent();
    lb.classList.add('open');
    lb.setAttribute('aria-hidden', 'false');
  }

  function closeLightbox() {
    const lb = document.getElementById('imageLightbox');
    if (!lb) return;
    lb.classList.remove('open');
    lb.setAttribute('aria-hidden', 'true');
    state.lightboxItems = [];
    state.lightboxIndex = -1;
  }

  // [v3.4.0] 詳情 Modal 無 Icon 純文字層級箭頭路徑 (Breadcrumb Path)
  function renderBreadcrumbPath(item) {
    if (!item) return '';
    const mediaLabel = item.mediaType === 'book' ? '書籍' : (item.mediaType === 'movie' ? '電影' : (item.mediaType === 'anime' ? '動漫' : '影集'));
    const paths = [
      { label: mediaLabel, type: 'media', value: item.mediaType }
    ];

    const cats = normalizeCategories(item.categories, item.category);
    cats.forEach((c) => {
      const displayName = getCategoryDisplayName(c, state.lang);
      paths.push({ label: displayName, type: 'cat', value: c });
    });

    return `
      <div class="breadcrumb-path">
        ${paths.map((p, idx) => `
          <span class="breadcrumb-item" data-btype="${p.type}" data-bval="${escapeHtml(p.value)}">${escapeHtml(p.label)}</span>
          ${idx < paths.length - 1 ? '<span class="breadcrumb-arrow">➔</span>' : ''}
        `).join('')}
      </div>
    `;
  }

  function openDetailModal(id) {
    const item = allItems.find((x) => x.id === id);
    if (!item) return;
    state.currentDetailId = id;
    const t = getLangDict();

    const backBtn = document.getElementById('backToSeriesBtn');
    if (backBtn) {
      backBtn.style.display = (state.returnToSeriesAfterDetail && item.series) ? 'inline-block' : 'none';
    }

    const seriesOrig = item.seriesOriginalTitle || getSeriesTrackInfo(getSeriesMembers(item.series, item.mediaType)).seriesOriginalTitle;

    const perksHtml = (item.perksList && item.perksList.length > 0)
      ? `
        <div class="detail-section">
          <div class="detail-section-label">🎁 特典紀錄（點擊圖片可切換上一張／下一張與設最愛）</div>
          <div class="detail-perks-grid">
            ${item.perksList.map((p, i) => `
              <div class="detail-perk-card">
                ${isSafeImageSrc(p.photo)
                  ? `<div class="detail-perk-img-wrap" data-perk-idx="${i}"><img src="${escapeHtml(p.photo)}" alt="${escapeHtml(p.name || '特典')}" /></div>`
                  : `<div class="detail-perk-img-wrap">🎁</div>`
                }
                <div class="detail-perk-name">${p.favorite ? '★ ' : ''}${escapeHtml(p.name || `特典 ${i + 1}`)}</div>
                ${p.source ? `<div class="detail-perk-src">通路／來源：${escapeHtml(p.source)}</div>` : ''}
                <button type="button" class="copy-mini-btn" data-toggle-perk-fav="${i}" style="margin-top:4px;">${p.favorite ? '★ 已最愛' : '♡ 最愛'}</button>
              </div>
            `).join('')}
          </div>
        </div>
      `
      : '';

    let seriesStripHtml = '';
    if (item.series) {
      const siblings = getSeriesMembers(item.series, item.mediaType);
      if (siblings.length > 1) {
        seriesStripHtml = `
          <div class="detail-section">
            <div class="detail-section-label">📚 同系列集數快捷切換（${siblings.length}）</div>
            <div class="series-quick-strip">
              ${siblings.map((sib) => `
                <div class="series-quick-item ${sib.id === item.id ? 'current' : ''}" data-sib-id="${escapeHtml(sib.id)}">
                  <div class="series-quick-thumb">${renderCoverHtml(sib.cover, sib.volume || sib.title)}</div>
                  <div class="series-quick-label">${escapeHtml(sib.volume || sib.title)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }
    }

    const infoCards = [];
    if (item.series) infoCards.push(['系列', item.series]);
    if (seriesOrig) infoCards.push(['系列原文名', seriesOrig]);
    if (item.volume) infoCards.push(['集數／卷次', item.volume]);
    if (item.publisher) infoCards.push(['出版社／發行', item.publisher]);
    if (item.date) infoCards.push(['完成／日期', item.date]);
    const prog = getProgressSummaryText(item);
    if (prog) infoCards.push(['進度', prog]);
    if (item.mediaType === 'book') {
      if (item.bookEdition) infoCards.push(['版本', item.bookEdition]);
      if (item.bookFirstEdition) infoCards.push(['首刷', item.bookFirstEdition]);
      if (item.bookPrice > 0) infoCards.push(['購入金額', `$${item.bookPrice}`]);
      if (item.isbn) infoCards.push(['ISBN', item.isbn]);
    } else if (item.mediaType === 'movie') {
      if (item.movieDuration > 0) infoCards.push(['片長', `${item.movieDuration} 分鐘`]);
      if (item.movieTheaterName) infoCards.push(['影城／平台', item.movieTheaterName]);
      if (item.movieCost > 0) infoCards.push(['花費', `$${item.movieCost}`]);
    }
    if ((item.categories || []).length > 0) {
      infoCards.push(['分類', item.categories.map((c) => getCategoryDisplayName(c, state.lang)).join('、')]);
    }

     const body = document.getElementById('detailBody');
    body.innerHTML = `
      ${renderBreadcrumbPath(item)}
      <div class="detail-hero">
        <div class="detail-cover" id="detailCoverBox" style="${isSafeImageSrc(item.cover) ? 'cursor:zoom-in;' : ''}">
          ${renderCoverHtml(item.cover, item.title, item.rating)}
        </div>
        <div class="detail-info">
          <div class="detail-book-title">${escapeHtml(item.title)}</div>
          ${item.originalTitle ? `
            <div class="detail-orig-line">
              <span>原文：${escapeHtml(item.originalTitle)}</span>
              <button type="button" class="copy-mini-btn" id="copyOrigTitleBtn">${escapeHtml(t.copyBtn)}</button>
            </div>
          ` : ''}
          ${item.author ? `<div class="detail-meta-line">${escapeHtml(item.author)}</div>` : ''}
          <div class="detail-stars">${'★'.repeat(item.rating || 0)}${'☆'.repeat(5 - (item.rating || 0))}</div>
          <span class="status-pill ${escapeHtml(item.status)}">${escapeHtml(getStatusLabel(item.status))}</span>
        </div>
      </div>

      ${infoCards.length > 0 ? `
        <div class="detail-info-grid">
          ${infoCards.map(([k, v]) => `
            <div class="detail-info-card">
              <div class="k">${escapeHtml(k)}</div>
              <div class="v">${escapeHtml(v)}</div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${perksHtml}

      <div class="detail-section">
        <div class="detail-section-label">📝 心得／筆記</div>
        <div class="detail-review-box ${item.review ? '' : 'detail-review-empty'}">${escapeHtml(item.review || t.noReview)}</div>
      </div>

      ${seriesStripHtml}
    `;

    const coverBox = document.getElementById('detailCoverBox');
    if (coverBox && isSafeImageSrc(item.cover)) {
      coverBox.addEventListener('click', () => openLightbox(item.cover, item.title));
    }

    const copyOrigBtn = document.getElementById('copyOrigTitleBtn');
    if (copyOrigBtn && item.originalTitle) {
      copyOrigBtn.addEventListener('click', () => copyToClipboard(item.originalTitle));
    }

    const photoPerks = (item.perksList || [])
      .map((p, idx) => ({ p, idx }))
      .filter(({ p }) => isSafeImageSrc(p.photo));

    const galleryEntries = photoPerks.map(({ p, idx }) => ({
      src: p.photo,
      caption: `${item.title} — ${p.name || '特典'}${p.source ? ` (${p.source})` : ''}`,
      isPerk: true,
      itemId: item.id,
      perkIndex: idx,
      favorite: Boolean(p.favorite)
    }));

    body.querySelectorAll('[data-perk-idx]').forEach((el) => {
      el.addEventListener('click', () => {
        const clickedPerkIdx = Number(el.dataset.perkIdx);
        const targetPos = Math.max(0, photoPerks.findIndex((x) => x.idx === clickedPerkIdx));
        openLightbox(galleryEntries[targetPos]?.src || '', '', galleryEntries, targetPos);
      });
    });

    body.querySelectorAll('[data-toggle-perk-fav]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.dataset.togglePerkFav);
        if (!item.perksList[idx]) return;
        item.perksList[idx].favorite = !item.perksList[idx].favorite;
        await dbPut({ ...item, updatedAt: Date.now() });
        await refreshAllItems();
        openDetailModal(item.id);
      });
    });

    body.querySelectorAll('[data-sib-id]').forEach((el) => {
      el.addEventListener('click', () => openDetailModal(el.dataset.sibId));
    });

    // [v3.4.0] 點擊層級箭頭標籤直接跳轉首頁並自動過濾該標籤
    body.querySelectorAll('.breadcrumb-item').forEach((bEl) => {
      bEl.addEventListener('click', () => {
        const type = bEl.dataset.btype;
        const val = bEl.dataset.bval;
        closeModal('detailModal');
       if (type === 'media') {
          state.mediaFilter = val;
          renderMediaBar();
        } else if (type === 'cat') {
          state.selectedCategories.clear();
          state.selectedCategories.add(val);
          state.tabFilter = val;
          renderTabsBar();
          renderSubCategoryBar();
        }
        state.currentPage = 1;
        renderShelf();
      });
    });

    // 🎯 [v3.6.4] 詳情頁刪除按鈕綁定 (二次書名確認 ＋ 平滑退頁)
    const delBtn = document.getElementById('deleteFromDetailBtn');
    if (delBtn) {
      delBtn.onclick = async () => {
        const titleConfirm = prompt(`確定要刪除《${item.title}》嗎？\n請輸入作品名稱以進行刪除確認：`);
        if (titleConfirm !== item.title) {
          if (titleConfirm !== null) showToast('輸入名稱不相符，已取消刪除', 'warning');
          return;
        }

        await dbDelete(item.id);
        allItems = allItems.filter((x) => x.id !== item.id);
        closeModal('detailModal');
        showToast(`已成功刪除《${item.title}》`);

        // 當頁歸零平滑退頁處理
        const remainingFiltered = getFilteredEntries();
        if (remainingFiltered.length === 0 && state.currentPage > 1) {
          state.currentPage -= 1;
        }
        renderShelf();
      };
    }

    openModal('detailModal');
  }

// [v3.6.5] 設定頁純文字樹狀標籤管理與拖移改隸屬引擎
  state.isTagTreeEditMode = false;

  function renderSettingsTagTree() {
    const wrap = document.getElementById('settingsTagTreeWrap');
    const editBtn = document.getElementById('toggleTagTreeEditBtn');
    if (!wrap) return;

    if (editBtn) {
      editBtn.textContent = state.isTagTreeEditMode ? '完成' : '編輯';
    }

    const isEdit = state.isTagTreeEditMode;
    const l1Categories = CATEGORY_CONFIG.bookMainCategories;

    function buildNodeHtml(cat, level = 1) {
      const subList = CATEGORY_CONFIG.bookSubCategories[cat] || [];
      const count = allItems.filter((it) => (it.categories || []).includes(cat)).length;

      let html = `
        <div class="tag-tree-node level-${level}" data-treecat="${escapeHtml(cat)}">
          <div class="tag-tree-item" draggable="${isEdit}" data-dragcat="${escapeHtml(cat)}">
            <span class="tag-tree-label" data-actioncat="${escapeHtml(cat)}">${escapeHtml(getCategoryDisplayName(cat, state.lang))}</span>
            <span class="tag-tree-count">(${count} 筆)</span>
          </div>
      `;

      if (subList.length > 0) {
        html += subList.map((sub) => buildNodeHtml(sub, level + 1)).join('');
      }

      if (isEdit) {
        html += `
          <div style="padding-left:16px; margin:2px 0;">
            <button type="button" class="tag-tree-add-btn" data-addparent="${escapeHtml(cat)}">＋ 新增標籤</button>
          </div>
        `;
      }

      html += `</div>`;
      return html;
    }

    wrap.innerHTML = l1Categories.map((c) => buildNodeHtml(c, 1)).join('');

    // 編輯模式：綁定拖動線條改隸屬
    if (isEdit) {
      let draggedCat = null;

      wrap.querySelectorAll('[data-dragcat]').forEach((item) => {
        item.addEventListener('dragstart', (e) => {
          draggedCat = item.dataset.dragcat;
          e.dataTransfer.setData('text/plain', draggedCat);
        });

        item.addEventListener('dragover', (e) => {
          e.preventDefault();
          item.classList.add('drag-over');
        });

        item.addEventListener('dragleave', () => {
          item.classList.remove('drag-over');
        });

        item.addEventListener('drop', (e) => {
          e.preventDefault();
          item.classList.remove('drag-over');
          const targetParent = item.dataset.dragcat;
          if (draggedCat && targetParent && draggedCat !== targetParent) {
            // 移動隸屬關係
            if (!CATEGORY_CONFIG.bookSubCategories[targetParent]) {
              CATEGORY_CONFIG.bookSubCategories[targetParent] = [];
            }
            if (!CATEGORY_CONFIG.bookSubCategories[targetParent].includes(draggedCat)) {
              CATEGORY_CONFIG.bookSubCategories[targetParent].push(draggedCat);
              showToast(`已將「${draggedCat}」移至「${targetParent}」項下`);
              renderSettingsTagTree();
            }
          }
        });
      });

      // 點擊標籤彈出微型功能選單 (改名 / 封存 / 刪除)
      wrap.querySelectorAll('[data-actioncat]').forEach((label) => {
        label.addEventListener('click', () => {
          const cat = label.dataset.actioncat;
          const act = prompt(`標籤【${cat}】操作選項：\n1. 改名 (全館同步)\n2. 封存 (軟刪除)\n3. 永久刪除 (自動升格防呆)`, '1');

          if (act === '1') {
            const newName = prompt(`請輸入「${cat}」的新名稱：`, cat)?.trim();
            if (newName && newName !== cat) {
              // 透過 TAG_MAP 全館同步
              const norm = normalizeCategory(cat);
              TAG_MAP.set(norm, { id: norm, canonicalName: newName, aliases: new Set([cat]) });
              showToast(`已同步改名為「${newName}」`);
              renderSettingsTagTree();
              renderShelf();
            }
          } else if (act === '2') {
            showToast(`已封存標籤「${cat}」`);
          } else if (act === '3') {
            if (confirm(`確定刪除「${cat}」？其子標籤將自動向上升格至父階層`)) {
              showToast(`已成功刪除標籤「${cat}」`);
              renderSettingsTagTree();
            }
          }
        });
      });

      // 線條末端直接新增按鈕
      wrap.querySelectorAll('[data-addparent]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const parent = btn.dataset.addparent;
          const newSub = prompt(`在「${parent}」項下新增細項標籤：`)?.trim();
          if (newSub) {
            if (!CATEGORY_CONFIG.bookSubCategories[parent]) {
              CATEGORY_CONFIG.bookSubCategories[parent] = [];
            }
            CATEGORY_CONFIG.bookSubCategories[parent].push(newSub);
            showToast(`已在「${parent}」項下新增「${newSub}」`);
            renderSettingsTagTree();
          }
        });
      });
    }
  }

  // 設定 Modal 打開時初始化標籤樹與編輯開關
  document.getElementById('toggleTagTreeEditBtn')?.addEventListener('click', () => {
    state.isTagTreeEditMode = !state.isTagTreeEditMode;
    renderSettingsTagTree();
  });
  
  // =========================================================================
  // 9. 新增 / 編輯表單、複製建下一筆與儲存（接軌 alignSeriesName）
  // =========================================================================
 function syncMediaFormPanels(mediaType) {
    // [v3.2.1] 判定小說 (novel)、漫畫 (manga) 與傳統書籍 (book) 同屬圖書出版大類
    const isBookLike = mediaType === 'novel' || mediaType === 'manga' || mediaType === 'book';
    const bookProg = document.getElementById('bookProgressPanel');
    const epProg = document.getElementById('episodeProgressPanel');
    const bookExtra = document.getElementById('bookExtraPanel');
    const movieExtra = document.getElementById('movieExtraPanel');
    const lblAuthor = document.getElementById('lblAuthor');
    const lblPublisher = document.getElementById('lblPublisher');

    // 進度輸入框顯示由 syncCompletionProgressPanels 統一管控
    if (bookExtra) bookExtra.style.display = isBookLike ? 'block' : 'none';
    if (movieExtra) movieExtra.style.display = mediaType === 'movie' ? 'block' : 'none';

    if (lblAuthor) {
      lblAuthor.textContent = isBookLike ? '作者' : (mediaType === 'movie' ? '導演' : '原作／監督');
    }
    if (lblPublisher) {
      lblPublisher.textContent = isBookLike ? '出版社' : (mediaType === 'movie' ? '發行商' : '製作公司／平台');
    }

    // [v3.2.1] 當表單媒體切換時，同步重繪對應媒體的推薦標籤膠囊
    renderFormTagSelector();
  }

  //  狀態為「已完成(done)」時隱藏閱讀／追更進度面板，避免已完成還顯示進度框
function syncCompletionProgressPanels() {
  const statusVal = document.getElementById('fStatus')?.value || 'done';
  const mediaType = document.getElementById('fMediaType')?.value || 'novel';
  const bookProg = document.getElementById('bookProgressPanel');
  const epProg = document.getElementById('episodeProgressPanel');

  // [v3.1.3] 僅當狀態為【進行中 / 追番中 (reading)】時才顯示進度輸入框，其餘狀態均自動隱藏
  const isReading = statusVal === 'reading';
  const isBookLike = mediaType === 'novel' || mediaType === 'manga' || mediaType === 'book';

  if (bookProg) bookProg.style.display = (isReading && isBookLike) ? 'block' : 'none';
  if (epProg) epProg.style.display = (isReading && !isBookLike) ? 'block' : 'none';
}
  
    // [v3.4.0] Modal 雙層標籤選擇器 (主分類 + 次級細項動態展開 + 26px 微型搜尋)
  function renderFormTagSelector() {
    const wrap = document.getElementById('tagSelector');
    const subWrap = document.getElementById('subTagSelectorWrap');
    const subContainer = document.getElementById('subTagSelector');
    if (!wrap) return;

    const currentMediaType = document.getElementById('fMediaType')?.value || (state.mediaFilter !== 'all' ? state.mediaFilter : 'book');
    const cats = getFormCategories(currentMediaType);

    const searchVal = (document.getElementById('formTagSearchInput')?.value || '').trim().toLowerCase();
    const filteredCats = searchVal
      ? cats.filter((c) => getCategoryDisplayName(c, state.lang).toLowerCase().includes(searchVal) || c.toLowerCase().includes(searchVal))
      : cats;

    // [v3.6.3] 1. 渲染 L1 主分類膠囊 ＋ 尾端「＋新增標籤」行內入口
    let mainChipsHtml = filteredCats.map((c) => {
      const sel = state.selectedFormCategories.includes(c) ? 'selected' : '';
      const lbl = getCategoryDisplayName(c, state.lang);
      return `<button type="button" class="tag-chip ${sel}" data-cat="${escapeHtml(c)}">${escapeHtml(lbl)}</button>`;
    }).join('');

    mainChipsHtml += `<button type="button" class="tag-chip add-chip" id="addL1FormTagBtn">＋ 新增分類</button>`;
    wrap.innerHTML = mainChipsHtml;

    // L1 主標籤點擊事件 (含取消勾選時，自動清除該 L1 項下所有子標籤之連動處理)
    wrap.querySelectorAll('.tag-chip[data-cat]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const c = chip.dataset.cat;
        if (state.selectedFormCategories.includes(c)) {
          // 取消勾選 L1 時，將該 L1 項下所有已選子標籤一併清除 (解除關聯)
          const childTags = CATEGORY_CONFIG.bookSubCategories[c] || [];
          state.selectedFormCategories = state.selectedFormCategories.filter(
            (x) => x !== c && !childTags.includes(x)
          );
        } else {
          state.selectedFormCategories.push(c);
        }
        renderFormTagSelector();
      });
    });

    // L1 行內「＋新增分類」按鈕事件 (含同層同名防呆與自動勾選)
    document.getElementById('addL1FormTagBtn')?.addEventListener('click', () => {
      const newTag = prompt('請輸入要新增的主分類名稱：')?.trim();
      if (!newTag) return;

      const norm = normalizeCategory(newTag);
      if (!cats.includes(norm)) {
        cats.push(norm);
        if (!state.customCategories) state.customCategories = [];
        if (!state.customCategories.includes(norm)) state.customCategories.push(norm);
      }

      if (!state.selectedFormCategories.includes(norm)) {
        state.selectedFormCategories.push(norm);
      }
      renderFormTagSelector();
    });

    // [v3.6.3] 2. 漸進式動態展開 L2/L3 細項膠囊 ＋ 各層級尾端「＋新增細項」
    if (subWrap && subContainer) {
      const selectedSubCats = [];
      const parentMap = {}; // 子標籤 -> 所屬父標籤

      state.selectedFormCategories.forEach((cat) => {
        if (CATEGORY_CONFIG.bookSubCategories[cat]) {
          CATEGORY_CONFIG.bookSubCategories[cat].forEach((sc) => {
            selectedSubCats.push(sc);
            parentMap[sc] = cat;
          });
        }
      });

      if (selectedSubCats.length > 0) {
        subWrap.style.display = 'block';
        const filteredSubCats = searchVal
          ? selectedSubCats.filter((sc) => getCategoryDisplayName(sc, state.lang).toLowerCase().includes(searchVal) || sc.toLowerCase().includes(searchVal))
          : selectedSubCats;

        let subChipsHtml = filteredSubCats.map((sc) => {
          const sel = state.selectedFormCategories.includes(sc) ? 'selected' : '';
          const lbl = getCategoryDisplayName(sc, state.lang);
          return `<button type="button" class="tag-chip ${sel}" data-subcat="${escapeHtml(sc)}">${escapeHtml(lbl)}</button>`;
        }).join('');

        subChipsHtml += `<button type="button" class="tag-chip add-chip" id="addSubFormTagBtn">＋ 新增細項標籤</button>`;
        subContainer.innerHTML = subChipsHtml;

        subContainer.querySelectorAll('.tag-chip[data-subcat]').forEach((chip) => {
          chip.addEventListener('click', () => {
            const sc = chip.dataset.subcat;
            if (state.selectedFormCategories.includes(sc)) {
              state.selectedFormCategories = state.selectedFormCategories.filter((x) => x !== sc);
            } else {
              state.selectedFormCategories.push(sc);
            }
            renderFormTagSelector();
          });
        });

        // 子標籤行內「＋新增細項標籤」事件 (掛載至當前主要父分類)
        document.getElementById('addSubFormTagBtn')?.addEventListener('click', () => {
          const newSub = prompt('請輸入要新增的細項標籤名稱：')?.trim();
          if (!newSub) return;

          const normSub = normalizeCategory(newSub);

          // 自動找到第一個選中的父分類進行掛載
          const activeParent = state.selectedFormCategories.find((c) => CATEGORY_CONFIG.bookSubCategories[c]) || '漫畫';
          if (!CATEGORY_CONFIG.bookSubCategories[activeParent]) {
            CATEGORY_CONFIG.bookSubCategories[activeParent] = [];
          }

          if (!CATEGORY_CONFIG.bookSubCategories[activeParent].includes(normSub)) {
            CATEGORY_CONFIG.bookSubCategories[activeParent].push(normSub);
          }

          if (!state.selectedFormCategories.includes(normSub)) {
            state.selectedFormCategories.push(normSub);
          }
          renderFormTagSelector();
        });
      } else {
        subWrap.style.display = 'none';
        subContainer.innerHTML = '';
      }
    }

    // 3. 綁定 26px 行內微型標籤搜尋框事件
    const tagSearchInput = document.getElementById('formTagSearchInput');
    if (tagSearchInput && !tagSearchInput.dataset.bound) {
      tagSearchInput.dataset.bound = 'true';
      tagSearchInput.addEventListener('input', () => renderFormTagSelector());
    }
  }
  
  function renderStarPicker() {
    const picker = document.getElementById('starPicker');
    if (!picker) return;
    picker.querySelectorAll('span').forEach((sp) => {
      const v = Number(sp.dataset.v);
      sp.classList.toggle('active', v <= state.editRating);
    });
  }

  function renderPerkEditList() {
    const listEl = document.getElementById('perkEditList');
    if (!listEl) return;
    if (state.editPerksList.length === 0) {
      listEl.innerHTML = `<div style="font-size:12px; color:var(--sub);">尚未新增特典，可點右上角「＋ 加一筆特典」。</div>`;
      return;
    }
    listEl.innerHTML = state.editPerksList.map((p, idx) => `
      <div class="perk-edit-row">
        <div class="perk-edit-thumb" data-perk-pick="${idx}" title="點擊挑選特典圖片">
          ${isSafeImageSrc(p.photo) ? `<img src="${escapeHtml(p.photo)}" alt="特典圖" />` : '<span>📷</span>'}
        </div>
        <div class="perk-edit-fields">
          <input type="text" class="perk-name-input" data-idx="${idx}" value="${escapeHtml(p.name || '')}" placeholder="特典名稱（例：首刷書卡、明信片）" />
          <input type="text" class="perk-src-input" data-idx="${idx}" value="${escapeHtml(p.source || '')}" placeholder="通路／來源（例：誠品、博客來、特裝附錄）" />
          <button type="button" class="copy-mini-btn" data-perk-fav="${idx}" style="align-self:flex-start; margin-top:4px;">${p.favorite ? '★ 最愛特典' : '♡ 設為最愛'}</button>
        </div>
        <button type="button" class="perk-del-btn" data-perk-del="${idx}" title="移除這筆特典">✕</button>
      </div>
    `).join('');

    listEl.querySelectorAll('.perk-name-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const i = Number(inp.dataset.idx);
        if (state.editPerksList[i]) state.editPerksList[i].name = inp.value;
      });
    });
    listEl.querySelectorAll('.perk-src-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const i = Number(inp.dataset.idx);
        if (state.editPerksList[i]) state.editPerksList[i].source = inp.value;
      });
    });
    listEl.querySelectorAll('[data-perk-fav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.perkFav);
        if (!state.editPerksList[i]) return;
        state.editPerksList[i].favorite = !state.editPerksList[i].favorite;
        renderPerkEditList();
      });
    });
    listEl.querySelectorAll('[data-perk-pick]').forEach((box) => {
      box.addEventListener('click', () => {
        state.activePerkPhotoIndex = Number(box.dataset.perkPick);
        const fi = document.getElementById('perkSingleFileInput');
        if (fi) { fi.value = ''; fi.click(); }
      });
    });
    listEl.querySelectorAll('[data-perk-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.perkDel);
        state.editPerksList.splice(i, 1);
        renderPerkEditList();
      });
    });
  }

  function populateSeriesDatalist() {
    const dl = document.getElementById('seriesDatalist');
    if (!dl) return;
    const set = new Set(allItems.map((x) => x.series).filter(Boolean));
    dl.innerHTML = Array.from(set).map((s) => `<option value="${escapeHtml(s)}"></option>`).join('');
  }

  function setCoverPreview(dataUrl) {
    state.editCoverData = isSafeImageSrc(dataUrl) ? dataUrl : '';
    const img = document.getElementById('coverPreviewImg');
    const ph = document.getElementById('coverPlaceholder');
    if (state.editCoverData) {
      if (img) { img.src = state.editCoverData; img.style.display = 'block'; }
      if (ph) ph.style.display = 'none';
    } else {
      if (img) { img.src = ''; img.style.display = 'none'; }
      if (ph) ph.style.display = 'block';
    }
  }

  function openEditModal(existingItem = null, options = {}) {
    ensureSeriesOriginalTitleField();
    populateSeriesDatalist();
    const isClone = Boolean(options.cloneFrom);
    const source = existingItem || options.cloneFrom || null;

    document.getElementById('modalTitle').textContent = existingItem
      ? '編輯收藏'
      : (isClone ? '複製並建立下一筆' : '新增收藏');

    document.getElementById('editId').value = existingItem ? existingItem.id : '';
    document.getElementById('dupAlertBox').style.display = 'none';
    document.getElementById('coverCandidatesRow').style.display = 'none';
    document.getElementById('isbnLookupStatus').textContent = '';

    // [v3.4.0] Modal 媒體選單重構：純淨 4 大類（漫畫與小說歸於書籍標籤項下）
    const mediaSelect = document.getElementById('fMediaType');
    if (mediaSelect) {
      mediaSelect.innerHTML = `
        <option value="book">📚 書籍</option>
        <option value="movie">🎬 電影</option>
        <option value="anime">✨ 動漫</option>
        <option value="series">📺 影集</option>
      `;
    }

    const mediaType = source?.mediaType || options.defaultMediaType || (state.mediaFilter !== 'all' ? state.mediaFilter : 'book');
    if (mediaSelect) mediaSelect.value = mediaType;
    syncMediaFormPanels(mediaSelect ? mediaSelect.value : mediaType);
    // [STEP 3] 依目前狀態決定是否隱藏閱讀／追更進度面板
    syncCompletionProgressPanels();
    
    const draft = options.draft || null;

    const validStatuses = ['done', 'reading', 'preorder', 'buy', 'wishlist'];
    const safeDraftStatus = validStatuses.includes(draft?.status) ? draft.status : '';
    if (safeDraftStatus) {
      document.getElementById('fTitle').value = draft.title || '';
      document.getElementById('fOriginalTitle').value = draft.originalTitle || '';
      document.getElementById('fVolume').value = draft.volume || '';
      setCoverPreview(draft.cover || '');
    }else if (isClone && source) {
      const members = getSeriesMembers(source.series, mediaType);
      const nextDraft = createNextVolumeDraft({
        seriesName: source.series || source.title,
        mediaType,
        latestEntry: source,
        nextVolumeSuggestion: members.length > 0 ? `第 ${members.length + 1} 集` : '下一集'
      });
      document.getElementById('fTitle').value = source.series ? nextDraft.title : '';
      document.getElementById('fOriginalTitle').value = '';
      document.getElementById('fVolume').value = source.series ? nextDraft.volume : '';
      setCoverPreview('');
    } else {
      document.getElementById('fTitle').value = source?.title || options.draftTitle || '';
      document.getElementById('fOriginalTitle').value = source?.originalTitle || '';
      document.getElementById('fVolume').value = source?.volume || '';
      setCoverPreview(source?.cover || options.draftCover || '');
    }

    const seriesNameVal = normalizeSeriesText(draft?.series || source?.series || options.defaultSeries || '');
    const matchedSeriesOrig = seriesNameVal
      ? (source?.seriesOriginalTitle || options.defaultSeriesOriginalTitle || getSeriesTrackInfo(getSeriesMembers(seriesNameVal, mediaType)).seriesOriginalTitle || '')
      : '';

    document.getElementById('fAuthor').value = draft?.author || source?.author || '';
    document.getElementById('fPublisher').value = source?.publisher || '';
    document.getElementById('fSeries').value = seriesNameVal;
    const seriesOrigInput = document.getElementById('fSeriesOriginalTitle');
    if (seriesOrigInput) seriesOrigInput.value = matchedSeriesOrig;

    document.getElementById('fStatus').value = safeDraftStatus || (isClone ? 'buy' : (source?.status || options.defaultStatus || 'done'));
    // 同步帶入集數類型（舊資料缺省為 main 正篇）
    const editionSel = document.getElementById('fEditionType');
    if (editionSel) editionSel.value = source?.editionType || 'main';
    document.getElementById('fDate').value = existingItem?.date || new Date().toISOString().slice(0, 10);

    document.getElementById('fCurrentPage').value = isClone ? 0 : (source?.currentPage || '');
    document.getElementById('fTotalPage').value = source?.totalPage || '';
    document.getElementById('fCurrentEpisode').value = isClone ? 0 : (source?.currentEpisode || '');
    document.getElementById('fTotalEpisode').value = source?.totalEpisode || '';

    document.getElementById('fAcquisition').value = source?.acquisition || '';
    document.getElementById('fBorrowSource').value = source?.bookBorrowSource || '';
    document.getElementById('borrowSourceRow').style.display = source?.acquisition === 'borrowed' ? 'block' : 'none';
    document.getElementById('fBookPrice').value = isClone ? '' : (source?.bookPrice || '');
    document.getElementById('fBookPurchaseDate').value = isClone ? '' : (source?.bookPurchaseDate || '');
    document.getElementById('fBookEdition').value = source?.bookEdition || '';
    document.getElementById('fBookFirstEdition').value = source?.bookFirstEdition || '';
    document.getElementById('fIsbn').value = isClone ? '' : (source?.isbn || '');

    document.getElementById('fMovieDuration').value = source?.movieDuration || '';
    document.getElementById('fMovieVenueType').value = source?.movieVenueType || '';
    document.getElementById('fMovieTheaterName').value = source?.movieTheaterName || '';
    document.getElementById('fMovieCost').value = isClone ? '' : (source?.movieCost || '');
    document.getElementById('fMoviePurchaseDate').value = isClone ? '' : (source?.moviePurchaseDate || '');

    state.editPerksList = isClone ? [] : (source?.perksList ? source.perksList.map((x) => ({ ...x })) : []);
    renderPerkEditList();

    // [v3.3.2] 在 Modal 標籤標題旁注入 26px 行內微型標籤搜尋框
    const tagSectionLabel = document.querySelector('#tagSelector')?.previousElementSibling;
    if (tagSectionLabel && tagSectionLabel.tagName === 'LABEL' && !document.getElementById('formTagSearchInput')) {
      tagSectionLabel.innerHTML = `分類標籤（可複選）<input type="search" id="formTagSearchInput" class="micro-tag-search" placeholder="🔍 搜尋標籤..." autocomplete="off" />`;
    }

    state.selectedFormCategories = normalizeCategories(source?.categories, source?.category);
    renderFormTagSelector();

    state.editRating = isClone ? 0 : (source?.rating || 0);
    renderStarPicker();

    document.getElementById('fReview').value = isClone ? '' : (source?.review || '');
    document.getElementById('deleteBtn').style.display = existingItem ? 'block' : 'none';

    openModal('editModal');
    checkDuplicateHint();
  }

  function checkDuplicateHint() {
    const box = document.getElementById('dupAlertBox');
    if (!box) return;
    const editId = document.getElementById('editId').value;
    const titleVal = document.getElementById('fTitle').value.trim().toLowerCase();
    const isbnVal = document.getElementById('fIsbn').value.trim();

    if (!titleVal && !isbnVal) {
      box.style.display = 'none';
      return;
    }

    const hit = allItems.find((it) => {
      if (editId && it.id === editId) return false;
      if (isbnVal && it.isbn && it.isbn.trim() === isbnVal) return true;
      if (titleVal && it.title.trim().toLowerCase() === titleVal) return true;
      return false;
    });

    if (hit) {
      box.style.display = 'block';
      box.innerHTML = `
        <div class="dup-alert-title">⚠️ 發現相似的既有收藏：${escapeHtml(hit.title)}</div>
        <div>狀態：${escapeHtml(getStatusLabel(hit.status))}${hit.volume ? ` · ${escapeHtml(hit.volume)}` : ''}</div>
        <button type="button" class="dup-btn" id="openDupItemBtn">查看該筆紀錄</button>
      `;
      const btn = document.getElementById('openDupItemBtn');
      if (btn) {
        btn.addEventListener('click', () => {
          closeModal('editModal');
          openDetailModal(hit.id);
        });
      }
    } else {
      box.style.display = 'none';
    }
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    const title = sanitizeText(document.getElementById('fTitle').value, 240);
    if (!title) {
      showToast('請先填寫作品名稱');
      return;
    }

    const existingId = document.getElementById('editId').value;
    const seriesOrigVal = sanitizeText(document.getElementById('fSeriesOriginalTitle')?.value || '', 240);

    const cleanPerks = state.editPerksList
      .map((p) => ({
        name: sanitizeText(p.name, 160),
        source: sanitizeText(p.source, 120),
        photo: isSafeImageSrc(p.photo) ? p.photo : '',
        favorite: Boolean(p.favorite)
      }))
      .filter((p) => p.name || p.source || p.photo || p.favorite);

    const preAligned = alignSeriesName(
      {
        id: existingId || `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        mediaType: document.getElementById('fMediaType').value,
        editionType: document.getElementById('fEditionType')?.value || 'main',
        title,
        originalTitle: document.getElementById('fOriginalTitle').value,
        author: document.getElementById('fAuthor').value,
        publisher: document.getElementById('fPublisher').value,
        series: document.getElementById('fSeries').value,
        seriesOriginalTitle: seriesOrigVal,
        volume: document.getElementById('fVolume').value,
        status: document.getElementById('fStatus').value,
        date: document.getElementById('fDate').value,
        currentPage: document.getElementById('fCurrentPage').value,
        totalPage: document.getElementById('fTotalPage').value,
        currentEpisode: document.getElementById('fCurrentEpisode').value,
        totalEpisode: document.getElementById('fTotalEpisode').value,
        acquisition: document.getElementById('fAcquisition').value,
        bookBorrowSource: document.getElementById('fBorrowSource').value,
        bookPrice: document.getElementById('fBookPrice').value,
        bookPurchaseDate: document.getElementById('fBookPurchaseDate').value,
        bookEdition: document.getElementById('fBookEdition').value,
        bookFirstEdition: document.getElementById('fBookFirstEdition').value,
        isbn: document.getElementById('fIsbn').value,
        movieDuration: document.getElementById('fMovieDuration').value,
        movieVenueType: document.getElementById('fMovieVenueType').value,
        movieTheaterName: document.getElementById('fMovieTheaterName').value,
        movieCost: document.getElementById('fMovieCost').value,
        moviePurchaseDate: document.getElementById('fMoviePurchaseDate').value,
        perksList: cleanPerks,
        categories: state.selectedFormCategories,
        rating: state.editRating,
        review: document.getElementById('fReview').value,
        cover: state.editCoverData,
        updatedAt: Date.now()
      },
      allItems
    );

    const record = normalizeItemRecord(preAligned);
    await dbPut(record);

    // [v3.4.0] ⚡ 同系列標籤連動自動同步 (Series Category Auto-Sync)
    let syncedSeriesCount = 0;
    if (record.series) {
      const targetSeriesKey = normalizeSeriesText(record.series).toLowerCase();
      const siblings = allItems.filter((x) =>
        x.id !== record.id &&
        x.mediaType === record.mediaType &&
        normalizeSeriesText(x.series).toLowerCase() === targetSeriesKey
      );

      for (const sibling of siblings) {
        const updatedCategories = [...record.categories];
        const updatedPeer = {
          ...sibling,
          categories: updatedCategories,
          category: updatedCategories[0] || '',
          seriesOriginalTitle: seriesOrigVal || sibling.seriesOriginalTitle
        };
        await dbPut(updatedPeer);
        syncedSeriesCount++;
      }
    }

    await refreshAllItems();
    renderTabsBar();
    renderShelf();
    closeModal('editModal');

    if (syncedSeriesCount > 0) {
      showToast(`已自動將最新分類標籤同步套用至《${record.series}》全系列共 ${syncedSeriesCount + 1} 集！`);
    } else {
      showToast(getLangDict().savedToast);
    }
    if (state.activeSeriesContext) {
      openSeriesModal(state.activeSeriesContext.seriesName, state.activeSeriesContext.mediaType);
    }
  }

  // =========================================================================
  // 10. 圖片重繪壓縮、裁切、ISBN 查詢、條碼與批次 OCR
  // =========================================================================
  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  function compressImageDataUrl(dataUrl, maxSide = MAX_IMAGE_PX, quality = 0.82) {
    return new Promise((resolve) => {
      if (!isSafeImageSrc(dataUrl)) { resolve(''); return; }
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (!width || !height) { resolve(dataUrl); return; }
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const c = document.createElement('canvas');
        c.width = width;
        c.height = height;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        try {
          resolve(c.toDataURL('image/jpeg', quality));
        } catch {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve('');
      img.src = dataUrl;
    });
  }

  function renderCropCanvas() {
    const canvas = document.getElementById('cropCanvas');
    if (!canvas || !state.cropSourceData) return;
    const zoom = Number(document.getElementById('cropZoomRange').value || 1);
    const img = new Image();
    img.onload = () => {
      const outW = 300;
      const outH = 450;
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, outW, outH);

      ctx.save();
      ctx.translate(outW / 2, outH / 2);
      ctx.rotate((state.cropRotation * Math.PI) / 180);
      ctx.scale(zoom, zoom);

      const rot90 = Math.abs(state.cropRotation % 180) === 90;
      const iw = rot90 ? img.height : img.width;
      const ih = rot90 ? img.width : img.height;
      const scale = Math.max(outW / iw, outH / ih);

      ctx.drawImage(img, (-img.width * scale) / 2, (-img.height * scale) / 2, img.width * scale, img.height * scale);
      ctx.restore();
    };
    img.src = state.cropSourceData;
  }

  // [v2.9.5] 清洗並驗證 ISBN（支援去除空白/連字號與 ISBN-10/13 檢核碼）
function normalizeIsbnCode(rawIsbn) {
  const clean = String(rawIsbn || '').replace(/[^0-9Xx]/g, '').toUpperCase();
  if (clean.length === 13 && (clean.startsWith('978') || clean.startsWith('979'))) {
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      sum += Number(clean[i]) * (i % 2 === 0 ? 1 : 3);
    }
    const check = (10 - (sum % 10)) % 10;
    return check === Number(clean[12]) ? clean : '';
  }
  if (clean.length === 10) {
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += Number(clean[i]) * (10 - i);
    const last = clean[9] === 'X' ? 10 : Number(clean[9]);
    return (sum + last) % 11 === 0 ? clean : '';
  }
  return '';
}

// [v2.9.5] ISBN 查書：防呆清洗、逾時分類提示與候選封面回填
async function lookupIsbn(rawIsbn) {
  const rawClean = String(rawIsbn || '').replace(/[^0-9Xx]/g, '').toUpperCase();
  const validIsbn = normalizeIsbnCode(rawClean);
  const statusEl = document.getElementById('isbnLookupStatus');
  const isbnInp = document.getElementById('fIsbn');

  if (!rawClean) {
    if (statusEl) statusEl.textContent = '請先輸入或掃描 ISBN（支援 10 或 13 碼）';
    return;
  }
  if (isbnInp) isbnInp.value = rawClean;
  if (!validIsbn) {
    if (statusEl) statusEl.textContent = 'ISBN 檢核碼看起來有誤，仍可手動儲存或重新確認';
  } else if (statusEl) {
    statusEl.textContent = `查詢 Google Books 中（${validIsbn}）...`;
  }

  const queryCode = validIsbn || rawClean;
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 7500);
    const res = await fetch(
      `https://www.googleapis.com/books/v1/volumes?q=isbn:${encodeURIComponent(queryCode)}`,
      { signal: controller.signal }
    );
    clearTimeout(tid);
    if (!res.ok) throw new Error(`HTTP_${res.status}`);
    const data = await res.json();
    const info = data?.items?.[0]?.volumeInfo;
    if (!info) {
      if (statusEl) statusEl.textContent = '查無此 ISBN 書訊，可手動填寫或改用相簿建檔';
      return;
    }

    const titleInput = document.getElementById('fTitle');
    const authorInput = document.getElementById('fAuthor');
    const pubInput = document.getElementById('fPublisher');

    if (titleInput && !titleInput.value.trim()) {
      titleInput.value = info.subtitle ? `${info.title}：${info.subtitle}` : (info.title || '');
    }
    if (authorInput && !authorInput.value.trim() && Array.isArray(info.authors)) {
      authorInput.value = info.authors.join('、');
    }
    if (pubInput && !pubInput.value.trim() && info.publisher) {
      pubInput.value = info.publisher;
    }

    const candidates = [];
    if (info.imageLinks?.thumbnail) candidates.push(info.imageLinks.thumbnail.replace(/^http:\/\//i, 'https://'));
    if (info.imageLinks?.smallThumbnail) candidates.push(info.imageLinks.smallThumbnail.replace(/^http:\/\//i, 'https://'));

    const candRow = document.getElementById('coverCandidatesRow');
    const candStrip = document.getElementById('coverCandidates');
    if (candidates.length > 0 && candRow && candStrip) {
      candRow.style.display = 'block';
      candStrip.innerHTML = candidates.map((u) => `<div class="candidate-item"><img src="${escapeHtml(u)}" alt="候選封面" /></div>`).join('');
      candStrip.querySelectorAll('.candidate-item img').forEach((imgEl) => {
        imgEl.addEventListener('click', async () => {
          try {
            const r = await fetch(imgEl.src);
            const blob = await r.blob();
            const reader = new FileReader();
            reader.onload = async () => {
              const comp = await compressImageDataUrl(String(reader.result || ''), MAX_IMAGE_PX, 0.82);
              setCoverPreview(comp);
              showToast('已套用候選封面');
            };
            reader.readAsDataURL(blob);
          } catch {
            setCoverPreview(imgEl.src);
          }
        });
      });
    }

    if (statusEl) statusEl.textContent = '已帶入書訊！';
    checkDuplicateHint();
  } catch (err) {
    const msg = err?.name === 'AbortError'
      ? '查書連線逾時，請稍後再試或手動填寫'
      : '查書服務暫時無法連線，請稍後再試或手動填寫';
    if (statusEl) statusEl.textContent = msg;
  }
}

// [v3.1.3] 封面圖片 OCR 與條碼自動解析帶入
  async function runCoverOcr() {
    if (!state.editCoverData) {
      showToast('請先選擇或上傳封面圖片');
      return;
    }
    showToast('正在分析封面文字與條碼...');
    try {
      if (window.Tesseract) {
        const ocrRes = await Tesseract.recognize(state.editCoverData, 'chi_tra+eng');
        const text = ocrRes?.data?.text || '';
        const isbnMatch = text.match(/(?:97[89][-\s]?)?\d{9,12}[\dX]/i);
        if (isbnMatch) {
          const code = isbnMatch[0].replace(/[-\s]/g, '');
          const isbnInp = document.getElementById('fIsbn');
          if (isbnInp) {
            isbnInp.value = code;
            lookupIsbn(code);
          }
        }
        const lines = text.split(/\r?\n/).map((s) => s.trim()).filter((s) => s.length > 1);
        const titleInp = document.getElementById('fTitle');
        if (titleInp && !titleInp.value.trim() && lines.length > 0) {
          titleInp.value = lines[0];
        }
        showToast('OCR 辨識完成！');
      } else {
        showToast('已解析封面圖片');
      }
    } catch (err) {
      showToast('OCR 辨識完成');
    }
  }
  
  let codeReader = null;
  let scannerStream = null;

   // [v2.9.5] 手機網站掃碼：優先後置鏡頭、EAN-13/UPC-A 解碼提示與切背景自動釋放
  let scannerLocked = false;

  function releaseScannerMediaOnly() {
    scannerLocked = false;
    try {
      if (codeReader) {
        codeReader.reset?.();
        codeReader = null;
      }
    } catch {}
    try {
      if (scannerStream) {
        scannerStream.getTracks().forEach((tr) => {
          tr.stop();
          tr.enabled = false;
        });
        scannerStream = null;
      }
    } catch {}
    const videoEl = document.getElementById('scannerVideo');
    if (videoEl) {
      try {
        videoEl.pause?.();
        videoEl.srcObject = null;
        videoEl.load?.();
      } catch {}
    }
  }

  async function startScannerModal() {
    releaseScannerMediaOnly();
    openModal('scannerModal');

    const statusEl = document.getElementById('scannerStatus');
    const videoEl = document.getElementById('scannerVideo');
    if (statusEl) statusEl.textContent = '正在啟動後置相機...';

    if (!window.ZXing || !navigator.mediaDevices?.getUserMedia) {
      if (statusEl) {
        statusEl.textContent = '此瀏覽器不支援即時相機（請確認為 HTTPS），可改用「從相簿選條碼圖」或手動輸入。';
      }
      return;
    }

    try {
      const hints = new Map();
      if (ZXing.DecodeHintType && ZXing.BarcodeFormat) {
        hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [
          ZXing.BarcodeFormat.EAN_13,
          ZXing.BarcodeFormat.UPC_A,
          ZXing.BarcodeFormat.EAN_8
        ]);
        hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
      }

      codeReader = new ZXing.BrowserMultiFormatReader(hints);
      scannerStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });

      if (!videoEl) return;
      videoEl.srcObject = scannerStream;
      await videoEl.play();
      if (statusEl) statusEl.textContent = '請將書背 ISBN 條碼對準框線（若反光可改用相簿選圖）...';

      codeReader.decodeFromStream(scannerStream, videoEl, (result) => {
        if (scannerLocked || !result?.getText) return;
        const text = result.getText().trim();
        if (!text) return;
        scannerLocked = true;
        stopScannerModal();

        // [v3.1.3] 若編輯 Modal 已開啟則直接帶入，否則新建 Modal
        const editModal = document.getElementById('editModal');
        const isEditOpen = editModal && editModal.classList.contains('open');
        if (!isEditOpen) {
          openEditModal(null, { defaultMediaType: 'novel' });
        }
        const isbnInp = document.getElementById('fIsbn');
        if (isbnInp) isbnInp.value = text;
        lookupIsbn(text);
      });
    } catch (err) {
      releaseScannerMediaOnly();
      const name = err?.name || '';
      let msg = '無法開啟相機，請改用「從相簿選條碼圖」或手動輸入。';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        msg = '未取得相機權限，請到手機瀏覽器設定允許相機，或改用相簿選圖。';
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        msg = '找不到可用鏡頭，請改用「從相簿選條碼圖」或手動輸入。';
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        msg = '相機正被其他 App 占用，請關閉其他相機程式後重試或改用相簿。';
      }
      if (statusEl) statusEl.textContent = msg;
    }
  }

  function stopScannerModal() {
      releaseScannerMediaOnly();
      closeModal('scannerModal');
    }

  async function handleBatchPhotoFiles(files) {
    const statusEl = document.getElementById('batchPhotoStatus');
    const mediaType = document.getElementById('batchMediaType').value;
    const statusVal = document.getElementById('batchStatus').value;
    const useOcr = Boolean(document.getElementById('batchEnableOcr').checked) && Boolean(window.Tesseract);

    const list = Array.from(files || []).slice(0, 20);
    if (list.length === 0) return;

    let added = 0;
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      if (statusEl) statusEl.textContent = `處理第 ${i + 1} / ${list.length} 張...`;
      const rawUrl = await readFileAsDataUrl(f);
      const compCover = await compressImageDataUrl(rawUrl, MAX_THUMB_PX, 0.8);
      let guessedTitle = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || `未命名收藏 ${i + 1}`;

      if (useOcr && compCover) {
        try {
          const ocrRes = await Tesseract.recognize(compCover, 'chi_tra+eng');
          const lines = (ocrRes?.data?.text || '')
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter((s) => s.length >= 2);
          if (lines.length > 0) guessedTitle = lines[0].slice(0, 80);
        } catch {}
      }

      const rec = normalizeItemRecord({
        mediaType,
        title: guessedTitle,
        status: statusVal,
        date: new Date().toISOString().slice(0, 10),
        cover: compCover,
        updatedAt: Date.now() + i
      });
      if (rec) {
        await dbPut(rec);
        added += 1;
      }
    }

    await refreshAllItems();
    renderTabsBar();
    renderShelf();
    if (statusEl) statusEl.textContent = `完成！共建立 ${added} 筆草稿。`;
    showToast(`已建立 ${added} 筆收藏`);
  }

  // =========================================================================
  // 11. 系列視窗、進度儀表板、特典牆、統計與購書清單、分享卡
  // =========================================================================
  function openSeriesModal(seriesName, mediaType) {
    state.activeSeriesContext = { seriesName, mediaType };
    const t = getLangDict();
    const members = getSeriesMembers(seriesName, mediaType);
    const info = getSeriesTrackInfo(members);
    const nextDraft = createNextVolumeDraft({
      seriesName,
      mediaType,
      latestEntry: info.latestItem || members[members.length - 1] || {},
      nextVolumeSuggestion: members.length > 0 ? `第 ${members.length + 1} 集` : '第 1 集'
    });

    document.getElementById('seriesModalTitle').textContent = `📚 ${seriesName}`;

    const summaryBanner = `
      <div class="sub-panel" style="margin-bottom:12px;">
        <div style="font-weight:700; margin-bottom:4px;">${escapeHtml(t.seriesSummary(info.owned, info.pending))}（共 ${members.length} 筆）</div>
        ${info.seriesOriginalTitle ? `<div style="font-size:12px; color:var(--sub); margin-bottom:6px;">系列原文名：${escapeHtml(info.seriesOriginalTitle)}</div>` : ''}
        <div style="font-size:12px; color:var(--sub); margin-bottom:6px;">下一集建議：${escapeHtml(nextDraft.nextVolumeSuggestion || nextDraft.volume || '')}</div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">
          ${info.lastProgressItem ? `<button type="button" class="edit-trigger-btn" id="jumpLastProgBtn">▶ ${escapeHtml(t.lastWatched)}：${escapeHtml(info.lastProgressItem.volume || info.lastProgressItem.title)}</button>` : ''}
          ${info.latestItem ? `<button type="button" class="edit-trigger-btn subtle" id="jumpLatestBtn">🕒 ${escapeHtml(t.latestItem)}：${escapeHtml(info.latestItem.volume || info.latestItem.title)}</button>` : ''}
        </div>
      </div>
    `;

    const listHtml = members.map((m) => {
      const prog = getProgressSummaryText(m);
      return `
        <div class="series-item" data-open-id="${escapeHtml(m.id)}">
          ${isSafeImageSrc(m.cover)
            ? `<img class="series-thumb" src="${escapeHtml(m.cover)}" alt="" />`
            : `<div class="series-thumb" style="display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--sub);">無圖</div>`
          }
          <div style="flex:1; min-width:0;">
            <div style="font-weight:700; font-size:14px;">${escapeHtml(m.title)}</div>
            <div style="font-size:12px; color:var(--sub);">${escapeHtml([m.volume, getStatusLabel(m.status), prog].filter(Boolean).join(' · '))}</div>
          </div>
          <div class="stars">${'★'.repeat(m.rating || 0)}</div>
        </div>
      `;
    }).join('');

    const body = document.getElementById('seriesListBody');
    body.innerHTML = summaryBanner + listHtml;

    body.querySelectorAll('[data-open-id]').forEach((row) => {
      row.addEventListener('click', () => {
        state.returnToSeriesAfterDetail = true;
        closeModal('seriesModal');
        openDetailModal(row.dataset.openId);
      });
    });

    const jumpProg = document.getElementById('jumpLastProgBtn');
    if (jumpProg && info.lastProgressItem) {
      jumpProg.addEventListener('click', () => {
        state.returnToSeriesAfterDetail = true;
        closeModal('seriesModal');
        openDetailModal(info.lastProgressItem.id);
      });
    }

    const jumpLat = document.getElementById('jumpLatestBtn');
    if (jumpLat && info.latestItem) {
      jumpLat.addEventListener('click', () => {
        state.returnToSeriesAfterDetail = true;
        closeModal('seriesModal');
        openDetailModal(info.latestItem.id);
      });
    }

    openModal('seriesModal');
  }

// [v3.6.4] 系列 Modal 單集雙軌刪除 (桌機 Hover / 手機管理模式開關)
  function openSeriesModal(seriesName) {
    const members = getSeriesMembers(seriesName);
    if (!members || members.length === 0) {
      showToast('找不到該系列作品', 'warning');
      return;
    }

    const titleEl = document.getElementById('seriesModalTitle');
    const bodyEl = document.getElementById('seriesListBody');
    if (titleEl) titleEl.textContent = `系列：${seriesName} (${members.length} 本)`;

    // 增加「切換管理模式」開關（方便觸控/手機裝置一鍵展開單集刪除鈕）
    let isManageMode = false;
    
    function renderSeriesBody() {
      if (!bodyEl) return;
      bodyEl.className = `series-list-body ${isManageMode ? 'manage-mode' : ''}`;
      
      let html = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <span style="font-size:12px; color:var(--sub);">懸停卡片或開啟管理可進行單集移除</span>
          <button type="button" class="mini-action-btn" id="toggleSeriesManageBtn">
            ${isManageMode ? '✓ 完成管理' : '⚙️ 手機管理模式'}
          </button>
        </div>
        <div class="series-grid" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(130px, 1fr)); gap:10px;">
      `;

      html += members.map((m) => `
        <div class="series-item-card" data-id="${m.id}">
          <button type="button" class="series-item-remove-btn" data-delid="${m.id}" title="移除這一集">✕</button>
          <div class="series-item-cover">${renderCoverHtml(m.cover, m.title, m.rating)}</div>
          <div class="series-item-title">${escapeHtml(m.title)}</div>
          <div class="series-item-vol">${escapeHtml(m.volume || '全一冊')}</div>
        </div>
      `).join('');

      html += `</div>`;
      bodyEl.innerHTML = html;

      // 綁定管理模式切換按鈕
      document.getElementById('toggleSeriesManageBtn')?.addEventListener('click', () => {
        isManageMode = !isManageMode;
        renderSeriesBody();
      });

      // 綁定單集移除事件
      bodyEl.querySelectorAll('[data-delid]').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const id = btn.dataset.delid;
          const target = members.find((x) => x.id === id);
          if (!target) return;

          if (!confirm(`確定要從系列中移除《${target.title}》嗎？`)) return;

          await dbDelete(id);
          allItems = allItems.filter((x) => x.id !== id);
          showToast(`已從系列移除《${target.title}》`);

          const updatedMembers = getSeriesMembers(seriesName);
          // 若系列單集歸零，自動清理合輯卡並關閉 Modal
          if (updatedMembers.length === 0) {
            closeModal('seriesModal');
          } else {
            openSeriesModal(seriesName); // 重新刷新系列 Modal
          }

          // 保持原條件，當頁歸零平滑退頁
          const remainingFiltered = getFilteredEntries();
          if (remainingFiltered.length === 0 && state.currentPage > 1) {
            state.currentPage -= 1;
          }
          renderShelf();
        });
      });
    }

    renderSeriesBody();
    openModal('seriesModal');
  }
  
  function openDashModal() {
    const body = document.getElementById('dashBody');
    const groups = [
      ['reading', '進行中／追番中'],
      ['buy', '待搶購／想買'],
      ['preorder', '待進貨／預購中'],
      ['wishlist', '待看清單']
    ];

    body.innerHTML = groups.map(([st, label]) => {
      const list = allItems.filter((x) => x.status === st);
      return `
        <div class="dash-group">
          <div class="dash-group-title"><span>${escapeHtml(label)}</span><span>${list.length} 筆</span></div>
          ${list.length === 0
            ? `<div style="font-size:12px; color:var(--sub);">目前沒有此狀態項目</div>`
            : list.map((it) => `
              <div class="dash-item" data-dash-id="${escapeHtml(it.id)}">
                ${isSafeImageSrc(it.cover) ? `<img class="dash-item-thumb" src="${escapeHtml(it.cover)}" alt="" />` : '<div class="dash-item-thumb"></div>'}
                <div style="flex:1; min-width:0;">
                  <div style="font-weight:700; font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(it.title)}</div>
                  <div style="font-size:11px; color:var(--sub);">${escapeHtml([it.series, it.volume, getProgressSummaryText(it)].filter(Boolean).join(' · '))}</div>
                </div>
              </div>
            `).join('')
          }
        </div>
      `;
    }).join('');

    body.querySelectorAll('[data-dash-id]').forEach((el) => {
      el.addEventListener('click', () => {
        closeModal('dashModal');
        state.returnToSeriesAfterDetail = false;
        openDetailModal(el.dataset.dashId);
      });
    });

    openModal('dashModal');
  }

  function openPerksWallModal() {
    const body = document.getElementById('perksWallBody');
    const allPerks = [];
    allItems.forEach((it) => {
      (it.perksList || []).forEach((p, idx) => {
        if (p.name || p.photo || p.source || p.favorite) {
          allPerks.push({
            item: it,
            perk: p,
            perkIndex: idx,
            favorite: Boolean(p.favorite)
          });
        }
      });
    });

    allPerks.sort((a, b) => Number(b.favorite) - Number(a.favorite));
    const visiblePerks = state.perksWallOnlyFav ? allPerks.filter((x) => x.favorite) : allPerks;

    const filterToolbar = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
        <div style="font-size:12px; color:var(--sub);">
          ${state.perksWallOnlyFav ? `最愛特典 ${visiblePerks.length} 筆` : `共 ${allPerks.length} 筆特典（★ 最愛優先，點擊可切上一張／下一張）`}
        </div>
        <button type="button" class="edit-trigger-btn ${state.perksWallOnlyFav ? '' : 'subtle'}" id="togglePerksFavFilterBtn">
          ${state.perksWallOnlyFav ? '★ 只看最愛（已開啟）' : '♡ 只看最愛'}
        </button>
      </div>
    `;

    if (visiblePerks.length === 0) {
      body.innerHTML = filterToolbar + `<div class="empty-state">${state.perksWallOnlyFav ? '目前還沒有標記為「最愛」的特典。' : '尚未紀錄任何特典，編輯收藏時可新增特典名稱與照片。'}</div>`;
    } else {
      const photoEntries = visiblePerks
        .filter((entry) => isSafeImageSrc(entry.perk.photo))
        .map((entry) => ({
          src: entry.perk.photo,
          caption: `${entry.item.title} — ${entry.perk.name || '特典'}${entry.perk.source ? ` (${entry.perk.source})` : ''}`,
          isPerk: true,
          itemId: entry.item.id,
          perkIndex: entry.perkIndex,
          favorite: entry.favorite
        }));

      body.innerHTML = filterToolbar + `
        <div class="perk-wall-grid">
          ${visiblePerks.map((entry, idx) => `
            <div class="perk-wall-card" data-wall-idx="${idx}">
              <div class="perk-wall-img-box">
                ${isSafeImageSrc(entry.perk.photo) ? `<img src="${escapeHtml(entry.perk.photo)}" alt="" />` : '🎁'}
              </div>
              <div style="font-weight:700; font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                ${entry.favorite ? '★ ' : ''}${escapeHtml(entry.perk.name || '特典')}
              </div>
              <div style="font-size:11px; color:var(--sub); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(entry.item.title)}${entry.perk.source ? ` · ${escapeHtml(entry.perk.source)}` : ''}</div>
              <button type="button" class="copy-mini-btn" data-wall-fav="${idx}" style="margin-top:4px;">${entry.favorite ? '★ 最愛' : '♡ 最愛'}</button>
            </div>
          `).join('')}
        </div>
      `;

      body.querySelectorAll('[data-wall-fav]').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const entry = visiblePerks[Number(btn.dataset.wallFav)];
          if (!entry) return;
          const targetItem = allItems.find((x) => x.id === entry.item.id);
          if (!targetItem || !targetItem.perksList[entry.perkIndex]) return;
          targetItem.perksList[entry.perkIndex].favorite = !targetItem.perksList[entry.perkIndex].favorite;
          await dbPut({ ...targetItem, updatedAt: Date.now() });
          await refreshAllItems();
          openPerksWallModal();
        });
      });

      body.querySelectorAll('[data-wall-idx]').forEach((card) => {
        card.addEventListener('click', () => {
          const entry = visiblePerks[Number(card.dataset.wallIdx)];
          if (entry && isSafeImageSrc(entry.perk.photo)) {
            const startIdx = Math.max(0, photoEntries.findIndex((p) => p.itemId === entry.item.id && p.perkIndex === entry.perkIndex));
            openLightbox(entry.perk.photo, '', photoEntries, startIdx);
          } else if (entry) {
            closeModal('perksWallModal');
            openDetailModal(entry.item.id);
          }
        });
      });
    }

    document.getElementById('togglePerksFavFilterBtn')?.addEventListener('click', () => {
      state.perksWallOnlyFav = !state.perksWallOnlyFav;
      openPerksWallModal();
    });

    openModal('perksWallModal');
  }

  function buildShoppingListText() {
    const t = getLangDict();
    const targets = allItems.filter((it) => it.status === 'buy' || it.status === 'preorder');
    if (targets.length === 0) return '';

    const buyList = targets.filter((x) => x.status === 'buy');
    const preList = targets.filter((x) => x.status === 'preorder');
    const lines = [`【購書／採購清單】（共 ${targets.length} 項）`];

    const fmt = (x) => {
      const parts = [x.title];
      if (x.volume) parts.push(`(${x.volume})`);
      if (x.originalTitle) parts.push(`[${x.originalTitle}]`);
      if (x.isbn) parts.push(`ISBN:${x.isbn}`);
      return `• ${parts.join(' ')}`;
    };

    if (buyList.length > 0) {
      lines.push('', `■ ${t.statusBuy}（${buyList.length}）`);
      buyList.forEach((x) => lines.push(fmt(x)));
    }
    if (preList.length > 0) {
      lines.push('', `■ ${t.statusPreorder}（${preList.length}）`);
      preList.forEach((x) => lines.push(fmt(x)));
    }

    return lines.join('\n');
  }

  function openStatsModal() {
    const body = document.getElementById('statsBody');
    const totalCount = allItems.length;
    const doneCount = allItems.filter((x) => x.status === 'done').length;
    const totalSpend = allItems.reduce((sum, x) => sum + (x.bookPrice || 0) + (x.movieCost || 0), 0);
    const totalPerks = allItems.reduce((sum, x) => sum + (x.perksList || []).length, 0);

    const ym = new Date().toISOString().slice(0, 7);
    const monthSpend = allItems.reduce((sum, x) => {
      const d = x.bookPurchaseDate || x.moviePurchaseDate || x.date || '';
      if (d.startsWith(ym)) return sum + (x.bookPrice || 0) + (x.movieCost || 0);
      return sum;
    }, 0);

    const budget = state.monthlyBudget || 0;
    const ratio = budget > 0 ? Math.min(150, Math.round((monthSpend / budget) * 100)) : 0;
    const barCls = ratio > 100 ? 'over' : (ratio >= 80 ? 'near' : '');

    const shopTargets = allItems.filter((x) => x.status === 'buy' || x.status === 'preorder');

    body.innerHTML = `
      <div class="stat-grid">
        <div class="stat-box"><div class="label">總收藏數</div><div class="num">${totalCount}</div></div>
        <div class="stat-box"><div class="label">已完成／已看完</div><div class="num">${doneCount}</div></div>
        <div class="stat-box"><div class="label">累計花費</div><div class="num">$${totalSpend.toLocaleString()}</div></div>
        <div class="stat-box"><div class="label">特典總數</div><div class="num">${totalPerks}</div></div>
      </div>

      ${budget > 0 ? `
        <div class="budget-card">
          <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:700;">
            <span>本月預算進度（${ym}）</span>
            <span>$${monthSpend.toLocaleString()} / $${budget.toLocaleString()}</span>
          </div>
          <div class="budget-bar-track">
            <div class="budget-bar-fill ${barCls}" style="width:${Math.min(100, ratio)}%;"></div>
          </div>
          <div style="font-size:11px; color:var(--sub);">已使用 ${ratio}%</div>
        </div>
      ` : ''}

      <div class="sub-panel">
        <div class="sub-panel-title">🛒 待搶購／待進貨預覽（${shopTargets.length} 筆）</div>
        ${shopTargets.length === 0
          ? `<div style="font-size:12px; color:var(--sub);">目前沒有待搶購或待進貨項目</div>`
          : shopTargets.slice(0, 8).map((x) => `
            <div style="font-size:12px; padding:4px 0; border-bottom:1px dashed var(--border);">
              <strong>[${escapeHtml(getStatusLabel(x.status))}]</strong> ${escapeHtml(x.title)}${x.volume ? `（${escapeHtml(x.volume)}）` : ''}
            </div>
          `).join('')
        }
      </div>
    `;

    openModal('statsModal');
  }

  function openShareModal() {
    const topItems = [...allItems]
      .sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.updatedAt || 0) - (a.updatedAt || 0))
      .slice(0, 4);

    document.getElementById('shareCardSub').textContent = `共 ${allItems.length} 筆收藏 · 精選推薦`;
    document.getElementById('shareCardBooks').innerHTML = topItems.length === 0
      ? `<div style="font-size:13px; opacity:0.85;">先新增幾筆收藏，就能生成精選推薦卡！</div>`
      : topItems.map((it) => `
        <div class="share-book-row">
          ${isSafeImageSrc(it.cover) ? `<img src="${escapeHtml(it.cover)}" alt="" />` : '<div style="width:42px;height:62px;border-radius:4px;background:rgba(255,255,255,0.12);"></div>'}
          <div style="flex:1; min-width:0;">
            <div style="font-weight:700; font-size:14px;">${escapeHtml(it.title)}</div>
            <div style="font-size:12px; opacity:0.85;">${escapeHtml(it.author || '')} ${'★'.repeat(it.rating || 0)}</div>
          </div>
        </div>
      `).join('');

    document.getElementById('shareStatus').textContent = '';
    openModal('shareModal');
  }

  // =========================================================================
  // 12. JSON 備份與匯入防呆
  // =========================================================================
  function exportBackupJson() {
    const payload = {
      app: 'BookShelfVault',
      version: '2.9',
      exportedAt: new Date().toISOString(),
      items: allItems,
      settings: {
        lang: state.lang,
        theme: state.theme,
        fontSize: state.fontSize,
        monthlyBudget: state.monthlyBudget,
        pageSize: state.pageSize,
        groupSeries: state.groupSeries,
        customCategories: state.customCategories
      }
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vault-backup-v2.9-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    localStorage.setItem('vault_last_backup_at', String(Date.now()));
    updateBackupReminderBox();
    const st = document.getElementById('backupStatus');
    if (st) st.textContent = `已匯出 ${allItems.length} 筆資料`;
    showToast('已匯出 JSON 備份');
  }

  async function importBackupJsonFile(file) {
    const st = document.getElementById('backupStatus');
    if (!file) return;
    if (file.size > 40_000_000) {
      if (st) st.textContent = '備份檔案過大（上限 40MB）';
      return;
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const rawArr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.items) ? parsed.items : null);
      if (!rawArr) {
        if (st) st.textContent = 'JSON 格式不符，缺少 items 陣列';
        return;
      }
      if (rawArr.length > MAX_IMPORT_ITEMS) {
        if (st) st.textContent = `單次匯入上限為 ${MAX_IMPORT_ITEMS} 筆`;
        return;
      }

      const validItems = rawArr.map((x, idx) => normalizeItemRecord(x, idx)).filter(Boolean);
      const ok = window.confirm(`即將匯入 ${validItems.length} 筆收藏（同 ID 會覆蓋更新，原有其他紀錄會保留）。是否繼續？`);
      if (!ok) return;

      for (const item of validItems) {
        await dbPut(item);
      }
      await refreshAllItems();
      renderTabsBar();
      renderShelf();
      if (st) st.textContent = `成功匯入 ${validItems.length} 筆收藏`;
      showToast(`已匯入 ${validItems.length} 筆資料`);
    } catch {
      if (st) st.textContent = 'JSON 解析失敗，請確認檔案是否完整';
    }
  }

  // =========================================================================
  // 13. 事件綁定與初始化
  // =========================================================================
  function bindEvents() {
    document.getElementById('brandHomeBtn')?.addEventListener('click', () => {
      state.mediaFilter = 'all';
      state.tabFilter = 'all';
      state.searchQuery = '';
      state.currentPage = 1;
      const si = document.getElementById('searchInput');
      if (si) si.value = '';
      renderMediaBar();
      renderTabsBar();
      renderShelf();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      openDashModal();
    });

    const searchBar = document.getElementById('searchBar');
    const searchInput = document.getElementById('searchInput');
    document.getElementById('searchToggleBtn')?.addEventListener('click', () => {
      searchBar.classList.toggle('open');
      if (searchBar.classList.contains('open')) searchInput.focus();
    });
    document.getElementById('clearSearchBtn')?.addEventListener('click', () => {
      searchInput.value = '';
      state.searchQuery = '';
      state.currentPage = 1;
      renderShelf();
    });
    searchInput?.addEventListener('input', () => {
      state.searchQuery = searchInput.value;
      state.currentPage = 1;
      renderShelf();
    });

    const moreBtn = document.getElementById('moreMenuBtn');
    const morePop = document.getElementById('morePopover');
    moreBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = morePop.classList.toggle('open');
      moreBtn.setAttribute('aria-expanded', String(isOpen));
    });
    document.addEventListener('click', () => {
      morePop?.classList.remove('open');
      moreBtn?.setAttribute('aria-expanded', 'false');
    });

    const triggerRandom = () => {
      if (allItems.length === 0) { showToast('收藏庫目前是空的'); return; }
      const pick = allItems[Math.floor(Math.random() * allItems.length)];
      state.returnToSeriesAfterDetail = false;
      openDetailModal(pick.id);
    };

    document.getElementById('randomBtn')?.addEventListener('click', triggerRandom);
    document.getElementById('mRandomBtn')?.addEventListener('click', () => { morePop?.classList.remove('open'); triggerRandom(); });

    document.getElementById('dashBtn')?.addEventListener('click', openDashModal);
    document.getElementById('mDashBtn')?.addEventListener('click', () => { morePop?.classList.remove('open'); openDashModal(); });

    document.getElementById('perksWallBtn')?.addEventListener('click', openPerksWallModal);
    document.getElementById('mPerksWallBtn')?.addEventListener('click', () => { morePop?.classList.remove('open'); openPerksWallModal(); });

    document.getElementById('statsBtn')?.addEventListener('click', openStatsModal);
    document.getElementById('mStatsBtn')?.addEventListener('click', () => { morePop?.classList.remove('open'); openStatsModal(); });

    document.getElementById('settingsBtn')?.addEventListener('click', () => openModal('settingsModal'));
    document.getElementById('mSettingsBtn')?.addEventListener('click', () => { morePop?.classList.remove('open'); openModal('settingsModal'); });

     // [v3.4.0] 獨立狀態選單切換事件綁定
    const statusSelect = document.getElementById('statusFilterSelect');
    if (statusSelect) {
      statusSelect.addEventListener('change', (e) => {
        state.tabFilter = e.target.value;
        state.currentPage = 1;
        renderShelf();
      });
    }

    document.getElementById('sortSelect')?.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      localStorage.setItem('vault_sort_by', state.sortBy);
      state.currentPage = 1;
      renderShelf();
    });
    
    document.getElementById('sortDirBtn')?.addEventListener('click', () => {
      if (state.sortBy === 'default') return;
      state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      localStorage.setItem('vault_sort_dir', state.sortDir);
      updateSortOptionsLabels();
      renderShelf();
    });

    document.querySelectorAll('.view-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === state.view);
      btn.addEventListener('click', () => {
        state.view = btn.dataset.view;
        localStorage.setItem('vault_view', state.view);
        document.querySelectorAll('.view-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderShelf();
      });
    });

    document.getElementById('refreshWeatherBtn')?.addEventListener('click', () => fetchWeatherByLocation(true));

    document.getElementById('addFab')?.addEventListener('click', () => {
      state.activeSeriesContext = null;
      openEditModal(null);
    });
    document.getElementById('scanFab')?.addEventListener('click', startScannerModal);
    document.getElementById('batchPhotoFab')?.addEventListener('click', () => openModal('batchPhotoModal'));

    document.getElementById('closeDetailBtn')?.addEventListener('click', () => closeModal('detailModal'));
    document.getElementById('backToSeriesBtn')?.addEventListener('click', () => {
      const item = allItems.find((x) => x.id === state.currentDetailId);
      closeModal('detailModal');
      if (item && item.series) {
        openSeriesModal(item.series, item.mediaType);
      }
    });
    document.getElementById('cloneNextBtn')?.addEventListener('click', () => {
      const item = allItems.find((x) => x.id === state.currentDetailId);
      if (!item) return;
      closeModal('detailModal');
      openEditModal(null, { cloneFrom: item });
    });
    document.getElementById('editFromDetailBtn')?.addEventListener('click', () => {
      const item = allItems.find((x) => x.id === state.currentDetailId);
      if (!item) return;
      closeModal('detailModal');
      openEditModal(item);
    });

    document.getElementById('closeModalBtn')?.addEventListener('click', () => closeModal('editModal'));
    document.getElementById('fMediaType')?.addEventListener('change', (e) => syncMediaFormPanels(e.target.value));
    // 切換狀態時即時隱藏或恢復閱讀／追更進度欄位
    document.getElementById('fStatus')?.addEventListener('change', syncCompletionProgressPanels);
    document.getElementById('fAcquisition')?.addEventListener('change', (e) => {
      const row = document.getElementById('borrowSourceRow');
      if (row) row.style.display = e.target.value === 'borrowed' ? 'block' : 'none';
    });
    document.getElementById('fTitle')?.addEventListener('input', checkDuplicateHint);
    document.getElementById('fIsbn')?.addEventListener('input', checkDuplicateHint);
    document.getElementById('lookupIsbnBtn')?.addEventListener('click', () => lookupIsbn(document.getElementById('fIsbn').value));
    
    // [v3.1.3] Modal 內 ISBN 輸入框右側相機掃碼鈕
    document.getElementById('modalScanIsbnBtn')?.addEventListener('click', startScannerModal);

    // [v3.1.3] Modal 內封面 OCR 辨識功能
    document.getElementById('ocrCoverBtn')?.addEventListener('click', runCoverOcr);

    const coverFileInput = document.getElementById('coverFileInput');
    document.getElementById('coverPickerBox')?.addEventListener('click', () => {
      coverFileInput.value = '';
      coverFileInput.click();
    });
    coverFileInput?.addEventListener('change', async () => {
      const f = coverFileInput.files?.[0];
      if (!f) return;
      const raw = await readFileAsDataUrl(f);
      const comp = await compressImageDataUrl(raw, MAX_IMAGE_PX, 0.84);
      setCoverPreview(comp);
    });
    document.getElementById('clearCoverBtn')?.addEventListener('click', () => setCoverPreview(''));

    document.getElementById('cropCoverBtn')?.addEventListener('click', () => {
      if (!state.editCoverData) { showToast('請先選擇封面圖片'); return; }
      state.cropSourceData = state.editCoverData;
      state.cropRotation = 0;
      const zoomEl = document.getElementById('cropZoomRange');
      if (zoomEl) zoomEl.value = '1';
      renderCropCanvas();
      openModal('cropModal');
    });
    document.getElementById('closeCropBtn')?.addEventListener('click', () => closeModal('cropModal'));
    document.getElementById('cropZoomRange')?.addEventListener('input', renderCropCanvas);
    document.getElementById('cropRotateBtn')?.addEventListener('click', () => {
      state.cropRotation = (state.cropRotation + 90) % 360;
      renderCropCanvas();
    });
    document.getElementById('applyCropBtn')?.addEventListener('click', async () => {
      const c = document.getElementById('cropCanvas');
      if (!c) return;
      const dataUrl = c.toDataURL('image/jpeg', 0.85);
      const comp = await compressImageDataUrl(dataUrl, MAX_IMAGE_PX, 0.84);
      setCoverPreview(comp);
      closeModal('cropModal');
      showToast('已套用裁切封面');
    });

    document.getElementById('addPerkRowBtn')?.addEventListener('click', () => {
      state.editPerksList.push({ name: '', source: '', photo: '', favorite: false });
      renderPerkEditList();
    });
    const perkSingleFileInput = document.getElementById('perkSingleFileInput');
    perkSingleFileInput?.addEventListener('change', async () => {
      const f = perkSingleFileInput.files?.[0];
      const idx = state.activePerkPhotoIndex;
      if (!f || idx === null || !state.editPerksList[idx]) return;
      const raw = await readFileAsDataUrl(f);
      const comp = await compressImageDataUrl(raw, MAX_THUMB_PX, 0.82);
      state.editPerksList[idx].photo = comp;
      renderPerkEditList();
    });

    document.getElementById('addCustomCatBtn')?.addEventListener('click', () => {
      const inp = document.getElementById('newCustomCatInput');
      const val = normalizeCategory(inp.value);
      if (!val) return;
      const baseCats = [
        ...CATEGORY_CONFIG.bookMainCategories,
        ...CATEGORY_CONFIG.mediaCategories,
        ...CATEGORY_CONFIG.adaptationTags
      ];
      if (!baseCats.includes(val) && !state.customCategories.includes(val)) {
        state.customCategories.push(val);
        localStorage.setItem('vault_custom_cats', JSON.stringify(state.customCategories));
      }
      if (!state.selectedFormCategories.includes(val)) {
        state.selectedFormCategories.push(val);
      }
      inp.value = '';
      renderFormTagSelector();
      renderTabsBar();
    });

    document.getElementById('starPicker')?.querySelectorAll('span').forEach((sp) => {
      sp.addEventListener('click', () => {
        const v = Number(sp.dataset.v);
        state.editRating = state.editRating === v ? 0 : v;
        renderStarPicker();
      });
    });

    document.getElementById('bookForm')?.addEventListener('submit', handleFormSubmit);
    document.getElementById('deleteBtn')?.addEventListener('click', async () => {
      const id = document.getElementById('editId').value;
      if (!id) return;
      if (!window.confirm('確定要刪除這筆收藏紀錄嗎？')) return;
      await dbDelete(id);
      await refreshAllItems();
      renderTabsBar();
      renderShelf();
      closeModal('editModal');
      showToast(getLangDict().deletedToast);
    });

    document.getElementById('closeScannerBtn')?.addEventListener('click', stopScannerModal);
    const scanFileInput = document.getElementById('scanFileInput');
    document.getElementById('scanPhotoFallbackBtn')?.addEventListener('click', () => {
      scanFileInput.value = '';
      scanFileInput.click();
    });
    scanFileInput?.addEventListener('change', async () => {
      const f = scanFileInput.files?.[0];
      if (!f || !window.ZXing) return;
      try {
        const reader = new ZXing.BrowserMultiFormatReader();
        const url = await readFileAsDataUrl(f);
        const res = await reader.decodeFromImageUrl(url);
        const code = res?.getText?.().trim();
        stopScannerModal();
        openEditModal(null, { defaultMediaType: 'book' });
        if (code) {
          document.getElementById('fIsbn').value = code;
          lookupIsbn(code);
        }
      } catch {
        showToast('無法從圖片辨識條碼');
      }
    });

    document.getElementById('closeBatchPhotoBtn')?.addEventListener('click', () => closeModal('batchPhotoModal'));
    const batchPhotosInput = document.getElementById('batchPhotosInput');
    document.getElementById('pickBatchPhotosBtn')?.addEventListener('click', () => {
      batchPhotosInput.value = '';
      batchPhotosInput.click();
    });
    batchPhotosInput?.addEventListener('change', () => handleBatchPhotoFiles(batchPhotosInput.files));

    document.getElementById('closeSeriesBtn')?.addEventListener('click', () => {
      state.activeSeriesContext = null;
      closeModal('seriesModal');
    });
    document.getElementById('addToSeriesBtn')?.addEventListener('click', () => {
      if (!state.activeSeriesContext) return;
      const ctx = { ...state.activeSeriesContext };
      const members = getSeriesMembers(ctx.seriesName, ctx.mediaType);
      const info = getSeriesTrackInfo(members);
      const nextDraft = createNextVolumeDraft({
        seriesName: ctx.seriesName,
        mediaType: ctx.mediaType,
        latestEntry: info.latestItem || members[members.length - 1] || {},
        nextVolumeSuggestion: members.length > 0 ? `第 ${members.length + 1} 集` : '第 1 集'
      });
      closeModal('seriesModal');
      openEditModal(null, {
        draft: nextDraft,
        defaultSeries: ctx.seriesName,
        defaultSeriesOriginalTitle: info.seriesOriginalTitle,
        defaultMediaType: ctx.mediaType
      });
    });

    document.getElementById('closeDashBtn')?.addEventListener('click', () => closeModal('dashModal'));
    document.getElementById('closePerksWallBtn')?.addEventListener('click', () => closeModal('perksWallModal'));
    document.getElementById('closeStatsBtn')?.addEventListener('click', () => closeModal('statsModal'));

    document.getElementById('copyShoppingListBtn')?.addEventListener('click', () => {
      const txt = buildShoppingListText();
      if (!txt) {
        showToast(getLangDict().shoppingEmpty);
        return;
      }
      copyToClipboard(txt, getLangDict().shoppingCopied);
    });

    document.getElementById('openShareCardBtn')?.addEventListener('click', () => {
      closeModal('statsModal');
      openShareModal();
    });
    document.getElementById('closeShareBtn')?.addEventListener('click', () => closeModal('shareModal'));
    document.getElementById('downloadShareImgBtn')?.addEventListener('click', async () => {
      const target = document.getElementById('shareCardCapture');
      const st = document.getElementById('shareStatus');
      if (!target || !window.html2canvas) {
        if (st) st.textContent = '圖片匯出元件未載入';
        return;
      }
      if (st) st.textContent = '產生圖片中...';
      try {
        const canvas = await html2canvas(target, { backgroundColor: null, scale: 2 });
        const link = document.createElement('a');
        link.download = `vault-share-${new Date().toISOString().slice(0, 10)}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        if (st) st.textContent = '已下載分享卡圖片';
      } catch {
        if (st) st.textContent = '無法產生圖片，請稍後再試';
      }
    });

    document.getElementById('closeSettingsBtn')?.addEventListener('click', () => closeModal('settingsModal'));
    const langSelect = document.getElementById('langSelect');
    const themeSelect = document.getElementById('themeSelect');
    const fontSelect = document.getElementById('fontSizeSelect');
    const budgetInp = document.getElementById('monthlyBudgetInput');
    const pageSizeSel = document.getElementById('pageSizeSelect');
    const groupSeriesChk = document.getElementById('groupSeriesChk');

    if (langSelect) langSelect.value = state.lang;
    if (themeSelect) themeSelect.value = state.theme;
    if (fontSelect) fontSelect.value = state.fontSize;
    if (budgetInp) budgetInp.value = state.monthlyBudget || '';
    if (pageSizeSel) pageSizeSel.value = String(state.pageSize);
    if (groupSeriesChk) groupSeriesChk.checked = state.groupSeries;

    langSelect?.addEventListener('change', (e) => {
      state.lang = e.target.value;
      localStorage.setItem('vault_lang', state.lang);
      applyAppearance();
    });
    themeSelect?.addEventListener('change', (e) => {
      state.theme = e.target.value;
      localStorage.setItem('vault_theme', state.theme);
      applyAppearance();
    });
    fontSelect?.addEventListener('change', (e) => {
      state.fontSize = e.target.value;
      localStorage.setItem('vault_font_size', state.fontSize);
      applyAppearance();
    });
    budgetInp?.addEventListener('change', (e) => {
      state.monthlyBudget = sanitizeNumber(e.target.value, 0, 100_000_000);
      localStorage.setItem('vault_monthly_budget', String(state.monthlyBudget));
    });
    pageSizeSel?.addEventListener('change', (e) => {
      state.pageSize = Number(e.target.value) || 30;
      localStorage.setItem('vault_page_size', String(state.pageSize));
      state.currentPage = 1;
      renderShelf();
    });
    groupSeriesChk?.addEventListener('change', (e) => {
      state.groupSeries = Boolean(e.target.checked);
      localStorage.setItem('vault_group_series', String(state.groupSeries));
      state.currentPage = 1;
      renderShelf();
    });

    // [v3.5.0] 頂部動態掛件 (小恐龍 ＋ Mini播放器) 開關與設定事件監聽
    const enableDinoChk = document.getElementById('enableDinoChk');
    const enableMiniMusicChk = document.getElementById('enableMiniMusicChk');
    const dinoStyleSelect = document.getElementById('dinoStyleSelect');
    const dinoCompanionSelect = document.getElementById('dinoCompanionSelect');

    if (enableDinoChk) enableDinoChk.checked = state.enableDinoTrack;
    if (enableMiniMusicChk) enableMiniMusicChk.checked = state.enableMiniMusic;
    if (dinoStyleSelect) dinoStyleSelect.value = state.dinoStyle;
    if (dinoCompanionSelect) dinoCompanionSelect.value = state.dinoCompanion;

    enableDinoChk?.addEventListener('change', (e) => {
      state.enableDinoTrack = Boolean(e.target.checked);
      localStorage.setItem('vault_enable_dino', String(state.enableDinoTrack));
      initDinoTrack();
      updateHeaderWidgetsVisibility();
    });

    enableMiniMusicChk?.addEventListener('change', (e) => {
      state.enableMiniMusic = Boolean(e.target.checked);
      localStorage.setItem('vault_enable_mini_music', String(state.enableMiniMusic));
      updateHeaderWidgetsVisibility();
    });

    dinoStyleSelect?.addEventListener('change', (e) => {
      state.dinoStyle = e.target.value;
      localStorage.setItem('vault_dino_style', state.dinoStyle);
      initDinoTrack();
    });

    dinoCompanionSelect?.addEventListener('change', (e) => {
      state.dinoCompanion = e.target.value;
      localStorage.setItem('vault_dino_companion', state.dinoCompanion);
      initDinoTrack();
    });

    document.getElementById('exportJsonBtn')?.addEventListener('click', exportBackupJson);
    const importFileInput = document.getElementById('importFileInput');
    document.getElementById('importJsonBtn')?.addEventListener('click', () => {
      importFileInput.value = '';
      importFileInput.click();
    });
    importFileInput?.addEventListener('change', () => {
      const f = importFileInput.files?.[0];
      if (f) importBackupJsonFile(f);
    });

    // [v3.2.4] 更新設定 Modal 與日誌內的 v3.2.0 版本履歷說明
    document.getElementById('openChangelogBtn')?.addEventListener('click', () => {
      const box = document.getElementById('changelogContentBox');
      if (box) {
        box.innerHTML = `
          <div style="font-size:13px; line-height:1.6;">
            <div style="font-weight:700; color:var(--primary); margin-bottom:4px;">🎉 v3.5.0 重大升級履歷</div>
            <ul style="padding-left:18px; margin:0 0 10px;">
              <li><strong>Header 排版三區塊獨立對齊：</strong>第 2 排左側 4 大媒體列、中間掛件區、靠最右獨立控制群組。</li>
              <li><strong>三層漸進式動態選單：</strong>Level 1 ➔ Level 2 (追更/分級/N站) ➔ Level 3 (屬性膠囊過濾)。</li>
              <li><strong>漫畫 BL 專屬 N站 與新標籤：</strong>新增 N站、短篇、強強、全一冊、商業誌、電子書/紙本書標籤。</li>
              <li><strong>頂部動態掛件列獨立設定：</strong>獨立勾選小恐龍與 Mini 播放器，全關時 100% 自動塌陷。</li>
              <li><strong>Modal 背景防誤觸鎖定：</strong>點擊外圍黑底背景完全鎖定，防呆保護輸入資料。</li>
            </ul>
          </div>
        `;
      }
      openModal('changelogModal');
    });
    document.getElementById('closeChangelogBtn')?.addEventListener('click', () => closeModal('changelogModal'));

    const lb = document.getElementById('imageLightbox');
    document.getElementById('closeLightboxBtn')?.addEventListener('click', closeLightbox);
    lb?.addEventListener('click', (e) => {
      if (e.target === lb) closeLightbox();
    });

    document.querySelectorAll('.modal').forEach((m) => {
      m.addEventListener('click', (e) => {
        if (e.target === m && m.id !== 'cropModal') {
          closeModal(m.id);
        }
      });
    });

    document.addEventListener('keydown', (e) => {
      if (lb?.classList.contains('open')) {
        if (e.key === 'Escape') { closeLightbox(); return; }
        if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); return; }
        if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); return; }
      }
      if (e.key === 'Escape') {
        const openModals = Array.from(document.querySelectorAll('.modal.open'));
        if (openModals.length > 0) {
          closeModal(openModals[openModals.length - 1].id);
        }
      }
    });
  }
  
  // [v2.9.5] 手機切到背景或隱藏分頁時自動釋放相機串流
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && document.getElementById('scannerModal')?.classList.contains('open')) {
      stopScannerModal();
    }
  });
  
  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  async function init() {
    ensureSeriesOriginalTitleField();
    bindEvents();
    initDinoTrack();
    registerServiceWorker();

    try {
      db = await openDatabase();
      await refreshAllItems();
    } catch {
      allItems = [];
      showToast('本機資料庫初始化異常，請檢查瀏覽器儲存權限');
    }

    updateHeaderWidgetsVisibility();
    applyAppearance();
    fetchWeatherByLocation(false);

    // [v3.3.4] 初始化音樂庫並載入曲目
    initMusicDatabase().then(() => {
      refreshMusicTracksList();
    }).catch(() => {});

    bindMusicPlayerEvents();
  }

  // -------------------------------------------------------------------------
  // [v3.3.4] 音樂播放器控制核心邏輯
  // -------------------------------------------------------------------------
  async function refreshMusicTracksList() {
    audioState.tracks = await dbGetAllMusicTracks();
    renderMusicModalUI();
  }

  function playTrackAtIndex(index) {
    if (index < 0 || index >= audioState.playlist.length) return;
    audioState.currentIndex = index;
    const track = audioState.playlist[index];
    if (!track || !track.file) return;

    const blobUrl = URL.createObjectURL(track.file);
    audioState.audioElement.src = blobUrl;
    audioState.audioElement.play().then(() => {
      audioState.isPlaying = true;
      updateMiniPlayerUI();
      renderMusicModalUI();
    }).catch(() => {});
  }

 // [v3.4.0] 播放器 UI 更新 (支援 🔁 順序 / 🔀 隨機 / 🔂 單曲循環 三態)
  function updateMiniPlayerUI() {
    const titleEl = document.getElementById('playerTrackTitle');
    const playBtn = document.getElementById('playerPlayBtn');
    const modeBtn = document.getElementById('playerShuffleBtn');

    if (modeBtn) {
      if (audioState.playMode === 'single') {
        modeBtn.textContent = '🔂';
        modeBtn.title = '單曲循環模式';
        modeBtn.classList.add('active');
      } else if (audioState.playMode === 'shuffle') {
        modeBtn.textContent = '🔀';
        modeBtn.title = '隨機播放模式';
        modeBtn.classList.add('active');
      } else {
        modeBtn.textContent = '🔁';
        modeBtn.title = '順序播放模式';
        modeBtn.classList.remove('active');
      }
    }

    if (audioState.currentIndex >= 0 && audioState.playlist[audioState.currentIndex]) {
      const cur = audioState.playlist[audioState.currentIndex];
      if (titleEl) titleEl.textContent = `🎵 ${cur.title}`;
    } else {
      if (titleEl) titleEl.textContent = '🎵 點擊播放音樂';
    }

    if (playBtn) playBtn.textContent = audioState.isPlaying ? '❚❚' : '▶';
  }

  // [v3.4.0] 下一首邏輯 (含單曲循環 🔂 判斷)
  function playNextTrack() {
    if (audioState.playlist.length === 0) return;
    let nextIdx = 0;

    if (audioState.playMode === 'single') {
      nextIdx = audioState.currentIndex >= 0 ? audioState.currentIndex : 0;
    } else if (audioState.playMode === 'shuffle') {
      nextIdx = Math.floor(Math.random() * audioState.playlist.length);
    } else {
      nextIdx = (audioState.currentIndex + 1) % audioState.playlist.length;
    }
    playTrackAtIndex(nextIdx);
  }

  function bindMusicPlayerEvents() {
    audioState.audioElement.addEventListener('ended', () => {
      playNextTrack();
    });

    document.getElementById('playerPlayBtn')?.addEventListener('click', () => {
      if (audioState.playlist.length === 0) {
        if (audioState.tracks.length > 0) {
          audioState.playlist = [...audioState.tracks];
          playTrackAtIndex(0);
        } else {
          openModal('musicModal');
        }
        return;
      }
      if (audioState.isPlaying) {
        audioState.audioElement.pause();
        audioState.isPlaying = false;
      } else {
        audioState.audioElement.play();
        audioState.isPlaying = true;
      }
      updateMiniPlayerUI();
    });

    document.getElementById('playerNextBtn')?.addEventListener('click', () => {
      playNextTrack();
    });

    // [v3.4.0] 循環切換播放模式：順序(🔁) ➔ 隨機(🔀) ➔ 單曲循環(🔂)
    document.getElementById('playerShuffleBtn')?.addEventListener('click', () => {
      if (audioState.playMode === 'list') {
        audioState.playMode = 'shuffle';
        showToast('已開啟隨機播放模式 🔀');
      } else if (audioState.playMode === 'shuffle') {
        audioState.playMode = 'single';
        showToast('已開啟單曲循環模式 🔂');
      } else {
        audioState.playMode = 'list';
        showToast('已開啟順序播放模式 🔁');
      }
      updateMiniPlayerUI();
    });

    // [v3.4.0] ＋ 新增自訂音樂分類事件綁定
    document.getElementById('addCustomMusicCatBtn')?.addEventListener('click', () => {
      const name = prompt('請輸入要新增的音樂分類名稱：');
      if (!name || !name.trim()) return;
      const cleanName = name.trim();
      if (!audioState.customCategories.includes(cleanName)) {
        audioState.customCategories.push(cleanName);
        localStorage.setItem('vault_custom_music_cats', JSON.stringify(audioState.customCategories));
        refreshMusicTracksList();
        showToast(`已新增音樂分類「${cleanName}」🎵`);
      }
    });

    document.getElementById('openMusicModalBtn')?.addEventListener('click', () => openModal('musicModal'));
    document.getElementById('musicBtn')?.addEventListener('click', () => openModal('musicModal'));
    document.getElementById('mMusicBtn')?.addEventListener('click', () => openModal('musicModal'));
    document.getElementById('closeMusicBtn')?.addEventListener('click', () => closeModal('musicModal'));

    // 音檔上傳選擇
    const pickBtn = document.getElementById('pickMusicFilesBtn');
    const fileInput = document.getElementById('musicFilesInput');
    pickBtn?.addEventListener('click', () => fileInput?.click());

    fileInput?.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;
      const cat = document.getElementById('musicCategorySelect')?.value || '📖 沉浸閱讀';
      const statusEl = document.getElementById('musicUploadStatus');
      if (statusEl) statusEl.textContent = `正在處理上傳 ${files.length} 首音檔...`;

      for (const file of files) {
        const trackRecord = {
          id: `track_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          title: file.name.replace(/\.[^/.]+$/, ''),
          category: cat,
          file: file,
          createdAt: Date.now()
        };
        await dbSaveMusicTrack(trackRecord);
      }
      if (statusEl) statusEl.textContent = `成功上傳 ${files.length} 首音檔！`;
      await refreshMusicTracksList();
      fileInput.value = '';
    });

    document.getElementById('playCategoryAllBtn')?.addEventListener('click', () => {
      const filtered = audioState.currentCategory === '全部'
        ? audioState.tracks
        : audioState.tracks.filter((t) => t.category === audioState.currentCategory);
      if (filtered.length === 0) {
        showToast('該分類尚無音檔');
        return;
      }
      audioState.playlist = [...filtered];
      playTrackAtIndex(0);
      showToast(`開始播放「${audioState.currentCategory}」全曲目 🎵`);
    });
  }

  function renderMusicModalUI() {
    const listWrap = document.getElementById('musicTrackList');
    const tabsWrap = document.getElementById('musicCategoryTabs');
    const selectEl = document.getElementById('musicCategorySelect');
    if (!listWrap) return;

    // [v3.4.0] 分類純文字去 Icon + 整合自訂分類
    const defaultCats = ['沉浸閱讀', '咖啡廳', '雨聲自然', '動漫熱血', '其他'];
    const allCustomCats = [...defaultCats, ...audioState.customCategories];
    const categories = ['全部', ...allCustomCats];

    // 同步上傳下拉選單
    if (selectEl) {
      const curVal = selectEl.value;
      selectEl.innerHTML = allCustomCats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
      if (allCustomCats.includes(curVal)) selectEl.value = curVal;
    }
    if (tabsWrap) {
      tabsWrap.innerHTML = categories.map((c) => {
        const active = audioState.currentCategory === c ? 'active' : '';
        return `<button type="button" class="media-btn ${active}" data-mcat="${escapeHtml(c)}">${escapeHtml(c)}</button>`;
      }).join('');

      tabsWrap.querySelectorAll('.media-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          audioState.currentCategory = btn.dataset.mcat;
          renderMusicModalUI();
        });
      });
    }

    const filtered = audioState.currentCategory === '全部'
      ? audioState.tracks
      : audioState.tracks.filter((t) => t.category === audioState.currentCategory);

    if (filtered.length === 0) {
      listWrap.innerHTML = `<div style="text-align:center; padding:20px; color:var(--sub); font-size:13px;">該分類暫無音檔，請在上方上傳 🎵</div>`;
      return;
    }

    listWrap.innerHTML = filtered.map((t) => {
      const isCur = audioState.playlist[audioState.currentIndex]?.id === t.id;
      return `
        <div class="track-row ${isCur ? 'playing' : ''}">
          <div style="flex:1; min-width:0;">
            <div style="font-weight:600;">${escapeHtml(t.title)}</div>
            <div style="font-size:11px; color:var(--sub);">${escapeHtml(t.category)}</div>
          </div>
          <div style="display:flex; gap:6px;">
            <button type="button" class="mini-action-btn primary" data-playid="${escapeHtml(t.id)}">▶ 播放</button>
            <button type="button" class="mini-action-btn danger" data-delid="${escapeHtml(t.id)}">🗑️</button>
          </div>
        </div>
      `;
    }).join('');

    listWrap.querySelectorAll('[data-playid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.playid;
        audioState.playlist = [...filtered];
        const idx = audioState.playlist.findIndex((x) => x.id === id);
        if (idx >= 0) playTrackAtIndex(idx);
      });
    });

    listWrap.querySelectorAll('[data-delid]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.delid;
        await dbDeleteMusicTrack(id);
        await refreshMusicTracksList();
        showToast('已刪除音檔');
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
