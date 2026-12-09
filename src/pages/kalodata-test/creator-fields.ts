const creatorFields: Record<string, { label: string; description: string }> = {
  creator_id: {
    label: "รหัส Creator",
    description: "รหัสประจำบัญชี TikTok ที่ใช้ค้นหาและติดตาม Creator"
  },
  creator_nickname: {
    label: "ชื่อที่แสดง",
    description: "ชื่อที่ Creator ตั้งไว้บนโปรไฟล์ TikTok"
  },
  creator_handle: {
    label: "ชื่อผู้ใช้ TikTok",
    description: "ชื่อบัญชีที่ใช้ค้นหาบน TikTok เช่น @based"
  },
  creator_region: {
    label: "ประเทศหรือภูมิภาค",
    description: "รหัสประเทศหรือภูมิภาคของ Creator ตามที่ Kalodata ระบุ"
  },
  creator_status: {
    label: "ประเภทบัญชี Creator",
    description:
      "BELONGED_TO_SELLER คือ Creator ในสังกัดร้านค้า และ INDEPENDENT คือ Affiliate อิสระ"
  },
  creator_belonged_shop_id: {
    label: "รหัสร้านค้าที่สังกัด",
    description: "รหัสร้านค้าที่ Creator สังกัด อาจว่างสำหรับ Affiliate อิสระ"
  },
  creator_bio: {
    label: "ข้อความแนะนำตัว",
    description: "ข้อความที่แสดงในส่วน Bio ของโปรไฟล์ TikTok"
  },
  creator_contact_email: {
    label: "อีเมลติดต่อ",
    description: "อีเมลที่ Kalodata ระบุเป็นช่องทางติดต่อ Creator"
  },
  creator_contact_tiktok: {
    label: "TikTok สำหรับติดต่อ",
    description: "บัญชี TikTok ที่ระบุเป็นช่องทางติดต่อ"
  },
  creator_contact_whatsapp: {
    label: "WhatsApp",
    description: "บัญชีหรือหมายเลข WhatsApp ที่ระบุสำหรับติดต่อ"
  },
  creator_contact_line: {
    label: "LINE",
    description: "บัญชี LINE ที่ระบุสำหรับติดต่อ"
  },
  creator_contact_facebook: {
    label: "Facebook",
    description: "บัญชี Facebook ที่ระบุสำหรับติดต่อ"
  },
  creator_contact_ins: {
    label: "Instagram",
    description: "บัญชี Instagram ที่ระบุสำหรับติดต่อ"
  },
  creator_contact_zalo: {
    label: "Zalo",
    description: "บัญชี Zalo ที่ระบุสำหรับติดต่อ"
  },
  revenue: {
    label: "มูลค่ายอดขาย",
    description:
      "มูลค่าการขายที่ Kalodata นับให้ Creator ในช่วงที่เลือก แสดงตามสกุลเงินของข้อมูลแต่ละแถว"
  },
  sales_volumn: {
    label: "จำนวนชิ้นที่ขายได้",
    description:
      "จำนวนหน่วยสินค้าที่ขายได้รวมในช่วงที่เลือก สินค้ารายการเดียวอาจขายได้หลายชิ้น"
  },
  unit_price: {
    label: "ราคาขายเฉลี่ยต่อชิ้น",
    description:
      "ราคาเฉลี่ยของสินค้าที่ขายได้ต่อหน่วยในช่วงที่เลือก ตามสกุลเงินของข้อมูล"
  },
  video_revenue: {
    label: "มูลค่ายอดขายจากวิดีโอ",
    description: "มูลค่าการขายผ่านวิดีโอในช่วงที่เลือก ตามสกุลเงินของข้อมูล"
  },
  live_revenue: {
    label: "มูลค่ายอดขายจากไลฟ์",
    description: "มูลค่าการขายผ่านไลฟ์ในช่วงที่เลือก ตามสกุลเงินของข้อมูล"
  },
  video_views: {
    label: "ยอดวิววิดีโอ",
    description: "ยอดเข้าชมวิดีโอรวมในช่วงที่เลือก หน่วยเป็นวิว"
  },
  live_views: {
    label: "ยอดวิวไลฟ์",
    description: "ยอดเข้าชมไลฟ์รวมในช่วงที่เลือก หน่วยเป็นวิว"
  },
  live_gpm: {
    label: "ยอดขายจากไลฟ์ต่อ 1,000 วิว",
    description:
      "มูลค่าการขายผ่านไลฟ์ต่อ 1,000 วิวไลฟ์ สำหรับข้อมูลสกุล THB อ่านเป็นบาทต่อ 1,000 วิว"
  },
  video_gpm: {
    label: "ยอดขายจากวิดีโอต่อ 1,000 วิว",
    description:
      "มูลค่าการขายผ่านวิดีโอต่อ 1,000 วิววิดีโอ สำหรับข้อมูลสกุล THB อ่านเป็นบาทต่อ 1,000 วิว"
  },
  new_followers: {
    label: "ผู้ติดตามใหม่ในช่วงที่เลือก",
    description:
      "จำนวนผู้ติดตามใหม่ที่ได้ในช่วงรายงาน ส่วนยอดผู้ติดตามทั้งหมดอยู่ใน creator_followers"
  },
  video_number: {
    label: "จำนวนวิดีโอที่มียอดวิว",
    description: "จำนวนวิดีโอของ Creator ที่มีคนเข้าชมในช่วงที่เลือก"
  },
  live_number: {
    label: "จำนวนครั้งที่ไลฟ์",
    description: "จำนวนไลฟ์ที่ Creator จัดในช่วงที่เลือก"
  },
  shop_number: {
    label: "จำนวนร้านค้าที่ร่วมงาน",
    description: "จำนวนร้านค้าที่ Creator ร่วมงานด้วยในช่วงที่เลือก"
  },
  product_number: {
    label: "จำนวนรายการสินค้าที่ขายได้",
    description:
      "นับรายการสินค้าในช่วงที่เลือก เช่น สินค้า 3 รายการขายรวม 20 ชิ้น ค่านี้จะเป็น 3 และจำนวนชิ้นที่ขายได้จะเป็น 20"
  },
  creator_followers: {
    label: "ผู้ติดตามทั้งหมด",
    description:
      "ยอดผู้ติดตามของบัญชีตามข้อมูลล่าสุดของ Kalodata แสดงแยกจากผู้ติดตามใหม่ในช่วงที่เลือก"
  },
  revenue_trend: {
    label: "แนวโน้มมูลค่ายอดขาย",
    description: "ชุดตัวเลขมูลค่ายอดขายตามช่วงที่เลือก ตามสกุลเงินของข้อมูล"
  },
  top3_product_ids: {
    label: "รหัสสินค้าขายดี 3 อันดับแรก",
    description:
      "รายการรหัสสินค้าที่ Kalodata จัดเป็นสินค้าขายดีของ Creator ในช่วงที่เลือก"
  }
}

export function creatorField(key: string) {
  return Object.hasOwn(creatorFields, key) ? creatorFields[key] : undefined
}

export const creatorMetricKeys = [
  "revenue",
  "sales_volumn",
  "video_views",
  "live_views",
  "new_followers"
] as const
