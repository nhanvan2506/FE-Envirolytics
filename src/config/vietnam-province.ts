/**
 * VIETNAM ADMINISTRATIVE DIVISIONS DATA (ENGLISH)
 * ------------------------------------------------
 * Current standard data: 63 Administrative Units
 * (58 Provinces + 5 Centrally-run Cities)
 * Source: General Statistics Office of Vietnam (GSO)
 */

export interface Province {
  code: number;             // GSO Code (as number)
  name: string;             // English Name
  slug: string;             // URL-friendly slug
  type: "province" | "municipality"; // Municipality = Centrally-run City
}

export const VIETNAM_PROVINCES: Province[] = [
  // === RED RIVER DELTA ===
  { code: 1, name: "Ha Noi", slug: "hanoi", type: "municipality" },
  { code: 26, name: "Vinh Phuc", slug: "vinh-phuc", type: "province" },
  { code: 27, name: "Bac Ninh", slug: "bac-ninh", type: "province" },
  { code: 22, name: "Quang Ninh", slug: "quang-ninh", type: "province" },
  { code: 30, name: "Hai Duong", slug: "hai-duong", type: "province" },
  { code: 31, name: "Hai Phong", slug: "hai-phong", type: "municipality" },
  { code: 33, name: "Hung Yen", slug: "hung-yen", type: "province" },
  { code: 34, name: "Thai Binh", slug: "thai-binh", type: "province" },
  { code: 35, name: "Ha Nam", slug: "ha-nam", type: "province" },
  { code: 36, name: "Nam Dinh", slug: "nam-dinh", type: "province" },
  { code: 37, name: "Ninh Binh", slug: "ninh-binh", type: "province" },

  // === NORTHERN MIDLANDS AND MOUNTAIN AREAS ===
  { code: 2, name: "Ha Giang", slug: "ha-giang", type: "province" },
  { code: 4, name: "Cao Bang", slug: "cao-bang", type: "province" },
  { code: 6, name: "Bac Kan", slug: "bac-kan", type: "province" },
  { code: 8, name: "Tuyen Quang", slug: "tuyen-quang", type: "province" },
  { code: 10, name: "Lao Cai", slug: "lao-cai", type: "province" },
  { code: 15, name: "Yen Bai", slug: "yen-bai", type: "province" },
  { code: 19, name: "Thai Nguyen", slug: "thai-nguyen", type: "province" },
  { code: 20, name: "Lang Son", slug: "lang-son", type: "province" },
  { code: 24, name: "Bac Giang", slug: "bac-giang", type: "province" },
  { code: 25, name: "Phu Tho", slug: "phu-tho", type: "province" },
  { code: 11, name: "Dien Bien", slug: "dien-bien", type: "province" },
  { code: 12, name: "Lai Chau", slug: "lai-chau", type: "province" },
  { code: 14, name: "Son La", slug: "son-la", type: "province" },
  { code: 17, name: "Hoa Binh", slug: "hoa-binh", type: "province" },

  // === NORTH CENTRAL AND CENTRAL COASTAL AREAS ===
  { code: 38, name: "Thanh Hoa", slug: "thanh-hoa", type: "province" },
  { code: 40, name: "Nghe An", slug: "nghe-an", type: "province" },
  { code: 42, name: "Ha Tinh", slug: "ha-tinh", type: "province" },
  { code: 44, name: "Quang Binh", slug: "quang-binh", type: "province" },
  { code: 45, name: "Quang Tri", slug: "quang-tri", type: "province" },
  { code: 46, name: "Thua Thien Hue", slug: "thua-thien-hue", type: "province" },
  { code: 48, name: "Da Nang", slug: "da-nang", type: "municipality" },
  { code: 49, name: "Quang Nam", slug: "quang-nam", type: "province" },
  { code: 51, name: "Quang Ngai", slug: "quang-ngai", type: "province" },
  { code: 52, name: "Binh Dinh", slug: "binh-dinh", type: "province" },
  { code: 54, name: "Phu Yen", slug: "phu-yen", type: "province" },
  { code: 56, name: "Khanh Hoa", slug: "khanh-hoa", type: "province" },
  { code: 58, name: "Ninh Thuan", slug: "ninh-thuan", type: "province" },
  { code: 60, name: "Binh Thuan", slug: "binh-thuan", type: "province" },

  // === CENTRAL HIGHLANDS ===
  { code: 62, name: "Kon Tum", slug: "kon-tum", type: "province" },
  { code: 64, name: "Gia Lai", slug: "gia-lai", type: "province" },
  { code: 66, name: "Dak Lak", slug: "dak-lak", type: "province" },
  { code: 67, name: "Dak Nong", slug: "dak-nong", type: "province" },
  { code: 68, name: "Lam Dong", slug: "lam-dong", type: "province" },

  // === SOUTHEAST ===
  { code: 70, name: "Binh Phuoc", slug: "binh-phuoc", type: "province" },
  { code: 72, name: "Tay Ninh", slug: "tay-ninh", type: "province" },
  { code: 74, name: "Binh Duong", slug: "binh-duong", type: "province" },
  { code: 75, name: "Dong Nai", slug: "dong-nai", type: "province" },
  { code: 77, name: "Ba Ria - Vung Tau", slug: "ba-ria-vung-tau", type: "province" },
  { code: 79, name: "Ho Chi Minh City", slug: "ho-chi-minh-city", type: "municipality" },

  // === MEKONG RIVER DELTA ===
  { code: 80, name: "LongAn", slug: "long-an", type: "province" },
  { code: 82, name: "Tien Giang", slug: "tien-giang", type: "province" },
  { code: 83, name: "Ben Tre", slug: "ben-tre", type: "province" },
  { code: 84, name: "Tra Vinh", slug: "tra-vinh", type: "province" },
  { code: 86, name: "Vinh Long", slug: "vinh-long", type: "province" },
  { code: 87, name: "Dong Thap", slug: "dong-thap", type: "province" },
  { code: 89, name: "An Giang", slug: "an-giang", type: "province" },
  { code: 91, name: "Kien Giang", slug: "kien-giang", type: "province" },
  { code: 92, name: "Can Tho", slug: "can-tho", type: "municipality" },
  { code: 93, name: "Hau Giang", slug: "hau-giang", type: "province" },
  { code: 94, name: "Soc Trang", slug: "soc-trang", type: "province" },
  { code: 95, name: "Bac Lieu", slug: "bac-lieu", type: "province" },
  { code: 96, name: "Ca Mau", slug: "ca-mau", type: "province" },
];

/**
 * HELPER: Get Province Name by code
 */
export const getProvinceName = (code: number | string): string => {
  const numCode = typeof code === "string" ? parseInt(code, 10) : code;
  const province = VIETNAM_PROVINCES.find((p) => p.code === numCode);
  return province ? province.name : String(code);
};

export const normalizeProvinceName = (name: string): string => {
  return name
    .replace(/city/i, "")         // remove "City"
    .replace(/-/g, " ")           // replace hyphen with space
    .trim()
    .split(/\s+/)                 // split by spaces
    .map(word => 
      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join("");
};


