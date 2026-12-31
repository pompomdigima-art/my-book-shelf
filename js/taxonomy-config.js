taxonomy_code = '''(() => {
  'use strict';

  const APP_VERSION = '3.8.0';
  const DB_NAME = 'BookShelfVaultDB';
  const DB_VERSION = 2;
  const STORE_NAME = 'books';

  const CATEGORY_CONFIG = {
    mediaTypes: [
      { key: 'book', label: '📚 書籍' },
      { key: 'movie', label: '🎬 電影' },
      { key: 'anime', label: '✨ 動漫' },
      { key: 'series', label: '📺 影集' }
    ],
    bookMainCategories: [
      '文學書', '漫畫', '輕小說', '藝術設計', '自然科普', '心理勵志',
      '商業財經', '人文史哲', '社會科學', '語言學習', '考試用書', '親子教育',
      '醫學保健', '食譜', '旅遊', '程式語言', '其他'
    ],
    mangaTenCategories: [
      '科幻冒險', '熱血運動', '神怪靈異', '校園青春', '勵志搞笑',
      '政治宗教', '職場職人', '動漫畫冊', 'BL', 'GL'
    ],
    blTrackingOptions: [
      { key: 'all', label: '全部' },
      { key: 'ongoing', label: '連載中' },
      { key: 'completed', label: '已完結' }
    ],
    blRatingOptions: [
      { key: 'all', label: '全部' },
      { key: 'sfw', label: '清水' },
      { key: 'nsfw', label: '澀澀' }
    ],
    blRegionOptions: ['台漫', '日漫', '韓漫', '美漫', 'N站'],
    blDetailTags: [
      '短篇', '強強', '全一冊', '商業誌',
      '校園', '職場', '年齡差', '演藝圈', '穿越/異世界', '竹馬/青梅',
      '先婚後愛', '巨屌', 'ABO', 'NTR', '巨乳', '肌肉', '同人',
      '年下攻', '忠犬攻', '誘受/強受', '黑化/執念', '雙性/孕期', 'BDSM/主奴', '人外/觸手'
    ],
    bookSubCategories: {
      '文學書': [
        '華文', '日文翻譯', '歐美翻譯',
        '中文現代文學', '世界文學論集', '歐美文學', '世界文學', '日本文學', '韓國文學', '詩',
        '武俠/歷史小說', '推理/驚悚小說', '言情小說', '科幻/奇幻小說', '其他類型'
      ],
      '漫畫': [
        '科幻冒險', '熱血運動', '神怪靈異', '校園青春', '勵志搞笑',
        '政治宗教', '職場職人', '動漫畫冊', 'BL', 'GL',
        '連載中', '已完結', '清水', '澀澀',
        '台漫', '日漫', '韓漫', '美漫', 'N站',
        '短篇', '強強', '全一冊', '商業誌',
        '校園', '職場', '年齡差', '演藝圈', '穿越/異世界', '竹馬/青梅',
        '先婚後愛', '巨屌', 'ABO', 'NTR', '巨乳', '肌肉', '同人',
        '年下攻', '忠犬攻', '誘受/強受', '黑化/執念', '雙性/孕期', 'BDSM/主奴', '人外/觸手'
      ],
      '輕小說': [
        '華文', '日文翻譯', '歐美翻譯',
        '奇幻魔法/科幻冒險', '驚悚推理/神怪靈異', '戀愛故事', 'BL', 'GL', '無腦爽看', '轉生/異世界',
        '連載中', '已完結', '清水', '澀澀', '校園', '職場', '年齡差', '演藝圈', '竹馬/青梅',
        '先婚後愛', 'ABO', '年下攻', '忠犬攻', '誘受/強受', '黑化/執念'
      ]
    },
    mediaCategories: [
      '科幻/奇幻', '熱血/運動', '驚悚/推理', '神怪/靈異', '校園/青春', '勵志/搞笑',
      '戀愛故事', '政治/宗教', '職場/職人', '武俠/歷史', '言情', 'BL', 'GL',
      '無腦爽看', '轉生/異世界', '同人/二次創作', '紀錄片', '其他'
    ],
    adaptationTags: [
      '漫畫改編', '小說改編', '遊戲改編', '原創作品', '真人真事'
    ]
  };

  // 單一來源去重：GL/百合 統一為 GL；移除電子書、紙本書分類標籤
  const CATEGORY_ALIASES = {
    'BL/LGBTQ+': 'BL',
    'LGBTQ+/BL': 'BL',
    '輕小說/BL': 'BL',
    'bl/lgbtq+': 'BL',
    'lgbtq+/bl': 'BL',
    '輕小說/bl': 'BL',
    'GL/百合': 'GL',
    'gl/百合': 'GL',
    '百合': 'GL',
    '小說': '文學書',
    '小說/文學': '文學書'
  };

  const REMOVED_CATEGORY_TAGS = new Set(['電子書', '紙本書']);

  const CATEGORY_TRANSLATIONS = {
    'N站': { 'zh-Hant': 'N站', en: 'N-Site', ja: 'Nサイト', de: 'N-Website' },
    '短篇': { 'zh-Hant': '短篇', en: 'Short Story', ja: '短編・読み切り', de: 'Kurzgeschichte' },
    '強強': { 'zh-Hant': '強強', en: 'Power Couple', ja: '強強', de: 'Stark x Stark' },
    '全一冊': { 'zh-Hant': '全一冊', en: 'Single Volume', ja: '全1巻', de: 'Einzelband' },
    '商業誌': { 'zh-Hant': '商業誌', en: 'Commercial Release', ja: '商業誌', de: 'Kommerziell' },
    '電子書': { 'zh-Hant': '電子書', en: 'E-Book', ja: '電子書籍', de: 'E-Book' },
    '紙本書': { 'zh-Hant': '紙本書', en: 'Physical Book', ja: '紙書籍', de: 'Gedrucktes Buch' },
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
    '醫學保健': { 'zh-Hant': '醫學保健', en: 'Health & Medicine', ja: '医療・健康', de: 'Gesundheit & Medizin' },
    '食譜': { 'zh-Hant': '食譜', en: 'Cookbooks & Recipes', ja: '料理・レシピ', de: 'Kochbücher' },
    '旅遊': { 'zh-Hant': '旅遊', en: 'Travel & Guidebooks', ja: '旅行・ガイド', de: 'Reisen & Reiseführer' },
    '程式語言': { 'zh-Hant': '程式語言', en: 'Programming', ja: 'プログラミング', de: 'Programmierung' },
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
    '科幻冒險': { 'zh-Hant': '科幻冒險', en: 'Sci-Fi Adventure', ja: 'SF・冒険', de: 'Sci-Fi Abenteuer' },
    '熱血運動': { 'zh-Hant': '熱血運動', en: 'Sports & Action', ja: '熱血・スポーツ', de: 'Sport & Action' },
    '神怪靈異': { 'zh-Hant': '神怪靈異', en: 'Supernatural & Horror', ja: '怪異・オカルト', de: 'Übernatürlich' },
    '校園青春': { 'zh-Hant': '校園青春', en: 'School & Youth', ja: '学園・青春', de: 'Schule & Jugend' },
    '勵志搞笑': { 'zh-Hant': '勵志搞笑', en: 'Inspirational & Comedy', ja: 'ギャグ・コメディ', de: 'Komödie' },
    '政治宗教': { 'zh-Hant': '政治宗教', en: 'Politics & Religion', ja: '政治・宗教', de: 'Politik & Religion' },
    '職場職人': { 'zh-Hant': '職場職人', en: 'Workplace & Profession', ja: 'お仕事・職人', de: 'Beruf & Arbeitswelt' },
    '動漫畫冊': { 'zh-Hant': '動漫畫冊', en: 'Artbooks & Illustration', ja: '画集・イラスト集', de: 'Artbooks' },
    '奇幻魔法/科幻冒險': { 'zh-Hant': '奇幻魔法/科幻冒險', en: 'Fantasy & Sci-Fi Novel', ja: 'ファンタジー・SF魔法', de: 'Fantasy & Sci-Fi' },
    '驚悚推理/神怪靈異': { 'zh-Hant': '驚悚推理/神怪靈異', en: 'Mystery & Supernatural Novel', ja: 'サスペンス・怪異', de: 'Krimi & Übernatürlich' },
    '戀愛故事': { 'zh-Hant': '戀愛故事', en: 'Love Stories', ja: 'ラブコメ・恋愛', de: 'Liebesgeschichten' },
    '無腦爽看': { 'zh-Hant': '無腦爽看', en: 'Mindless Entertainment', ja: '爽快・無脳', de: 'Leichte Unterhaltung' },
    '轉生/異世界': { 'zh-Hant': '轉生/異世界', en: 'Isekai & Reincarnation', ja: '異世界・転生', de: 'Isekai' },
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
    'GL': { 'zh-Hant': 'GL', en: 'GL / Yuri', ja: 'GL', de: 'GL / Yuri' },
    '同人/二次創作': { 'zh-Hant': '同人/二次創作', en: 'Doujin & Fanwork', ja: '同人・二次創作', de: 'Doujinshi & Fanwork' },
    '漫畫改編': { 'zh-Hant': '漫畫改編', en: 'Manga Adaptation', ja: 'マンガ原作', de: 'Manga-Adaption' },
    '小說改編': { 'zh-Hant': '小說改編', en: 'Novel Adaptation', ja: '小説原作', de: 'Roman-Adaption' },
    '遊戲改編': { 'zh-Hant': '遊戲改編', en: 'Game Adaptation', ja: 'ゲーム原作', de: 'Spiel-Adaption' },
    '原創作品': { 'zh-Hant': '原創作品', en: 'Original Work', ja: 'オリジナル作品', de: 'Originalwerk' },
    '真人真事': { 'zh-Hant': '真人真事', en: 'Based on True Story', ja: '実話ベース', de: 'Wahre Begebenheit' },
    '特攝/偶戲': { 'zh-Hant': '特攝/偶戲', en: 'Tokusatsu & Puppetry', ja: '特撮・人形劇', de: 'Tokusatsu' },
    '紀錄片': { 'zh-Hant': '紀錄片', en: 'Documentary', ja: 'ドキュメンタリー', de: 'Dokumentation' },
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
      allMedia: '全部', mediaNovel: '📚 小說', mediaManga: '📖 漫畫',
      mediaMovie: '🎬 電影', mediaAnime: '✨ 動漫', mediaSeries: '📺 影集', mediaBook: '📚 書籍',
      allTab: '全部', statusDone: '已完成 / 已看完', statusReading: '進行中 / 追番中',
      statusPreorder: '待進貨 / 預購中', statusBuy: '待搶購 / 想買', statusWishlist: '待看清單',
      sortDefault: '預設順序', sortUpdated: '最近更新', sortDate: '完成/日期', sortRating: '評分高低', sortTitle: '書名/片名',
      scanBtn: '📷 掃碼', batchBtn: '🖼️ 相簿加', addBtn: '＋ 新增',
      emptyTitle: '目前沒有符合條件的收藏', emptySub: '試著切換分類、清除搜尋，或點右下角新增第一筆紀錄吧！',
      backToSeries: '← 回系列', cloneNext: '📄 建下一筆', editBtn: '✏️ 編輯', copyBtn: '複製',
      copiedToast: '已複製到剪貼簿', savedToast: '已儲存', deletedToast: '已刪除',
      shoppingEmpty: '目前沒有「待搶購 / 想買」或「待進貨 / 預購中」的書籍項目',
      shoppingCopied: '已複製購書清單！', noReview: '尚未填寫心得筆記。',
      seriesVols: (n) => `${n} 集`,
      seriesSummary: (owned, pending) => pending > 0 ? `已收 ${owned} · ${pending} 待購/預購` : `已收 ${owned} 集`,
      lastWatched: '最近進度', latestItem: '最新一筆', perkBadge: (n) => `🎁 ${n}`,
      fontPreview: `字體預覽：閱讀是一場跨越時空的溫柔對話（v${APP_VERSION}）。`,
      mangaTracking: '追更：', mangaRating: '分級：',
      backupWarn: (days) => days === null
        ? '尚未匯出過 JSON 備份，建議定期匯出備份以免瀏覽器清除資料。'
        : `距離上次匯出 JSON 備份已過 ${days} 天，建議趁現在備份一份。`
    },
    'en': {
      appTitle: 'Media & Book Vault',
      searchPlaceholder: 'Search title, original title, author, publisher, series, notes, perks...',
      allMedia: 'All', mediaNovel: '📚 Novel', mediaManga: '📖 Manga',
      mediaMovie: '🎬 Movies', mediaAnime: '✨ Anime', mediaSeries: '📺 Series', mediaBook: '📚 Books',
      allTab: 'All', statusDone: 'Completed', statusReading: 'In Progress',
      statusPreorder: 'Pre-ordered', statusBuy: 'To Buy', statusWishlist: 'Watchlist',
      sortDefault: 'Default', sortUpdated: 'Updated', sortDate: 'Date', sortRating: 'Rating', sortTitle: 'Title',
      scanBtn: '📷 Scan', batchBtn: '🖼️ Batch', addBtn: '＋ Add',
      emptyTitle: 'No matching items found', emptySub: 'Try another filter or search term, or add your first item!',
      backToSeries: '← Series', cloneNext: '📄 Next', editBtn: '✏️ Edit', copyBtn: 'Copy',
      copiedToast: 'Copied to clipboard', savedToast: 'Saved', deletedToast: 'Deleted',
      shoppingEmpty: 'No items in To Buy or Pre-ordered books.', shoppingCopied: 'Shopping list copied!',
      noReview: 'No review notes yet.', seriesVols: (n) => `${n} items`,
      seriesSummary: (owned, pending) => pending > 0 ? `Owned ${owned} · ${pending} pending` : `Owned ${owned}`,
      lastWatched: 'Last Progress', latestItem: 'Latest', perkBadge: (n) => `🎁 ${n}`,
      fontPreview: `Font preview: Reading is a quiet conversation across time (v${APP_VERSION}).`,
      mangaTracking: 'Status:', mangaRating: 'Rating:',
      backupWarn: (days) => days === null
        ? 'No JSON backup exported yet. Export periodically to protect your library.'
        : `It has been ${days} days since your last JSON backup.`
    },
    'ja': {
      appTitle: '読書・映像コレクション庫',
      searchPlaceholder: 'タイトル、原題、著者、出版社、シリーズ、感想、特典を検索...',
      allMedia: 'すべて', mediaNovel: '📚 小説', mediaManga: '📖 マンガ',
      mediaMovie: '🎬 映画', mediaAnime: '✨ アニメ', mediaSeries: '📺 ドラマ', mediaBook: '📚 書籍',
      allTab: 'すべて', statusDone: '完了・視聴済', statusReading: '進行中・視聴中',
      statusPreorder: '予約・入荷待ち', statusBuy: '購入予定', statusWishlist: '気になるリスト',
      sortDefault: 'デフォルト', sortUpdated: '更新順', sortDate: '日付順', sortRating: '評価順', sortTitle: 'タイトル順',
      scanBtn: '📷 スキャン', batchBtn: '🖼️ 一括追加', addBtn: '＋ 追加',
      emptyTitle: '該当するアイテムがありません', emptySub: '条件を変えるか、右下のボタンから最初の1件を追加しましょう！',
      backToSeries: '← シリーズへ', cloneNext: '📄 次巻を作成', editBtn: '✏️ 編集', copyBtn: 'コピー',
      copiedToast: 'クリップボードにコピーしました', savedToast: '保存しました', deletedToast: '削除しました',
      shoppingEmpty: '「購入予定」または「予約・入荷待ち」の書籍はありません', shoppingCopied: '購入リストをコピーしました！',
      noReview: '感想・メモはまだありません。', seriesVols: (n) => `${n}件`,
      seriesSummary: (owned, pending) => pending > 0 ? `所持${owned}・未購入${pending}` : `所持${owned}`,
      lastWatched: '最新進捗', latestItem: '最新更新', perkBadge: (n) => `🎁 ${n}`,
      fontPreview: `フォントプレビュー：読書は時空を超えた静かな対話です（v${APP_VERSION}）。`,
      mangaTracking: '連載：', mangaRating: '区分:',
      backupWarn: (days) => days === null
        ? 'JSONバックアップがまだありません。定期的な書き出しをおすすめします。'
        : `前回のJSONバックアップから ${days} 日が経過しています。`
    },
    'de': {
      appTitle: 'Medien- & Bucharchiv',
      searchPlaceholder: 'Titel, Originaltitel, Autor, Verlag, Reihe, Notizen, Extras suchen...',
      allMedia: 'Alle', mediaNovel: '📚 Romane', mediaManga: '📖 Manga',
      mediaMovie: '🎬 Filme', mediaAnime: '✨ Anime', mediaSeries: '📺 Serien', mediaBook: '📚 Bücher',
      allTab: 'Alle', statusDone: 'Abgeschlossen', statusReading: 'Laufend',
      statusPreorder: 'Vorbestellt', statusBuy: 'Kaufen', statusWishlist: 'Merkliste',
      sortDefault: 'Standard', sortUpdated: 'Aktualisiert', sortDate: 'Datum', sortRating: 'Bewertung', sortTitle: 'Titel',
      scanBtn: '📷 Scan', batchBtn: '🖼️ Stapel', addBtn: '＋ Neu',
      emptyTitle: 'Keine passenden Einträge', emptySub: 'Filter anpassen oder unten rechts den ersten Eintrag anlegen!',
      backToSeries: '← Reihe', cloneNext: '📄 Nächster', editBtn: '✏️ Bearbeiten', copyBtn: 'Kopieren',
      copiedToast: 'In die Zwischenablage kopiert', savedToast: 'Gespeichert', deletedToast: 'Gelöscht',
      shoppingEmpty: 'Keine Bücher auf der Kauf- oder Vorbestellliste.', shoppingCopied: 'Einkaufsliste kopiert!',
      noReview: 'Noch keine Notizen vorhanden.', seriesVols: (n) => `${n} Teile`,
      seriesSummary: (owned, pending) => pending > 0 ? `${owned} Besitz · ${pending} Offen` : `${owned} Besitz`,
      lastWatched: 'Letzter Stand', latestItem: 'Aktuell', perkBadge: (n) => `🎁 ${n}`,
      fontPreview: `Schriftvorschau: Lesen ist ein Gespräch über Zeiten hinweg (v${APP_VERSION}).`,
      mangaTracking: 'Status:', mangaRating: 'Freigabe:',
      backupWarn: (days) => days === null
        ? 'Noch kein JSON-Backup erstellt. Bitte regelmäßig exportieren.'
        : `Letztes JSON-Backup vor ${days} Tagen.`
    }
  };

  window.VaultTaxonomy = {
    APP_VERSION,
    DB_NAME,
    DB_VERSION,
    STORE_NAME,
    MAX_IMPORT_ITEMS: 5000,
    MAX_IMAGE_PX: 960,
    MAX_THUMB_PX: 640,
    CATEGORY_CONFIG,
    CATEGORY_ALIASES,
    REMOVED_CATEGORY_TAGS,
    CATEGORY_TRANSLATIONS,
    FONT_SIZE_LABELS,
    I18N
  };
})();
'''
