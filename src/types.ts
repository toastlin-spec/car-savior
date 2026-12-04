/** 服務類別 */
export type ServiceType = 'glass' | 'tire' | 'rescue';

/** 資料種類：店面（可導航過去）／到場救援／原廠救援／官方專線。三類分開顯示，不混在同一個列表。 */
export type ShopKind = 'shop' | 'rescue' | 'oem' | 'hotline';

/** 24 小時：官方明文或 Google 營業時間查證／店家自稱（要先致電）／否 */
export type Open24h = 'verified' | 'claimed' | 'no';

export type FilterKey = 'onsite' | 'hasPrice' | 'highRating' | 'openNow' | 'open24h';

export interface PriceTier {
  label: string;
  price: string;
  note: string;
}

export interface ServiceInfo {
  label: string;
  shortLabel: string;
  /** 首頁分頁上的名稱（三個要並排在手機寬度內） */
  tabLabel: string;
  available: boolean;
  heroTitle: string;
  heroSub: string;
  /** 卡片上沒有店家自己價格時顯示的行情 */
  defaultPrice: string;
  /** 「可到府」在這個服務叫什麼 */
  onsiteLabel: string;
  filters: FilterKey[];
  priceTiers: PriceTier[];
}

export const SERVICES: Record<ServiceType, ServiceInfo> = {
  glass: {
    label: '前檔玻璃修補',
    shortLabel: '玻璃修補',
    tabLabel: '玻璃修補',
    available: true,
    heroTitle: '前檔被石頭打到？\n馬上找附近能修的店',
    heroSub: '50 元硬幣大小內的破損通常能修補，約 NT$1,000 起，30 分鐘到 1 小時完成。',
    defaultPrice: '價格未公開・可來電詢價',
    onsiteLabel: '可到府',
    filters: ['onsite', 'hasPrice', 'highRating'],
    priceTiers: [
      { label: '牛眼（10 元硬幣內）', price: 'NT$800–1,000', note: '最常見' },
      { label: '星狀／複合（50 元硬幣內）', price: 'NT$1,000–1,500', note: '' },
      { label: '長裂痕（15 公分內）', price: 'NT$1,500 起', note: '' },
    ],
  },
  tire: {
    label: '補胎・爆胎救援',
    shortLabel: '補胎',
    tabLabel: '補胎・爆胎',
    available: true,
    heroTitle: '輪胎被扎、爆胎了？\n先顧安全，再找附近補胎',
    heroSub: '胎面中央的小洞多半能補，正規內補約 NT$300–600；胎壁、胎肩破損要換胎。',
    defaultPrice: '內補行情 NT$300–600・以店家報價為準',
    onsiteLabel: '可外出補胎',
    filters: ['openNow', 'open24h', 'onsite'],
    priceTiers: [
      { label: '外補（插膠條）', price: 'NT$100–300', note: '2–3 分鐘，臨時應急' },
      { label: '內補（貼片）', price: 'NT$300–600', note: '拆胎＋動平衡，主流正規做法' },
      { label: '蘑菇釘／香菇釘', price: 'NT$400–800 以上', note: '最穩固' },
    ],
  },
  rescue: {
    label: '道路救援・拖吊',
    shortLabel: '道路救援',
    tabLabel: '道路救援',
    available: true,
    heroTitle: '車子拋錨、要拖吊？\n先打給你的保險公司',
    heroSub: '多數車險附贈免費道路救援，拖吊約 20–100 公里（依保單）。先打救援專線申告，再讓拖吊車拖。',
    defaultPrice: '',
    onsiteLabel: '',
    filters: [],
    priceTiers: [],
  },
};

/** 產險公司的道路救援專線（由 data/rescue-insurers.csv 產生） */
export interface Insurer {
  id: string;
  name: string;
  /** 第一支為主要救援專線；label 為合作救援廠商或「備用」 */
  hotlines: { number: string; label: string | null; primary: boolean }[];
  customerService: string | null;
  /** 例如「接通後按 1」 */
  ext: string | null;
  hours: string | null;
  is24h: boolean;
  freeTowing: string | null;
  towKm: { min: number | null; max: number | null; unlimited: boolean } | null;
  vendors: string | null;
  tips: string[];
  source: string | null;
  dataDate: string;
}

/** 國道路段（依特約拖吊區段整理） */
export type TowRegion = 'north' | 'central' | 'south' | 'n5';

/** 高速公路局國道特約拖吊業者（由 data/rescue-highway-tow.csv 產生，同電話同地址已合併） */
export interface HighwayTow {
  id: string;
  name: string;
  /** 同一支電話在官方名單上的其他名稱 */
  aka: string[];
  county: string | null;
  address: string;
  tollFree: string | null;
  phone: string | null;
  /** 官方名單不同表格上的另一支電話 */
  altPhones: string[];
  sections: number[];
  /** 資料來源較舊的區段（區段 7 為 110 年版） */
  outdatedSections: number[];
  inAllTable: boolean;
  small: boolean;
  large: boolean;
  regions: TowRegion[];
  needsCheck: boolean;
  dataDate: string;
}

export interface Shop {
  id: string;
  name: string;
  /** 連鎖品牌；個人經營為「個體戶」 */
  brand: string;
  /** 原始類型（輪胎行、馳加、汽車百貨、24h店面…）；玻璃為連鎖品牌 */
  category: string | null;
  services: ServiceType[];
  kind: ShopKind;
  county: string;
  address: string;
  phone: string | null;
  phoneNote: string | null;
  lat: number | null;
  lng: number | null;
  placeId: string | null;
  /** 座標來源：原始資料／Google Places 比對 */
  /** data＝原始資料、google＝Google 店家比對、address＝依地址推算 */
  coordSource: 'data' | 'google' | 'address' | null;
  businessStatus: string | null;
  rating: number | null;
  reviewCount: number | null;
  /** 評分來源：Google / Facebook / PRO360 / 第三方網站 */
  ratingSource: string | null;
  priceText: string | null;
  priceFrom: number | null;
  /** 營業時間原文 */
  hours: string | null;
  open24h: Open24h;
  /** 救援／專線的服務縣市（含「全台」） */
  serviceArea: string[] | null;
  onsite: boolean;
  onsiteNote: string | null;
  memberOnly: boolean;
  /** 顯眼提醒（暫時歇業、停業傳聞、報價爭議…） */
  warnings: string[];
  note: string | null;
  source: string | null;
  /** 資料查核日期 */
  dataDate: string;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Origin extends LatLng {
  label: string;
}

export type Filters = Record<FilterKey, boolean>;
