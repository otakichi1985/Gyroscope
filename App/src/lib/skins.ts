export interface Skin {
  id: string;
  label: string;
  category: "basic" | "engineer" | "custom" | "style";
  description: string;

  light: string;
  dark: string;

  accentLight: string;
  accentDark: string;

  textLight?: string;
  textDark?: string;

  dualSwatch?: boolean;

  swatchPrimary?: string;
  swatchComplement?: string;
  swatchLight?: string;
  swatchDark?: string;
  visualStyle?: "aurora" | "velvet" | "terminal" | "cardinality" | "ordinary";
  forcedMode?: "light" | "dark";

  floating?: boolean;
}

export const SKINS: Skin[] = [
  // ベーシック（既定: Neutral）
  {
    id: "neutral",
    label: "Neutral",
    category: "basic",
    description: "指定なし時の標準中立テーマ。背景に薄い青みを残し、鮮やかな意味色と組み合わせた配色",
    light: "243 244 246",
    dark: "33 35 38",
    accentLight: "0 103 206",
    accentDark: "99 168 255",
    textLight: "29 31 34",
    textDark: "222 224 226",
    swatchLight: "55 145 252",
    swatchDark: "55 145 252",
  },
  {
    id: "blue",
    label: "ディープブルー",
    category: "basic",
    description: "静かな青を基調にした、集中しやすい寒色テーマ",
    light: "229 236 248",
    dark: "10 20 45",
    accentLight: "29 78 216",
    accentDark: "96 165 250",
    swatchLight: "59 130 246",
    swatchDark: "96 165 250",
  },
  {
    id: "forest",
    label: "フォレスト",
    category: "basic",
    description: "自然な緑で画面をやわらかく見せるテーマ",
    light: "232 240 230",
    dark: "12 28 18",
    accentLight: "21 110 60",
    accentDark: "74 222 128",
    swatchLight: "45 181 93",
    swatchDark: "74 222 128",
  },
  {
    id: "sunset",
    label: "サンセット",
    category: "basic",
    description: "橙と赤みを含んだ、温かい印象のテーマ",
    light: "248 235 228",
    dark: "40 16 22",
    accentLight: "154 52 18",
    accentDark: "251 146 96",
    swatchLight: "244 112 67",
    swatchDark: "251 146 96",
  },
  {
    id: "lavender",
    label: "ラベンダー",
    category: "basic",
    description: "柔らかな紫を使った、落ち着きのあるテーマ",
    light: "238 233 246",
    dark: "26 20 40",
    accentLight: "109 40 217",
    accentDark: "167 139 250",
    swatchLight: "139 92 246",
    swatchDark: "167 139 250",
  },
  {
    id: "rose",
    label: "ローズ",
    category: "basic",
    description: "鮮やかさを残した上品なローズテーマ",
    light: "248 232 237",
    dark: "40 16 24",
    accentLight: "190 24 93",
    accentDark: "244 114 182",
    swatchLight: "236 72 153",
    swatchDark: "244 114 182",
  },
  {
    id: "turquoise",
    label: "ターコイズ",
    category: "basic",
    description: "軽やかな青緑で、爽やかに見せるテーマ",
    light: "228 241 239",
    dark: "8 26 25",
    accentLight: "15 118 110",
    accentDark: "45 212 191",
    swatchLight: "32 181 170",
    swatchDark: "45 212 191",
  },

  // エンジニア（Project Portal 共有テーマ由来。Solarized は Solarized Next へ置換）
  {
    id: "one-dark",
    label: "One Dark / Light",
    category: "engineer",
    description: "Atom / VS Code 定番の青みスレート（#282C34 相当）。視認性と落ち着きの基準点",
    light: "245 247 249",
    dark: "39 43 52",
    accentLight: "18 68 186",
    accentDark: "102 180 244",
    textLight: "43 48 58",
    textDark: "205 211 220",
    swatchLight: "64 120 242",
    swatchDark: "97 175 239",
  },
  {
    id: "catppuccin",
    label: "Catppuccin",
    category: "engineer",
    description: "柔らかいパステル調で目に優しい定番ファミリー。ダークは Mocha、ライトは Latte",
    light: "237 240 246",
    dark: "32 33 48",
    accentLight: "15 89 232",
    accentDark: "137 180 250",
    textLight: "45 50 69",
    textDark: "215 219 237",
    swatchLight: "30 102 245",
    swatchDark: "137 180 250",
  },
  {
    id: "catppuccin-frappe",
    label: "Catppuccin Frappé",
    category: "engineer",
    description: "Mocha より一段明るい穏やかなダーク専用テーマ",
    light: "44 49 65",
    dark: "44 49 65",
    accentLight: "157 187 255",
    accentDark: "157 187 255",
    textLight: "218 223 239",
    textDark: "218 223 239",
    swatchLight: "140 170 238",
    swatchDark: "140 170 238",
    forcedMode: "dark",
  },
  {
    id: "tokyo-night",
    label: "Tokyo Night",
    category: "engineer",
    description: "夜空インディゴに青とシアンが映える人気テーマ。Day は落ち着いた淡青グレー",
    light: "227 231 240",
    dark: "29 35 51",
    accentLight: "0 91 195",
    accentDark: "128 169 254",
    textLight: "34 42 64",
    textDark: "207 217 238",
    swatchLight: "46 125 233",
    swatchDark: "122 162 247",
  },
  {
    id: "nord",
    label: "Nord",
    category: "engineer",
    description: "北欧スレートと氷青（Frost）の低彩度・低疲労パレット",
    light: "235 239 244",
    dark: "42 49 60",
    accentLight: "70 104 145",
    accentDark: "147 203 219",
    textLight: "41 49 61",
    textDark: "225 231 237",
    swatchLight: "94 129 172",
    swatchDark: "136 192 208",
  },
  {
    id: "gruvbox",
    label: "Gruvbox",
    category: "engineer",
    description: "暖色ブラウンとクリーム紙のレトロ定番。長時間の読書で青色光を抑えたいときに",
    light: "248 240 216",
    dark: "44 40 37",
    accentLight: "175 58 2",
    accentDark: "247 149 86",
    textLight: "51 44 38",
    textDark: "232 219 194",
    swatchLight: "175 58 2",
    swatchDark: "254 128 25",
  },
  {
    id: "rose-pine",
    label: "Rosé Pine",
    category: "engineer",
    description: "紫みを帯びた落ち着いた夜色と、淡い生成り Dawn にローズを差すパレット",
    light: "248 242 232",
    dark: "35 32 48",
    accentLight: "157 78 76",
    accentDark: "235 188 186",
    textLight: "55 49 73",
    textDark: "223 221 238",
    swatchLight: "215 130 126",
    swatchDark: "235 188 186",
  },
  {
    id: "kanagawa",
    label: "Kanagawa",
    category: "engineer",
    description: "葛飾北斎の波と和紙に着想を得た墨藍ダーク（Wave）と和紙ライト（Lotus）",
    light: "244 237 220",
    dark: "33 36 47",
    accentLight: "71 99 148",
    accentDark: "143 174 235",
    textLight: "46 47 62",
    textDark: "224 217 198",
    swatchLight: "77 105 155",
    swatchDark: "126 156 216",
  },
  {
    id: "github",
    label: "GitHub",
    category: "engineer",
    description: "GitHub の Dark Dimmed と高視認 Light。一覧・管理画面との相性が良い",
    light: "244 246 248",
    dark: "32 37 43",
    accentLight: "0 100 213",
    accentDark: "115 170 255",
    textLight: "26 32 39",
    textDark: "212 218 223",
    swatchLight: "9 105 218",
    swatchDark: "49 109 202",
  },
  {
    id: "dracula",
    label: "Dracula",
    category: "engineer",
    description: "高コントラストで視認性・メリハリの強い定番ダーク専用テーマ",
    light: "39 41 54",
    dark: "39 41 54",
    accentLight: "197 157 255",
    accentDark: "197 157 255",
    textLight: "238 237 231",
    textDark: "238 237 231",
    swatchLight: "189 147 249",
    swatchDark: "189 147 249",
    forcedMode: "dark",
  },

  // オリジナル（おたきち調整 + Portal curated 2 種）
  {
    id: "solarized-next",
    label: "Solarized Next",
    category: "custom",
    description: "Solarized をもとにおたきちが調整したテーマ。見やすさと目への優しさ、印象のバランスを取った配色",
    light: "211 205 182",
    dark: "11 51 59",
    accentLight: "0 97 101",
    accentDark: "112 238 245",
    textLight: "28 56 61",
    textDark: "244 241 215",
    swatchLight: "0 124 129",
    swatchDark: "0 180 188",
  },
  {
    id: "deep-slate-teal",
    label: "Deep Slate × Teal",
    category: "custom",
    description: "深海スレートとティール・真鍮を組み合わせたオリジナルテーマ",
    light: "235 243 244",
    dark: "24 37 41",
    accentLight: "0 117 108",
    accentDark: "118 247 233",
    textLight: "24 39 43",
    textDark: "220 229 230",
    dualSwatch: true,
    swatchPrimary: "0 169 157",
    swatchComplement: "217 148 56",
  },
  {
    id: "carbon-amber",
    label: "Carbon × Amber",
    category: "custom",
    description: "カーボン地と琥珀・シアンを組み合わせたオリジナルテーマ",
    light: "245 242 237",
    dark: "31 34 38",
    accentLight: "145 92 0",
    accentDark: "239 174 86",
    textLight: "28 31 37",
    textDark: "223 225 229",
    dualSwatch: true,
    swatchPrimary: "255 176 59",
    swatchComplement: "56 178 205",
  },

  // スタイル（特殊表現）
  {
    id: "aurora",
    label: "オーロラ",
    category: "style",
    description: "青緑と紫の光が淡く重なる、透明感のあるリッチテーマ",
    light: "237 247 249",
    dark: "8 20 28",
    accentLight: "10 105 122",
    accentDark: "103 232 249",
    dualSwatch: true,
    swatchPrimary: "34 211 238",
    swatchComplement: "168 85 247",
    visualStyle: "aurora",
  },
  {
    id: "velvet",
    label: "ベルベット",
    category: "style",
    description: "ワインレッドと金を使った、深みのあるリッチテーマ",
    light: "250 243 239",
    dark: "31 12 22",
    accentLight: "136 19 55",
    accentDark: "251 191 36",
    dualSwatch: true,
    swatchPrimary: "225 55 104",
    swatchComplement: "245 158 11",
    visualStyle: "velvet",
  },
  {
    id: "terminal",
    label: "ターミナル",
    category: "style",
    description: "蛍光グリーンと等幅書体で組む、CRT端末風の特殊テーマ",
    light: "235 244 232",
    dark: "7 15 10",
    accentLight: "17 94 46",
    accentDark: "74 246 38",
    swatchLight: "42 197 74",
    swatchDark: "74 246 38",
    visualStyle: "terminal",
    forcedMode: "dark",
  },
  {
    id: "link-amber",
    label: "カーディナリティ",
    category: "style",
    description: "直角の白い半透明パネルを橙色一色でまとめた、VR風UIテーマ",
    light: "250 251 253",
    dark: "27 29 33",
    accentLight: "180 83 9",
    accentDark: "251 176 92",
    dualSwatch: true,
    swatchPrimary: "250 251 253",
    swatchComplement: "245 162 0",
    visualStyle: "cardinality",
    forcedMode: "light",
    floating: true,
  },
  {
    id: "ordinary",
    label: "オーディナリー",
    category: "style",
    description: "白い円形コントロールと情報パネルを機能色で塗り分けた、AR風UIテーマ",
    light: "236 244 249",
    dark: "38 42 48",
    accentLight: "21 101 192",
    accentDark: "125 195 255",
    dualSwatch: true,
    swatchPrimary: "255 255 255",
    swatchComplement: "240 190 51",
    visualStyle: "ordinary",
    forcedMode: "light",
    floating: true,
  },
];

export const DEFAULT_SKIN_ID = "neutral";

const LEGACY_SKIN_ID_MAP: Record<string, string> = {
  mono: "neutral",
  solarized: "solarized-next",
  contrast: "neutral",
  "contrast-purple": "neutral",
  "contrast-green": "neutral",
};

export function resolveSkinId(id: string | undefined): string {
  if (!id) return DEFAULT_SKIN_ID;
  const mapped = LEGACY_SKIN_ID_MAP[id] ?? id;
  return SKINS.some((s) => s.id === mapped) ? mapped : DEFAULT_SKIN_ID;
}

export function getSkin(id: string): Skin {
  const resolved = resolveSkinId(id);
  return SKINS.find((s) => s.id === resolved) ?? SKINS[0];
}

export function getSkinForcedMode(skin: Skin): "light" | "dark" | null {
  return skin.forcedMode ?? null;
}
