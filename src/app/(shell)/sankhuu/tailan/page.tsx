"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import FilterDatePicker from "@/components/ui/FilterDatePicker";
import ExcelButton from "@/components/ui/ExcelButton";
import { StandardDatePicker } from "@/components/ui/StandardDatePicker";
import ModalPortal from "../../../../../components/shell/ModalPortal";
import { useBuilding } from "@/context/BuildingContext";
import { useAuth } from "@/lib/useAuth";
import uilchilgee from "@/lib/uilchilgee";
import { getDefaultDateRange } from "@/lib/utils";
import { openErrorOverlay } from "@/components/ui/ErrorOverlay";
import { openSuccessOverlay } from "@/components/ui/SuccessOverlay";
import formatNumber from "../../../../../tools/function/formatNumber";

interface DansMeta {
  ner: string;
  turul: string;
  ded: string;
}

interface TovchooMur {
  dans: string;
  ner: string;
  turul: string;
  ekhniiDebet: number;
  ekhniiKredit: number;
  guilgeeDebet: number;
  guilgeeKredit: number;
  etssiinDebet: number;
  etssiinKredit: number;
  etssiinNet: number;
}

interface JournalMurItem {
  dans: string;
  ner: string;
  debet: number;
  kredit: number;
}

interface JournalEntry {
  _id: string;
  ognoo: string;
  barimtDugaar: string;
  turul: string;
  khariltsagch: string;
  tailbar: string;
  noatGorim: string;
  niitDun: number;
  ekhUusver: string;
  mur: JournalMurItem[];
  tulsun?: number;
  uldegdel?: number;
}

interface SbtSnapshot {
  mungu: number;
  avlaga: number;
  baraa: number;
  urdchiljTulsun: number;
  ergeltiinKhurungu: number;
  undsenKhurungu: number;
  bietBusKhurungu: number;
  ergeltiinBusKhurungu: number;
  niitKhurungu: number;
  dansniiUglug: number;
  tsalinUglug: number;
  tatvarUglug: number;
  urdchiljOrson: number;
  boginoUglug: number;
  urtUglug: number;
  niitUrTulbur: number;
  khuviNiiluulsen: number;
  nuuts: number;
  khurimtlagdsanAshig: number;
  niitUmch: number;
  niitUrUmch: number;
  tentsuuEsekh: boolean;
}

interface OdtSnapshot {
  borluulaltOrlogo: number;
  borluulaltUrtug: number;
  niitAshig: number;
  busadOrlogo: number;
  ashiglaltZardal: number;
  tsalinZardal: number;
  ndshZardal: number;
  elegdelZardal: number;
  udirdlagaZardal: number;
  niitUilZardal: number;
  tatvariinUmnukh: number;
  orlogiinTatvar: number;
  tseverAshig: number;
}

interface UutCol {
  capital: number;
  reserve: number;
  retained: number;
  niit: number;
}

interface Tailan4Data {
  sankhuuBaidal: { ekhnii: SbtSnapshot; etssiin: SbtSnapshot };
  orlogoDelgerengui: { omnoh: OdtSnapshot; tailant: OdtSnapshot };
  mungunGuilgee: {
    undsenOrlogo: number;
    undsenZarlaga: number;
    undsenTsever: number;
    khurunguOrlogo: number;
    khurunguZarlaga: number;
    khurunguTsever: number;
    sankhuuOrlogo: number;
    sankhuuZarlaga: number;
    sankhuuTsever: number;
    tseverMungunGuilgee: number;
    ekhniiMungu: number;
    etssiinMungu: number;
  };
  umchiinUurchlult: {
    ekhnii: UutCol;
    nemelt: UutCol;
    tseverAshig: UutCol;
    nogdolAshig: UutCol;
    etssiin: UutCol;
  };
}

interface SankhuuTailanResponse {
  baiguullaga?: { ner: string; register: string; barilgaNer: string };
  dansuud: Record<string, DansMeta>;
  dansniiTovchoo: TovchooMur[];
  journal: JournalEntry[];
  neeltteiAvlaga: JournalEntry[];
  neeltteiUglug: JournalEntry[];
  tailan4: Tailan4Data;
}

type TabKey = "sbt" | "odt" | "mgt" | "uut" | "tovchoo" | "journal" | "khuulga";

const TABS: { key: TabKey; label: string; code: string }[] = [
  { key: "sbt", label: "Санхүү байдлын тайлан", code: "СБТ-1" },
  { key: "odt", label: "Орлогын дэлгэрэнгүй тайлан", code: "ОДТ-2" },
  { key: "mgt", label: "Мөнгөн гүйлгээний тайлан", code: "МГТ-3" },
  { key: "uut", label: "Өмчийн өөрчлөлтийн тайлан", code: "ӨӨТ-4" },
  { key: "tovchoo", label: "Дансны товчоо", code: "ТБ" },
  { key: "journal", label: "Ерөнхий журнал", code: "ЖУР" },
  { key: "khuulga", label: "Дансны хуулга", code: "ХУУ" },
];

const GUILGEE_TURUL: Record<string, string> = {
  sale: "Шууд борлуулалт",
  invoice: "Авлагын нэхэмжлэл",
  collect: "Авлага барагдуулах",
  bill: "Зардлаар өглөг үүсгэх",
  pay: "Өглөг төлөх",
  expense: "Шууд төлсөн зардал",
  transfer: "Касс ↔ Харилцах шилжүүлэг",
  opening: "Мөнгөн хөрөнгийн эхний үлдэгдэл",
  manual: "Чөлөөт давхар бичилт (олон мөр)",
};

const VAT_LABELS: Record<string, string> = {
  outside: "Хамрахгүй",
  standard: "10% шингэсэн",
  zero: "0 хувь",
  exempt: "Чөлөөлөгдсөн",
};

const mungu = (v: number) => `${formatNumber(v || 0, 2)} ₮`;
const num = (v: number) => formatNumber(v || 0, 2);

const aldaaZurvas = (err: any, fallback: string) =>
  err?.response?.data?.message || err?.response?.data?.aldaa || err?.message || fallback;

export default function Sankhuu4TailanPage() {
  const { token, ajiltan } = useAuth();
  const { selectedBuildingId } = useBuilding();

  const [dateRange, setDateRange] = useState<[string, string]>(() => getDefaultDateRange());
  const [oroltsuulakhSukh, setOroltsuulakhSukh] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("sbt");
  const [selectedDans, setSelectedDans] = useState("1020");
  const [data, setData] = useState<SankhuuTailanResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    turul: "sale",
    ognoo: new Date().toISOString().slice(0, 10),
    barimtDugaar: "",
    khariltsagch: "",
    mungunDans: "1020",
    zardalDans: "5020",
    niitDun: "",
    noatGorim: "outside",
    ekhBarimtId: "",
    tailbar: "",
  });

  const [manualLines, setManualLines] = useState([
    { dans: "1510", debet: "", kredit: "" },
    { dans: "1020", debet: "", kredit: "" },
  ]);

  const barilgiinId =
    selectedBuildingId || ajiltan?.defaultBarilga || ajiltan?.barilguud?.[0] || "";

  const loadData = useCallback(async () => {
    if (!token || !barilgiinId) return;
    setLoading(true);
    try {
      const res = await uilchilgee(token).post("/sankhuu/tailan", {
        barilgiinId,
        ekhlekhOgnoo: dateRange[0],
        duusakhOgnoo: dateRange[1],
        oroltsuulakhSukh,
      });
      setData(res.data);
    } catch (err: any) {
      openErrorOverlay(aldaaZurvas(err, "Санхүүгийн тайлан татахад алдаа гарлаа"));
    } finally {
      setLoading(false);
    }
  }, [token, barilgiinId, dateRange, oroltsuulakhSukh]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !barilgiinId) return;
    setSaving(true);
    try {
      const payload: any = {
        barilgiinId,
        ...form,
        niitDun: Number(form.niitDun || 0),
      };
      if (form.turul === "manual") {
        const mur = manualLines.map((m) => ({
          dans: m.dans,
          debet: Number(m.debet || 0),
          kredit: Number(m.kredit || 0),
        }));
        const sumDt = mur.reduce((s, m) => s + m.debet, 0);
        payload.mur = mur;
        payload.niitDun = sumDt;
      }
      await uilchilgee(token).post("/sankhuu/journal", payload);
      openSuccessOverlay("Журналын бичилт амжилттай хадгалагдлаа");
      setModalOpen(false);
      setForm({
        turul: "sale",
        ognoo: new Date().toISOString().slice(0, 10),
        barimtDugaar: "",
        khariltsagch: "",
        mungunDans: "1020",
        zardalDans: "5020",
        niitDun: "",
        noatGorim: "outside",
        ekhBarimtId: "",
        tailbar: "",
      });
      loadData();
    } catch (err: any) {
      openErrorOverlay(aldaaZurvas(err, "Гүйлгээ хадгалахад алдаа гарлаа"));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    if (!token) return;
    try {
      await uilchilgee(token).delete(`/sankhuu/journal/${id}`);
      openSuccessOverlay("Бичилт устгагдлаа");
      loadData();
    } catch (err: any) {
      openErrorOverlay(aldaaZurvas(err, "Устгахад алдаа гарлаа"));
    }
  };

  const ledgerData = useMemo(() => {
    if (!data) return { ekhnii: 0, rows: [] as any[], niitDt: 0, niitKt: 0, etssiin: 0 };
    const tov = data.dansniiTovchoo.find((d) => d.dans === selectedDans);
    const ekhnii = tov ? tov.ekhniiDebet - tov.ekhniiKredit : 0;
    let running = ekhnii;
    let niitDt = 0;
    let niitKt = 0;
    const rows = data.journal
      .slice()
      .reverse()
      .flatMap((entry) => {
        const line = entry.mur.find((m) => m.dans === selectedDans);
        if (!line) return [];
        const dt = Number(line.debet || 0);
        const kt = Number(line.kredit || 0);
        running += dt - kt;
        niitDt += dt;
        niitKt += kt;
        const contra = entry.mur
          .filter((m) => m.dans !== selectedDans)
          .map((m) => m.dans)
          .join(", ");
        return [
          {
            id: entry._id,
            ognoo: String(entry.ognoo).slice(0, 10),
            barimtDugaar: entry.barimtDugaar,
            khariltsagch: entry.khariltsagch,
            contra,
            tailbar: entry.tailbar,
            dt,
            kt,
            uldegdel: running,
          },
        ];
      });
    return { ekhnii, rows, niitDt, niitKt, etssiin: running };
  }, [data, selectedDans]);

  const exportExcel = () => {
    if (!data) return;
    const wb = XLSX.utils.book_new();
    const t = data.tailan4;
    const b1 = t.sankhuuBaidal.ekhnii;
    const b2 = t.sankhuuBaidal.etssiin;
    const o1 = t.orlogoDelgerengui.omnoh;
    const o2 = t.orlogoDelgerengui.tailant;

    const sbtRows = [
      ["МАЯГТ СБТ-1: САНХҮҮ БАЙДЛЫН ТАЙЛАН", "", "", `${dateRange[0]} - ${dateRange[1]}`],
      ["Мөрийн №", "Үзүүлэлт", "Эхний үлдэгдэл", "Эцсийн үлдэгдэл"],
      ["1", "ХӨРӨНГӨ", "", ""],
      ["1.1", "ЭРГЭЛТИЙН ХӨРӨНГӨ", b1.ergeltiinKhurungu, b2.ergeltiinKhurungu],
      ["1.1.1", "Мөнгө, түүнтэй адилтгах хөрөнгө (1010+1020)", b1.mungu, b2.mungu],
      ["1.1.2", "Дансны болон бусад авлага (1210+1220)", b1.avlaga, b2.avlaga],
      ["1.1.3", "Бараа материал (1310)", b1.baraa, b2.baraa],
      ["1.1.4", "Урьдчилж төлсөн зардал / тооцоо (1410)", b1.urdchiljTulsun, b2.urdchiljTulsun],
      ["1.2", "ЭРГЭЛТИЙН БУС ХӨРӨНГӨ", b1.ergeltiinBusKhurungu, b2.ergeltiinBusKhurungu],
      ["1.2.1", "Үндсэн хөрөнгө (цэвэр дүн 1510-1520)", b1.undsenKhurungu, b2.undsenKhurungu],
      ["1.2.2", "Биет бус ба урт хугацаат хөрөнгө (1610)", b1.bietBusKhurungu, b2.bietBusKhurungu],
      ["1.3", "НИЙТ ХӨРӨНГӨ", b1.niitKhurungu, b2.niitKhurungu],
      ["2", "ӨР ТӨЛБӨР БА ЭЗДИЙН ӨМЧ", "", ""],
      ["2.1", "БОГИНО ХУГАЦААТ ӨР ТӨЛБӨР", b1.boginoUglug, b2.boginoUglug],
      ["2.1.1", "Дансны өглөг (2010)", b1.dansniiUglug, b2.dansniiUglug],
      ["2.1.2", "Цалингийн өглөг (2110)", b1.tsalinUglug, b2.tsalinUglug],
      ["2.1.3", "Татвар, НДШ-ийн өглөг (2210-2230)", b1.tatvarUglug, b2.tatvarUglug],
      ["2.1.4", "Урьдчилж орсон орлого (2310)", b1.urdchiljOrson, b2.urdchiljOrson],
      ["2.2", "УРТ ХУГАЦААТ ӨР ТӨЛБӨР (2510)", b1.urtUglug, b2.urtUglug],
      ["2.3", "ЭЗДИЙН ӨМЧ", b1.niitUmch, b2.niitUmch],
      ["2.3.1", "Хувь нийлүүлсэн хөрөнгө (3010)", b1.khuviNiiluulsen, b2.khuviNiiluulsen],
      ["2.3.2", "Дахин үнэлгээний болон бусад нөөц (3210)", b1.nuuts, b2.nuuts],
      ["2.3.3", "Хуримтлагдсан ашиг", b1.khurimtlagdsanAshig, b2.khurimtlagdsanAshig],
      ["2.4", "НИЙТ ӨР ТӨЛБӨР БА ЭЗДИЙН ӨМЧ", b1.niitUrUmch, b2.niitUrUmch],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sbtRows), "СБТ-1 Баланс");

    const odtRows = [
      ["МАЯГТ ОДТ-2: ОРЛОГЫН ДЭЛГЭРЭНГҮЙ ТАЙЛАН", "", "", `${dateRange[0]} - ${dateRange[1]}`],
      ["Мөрийн №", "Үзүүлэлт", "Өмнөх үе", "Тайлант үе"],
      ["1", "Борлуулалт, үйлчилгээний орлого (4010)", o1.borluulaltOrlogo, o2.borluulaltOrlogo],
      ["2", "Борлуулалтын өртөг (5010)", o1.borluulaltUrtug, o2.borluulaltUrtug],
      ["3", "Нийт ашиг (алдагдал)", o1.niitAshig, o2.niitAshig],
      ["4", "Хүү, торгууль, бусад орлого (4110)", o1.busadOrlogo, o2.busadOrlogo],
      ["5", "Ашиглалт, засварын зардал (5020)", o1.ashiglaltZardal, o2.ashiglaltZardal],
      ["6", "Цалингийн зардал (5110)", o1.tsalinZardal, o2.tsalinZardal],
      ["7", "НДШ-ийн зардал (5120)", o1.ndshZardal, o2.ndshZardal],
      ["8", "Элэгдлийн зардал (5130)", o1.elegdelZardal, o2.elegdelZardal],
      ["9", "Ерөнхий ба удирдлагын зардал (5140)", o1.udirdlagaZardal, o2.udirdlagaZardal],
      ["10", "Татвар төлөхийн өмнөх ашиг", o1.tatvariinUmnukh, o2.tatvariinUmnukh],
      ["11", "Орлогын албан татвар (5210)", o1.orlogiinTatvar, o2.orlogiinTatvar],
      ["12", "ТАЙЛАНТ ҮЕИЙН ЦЭВЭР АШИГ", o1.tseverAshig, o2.tseverAshig],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(odtRows), "ОДТ-2 Орлого");

    const m = t.mungunGuilgee;
    const mgtRows = [
      ["МАЯГТ МГТ-3: МӨНГӨН ГҮЙЛГЭЭНИЙ ТАЙЛАН", `${dateRange[0]} - ${dateRange[1]}`],
      ["Үзүүлэлт", "Дүн (₮)"],
      ["1. Үндсэн үйл ажиллагааны мөнгөн орлого", m.undsenOrlogo],
      ["   Үндсэн үйл ажиллагааны мөнгөн зарлага", -m.undsenZarlaga],
      ["   Үндсэн үйл ажиллагааны цэвэр мөнгөн гүйлгээ", m.undsenTsever],
      ["2. Хөрөнгө оруулалтын мөнгөн орлого", m.khurunguOrlogo],
      ["   Хөрөнгө оруулалтын мөнгөн зарлага", -m.khurunguZarlaga],
      ["   Хөрөнгө оруулалтын цэвэр мөнгөн гүйлгээ", m.khurunguTsever],
      ["3. Санхүүгийн үйл ажиллагааны мөнгөн орлого", m.sankhuuOrlogo],
      ["   Санхүүгийн үйл ажиллагааны мөнгөн зарлага", -m.sankhuuZarlaga],
      ["   Санхүүгийн цэвэр мөнгөн гүйлгээ", m.sankhuuTsever],
      ["4. Нийт цэвэр мөнгөн гүйлгээ", m.tseverMungunGuilgee],
      ["5. Мөнгөн хөрөнгийн эхний үлдэгдэл", m.ekhniiMungu],
      ["6. Мөнгөн хөрөнгийн эцсийн үлдэгдэл", m.etssiinMungu],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(mgtRows), "МГТ-3 Мөнгө");

    const u = t.umchiinUurchlult;
    const uutRows = [
      ["МАЯГТ ӨӨТ-4: ӨМЧИЙН ӨӨРЧЛӨЛТИЙН ТАЙЛАН", "", "", "", `${dateRange[0]} - ${dateRange[1]}`],
      ["Үзүүлэлт", "Хувь нийлүүлсэн", "Нөөц", "Хуримтлагдсан ашиг", "Нийт эздийн өмч"],
      ["Эхний үлдэгдэл", u.ekhnii.capital, u.ekhnii.reserve, u.ekhnii.retained, u.ekhnii.niit],
      ["Өмч / нөөцийн өөрчлөлт", u.nemelt.capital, u.nemelt.reserve, u.nemelt.retained, u.nemelt.niit],
      ["Тайлант үеийн цэвэр ашиг", u.tseverAshig.capital, u.tseverAshig.reserve, u.tseverAshig.retained, u.tseverAshig.niit],
      ["Зарласан ногдол ашиг", u.nogdolAshig.capital, u.nogdolAshig.reserve, u.nogdolAshig.retained, u.nogdolAshig.niit],
      ["Эцсийн үлдэгдэл", u.etssiin.capital, u.etssiin.reserve, u.etssiin.retained, u.etssiin.niit],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(uutRows), "ӨӨТ-4 Өмч");

    const tovchooRows = [
      ["Данс", "Нэр", "Эхний Дт", "Эхний Кт", "Гүйлгээ Дт", "Гүйлгээ Кт", "Эцсийн Дт", "Эцсийн Кт"],
      ...data.dansniiTovchoo.map((r) => [
        r.dans,
        r.ner,
        r.ekhniiDebet,
        r.ekhniiKredit,
        r.guilgeeDebet,
        r.guilgeeKredit,
        r.etssiinDebet,
        r.etssiinKredit,
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(tovchooRows), "Дансны товчоо");

    XLSX.writeFile(wb, `Sankhuugiin_4_Tailan_${dateRange[0]}_${dateRange[1]}.xlsx`);
  };

  const t = data?.tailan4;
  const settleKind = form.turul === "collect" || form.turul === "pay";
  const showVat = ["sale", "invoice", "bill", "expense"].includes(form.turul);
  const showCash = !["invoice", "bill", "manual"].includes(form.turul);

  return (
    <div className="space-y-4 pb-8">
      {/* Толгой ба шүүлтүүр */}
      <section className="rounded-2xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-4 shadow-[var(--ctl-shadow)] no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[color:var(--panel-text)] flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
              Санхүүгийн 4 тайлан ба Ерөнхий журнал
            </h1>
            <p className="text-xs text-[color:var(--muted-text)] mt-0.5">
              Монгол Улсын Санхүүгийн тайлангийн маягт: СБТ-1 · ОДТ-2 · МГТ-3 · ӨӨТ-4
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <FilterDatePicker
              id="sankhuu-tailan-date"
              value={dateRange}
              onChange={(_d, mur) =>
                setDateRange(mur?.[0] && mur?.[1] ? [mur[0], mur[1]] : getDefaultDateRange())
              }
              placeholder="Огноо сонгох"
              className="w-full sm:w-[230px]"
            />
            <label className="inline-flex items-center gap-1.5 rounded-xl border border-[color:var(--ctl-border)] px-3 py-2 text-xs text-[color:var(--panel-text)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={oroltsuulakhSukh}
                onChange={(e) => setOroltsuulakhSukh(e.target.checked)}
                className="accent-emerald-600"
              />
              СӨХ гүйлгээ оруулах
            </label>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[color:var(--ctl-border)] px-3 py-2 text-xs font-medium text-[color:var(--panel-text)] hover:bg-[color:var(--surface-hover)]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Шинэчлэх
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Гүйлгээ бүртгэх
            </button>
            <ExcelButton onClick={exportExcel} disabled={!data || loading} />
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[color:var(--ctl-border)] px-3 py-2 text-xs font-medium text-[color:var(--panel-text)] hover:bg-[color:var(--surface-hover)]"
            >
              <Printer className="h-3.5 w-3.5" />
              Хэвлэх
            </button>
          </div>
        </div>

        {t && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <SummaryCard
              title="Мөнгөн хөрөнгө (1010+1020)"
              value={mungu(t.sankhuuBaidal.etssiin.mungu)}
              accent="emerald"
            />
            <SummaryCard
              title="Нийт хөрөнгө"
              value={mungu(t.sankhuuBaidal.etssiin.niitKhurungu)}
            />
            <SummaryCard
              title="Нийт өр төлбөр"
              value={mungu(t.sankhuuBaidal.etssiin.niitUrTulbur)}
            />
            <SummaryCard
              title="Тайлант үеийн орлого"
              value={mungu(t.orlogoDelgerengui.tailant.borluulaltOrlogo)}
            />
            <SummaryCard
              title="Цэвэр ашиг (алдагдал)"
              value={mungu(t.orlogoDelgerengui.tailant.tseverAshig)}
              accent={t.orlogoDelgerengui.tailant.tseverAshig >= 0 ? "emerald" : "rose"}
            />
          </div>
        )}
      </section>

      {/* Табууд */}
      <div className="flex flex-wrap gap-2 no-print">
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "border-emerald-600 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300"
                  : "border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] text-[color:var(--panel-text)] hover:bg-[color:var(--surface-hover)]"
              }`}
            >
              <span className="rounded bg-black/5 dark:bg-white/10 px-1.5 py-0.5 text-[10px]">
                {tab.code}
              </span>
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Тайлангийн үндсэн хэсэг */}
      <section className="rounded-2xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-5 shadow-[var(--ctl-shadow)]">
        {!t ? (
          <div className="py-12 text-center text-sm text-[color:var(--muted-text)]">
            {loading ? "Уншиж байна..." : "Өгөгдөл олдсонгүй"}
          </div>
        ) : (
          <>
            {activeTab === "sbt" && (
              <ComparativeStatement
                formCode="Маягт СБТ-1"
                title="САНХҮҮ БАЙДЛЫН ТАЙЛАН"
                org={data?.baiguullaga}
                dateRange={dateRange}
                col1="Эхний үлдэгдэл"
                col2="Эцсийн үлдэгдэл"
                badge={
                  t.sankhuuBaidal.etssiin.tentsuuEsekh ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-600">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Баланс тэнцсэн (Хөрөнгө = Өр + Өмч)
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-600">
                      Тэнцэл зөрүүтэй байна
                    </span>
                  )
                }
                rows={[
                  { section: "1. ХӨРӨНГӨ" },
                  { code: "1.1", label: "ЭРГЭЛТИЙН ХӨРӨНГӨ", v1: t.sankhuuBaidal.ekhnii.ergeltiinKhurungu, v2: t.sankhuuBaidal.etssiin.ergeltiinKhurungu, bold: true },
                  { code: "1.1.1", label: "Мөнгө, түүнтэй адилтгах хөрөнгө (1010, 1020)", v1: t.sankhuuBaidal.ekhnii.mungu, v2: t.sankhuuBaidal.etssiin.mungu, indent: true },
                  { code: "1.1.2", label: "Дансны болон татварын авлага (1210, 1220)", v1: t.sankhuuBaidal.ekhnii.avlaga, v2: t.sankhuuBaidal.etssiin.avlaga, indent: true },
                  { code: "1.1.3", label: "Бараа материал (1310)", v1: t.sankhuuBaidal.ekhnii.baraa, v2: t.sankhuuBaidal.etssiin.baraa, indent: true },
                  { code: "1.1.4", label: "Урьдчилж төлсөн зардал / тооцоо (1410)", v1: t.sankhuuBaidal.ekhnii.urdchiljTulsun, v2: t.sankhuuBaidal.etssiin.urdchiljTulsun, indent: true },
                  { code: "1.2", label: "ЭРГЭЛТИЙН БУС ХӨРӨНГӨ", v1: t.sankhuuBaidal.ekhnii.ergeltiinBusKhurungu, v2: t.sankhuuBaidal.etssiin.ergeltiinBusKhurungu, bold: true },
                  { code: "1.2.1", label: "Үндсэн хөрөнгө — цэвэр дүн (1510 − 1520)", v1: t.sankhuuBaidal.ekhnii.undsenKhurungu, v2: t.sankhuuBaidal.etssiin.undsenKhurungu, indent: true },
                  { code: "1.2.2", label: "Биет бус ба урт хугацаат хөрөнгө (1610)", v1: t.sankhuuBaidal.ekhnii.bietBusKhurungu, v2: t.sankhuuBaidal.etssiin.bietBusKhurungu, indent: true },
                  { code: "1.3", label: "НИЙТ ХӨРӨНГӨ", v1: t.sankhuuBaidal.ekhnii.niitKhurungu, v2: t.sankhuuBaidal.etssiin.niitKhurungu, total: true },
                  { section: "2. ӨР ТӨЛБӨР БА ЭЗДИЙН ӨМЧ" },
                  { code: "2.1", label: "БОГИНО ХУГАЦААТ ӨР ТӨЛБӨР", v1: t.sankhuuBaidal.ekhnii.boginoUglug, v2: t.sankhuuBaidal.etssiin.boginoUglug, bold: true },
                  { code: "2.1.1", label: "Дансны өглөг (2010)", v1: t.sankhuuBaidal.ekhnii.dansniiUglug, v2: t.sankhuuBaidal.etssiin.dansniiUglug, indent: true },
                  { code: "2.1.2", label: "Цалингийн өглөг (2110)", v1: t.sankhuuBaidal.ekhnii.tsalinUglug, v2: t.sankhuuBaidal.etssiin.tsalinUglug, indent: true },
                  { code: "2.1.3", label: "Татвар, НДШ-ийн өглөг (2210–2230)", v1: t.sankhuuBaidal.ekhnii.tatvarUglug, v2: t.sankhuuBaidal.etssiin.tatvarUglug, indent: true },
                  { code: "2.1.4", label: "Урьдчилж орсон орлого (2310)", v1: t.sankhuuBaidal.ekhnii.urdchiljOrson, v2: t.sankhuuBaidal.etssiin.urdchiljOrson, indent: true },
                  { code: "2.2", label: "УРТ ХУГАЦААТ ӨР ТӨЛБӨР (2510)", v1: t.sankhuuBaidal.ekhnii.urtUglug, v2: t.sankhuuBaidal.etssiin.urtUglug, bold: true },
                  { code: "2.3", label: "ЭЗДИЙН ӨМЧ", v1: t.sankhuuBaidal.ekhnii.niitUmch, v2: t.sankhuuBaidal.etssiin.niitUmch, bold: true },
                  { code: "2.3.1", label: "Хувь нийлүүлсэн хөрөнгө / Эхний өмч (3010)", v1: t.sankhuuBaidal.ekhnii.khuviNiiluulsen, v2: t.sankhuuBaidal.etssiin.khuviNiiluulsen, indent: true },
                  { code: "2.3.2", label: "Дахин үнэлгээний болон бусад нөөц (3210)", v1: t.sankhuuBaidal.ekhnii.nuuts, v2: t.sankhuuBaidal.etssiin.nuuts, indent: true },
                  { code: "2.3.3", label: "Хуримтлагдсан ашиг (алдагдал)", v1: t.sankhuuBaidal.ekhnii.khurimtlagdsanAshig, v2: t.sankhuuBaidal.etssiin.khurimtlagdsanAshig, indent: true },
                  { code: "2.4", label: "НИЙТ ӨР ТӨЛБӨР БА ЭЗДИЙН ӨМЧ", v1: t.sankhuuBaidal.ekhnii.niitUrUmch, v2: t.sankhuuBaidal.etssiin.niitUrUmch, total: true },
                ]}
              />
            )}

            {activeTab === "odt" && (
              <ComparativeStatement
                formCode="Маягт ОДТ-2"
                title="ОРЛОГЫН ДЭЛГЭРЭНГҮЙ ТАЙЛАН"
                org={data?.baiguullaga}
                dateRange={dateRange}
                col1="Өмнөх хуримтлагдсан"
                col2="Тайлант үе"
                rows={[
                  { code: "1", label: "Борлуулалт, үйлчилгээний орлого (4010)", v1: t.orlogoDelgerengui.omnoh.borluulaltOrlogo, v2: t.orlogoDelgerengui.tailant.borluulaltOrlogo, bold: true },
                  { code: "2", label: "Борлуулалт, үйлчилгээний өртөг (5010)", v1: -t.orlogoDelgerengui.omnoh.borluulaltUrtug, v2: -t.orlogoDelgerengui.tailant.borluulaltUrtug, indent: true },
                  { code: "3", label: "НИЙТ АШИГ (АЛДАГДАЛ)", v1: t.orlogoDelgerengui.omnoh.niitAshig, v2: t.orlogoDelgerengui.tailant.niitAshig, bold: true },
                  { code: "4", label: "Хүү, торгууль, бусад орлого (4110)", v1: t.orlogoDelgerengui.omnoh.busadOrlogo, v2: t.orlogoDelgerengui.tailant.busadOrlogo, indent: true },
                  { code: "5", label: "Ашиглалт, засвар үйлчилгээний зардал (5020)", v1: -t.orlogoDelgerengui.omnoh.ashiglaltZardal, v2: -t.orlogoDelgerengui.tailant.ashiglaltZardal, indent: true },
                  { code: "6", label: "Цалингийн зардал (5110)", v1: -t.orlogoDelgerengui.omnoh.tsalinZardal, v2: -t.orlogoDelgerengui.tailant.tsalinZardal, indent: true },
                  { code: "7", label: "Ажил олгогчийн НДШ-ийн зардал (5120)", v1: -t.orlogoDelgerengui.omnoh.ndshZardal, v2: -t.orlogoDelgerengui.tailant.ndshZardal, indent: true },
                  { code: "8", label: "Элэгдлийн зардал (5130)", v1: -t.orlogoDelgerengui.omnoh.elegdelZardal, v2: -t.orlogoDelgerengui.tailant.elegdelZardal, indent: true },
                  { code: "9", label: "Ерөнхий ба удирдлагын зардал (5140)", v1: -t.orlogoDelgerengui.omnoh.udirdlagaZardal, v2: -t.orlogoDelgerengui.tailant.udirdlagaZardal, indent: true },
                  { code: "10", label: "Татвар төлөхийн өмнөх ашиг (алдагдал)", v1: t.orlogoDelgerengui.omnoh.tatvariinUmnukh, v2: t.orlogoDelgerengui.tailant.tatvariinUmnukh, bold: true },
                  { code: "11", label: "Орлогын албан татварын зардал (5210)", v1: -t.orlogoDelgerengui.omnoh.orlogiinTatvar, v2: -t.orlogoDelgerengui.tailant.orlogiinTatvar, indent: true },
                  { code: "12", label: "ТАЙЛАНТ ҮЕИЙН ЦЭВЭР АШИГ (АЛДАГДАЛ)", v1: t.orlogoDelgerengui.omnoh.tseverAshig, v2: t.orlogoDelgerengui.tailant.tseverAshig, total: true },
                ]}
              />
            )}

            {activeTab === "mgt" && (
              <ComparativeStatement
                formCode="Маягт МГТ-3"
                title="МӨНГӨН ГҮЙЛГЭЭНИЙ ТАЙЛАН"
                org={data?.baiguullaga}
                dateRange={dateRange}
                col1="Орлого / Өсөлт"
                col2="Цэвэр дүн (₮)"
                rows={[
                  { section: "1. ҮНДСЭН ҮЙЛ АЖИЛЛАГААНЫ МӨНГӨН ГҮЙЛГЭЭ" },
                  { code: "1.1", label: "Үндсэн үйл ажиллагааны мөнгөн орлого", v1: t.mungunGuilgee.undsenOrlogo, v2: t.mungunGuilgee.undsenOrlogo, indent: true },
                  { code: "1.2", label: "Үндсэн үйл ажиллагааны мөнгөн зарлага", v1: 0, v2: -t.mungunGuilgee.undsenZarlaga, indent: true },
                  { code: "1.3", label: "Үндсэн үйл ажиллагааны цэвэр мөнгөн гүйлгээ", v1: t.mungunGuilgee.undsenOrlogo, v2: t.mungunGuilgee.undsenTsever, bold: true },
                  { section: "2. ХӨРӨНГӨ ОРУУЛАЛТЫН ҮЙЛ АЖИЛЛАГААНЫ МӨНГӨН ГҮЙЛГЭЭ" },
                  { code: "2.1", label: "Үндсэн хөрөнгө борлуулсан / худалдан авсан", v1: t.mungunGuilgee.khurunguOrlogo, v2: t.mungunGuilgee.khurunguTsever, bold: true },
                  { section: "3. САНХҮҮГИЙН ҮЙЛ АЖИЛЛАГААНЫ МӨНГӨН ГҮЙЛГЭЭ" },
                  { code: "3.1", label: "Зээл, өмч, ногдол ашгийн мөнгөн гүйлгээ", v1: t.mungunGuilgee.sankhuuOrlogo, v2: t.mungunGuilgee.sankhuuTsever, bold: true },
                  { code: "4", label: "Бүх цэвэр мөнгөн гүйлгээ (1 + 2 + 3)", v1: t.mungunGuilgee.undsenOrlogo + t.mungunGuilgee.khurunguOrlogo + t.mungunGuilgee.sankhuuOrlogo, v2: t.mungunGuilgee.tseverMungunGuilgee, bold: true },
                  { code: "5", label: "Мөнгө, түүнтэй адилтгах хөрөнгийн эхний үлдэгдэл", v1: t.mungunGuilgee.ekhniiMungu, v2: t.mungunGuilgee.ekhniiMungu },
                  { code: "6", label: "МӨНГӨН ХӨРӨНГИЙН ЭЦСИЙН ҮЛДЭГДэл", v1: 0, v2: t.mungunGuilgee.etssiinMungu, total: true },
                ]}
              />
            )}

            {activeTab === "uut" && (
              <div>
                <OfficialHeader
                  formCode="Маягт ӨӨТ-4"
                  title="ӨМЧИЙН ӨӨРЧЛӨЛТИЙН ТАЙЛАН"
                  org={data?.baiguullaga}
                  dateRange={dateRange}
                />
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse border border-[color:var(--ctl-border)]">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-white/[0.06] text-[color:var(--panel-text)]">
                        <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-center">Үзүүлэлт</th>
                        <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-center">Хувь нийлүүлсэн хөрөнгө</th>
                        <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-center">Дахин үнэлгээ / Нөөц</th>
                        <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-center">Хуримтлагдсан ашиг</th>
                        <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-center">Нийт эздийн өмч</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { label: "Тайлант үеийн эхний үлдэгдэл", row: t.umchiinUurchlult.ekhnii, bold: true },
                        { label: "Өмч болон нөөцийн нэмэлт өөрчлөлт", row: t.umchiinUurchlult.nemelt },
                        { label: "Тайлант үеийн цэвэр ашиг (алдагдал)", row: t.umchiinUurchlult.tseverAshig },
                        { label: "Зарласан ногдол ашиг", row: t.umchiinUurchlult.nogdolAshig },
                        { label: "Тайлант үеийн эцсийн үлдэгдэл", row: t.umchiinUurchlult.etssiin, total: true },
                      ].map((item, idx) => (
                        <tr
                          key={idx}
                          className={
                            item.total
                              ? "bg-emerald-500/10 font-bold"
                              : item.bold
                                ? "font-semibold"
                                : ""
                          }
                        >
                          <td className="border border-[color:var(--ctl-border)] py-2.5 px-3">{item.label}</td>
                          <td className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right tabular-nums">{num(item.row.capital)}</td>
                          <td className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right tabular-nums">{num(item.row.reserve)}</td>
                          <td className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right tabular-nums">{num(item.row.retained)}</td>
                          <td className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right tabular-nums">{num(item.row.niit)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <OfficialSignatures />
              </div>
            )}

            {activeTab === "tovchoo" && (
              <div className="overflow-x-auto">
                <h2 className="text-base font-bold text-[color:var(--panel-text)] mb-3">
                  Дансны товчоо ({dateRange[0]} — {dateRange[1]}) — мөр дээр дарж хуулга харах
                </h2>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[color:var(--ctl-border)] text-[color:var(--muted-text)]">
                      <th className="py-2.5 px-2 text-left">Данс</th>
                      <th className="py-2.5 px-2 text-right">Эхний Дт</th>
                      <th className="py-2.5 px-2 text-right">Эхний Кт</th>
                      <th className="py-2.5 px-2 text-right">Гүйлгээ Дт</th>
                      <th className="py-2.5 px-2 text-right">Гүйлгээ Кт</th>
                      <th className="py-2.5 px-2 text-right">Эцсийн Дт</th>
                      <th className="py-2.5 px-2 text-right">Эцсийн Кт</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.dansniiTovchoo.map((r) => (
                      <tr
                        key={r.dans}
                        onClick={() => {
                          setSelectedDans(r.dans);
                          setActiveTab("khuulga");
                        }}
                        className="border-b border-[color:var(--ctl-border)]/50 hover:bg-[color:var(--surface-hover)] cursor-pointer"
                      >
                        <td className="py-2 px-2 font-medium text-emerald-700 dark:text-emerald-300">
                          {r.dans} · {r.ner}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums">{num(r.ekhniiDebet)}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{num(r.ekhniiKredit)}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{num(r.guilgeeDebet)}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{num(r.guilgeeKredit)}</td>
                        <td className="py-2 px-2 text-right tabular-nums font-semibold">{num(r.etssiinDebet)}</td>
                        <td className="py-2 px-2 text-right tabular-nums font-semibold">{num(r.etssiinKredit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "journal" && (
              <div className="overflow-x-auto">
                <h2 className="text-base font-bold text-[color:var(--panel-text)] mb-3">
                  Ерөнхий журнал ({data.journal.length} бичилт)
                </h2>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[color:var(--ctl-border)] text-[color:var(--muted-text)]">
                      <th className="py-2.5 px-2 text-left">Огноо</th>
                      <th className="py-2.5 px-2 text-left">Баримт</th>
                      <th className="py-2.5 px-2 text-left">Харилцагч</th>
                      <th className="py-2.5 px-2 text-left">Данс</th>
                      <th className="py-2.5 px-2 text-right">Дебет</th>
                      <th className="py-2.5 px-2 text-right">Кредит</th>
                      <th className="py-2.5 px-2 text-left">Утга</th>
                      <th className="py-2.5 px-2 text-center">Эх</th>
                      <th className="py-2.5 px-2 text-right"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.journal.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-[color:var(--muted-text)]">
                          Сонгосон хугацаанд гүйлгээ алга
                        </td>
                      </tr>
                    ) : (
                      data.journal.flatMap((entry) =>
                        entry.mur.map((m, idx) => (
                          <tr
                            key={`${entry._id}-${idx}`}
                            className="border-b border-[color:var(--ctl-border)]/40 hover:bg-[color:var(--surface-hover)]"
                          >
                            <td className="py-2 px-2 whitespace-nowrap">
                              {idx === 0 ? String(entry.ognoo).slice(0, 10) : ""}
                            </td>
                            <td className="py-2 px-2 whitespace-nowrap font-medium">
                              {idx === 0 ? entry.barimtDugaar : ""}
                            </td>
                            <td className="py-2 px-2">{idx === 0 ? entry.khariltsagch : ""}</td>
                            <td className="py-2 px-2 whitespace-nowrap">
                              {m.dans} · {m.ner}
                            </td>
                            <td className="py-2 px-2 text-right tabular-nums">
                              {m.debet > 0 ? num(m.debet) : ""}
                            </td>
                            <td className="py-2 px-2 text-right tabular-nums">
                              {m.kredit > 0 ? num(m.kredit) : ""}
                            </td>
                            <td className="py-2 px-2">{idx === 0 ? entry.tailbar : ""}</td>
                            <td className="py-2 px-2 text-center">
                              {idx === 0 && (
                                <span className="rounded bg-black/5 dark:bg-white/10 px-1.5 py-0.5 text-[10px]">
                                  {entry.ekhUusver === "sukh" ? "СӨХ" : entry.ekhUusver === "tsalin" ? "Цалин" : "Гар"}
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-2 text-right">
                              {idx === 0 && entry.ekhUusver === "manual" && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteEntry(entry._id)}
                                  className="text-rose-500 hover:text-rose-700 p-1"
                                  title="Устгах"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        )),
                      )
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "khuulga" && (
              <div className="overflow-x-auto">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <h2 className="text-base font-bold text-[color:var(--panel-text)]">
                    Дансны хуулга
                  </h2>
                  <select
                    value={selectedDans}
                    onChange={(e) => setSelectedDans(e.target.value)}
                    className="rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3 py-1.5 text-xs font-medium"
                  >
                    {Object.entries(data.dansuud).map(([k, v]) => (
                      <option key={k} value={k}>
                        {k} · {v.ner}
                      </option>
                    ))}
                  </select>
                </div>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[color:var(--ctl-border)] text-[color:var(--muted-text)]">
                      <th className="py-2.5 px-2 text-left">Огноо</th>
                      <th className="py-2.5 px-2 text-left">Баримт</th>
                      <th className="py-2.5 px-2 text-left">Харилцагч</th>
                      <th className="py-2.5 px-2 text-left">Харьцах данс</th>
                      <th className="py-2.5 px-2 text-left">Утга</th>
                      <th className="py-2.5 px-2 text-right">Дебет</th>
                      <th className="py-2.5 px-2 text-right">Кредит</th>
                      <th className="py-2.5 px-2 text-right">Үлдэгдэл (Дт − Кт)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-[color:var(--ctl-border)]/40 bg-black/[0.02] dark:bg-white/[0.02] font-semibold">
                      <td colSpan={7} className="py-2 px-2">Эхний үлдэгдэл</td>
                      <td className="py-2 px-2 text-right tabular-nums">{num(ledgerData.ekhnii)}</td>
                    </tr>
                    {ledgerData.rows.map((r, i) => (
                      <tr key={`${r.id}-${i}`} className="border-b border-[color:var(--ctl-border)]/40">
                        <td className="py-2 px-2 whitespace-nowrap">{r.ognoo}</td>
                        <td className="py-2 px-2 whitespace-nowrap font-medium">{r.barimtDugaar}</td>
                        <td className="py-2 px-2">{r.khariltsagch}</td>
                        <td className="py-2 px-2">{r.contra}</td>
                        <td className="py-2 px-2">{r.tailbar}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{r.dt > 0 ? num(r.dt) : ""}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{r.kt > 0 ? num(r.kt) : ""}</td>
                        <td className="py-2 px-2 text-right tabular-nums font-semibold">{num(r.uldegdel)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-emerald-500/10 font-bold">
                      <td colSpan={5} className="py-2.5 px-2">Хөл дүн</td>
                      <td className="py-2.5 px-2 text-right tabular-nums">{num(ledgerData.niitDt)}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums">{num(ledgerData.niitKt)}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums">{num(ledgerData.etssiin)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </>
        )}
      </section>

      {/* Гүйлгээ бүртгэх модал */}
      {modalOpen && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[color:var(--ctl-border)] pb-3 mb-4">
                <h3 className="text-base font-bold text-[color:var(--panel-text)]">
                  Журналын гүйлгээ бүртгэх
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg p-1 text-[color:var(--muted-text)] hover:bg-[color:var(--surface-hover)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleCreateEntry} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Гүйлгээний төрөл</label>
                  <select
                    value={form.turul}
                    onChange={(e) => setForm({ ...form, turul: e.target.value, ekhBarimtId: "" })}
                    className="h-10 w-full rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3"
                  >
                    {Object.entries(GUILGEE_TURUL).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Огноо</label>
                    <StandardDatePicker
                      value={form.ognoo}
                      onChange={(_d, str) => setForm({ ...form, ognoo: str || form.ognoo })}
                      className="!h-10 !rounded-xl !border-[color:var(--ctl-border)]"
                      classNames={{ input: "!text-xs" }}
                      style={{ height: "40px", borderRadius: "12px" }}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Баримтын дугаар</label>
                    <input
                      required
                      value={form.barimtDugaar}
                      onChange={(e) => setForm({ ...form, barimtDugaar: e.target.value })}
                      placeholder="Жнь: Б-001"
                      className="h-10 w-full rounded-xl border border-[color:var(--ctl-border)] bg-transparent px-3"
                    />
                  </div>
                </div>

                {settleKind ? (
                  <div>
                    <label className="block font-semibold mb-1">Төлөх нэхэмжлэл</label>
                    <select
                      required
                      value={form.ekhBarimtId}
                      onChange={(e) => setForm({ ...form, ekhBarimtId: e.target.value })}
                      className="h-10 w-full rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3"
                    >
                      <option value="">Сонгоно уу...</option>
                      {(form.turul === "collect" ? data?.neeltteiAvlaga : data?.neeltteiUglug)
                        ?.filter((r) => (r.uldegdel || 0) > 0)
                        .map((r) => (
                          <option key={r._id} value={r._id}>
                            {r.khariltsagch} · {r.barimtDugaar} · {mungu(r.uldegdel || 0)}
                          </option>
                        ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block font-semibold mb-1">Харилцагч</label>
                    <input
                      value={form.khariltsagch}
                      onChange={(e) => setForm({ ...form, khariltsagch: e.target.value })}
                      placeholder="Нэр эсвэл байгууллага"
                      className="h-10 w-full rounded-xl border border-[color:var(--ctl-border)] bg-transparent px-3"
                    />
                  </div>
                )}

                {form.turul === "manual" ? (
                  <div className="space-y-2 rounded-xl border border-[color:var(--ctl-border)] p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">Давхар бичилтийн мөрүүд (Дт = Кт)</span>
                      <button
                        type="button"
                        onClick={() =>
                          setManualLines([...manualLines, { dans: "1020", debet: "", kredit: "" }])
                        }
                        className="text-emerald-600 font-semibold"
                      >
                        + Мөр нэмэх
                      </button>
                    </div>
                    {manualLines.map((line, i) => (
                      <div key={i} className="grid grid-cols-12 gap-2 items-center">
                        <select
                          value={line.dans}
                          onChange={(e) =>
                            setManualLines(
                              manualLines.map((l, idx) =>
                                idx === i ? { ...l, dans: e.target.value } : l,
                              ),
                            )
                          }
                          className="col-span-6 h-9 rounded-lg border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-2"
                        >
                          {data &&
                            Object.entries(data.dansuud).map(([k, v]) => (
                              <option key={k} value={k}>
                                {k} · {v.ner}
                              </option>
                            ))}
                        </select>
                        <input
                          type="number"
                          placeholder="Дебет"
                          value={line.debet}
                          onChange={(e) =>
                            setManualLines(
                              manualLines.map((l, idx) =>
                                idx === i ? { ...l, debet: e.target.value } : l,
                              ),
                            )
                          }
                          className="col-span-3 h-9 rounded-lg border border-[color:var(--ctl-border)] bg-transparent px-2 text-right"
                        />
                        <input
                          type="number"
                          placeholder="Кредит"
                          value={line.kredit}
                          onChange={(e) =>
                            setManualLines(
                              manualLines.map((l, idx) =>
                                idx === i ? { ...l, kredit: e.target.value } : l,
                              ),
                            )
                          }
                          className="col-span-3 h-9 rounded-lg border border-[color:var(--ctl-border)] bg-transparent px-2 text-right"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    {showCash && (
                      <div>
                        <label className="block font-semibold mb-1">
                          {form.turul === "transfer" ? "Мөнгө гарах данс" : "Мөнгөн хөрөнгийн данс"}
                        </label>
                        <select
                          value={form.mungunDans}
                          onChange={(e) => setForm({ ...form, mungunDans: e.target.value })}
                          className="h-10 w-full rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3"
                        >
                          <option value="1020">1020 · Харилцах данс</option>
                          <option value="1010">1010 · Касс</option>
                        </select>
                      </div>
                    )}

                    {(form.turul === "expense" || form.turul === "bill") && (
                      <div>
                        <label className="block font-semibold mb-1">Зардлын данс</label>
                        <select
                          value={form.zardalDans}
                          onChange={(e) => setForm({ ...form, zardalDans: e.target.value })}
                          className="h-10 w-full rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3"
                        >
                          <option value="5010">5010 · Борлуулалт, үйлчилгээний өртөг</option>
                          <option value="5020">5020 · Ашиглалт, засвар үйлчилгээний зардал</option>
                          <option value="5130">5130 · Элэгдлийн зардал</option>
                          <option value="5140">5140 · Ерөнхий ба удирдлагын зардал</option>
                          <option value="5210">5210 · Орлогын татварын зардал</option>
                        </select>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold mb-1">Нийт дүн (₮)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          value={form.niitDun}
                          onChange={(e) => setForm({ ...form, niitDun: e.target.value })}
                          className="h-10 w-full rounded-xl border border-[color:var(--ctl-border)] bg-transparent px-3"
                        />
                      </div>
                      {showVat && (
                        <div>
                          <label className="block font-semibold mb-1">НӨАТ-ын горим</label>
                          <select
                            value={form.noatGorim}
                            onChange={(e) => setForm({ ...form, noatGorim: e.target.value })}
                            className="h-10 w-full rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3"
                          >
                            {Object.entries(VAT_LABELS).map(([k, v]) => (
                              <option key={k} value={k}>
                                {v}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  </>
                )}

                <div>
                  <label className="block font-semibold mb-1">Гүйлгээний утга</label>
                  <input
                    value={form.tailbar}
                    onChange={(e) => setForm({ ...form, tailbar: e.target.value })}
                    placeholder="Тайлбар..."
                    className="h-10 w-full rounded-xl border border-[color:var(--ctl-border)] bg-transparent px-3"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-xl border border-[color:var(--ctl-border)] px-4 py-2 font-medium"
                  >
                    Цуцлах
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {saving ? "Хадгалж байна..." : "Журналд хадгалах"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}

function SummaryCard({
  title,
  value,
  accent,
}: {
  title: string;
  value: string;
  accent?: "emerald" | "rose";
}) {
  const bg =
    accent === "emerald"
      ? "bg-emerald-500/10 border-emerald-500/30"
      : accent === "rose"
        ? "bg-rose-500/10 border-rose-500/30"
        : "bg-[color:var(--surface-bg)] border-[color:var(--ctl-border)]";
  return (
    <div className={`rounded-xl border p-3.5 ${bg}`}>
      <div className="text-[11px] font-medium text-[color:var(--muted-text)]">{title}</div>
      <div className="mt-1.5 text-lg font-bold tabular-nums text-[color:var(--panel-text)]">
        {value}
      </div>
    </div>
  );
}

function OfficialHeader({
  formCode,
  title,
  org,
  dateRange,
  badge,
}: {
  formCode: string;
  title: string;
  org?: { ner: string; register: string; barilgaNer: string };
  dateRange: [string, string];
  badge?: React.ReactNode;
}) {
  return (
    <div className="mb-4 rounded-xl border border-[color:var(--ctl-border)] bg-slate-100 dark:bg-white/[0.06] px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[color:var(--muted-text)] text-left">
          Сангийн сайдын 2017 оны 347-р тушаал · {formCode}
        </div>
        {badge}
      </div>
      <h2 className="text-base font-bold text-[color:var(--panel-text)] mt-1.5 text-left">
        {title}
      </h2>
      <div className="text-xs text-[color:var(--muted-text)] mt-1.5 flex flex-wrap items-center justify-start gap-x-4 gap-y-0.5 text-left">
        {org?.ner && <span>Байгууллага: <b>{org.ner}</b></span>}
        {org?.register && <span>Регистр: <b>{org.register}</b></span>}
        {org?.barilgaNer && <span>Барилга: <b>{org.barilgaNer}</b></span>}
        <span>Хугацаа: <b>{dateRange[0]} — {dateRange[1]}</b></span>
      </div>
    </div>
  );
}

function OfficialSignatures() {
  return (
    <div className="mt-6 pt-4 border-t border-[color:var(--ctl-border)] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[color:var(--muted-text)]">
      <div>Дарга / Захирал: ________________________ / &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; /</div>
      <div>Ерөнхий нягтлан бодогч: ________________ / &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; /</div>
    </div>
  );
}

function ComparativeStatement({
  formCode,
  title,
  org,
  dateRange,
  col1,
  col2,
  badge,
  rows,
}: {
  formCode: string;
  title: string;
  org?: { ner: string; register: string; barilgaNer: string };
  dateRange: [string, string];
  col1: string;
  col2: string;
  badge?: React.ReactNode;
  rows: {
    section?: string;
    code?: string;
    label?: string;
    v1?: number;
    v2?: number;
    indent?: boolean;
    bold?: boolean;
    total?: boolean;
  }[];
}) {
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Бүлэг болон дэд бүлгийг тооцоолно
  const renderedRows = useMemo(() => {
    let currentSection = "";
    let currentGroup = "";
    const hasChildrenMap: Record<string, boolean> = {};

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r.section && !r.indent && r.code && rows[i + 1]?.indent) {
        hasChildrenMap[r.code] = true;
      }
    }

    const out: {
      idx: number;
      row: (typeof rows)[number];
      isSection: boolean;
      sectionKey: string;
      isGroupHeader: boolean;
      groupKey: string;
    }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r.section) {
        currentSection = r.section;
        currentGroup = "";
        out.push({
          idx: i,
          row: r,
          isSection: true,
          sectionKey: currentSection,
          isGroupHeader: false,
          groupKey: "",
        });
        continue;
      }

      if (currentSection && collapsedSections[currentSection]) {
        continue;
      }

      if (!r.indent) {
        currentGroup = r.code && hasChildrenMap[r.code] ? r.code : "";
        out.push({
          idx: i,
          row: r,
          isSection: false,
          sectionKey: currentSection,
          isGroupHeader: Boolean(currentGroup),
          groupKey: currentGroup,
        });
        continue;
      }

      if (currentGroup && collapsedGroups[currentGroup]) {
        continue;
      }

      out.push({
        idx: i,
        row: r,
        isSection: false,
        sectionKey: currentSection,
        isGroupHeader: false,
        groupKey: currentGroup,
      });
    }
    return out;
  }, [rows, collapsedSections, collapsedGroups]);

  return (
    <div>
      <OfficialHeader
        formCode={formCode}
        title={title}
        org={org}
        dateRange={dateRange}
        badge={badge}
      />
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse border border-[color:var(--ctl-border)]">
          <thead>
            <tr className="bg-slate-100 dark:bg-white/[0.06] text-[color:var(--panel-text)]">
              <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-center w-20">Мөр</th>
              <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-center">Үзүүлэлт</th>
              <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-center w-40">{col1}</th>
              <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-center w-40">{col2}</th>
            </tr>
          </thead>
          <tbody>
            {renderedRows.map(({ idx, row: r, isSection, sectionKey, isGroupHeader, groupKey }) => {
              if (isSection) {
                const isClosed = Boolean(collapsedSections[sectionKey]);
                return (
                  <tr
                    key={idx}
                    onClick={() =>
                      setCollapsedSections((p) => ({ ...p, [sectionKey]: !p[sectionKey] }))
                    }
                    className="bg-slate-100/70 dark:bg-white/[0.04] cursor-pointer select-none hover:bg-slate-200/70 dark:hover:bg-white/[0.08]"
                  >
                    <td colSpan={4} className="border border-[color:var(--ctl-border)] py-2 px-3 font-bold text-center text-[color:var(--panel-text)]">
                      <span className="inline-flex items-center justify-center gap-1.5">
                        {isClosed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        {r.section}
                      </span>
                    </td>
                  </tr>
                );
              }
              const isGroupClosed = isGroupHeader && Boolean(collapsedGroups[groupKey]);
              return (
                <tr
                  key={idx}
                  onClick={
                    isGroupHeader
                      ? () => setCollapsedGroups((p) => ({ ...p, [groupKey]: !p[groupKey] }))
                      : undefined
                  }
                  className={`${
                    isGroupHeader ? "cursor-pointer select-none hover:bg-[color:var(--surface-hover)]" : ""
                  } ${
                    r.total
                      ? "bg-emerald-500/10 font-bold text-[color:var(--panel-text)]"
                      : r.bold
                        ? "font-semibold text-[color:var(--panel-text)]"
                        : ""
                  }`}
                >
                  <td className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-center text-[color:var(--muted-text)]">{r.code}</td>
                  <td className={`border border-[color:var(--ctl-border)] py-2.5 px-3 ${r.indent ? "pl-8" : ""}`}>
                    <span className="inline-flex items-center gap-1.5">
                      {isGroupHeader &&
                        (isGroupClosed ? (
                          <ChevronRight className="h-3.5 w-3.5 text-[color:var(--muted-text)]" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-[color:var(--muted-text)]" />
                        ))}
                      {r.label}
                    </span>
                  </td>
                  <td className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right tabular-nums">
                    {r.v1 !== undefined ? num(r.v1) : ""}
                  </td>
                  <td className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right tabular-nums">
                    {r.v2 !== undefined ? num(r.v2) : ""}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <OfficialSignatures />
    </div>
  );
}
