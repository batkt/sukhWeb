// Employee Permission Types and Constants
// This file defines all available permissions for employees (ajiltan)

export interface PermissionItem {
  id: string;
  label: string;
  description?: string;
  children?: PermissionItem[];
}

// All available menu and settings permissions
export const ALL_PERMISSIONS: PermissionItem[] = [
  {
    id: "khynalt",
    label: "Хяналт",
    description: "Хяналтын самбар харах эрх",
  },
  {
    id: "geree",
    label: "Гэрээ",
    description: "Гэрээний мэдээлэл харах, засах эрх",
    children: [
      {
        id: "geree.orshinSuugch",
        label: "Оршин суугч",
        description: "Оршин суугч харах эрх",
      },
      {
        id: "geree.geree",
        label: "Гэрээ",
        description: "Гэрээ харах эрх",
      },
      {
        id: "geree.khariltsagch",
        label: "Харилцагч",
        description: "Харилцагч харах эрх",
      },
      {
        id: "geree.tootBurtgel",
        label: "Тоот бүртгэл",
        description: "Тоот бүртгэл харах эрх",
      },
      {
        id: "geree.ajiltan",
        label: "Ажилтан (харах)",
        description: "Ажилтны жагсаалт харах эрх",
      },
      {
        id: "geree.ajiltan.zasah",
        label: "Ажилтан засах",
        description: "Ажилтны мэдээлэл засах эрх",
      },
      {
        id: "geree.ajiltan.ustgah",
        label: "Ажилтан устгах",
        description: "Ажилтныг устгах эрх",
      },
      {
        id: "geree.ajiltan.erkhTokhirgoo",
        label: "Ажилтны эрх тохируулах",
        description: "Ажилтны эрх/нэвтрэх эрх тохируулах эрх",
      },
    ],
  },
  {
    id: "tulbur",
    label: "Төлбөр",
    description: "Төлбөрийн мэдээлэл харах эрх",
    children: [
      {
        id: "tulbur.nekhemjlekh",
        label: "Нэхэмжлэх",
        description: "Нэхэмжлэх харах",
      },
      {
        id: "tulbur.khungulult",
        label: "Хөнгөлөлт",
        description: "Хөнгөлөлт удирдах",
      },
      {
        id: "tulbur.guilgeeTuukh",
        label: "Гүйлгээний түүх",
        description: "Гүйлгээний түүх харах",
      },
      {
        id: "tulbur.dansKhuulga",
        label: "Дансны хуулга",
        description: "Дансны хуулга харах",
      },
      {
        id: "tulbur.guilgeeHiikh",
        label: "Гүйлгээ хийх",
        description: "Гүйлгээ үүсгэх/бүртгэх эрх",
      },
      {
        id: "tulbur.khungulultOruulakh",
        label: "Хөнгөлөлт оруулах",
        description:
          "Гүйлгээ бүртгэх цонхон дээр «Хөнгөлөлт» төрлийг сонгож, хөнгөлөлт үүсгэх эрх",
      },
      {
        id: "tulbur.ebarimt",
        label: "и-баримт",
        description: "и-баримт харах",
      },
    ],
  },
  {
    id: "tailan",
    label: "Тайлан",
    description: "Тайлангийн мэдээлэл харах эрх",
    children: [
      {
        id: "tailan.bi",
        label: "BI тайлан",
        description: "Нэгтгэсэн BI аналитик тайлан",
      },
      {
        id: "tailan.orlogoAvlaga",
        label: "Авлагын товчоо",
        description: "Авлагын товчооны тайлан",
      },
      {
        id: "tailan.sariinTulbur",
        label: "Нэгтгэл тайлан",
        description: "Нэгтгэл тайлан",
      },
      {
        id: "tailan.avlagiinNasjilt",
        label: "Авлагийн насжилт",
        description: "Авлагийн насжилт",
      },
    ],
  },
  {
    id: "sankhuu",
    label: "Санхүү",
    description: "Санхүүгийн хэсэгт хандах эрх",
    children: [
      {
        id: "sankhuu.shilenDans",
        label: "Шилэн данс",
        description: "Шилэн дансны мэдээлэл харах эрх",
      },
      {
        id: "sankhuu.shilenDansZasakh",
        label: "Шилэн данс зарлага оруулах",
        description: "СӨХ-ийн зарлага нэмэх, засах, устгах эрх",
      },
      {
        id: "sankhuu.guilgee",
        label: "Гүйлгээ",
        description: "Журналын гүйлгээ бүртгэх, харах, устгах эрх",
      },
      {
        id: "sankhuu.tailan",
        label: "Санхүүгийн 4 тайлан",
        description: "Баланс, ОДТ, Мөнгөн гүйлгээ, Өмчийн өөрчлөлтийн тайлан, журнал",
      },
      {
        id: "sankhuu.tsalin",
        label: "Цалин бодолт",
        description: "Ажилчдын цалин бодох, баталгаажуулах эрх",
      },
      {
        id: "sankhuu.ndsh",
        label: "Нийгмийн даатгал",
        description: "НД-7, НД-8 тайлан харах, татах эрх",
      },
      {
        id: "sankhuu.hhoat",
        label: "ХОАТ-ын тайлан",
        description: "ТТ-11 ХХОАТ-ын тайлан харах, татах эрх",
      },
    ],
  },
  {
    id: "medegdel",
    label: "Мэдэгдэл",
    description: "Мэдэгдэл харах, илгээх эрх",
    children: [
      {
        id: "medegdel.medegdel",
        label: "Мэдэгдэл",
        description: "Мэдэгдэл харах",
      },
      {
        id: "medegdel.sanalKhuselt",
        label: "Санал хүсэлт",
        description: "Санал хүсэлт харах",
      },
      {
        id: "medegdel.sanalAsuulga",
        label: "Санал асуулга",
        description: "Оршин суугчид руу санал асуулга явуулах эрх",
      },
      {
        id: "medegdel.barilgiinChat",
        label: "Барилгын чат",
        description: "Барилгын оршин суугчидтай групп чатлах эрх",
      },
    ],
  },
  {
    id: "zogsool",
    label: "Зогсоол",
    description: "Зогсоолын мэдээлэл харах эрх",
    children: [
      {
        id: "zogsool.jagsaalt",
        label: "Жагсаалт",
        description: "Зогсоолын жагсаалт",
      },
      {
        id: "zogsool.camera",
        label: "Камер касс",
        description: "Камер касс харах",
      },
      {
        id: "zogsool.cameraKhyanalt",
        label: "Камерын хяналт",
        description: "Камерын хяналт",
      },
      {
        id: "zogsool.orshinSuugch",
        label: "Оршин суугч",
        description: "Оршин суугчийн мэдээлэл",
      },
    ],
  },
  // Тохиргооны эрхийг тусад нь жагсаалт болгон барихаа болиод модулиудын
  // нэг хэсэг болголоо - хоёр өөр газар тэтгэх шаардлагагүй, UI дээр ч
  // ганц мод болж харагдана.
  {
    id: "tokhirgoo",
    label: "Тохиргоо",
    description: "Тохиргооны хэсгүүдэд хандах эрх",
    children: [
      {
        id: "tokhirgoo.barilga",
        label: "Барилгын тохиргоо",
        description: "Барилгын тохиргоо харах, засах эрх",
      },
      {
        id: "tokhirgoo.ashiglaltiinZardal",
        label: "Ашиглалтын зардал",
        description: "Ашиглалтын зардал харах, засах эрх",
      },
      {
        id: "tokhirgoo.ajiltan",
        label: "Ажилтны тохиргоо",
        description: "Ажилтны тохиргоо харах, засах эрх",
      },
      {
        id: "tokhirgoo.baaz",
        label: "Бааз",
        description: "Бааз харах, засах эрх",
      },
      {
        id: "tokhirgoo.dans",
        label: "Данс",
        description: "Данс харах, засах эрх",
      },
      {
        id: "tokhirgoo.kamer",
        label: "Камерийн тохиргоо",
        description: "Камерийн тохиргоо харах, засах эрх",
      },
      {
        id: "tokhirgoo.ebarimt",
        label: "И-баримт",
        description: "И-баримт харах, засах эрх",
      },
      {
        id: "tokhirgoo.email",
        label: "И-мэйл",
        description: "И-мэйл харах, засах эрх",
      },
      {
        id: "tokhirgoo.medegdel",
        label: "Мэдэгдэл",
        description: "Мэдэгдэл харах, засах эрх",
      },
      {
        id: "tokhirgoo.nemelt",
        label: "Нэмэлт",
        description: "Нэмэлт харах, засах эрх",
      },
      {
        id: "tokhirgoo.turiinBank",
        label: "Төрийн банк",
        description: "Төрийн банк горим, тоот холбох, синк",
      },
      {
        id: "tokhirgoo.tuslamj",
        label: "Ерөнхий тусламж",
        description: "Ерөнхий тусламж харах, засах эрх",
      },
      {
        id: "tokhirgoo.utas",
        label: "Утас",
        description: "Утас харах, засах эрх",
      },
      {
        id: "tokhirgoo.zogsool",
        label: "Зогсоол",
        description: "Зогсоол харах, засах эрх",
      },
      {
        id: "tokhirgoo.zogsoolBurtgekh",
        label: "Зогсоол бүртгэх",
        description: "Зогсоол бүртгэх харах, засах эрх",
      },
      {
        id: "tokhirgoo.app",
        label: "Апп",
        description: "Апп харах, засах эрх",
      },
      {
        id: "tokhirgoo.nevtreltiinTuukh",
        label: "Нэвтрэлтийн түүх",
        description: "Нэвтрэлтийн түүх харах, засах эрх",
      },
    ],
  },
  {
    id: "tuukh",
    label: "Түүх",
    description: "Зассан, устгасан түүх харах эрх",
    children: [
      {
        id: "tuukh.zassan",
        label: "Зассан түүх",
        description: "Зассан баримтын түүх харах эрх",
      },
      {
        id: "tuukh.ustgasan",
        label: "Устгасан түүх",
        description: "Устгасан баримтын түүх харах эрх",
      },
    ],
  },
];

/**
 * Хуучин эрхийн ID → шинэ ID. «Зассан / Устгасан түүх» өмнө нь Тохиргооны
 * таб байсан тул тэр эрхтэй ажилтнууд шинэ цэсний хуудсанд хэвээр хандана.
 * Түлхүүр: шинэ ID, утга: түүнийг мөн хангах хуучин ID-ууд.
 */
export const PERMISSION_ALIASES: Record<string, string[]> = {
  "tuukh.zassan": ["tokhirgoo.zassanTuukh"],
  "tuukh.ustgasan": ["tokhirgoo.ustsanTuukh"],
};

/**
 * Хадгалсан эрхийн жагсаалтын хуучин ID-г харгалзах шинэ ID-аар солино.
 * Хуучныг нь хасна — эс тэгвээс эрхийн цонхонд шинэ эрхийг унтраасан ч
 * хуучин ID-аар хандах эрх үлдэнэ.
 */
export function migratePermissionIds(ids: string[]): string[] {
  const set = new Set(ids);
  for (const [shine, khuuchnuud] of Object.entries(PERMISSION_ALIASES)) {
    if (khuuchnuud.some((k) => set.has(k))) set.add(shine);
    khuuchnuud.forEach((k) => set.delete(k));
  }
  return [...set];
}

// Helper function to get all permission IDs (flat list)
export function getAllPermissionIds(): string[] {
  const ids: string[] = [];

  function traverse(items: PermissionItem[]) {
    for (const item of items) {
      ids.push(item.id);
      if (item.children) {
        traverse(item.children);
      }
    }
  }

  traverse(ALL_PERMISSIONS);
  return ids;
}

// Helper function to check if a permission ID is valid
export function isValidPermission(permissionId: string): boolean {
  return getAllPermissionIds().includes(permissionId);
}

// Helper function to get permission label by ID
export function getPermissionLabel(permissionId: string): string {
  function findLabel(items: PermissionItem[]): string | null {
    for (const item of items) {
      if (item.id === permissionId) return item.label;
      if (item.children) {
        const found = findLabel(item.children);
        if (found) return found;
      }
    }
    return null;
  }

  return findLabel(ALL_PERMISSIONS) || permissionId;
}

// Helper function to get parent permission ID
export function getParentPermissionId(permissionId: string): string | null {
  const parts = permissionId.split(".");
  if (parts.length > 1) {
    parts.pop();
    return parts.join(".");
  }
  return null;
}

/**
 * Тухайн эрхийн ӨВӨГ эрхүүдийг (эцэг, өвөө...) модны бүтцээр олно.
 *
 * ID-г цэгээр таслаж болохгүй: `geree.ajiltan.zasah` нь модон дээр шууд
 * `geree`-ийн хүүхэд бөгөөд `geree.ajiltan` гэсэн ЭЦЭГ зангилаа байхгүй.
 */
export function getAncestorPermissionIds(permissionId: string): string[] {
  const zam: string[] = [];

  function khaiya(items: PermissionItem[], deesh: string[]): boolean {
    for (const item of items) {
      if (item.id === permissionId) {
        zam.push(...deesh);
        return true;
      }
      if (item.children && khaiya(item.children, [...deesh, item.id])) {
        return true;
      }
    }
    return false;
  }

  khaiya(ALL_PERMISSIONS, []);
  return zam;
}
export function getChildPermissionIds(permissionId: string): string[] {
  const ids: string[] = [];

  function findAndTraverse(items: PermissionItem[]): boolean {
    for (const item of items) {
      if (item.id === permissionId) {
        if (item.children) {
          function traverse(children: PermissionItem[]) {
            for (const child of children) {
              ids.push(child.id);
              if (child.children) traverse(child.children);
            }
          }
          traverse(item.children);
        }
        return true;
      }
      if (item.children && findAndTraverse(item.children)) {
        return true;
      }
    }
    return false;
  }

  findAndTraverse(ALL_PERMISSIONS);
  return ids;
}
