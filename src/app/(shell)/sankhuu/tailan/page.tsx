"use client";

import React, { useCallback, useEffect, useState } from "react";
import * as XLSX from "xlsx";
import {
  CheckCircle2,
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

interface Tailan4Data {
  sankhuuBaidal: {
    kass: number;
    khariltsakh: number;
    mungunKhurungu: number;
    dansniiAvlaga: number;
    khasagdakhNoat: number;
    ergeltiinKhurungu: number;
    undsenKhurungu: number;
    niitKhurungu: number;
    dansniiUglug: number;
    tsalinUglug: number;
    noatUglug: number;
    ndshUglug: number;
    hhoatUglug: number;
    boginoUglug: number;
    urtUglug: number;
    niitUrTulbur: number;
    khuviNiiluulsenUmch: number;
    khurimtlagdsanAshig: number;
    niitUmch: number;
    niitUrUmch: number;
    tentsuuEsekh: boolean;
  };
  orlogoDelgerengui: {
    borluulaltOrlogo: number;
    uilAjillagaaZardal: number;
    tsalinZardal: number;
    ndshZardal: number;
    niitZardal: number;
    tatvariinUmnukhAshig: number;
    orlogiinTatvar: number;
    tseverAshig: number;
  };
  mungunGuilgee: {
    undsenOrlogo: number;
    undsenZarlaga: number;
    undsenTsever: number;
    khurunguOruulalt: number;
    sankhuugiinUil: number;
    tseverMungunGuilgee: number;
    ekhniiMungu: number;
    etssiinMungu: number;
  };
  umchiinUurchlult: {
    ekhniiKhuviUmch: number;
    ekhniiKhurimtlagdsan: number;
    ekhniiNiitUmch: number;
    khugatsaaniiNemeltUmch: number;
    tseverAshig: number;
    etssiinNiitUmch: number;
  };
}

interface SankhuuTailanResponse {
  dansuud: Record<string, DansMeta>;
  dansniiTovchoo: TovchooMur[];
  journal: JournalEntry[];
  neeltteiAvlaga: JournalEntry[];
  neeltteiUglug: JournalEntry[];
  tailan4: Tailan4Data;
}

type TabKey =
  | "sbt"
  | "odt"
  | "mgt"
  | "uut"
  | "tovchoo"
  | "journal";

const TABS: { key: TabKey; label: string; code: string }[] = [
  { key: "sbt", label: "Санхүү байдлын тайлан", code: "СБТ-1" },
  { key: "odt", label: "Орлогын дэлгэрэнгүй тайлан", code: "ОДТ-2" },
  { key: "mgt", label: "Мөнгөн гүйлгээний тайлан", code: "МГТ-3" },
  { key: "uut", label: "Өмчийн өөрчлөлтийн тайлан", code: "ӨӨТ-4" },
  { key: "tovchoo", label: "Дансны товчоо", code: "ТБ" },
  { key: "journal", label: "Ерөнхий журнал", code: "ЖУР" },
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
};

const VAT_LABELS: Record<string, string> = {
  outside: "Хамрахгүй",
  standard: "10% шингэсэн",
  zero: "0 хувь",
  exempt: "Чөлөөлөгдсөн",
};

const mungu = (v: number) => `${formatNumber(v || 0, 2)} ₮`;

const aldaaZurvas = (err: any, fallback: string) =>
  err?.response?.data?.message || err?.response?.data?.aldaa || err?.message || fallback;

export default function Sankhuu4TailanPage() {
  const { token, ajiltan } = useAuth();
  const { selectedBuildingId } = useBuilding();

  const [dateRange, setDateRange] = useState<[string, string]>(() => getDefaultDateRange());
  const [oroltsuulakhSukh, setOroltsuulakhSukh] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("sbt");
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
    niitDun: "",
    noatGorim: "outside",
    ekhBarimtId: "",
    tailbar: "",
  });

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
      await uilchilgee(token).post("/sankhuu/journal", {
        barilgiinId,
        ...form,
        niitDun: Number(form.niitDun),
      });
      openSuccessOverlay("Журналын бичилт амжилттай хадгалагдлаа");
      setModalOpen(false);
      setForm({
        turul: "sale",
        ognoo: new Date().toISOString().slice(0, 10),
        barimtDugaar: "",
        khariltsagch: "",
        mungunDans: "1020",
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

  const exportExcel = () => {
    if (!data) return;
    const wb = XLSX.utils.book_new();
    const t = data.tailan4;

    const sbtRows = [
      ["САНХҮҮ БАЙДЛЫН ТАЙЛАН (СБТ-1)", "", `${dateRange[0]} - ${dateRange[1]}`],
      ["Үзүүлэлт", "Код", "Дүн (₮)"],
      ["ЭРГЭЛТИЙН ХӨРӨНГӨ", "", t.sankhuuBaidal.ergeltiinKhurungu],
      ["  Касс (Бэлэн мөнгө)", "1010", t.sankhuuBaidal.kass],
      ["  Харилцах данс (Банк)", "1020", t.sankhuuBaidal.khariltsakh],
      ["  Дансны авлага", "1210", t.sankhuuBaidal.dansniiAvlaga],
      ["  Хасагдах НӨАТ", "1220", t.sankhuuBaidal.khasagdakhNoat],
      ["ЭРГЭЛТИЙН БУС ХӨРӨНГӨ (Үндсэн хөрөнгө)", "1510", t.sankhuuBaidal.undsenKhurungu],
      ["НИЙТ ХӨРӨНГӨ", "", t.sankhuuBaidal.niitKhurungu],
      ["БОГИНО ХУГАЦААТ ӨР ТӨЛБӨР", "", t.sankhuuBaidal.boginoUglug],
      ["  Дансны өглөг", "2010", t.sankhuuBaidal.dansniiUglug],
      ["  Цалингийн өглөг", "2110", t.sankhuuBaidal.tsalinUglug],
      ["  НӨАТ-ын өглөг", "2210", t.sankhuuBaidal.noatUglug],
      ["  НДШ-ийн өглөг", "2220", t.sankhuuBaidal.ndshUglug],
      ["  ХХОАТ-ын өглөг", "2230", t.sankhuuBaidal.hhoatUglug],
      ["УРТ ХУГАЦААТ ӨР ТӨЛБӨР", "2510", t.sankhuuBaidal.urtUglug],
      ["ЭЗДИЙН ӨМЧ", "", t.sankhuuBaidal.niitUmch],
      ["  Эхний / Хувь нийлүүлсэн өмч", "3010", t.sankhuuBaidal.khuviNiiluulsenUmch],
      ["  Хуримтлагдсан ашиг", "3410", t.sankhuuBaidal.khurimtlagdsanAshig],
      ["НИЙТ ӨР ТӨЛБӨР БА ЭЗДИЙН ӨМЧ", "", t.sankhuuBaidal.niitUrUmch],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sbtRows), "СБТ-1 Баланс");

    const odtRows = [
      ["ОРЛОГЫН ДЭЛГЭРЭНГҮЙ ТАЙЛАН (ОДТ-2)", `${dateRange[0]} - ${dateRange[1]}`],
      ["Үзүүлэлт", "Дүн (₮)"],
      ["Борлуулалт, үйлчилгээний орлого", t.orlogoDelgerengui.borluulaltOrlogo],
      ["Үйл ажиллагааны зардал", t.orlogoDelgerengui.uilAjillagaaZardal],
      ["Цалингийн зардал", t.orlogoDelgerengui.tsalinZardal],
      ["Ажил олгогчийн НДШ зардал", t.orlogoDelgerengui.ndshZardal],
      ["Нийт зардал", t.orlogoDelgerengui.niitZardal],
      ["Татвар төлөхийн өмнөх ашиг (алдагдал)", t.orlogoDelgerengui.tatvariinUmnukhAshig],
      ["Орлогын албан татвар", t.orlogoDelgerengui.orlogiinTatvar],
      ["Тайлант үеийн цэвэр ашиг (алдагдал)", t.orlogoDelgerengui.tseverAshig],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(odtRows), "ОДТ-2 Орлого");

    const mgtRows = [
      ["МӨНГӨН ГҮЙЛГЭЭНИЙ ТАЙЛАН (МГТ-3)", `${dateRange[0]} - ${dateRange[1]}`],
      ["Үзүүлэлт", "Дүн (₮)"],
      ["Үндсэн үйл ажиллагааны мөнгөн орлого", t.mungunGuilgee.undsenOrlogo],
      ["Үндсэн үйл ажиллагааны мөнгөн зарлага", -t.mungunGuilgee.undsenZarlaga],
      ["Үндсэн үйл ажиллагааны цэвэр мөнгөн гүйлгээ", t.mungunGuilgee.undsenTsever],
      ["Хөрөнгө оруулалтын үйл ажиллагааны мөнгөн гүйлгээ", t.mungunGuilgee.khurunguOruulalt],
      ["Санхүүгийн үйл ажиллагааны мөнгөн гүйлгээ", t.mungunGuilgee.sankhuugiinUil],
      ["Цэвэр мөнгөн гүйлгээ", t.mungunGuilgee.tseverMungunGuilgee],
      ["Мөнгөн хөрөнгийн эхний үлдэгдэл", t.mungunGuilgee.ekhniiMungu],
      ["Мөнгөн хөрөнгийн эцсийн үлдэгдэл", t.mungunGuilgee.etssiinMungu],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(mgtRows), "МГТ-3 Мөнгө");

    const uutRows = [
      ["ӨМЧИЙН ӨӨРЧЛӨЛТИЙН ТАЙЛАН (ӨӨТ-4)", `${dateRange[0]} - ${dateRange[1]}`],
      ["Үзүүлэлт", "Дүн (₮)"],
      ["Эхний үлдэгдэл (Хувь нийлүүлсэн өмч)", t.umchiinUurchlult.ekhniiKhuviUmch],
      ["Эхний үлдэгдэл (Хуримтлагдсан ашиг)", t.umchiinUurchlult.ekhniiKhurimtlagdsan],
      ["Эхний нийт эздийн өмч", t.umchiinUurchlult.ekhniiNiitUmch],
      ["Тайлант үеийн нэмэгдсэн өмч", t.umchiinUurchlult.khugatsaaniiNemeltUmch],
      ["Тайлант үеийн цэвэр ашиг", t.umchiinUurchlult.tseverAshig],
      ["Эцсийн нийт эздийн өмч", t.umchiinUurchlult.etssiinNiitUmch],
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
  const showCash = !["invoice", "bill"].includes(form.turul);

  return (
    <div className="space-y-4 pb-8">
      {/* Толгой ба шүүлтүүр */}
      <section className="rounded-2xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-4 shadow-[var(--ctl-shadow)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[color:var(--panel-text)] flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
              Санхүүгийн 4 тайлан ба Ерөнхий журнал
            </h1>
            <p className="text-xs text-[color:var(--muted-text)] mt-0.5">
              СБТ-1 · ОДТ-2 · МГТ-3 · ӨӨТ-4 болон давхар бичилтийн дансны товчоо
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 no-print">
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

        {/* Хураангуй 5 карт (ZEVTABS загвараар) */}
        {t && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <SummaryCard
              title="Мөнгөн хөрөнгө (1010+1020)"
              value={mungu(t.sankhuuBaidal.mungunKhurungu)}
              accent="emerald"
            />
            <SummaryCard
              title="Дансны авлага (1210)"
              value={mungu(t.sankhuuBaidal.dansniiAvlaga)}
            />
            <SummaryCard
              title="Нийт өр төлбөр"
              value={mungu(t.sankhuuBaidal.niitUrTulbur)}
            />
            <SummaryCard
              title="Хугацааны орлого"
              value={mungu(t.orlogoDelgerengui.borluulaltOrlogo)}
            />
            <SummaryCard
              title="Цэвэр ашиг (алдагдал)"
              value={mungu(t.orlogoDelgerengui.tseverAshig)}
              accent={t.orlogoDelgerengui.tseverAshig >= 0 ? "emerald" : "rose"}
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
              <StatementTable
                title="САНХҮҮ БАЙДЛЫН ТАЙЛАН (СБТ-1)"
                subtitle={`Тайлант хугацаа: ${dateRange[0]} — ${dateRange[1]}`}
                badge={
                  t.sankhuuBaidal.tentsuuEsekh ? (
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
                  { section: "1. ХӨРӨНГӨ", code: "", amount: null },
                  { label: "1.1 Эргэлтийн хөрөнгө", code: "", amount: t.sankhuuBaidal.ergeltiinKhurungu, bold: true },
                  { label: "Касс (Бэлэн мөнгө)", code: "1010", amount: t.sankhuuBaidal.kass, indent: true },
                  { label: "Харилцах данс (Банк)", code: "1020", amount: t.sankhuuBaidal.khariltsakh, indent: true },
                  { label: "Дансны авлага", code: "1210", amount: t.sankhuuBaidal.dansniiAvlaga, indent: true },
                  { label: "Хасагдах НӨАТ", code: "1220", amount: t.sankhuuBaidal.khasagdakhNoat, indent: true },
                  { label: "1.2 Эргэлтийн бус хөрөнгө (Үндсэн хөрөнгө)", code: "1510", amount: t.sankhuuBaidal.undsenKhurungu, bold: true },
                  { label: "НИЙТ ХӨРӨНГӨ", code: "", amount: t.sankhuuBaidal.niitKhurungu, total: true },
                  { section: "2. ӨР ТӨЛБӨР БА ЭЗДИЙН ӨМЧ", code: "", amount: null },
                  { label: "2.1 Богино хугацаат өр төлбөр", code: "", amount: t.sankhuuBaidal.boginoUglug, bold: true },
                  { label: "Дансны өглөг", code: "2010", amount: t.sankhuuBaidal.dansniiUglug, indent: true },
                  { label: "Цалингийн өглөг", code: "2110", amount: t.sankhuuBaidal.tsalinUglug, indent: true },
                  { label: "НӨАТ-ын өглөг", code: "2210", amount: t.sankhuuBaidal.noatUglug, indent: true },
                  { label: "НДШ-ийн өглөг", code: "2220", amount: t.sankhuuBaidal.ndshUglug, indent: true },
                  { label: "ХХОАТ-ын өглөг", code: "2230", amount: t.sankhuuBaidal.hhoatUglug, indent: true },
                  { label: "2.2 Урт хугацаат өр төлбөр", code: "2510", amount: t.sankhuuBaidal.urtUglug, bold: true },
                  { label: "2.3 Эздийн өмч", code: "", amount: t.sankhuuBaidal.niitUmch, bold: true },
                  { label: "Эхний / Хувь нийлүүлсэн өмч", code: "3010", amount: t.sankhuuBaidal.khuviNiiluulsenUmch, indent: true },
                  { label: "Хуримтлагдсан ашиг (тайлант үе ороод)", code: "3410", amount: t.sankhuuBaidal.khurimtlagdsanAshig, indent: true },
                  { label: "НИЙТ ӨР ТӨЛБӨР БА ЭЗДИЙН ӨМЧ", code: "", amount: t.sankhuuBaidal.niitUrUmch, total: true },
                ]}
              />
            )}

            {activeTab === "odt" && (
              <StatementTable
                title="ОРЛОГЫН ДЭЛГЭРЭНГҮЙ ТАЙЛАН (ОДТ-2)"
                subtitle={`Тайлант хугацаа: ${dateRange[0]} — ${dateRange[1]}`}
                rows={[
                  { label: "Борлуулалт, үйлчилгээний орлого", code: "4010", amount: t.orlogoDelgerengui.borluulaltOrlogo, bold: true },
                  { label: "Үйл ажиллагааны зардал", code: "5010", amount: -t.orlogoDelgerengui.uilAjillagaaZardal, indent: true },
                  { label: "Цалингийн зардал", code: "5110", amount: -t.orlogoDelgerengui.tsalinZardal, indent: true },
                  { label: "Ажил олгогчийн НДШ-ийн зардал", code: "5120", amount: -t.orlogoDelgerengui.ndshZardal, indent: true },
                  { label: "Нийт үйл ажиллагааны зардал", code: "", amount: -t.orlogoDelgerengui.niitZardal, bold: true },
                  { label: "Татвар төлөхийн өмнөх ашиг (алдагдал)", code: "", amount: t.orlogoDelgerengui.tatvariinUmnukhAshig, bold: true },
                  { label: "Орлогын албан татварын зардал", code: "5210", amount: -t.orlogoDelgerengui.orlogiinTatvar, indent: true },
                  { label: "ТАЙЛАНТ ҮЕИЙН ЦЭВЭР АШИГ (АЛДАГДАЛ)", code: "", amount: t.orlogoDelgerengui.tseverAshig, total: true },
                ]}
              />
            )}

            {activeTab === "mgt" && (
              <StatementTable
                title="МӨНГӨН ГҮЙЛГЭЭНИЙ ТАЙЛАН (МГТ-3)"
                subtitle={`Тайлант хугацаа: ${dateRange[0]} — ${dateRange[1]}`}
                rows={[
                  { section: "1. ҮНДСЭН ҮЙЛ АЖИЛЛАГААНЫ МӨНГӨН ГҮЙЛГЭЭ", code: "", amount: null },
                  { label: "Үндсэн үйл ажиллагааны мөнгөн орлого", code: "", amount: t.mungunGuilgee.undsenOrlogo, indent: true },
                  { label: "Үндсэн үйл ажиллагааны мөнгөн зарлага", code: "", amount: -t.mungunGuilgee.undsenZarlaga, indent: true },
                  { label: "Үндсэн үйл ажиллагааны цэвэр мөнгөн гүйлгээ", code: "", amount: t.mungunGuilgee.undsenTsever, bold: true },
                  { label: "2. ХӨРӨНГӨ ОРУУЛАЛТЫН ҮЙЛ АЖИЛЛАГААНЫ ЦЭВЭР МӨНГӨН ГҮЙЛГЭЭ", code: "1510", amount: t.mungunGuilgee.khurunguOruulalt, bold: true },
                  { label: "3. САНХҮҮГИЙН ҮЙЛ АЖИЛЛАГААНЫ ЦЭВЭР МӨНГӨН ГҮЙЛГЭЭ", code: "2510/3010", amount: t.mungunGuilgee.sankhuugiinUil, bold: true },
                  { label: "Тайлант үеийн цэвэр мөнгөн гүйлгээ", code: "", amount: t.mungunGuilgee.tseverMungunGuilgee, bold: true },
                  { label: "Мөнгөн хөрөнгийн эхний үлдэгдэл", code: "", amount: t.mungunGuilgee.ekhniiMungu },
                  { label: "МӨНГӨН ХӨРӨНГИЙН ЭЦСИЙН ҮЛДЭГДЭЛ", code: "1010+1020", amount: t.mungunGuilgee.etssiinMungu, total: true },
                ]}
              />
            )}

            {activeTab === "uut" && (
              <StatementTable
                title="ӨМЧИЙН ӨӨРЧЛӨЛТИЙН ТАЙЛАН (ӨӨТ-4)"
                subtitle={`Тайлант хугацаа: ${dateRange[0]} — ${dateRange[1]}`}
                rows={[
                  { label: "Эхний үлдэгдэл — Хувь нийлүүлсэн / Эздийн өмч", code: "3010", amount: t.umchiinUurchlult.ekhniiKhuviUmch },
                  { label: "Эхний үлдэгдэл — Хуримтлагдсан ашиг", code: "3410", amount: t.umchiinUurchlult.ekhniiKhurimtlagdsan },
                  { label: "Тайлант үеийн эхний нийт эздийн өмч", code: "", amount: t.umchiinUurchlult.ekhniiNiitUmch, bold: true },
                  { label: "Нэмж оруулсан / эхний үлдэгдлийн өөрчлөлт", code: "3010", amount: t.umchiinUurchlult.khugatsaaniiNemeltUmch, indent: true },
                  { label: "Тайлант үеийн цэвэр ашиг (алдагдал)", code: "", amount: t.umchiinUurchlult.tseverAshig, indent: true },
                  { label: "ТАЙЛАНТ ҮЕИЙН ЭЦСИЙН НИЙТ ЭЗДИЙН ӨМЧ", code: "", amount: t.umchiinUurchlult.etssiinNiitUmch, total: true },
                ]}
              />
            )}

            {activeTab === "tovchoo" && (
              <div className="overflow-x-auto">
                <h2 className="text-base font-bold text-[color:var(--panel-text)] mb-3">
                  Дансны товчоо ({dateRange[0]} — {dateRange[1]})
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
                      <tr key={r.dans} className="border-b border-[color:var(--ctl-border)]/50 hover:bg-[color:var(--surface-hover)]">
                        <td className="py-2 px-2 font-medium text-[color:var(--panel-text)]">
                          {r.dans} · {r.ner}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums">{formatNumber(r.ekhniiDebet, 2)}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{formatNumber(r.ekhniiKredit, 2)}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{formatNumber(r.guilgeeDebet, 2)}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{formatNumber(r.guilgeeKredit, 2)}</td>
                        <td className="py-2 px-2 text-right tabular-nums font-semibold">{formatNumber(r.etssiinDebet, 2)}</td>
                        <td className="py-2 px-2 text-right tabular-nums font-semibold">{formatNumber(r.etssiinKredit, 2)}</td>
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
                      <th className="py-2.5 px-2 text-right">Үйлдэл</th>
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
                              {m.debet > 0 ? formatNumber(m.debet, 2) : ""}
                            </td>
                            <td className="py-2 px-2 text-right tabular-nums">
                              {m.kredit > 0 ? formatNumber(m.kredit, 2) : ""}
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
          </>
        )}
      </section>

      {/* Гүйлгээ бүртгэх модал */}
      {modalOpen && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-2xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-5 shadow-2xl">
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
                    className="w-full rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3 py-2"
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
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Баримтын дугаар</label>
                    <input
                      required
                      value={form.barimtDugaar}
                      onChange={(e) => setForm({ ...form, barimtDugaar: e.target.value })}
                      placeholder="Жнь: Б-001"
                      className="w-full rounded-xl border border-[color:var(--ctl-border)] bg-transparent px-3 py-2"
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
                      className="w-full rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3 py-2"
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
                      className="w-full rounded-xl border border-[color:var(--ctl-border)] bg-transparent px-3 py-2"
                    />
                  </div>
                )}

                {showCash && (
                  <div>
                    <label className="block font-semibold mb-1">
                      {form.turul === "transfer" ? "Мөнгө гарах данс" : "Мөнгөн хөрөнгийн данс"}
                    </label>
                    <select
                      value={form.mungunDans}
                      onChange={(e) => setForm({ ...form, mungunDans: e.target.value })}
                      className="w-full rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3 py-2"
                    >
                      <option value="1020">1020 · Харилцах данс</option>
                      <option value="1010">1010 · Касс</option>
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
                      className="w-full rounded-xl border border-[color:var(--ctl-border)] bg-transparent px-3 py-2"
                    />
                  </div>
                  {showVat && (
                    <div>
                      <label className="block font-semibold mb-1">НӨАТ-ын горим</label>
                      <select
                        value={form.noatGorim}
                        onChange={(e) => setForm({ ...form, noatGorim: e.target.value })}
                        className="w-full rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3 py-2"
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

                <div>
                  <label className="block font-semibold mb-1">Гүйлгээний утга</label>
                  <input
                    value={form.tailbar}
                    onChange={(e) => setForm({ ...form, tailbar: e.target.value })}
                    placeholder="Тайлбар..."
                    className="w-full rounded-xl border border-[color:var(--ctl-border)] bg-transparent px-3 py-2"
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

function StatementTable({
  title,
  subtitle,
  badge,
  rows,
}: {
  title: string;
  subtitle: string;
  badge?: React.ReactNode;
  rows: {
    section?: string;
    label?: string;
    code: string;
    amount: number | null;
    indent?: boolean;
    bold?: boolean;
    total?: boolean;
  }[];
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-bold text-[color:var(--panel-text)]">{title}</h2>
          <p className="text-xs text-[color:var(--muted-text)]">{subtitle}</p>
        </div>
        {badge}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-[color:var(--ctl-border)] text-[color:var(--muted-text)]">
              <th className="py-2.5 px-3 text-left">Үзүүлэлт</th>
              <th className="py-2.5 px-3 text-center w-28">Дансны код</th>
              <th className="py-2.5 px-3 text-right w-44">Дүн (₮)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => {
              if (r.section) {
                return (
                  <tr key={idx} className="bg-black/[0.03] dark:bg-white/[0.04]">
                    <td colSpan={3} className="py-2 px-3 font-bold text-[color:var(--panel-text)]">
                      {r.section}
                    </td>
                  </tr>
                );
              }
              return (
                <tr
                  key={idx}
                  className={`border-b border-[color:var(--ctl-border)]/40 ${
                    r.total
                      ? "bg-emerald-500/10 font-bold text-[color:var(--panel-text)]"
                      : r.bold
                        ? "font-semibold text-[color:var(--panel-text)]"
                        : ""
                  }`}
                >
                  <td className={`py-2.5 px-3 ${r.indent ? "pl-7" : ""}`}>{r.label}</td>
                  <td className="py-2.5 px-3 text-center text-[color:var(--muted-text)]">{r.code}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {r.amount === null ? "" : formatNumber(r.amount, 2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
