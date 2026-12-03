"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  ArrowLeftRight,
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
  ekhUusver: string;
  uldegdel?: number;
  niitDun?: number;
  mur: JournalMurItem[];
}

interface GuilgeeDataResponse {
  dansuud: Record<string, DansMeta>;
  journal: JournalEntry[];
  neeltteiAvlaga: JournalEntry[];
  neeltteiUglug: JournalEntry[];
}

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

export default function SankhuuGuilgeePage() {
  const { token, ajiltan } = useAuth();
  const { selectedBuildingId } = useBuilding();

  const [dateRange, setDateRange] = useState<[string, string]>(() => getDefaultDateRange());
  const [oroltsuulakhSukh, setOroltsuulakhSukh] = useState(true);
  const [ekhFilter, setEkhFilter] = useState<"all" | "manual" | "sukh" | "tsalin">("all");
  const [data, setData] = useState<GuilgeeDataResponse | null>(null);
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
      openErrorOverlay(aldaaZurvas(err, "Гүйлгээний мэдээлэл татахад алдаа гарлаа"));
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

  const filteredJournal = useMemo(() => {
    if (!data?.journal) return [];
    if (ekhFilter === "all") return data.journal;
    return data.journal.filter((entry) => entry.ekhUusver === ekhFilter);
  }, [data, ekhFilter]);

  const totals = useMemo(() => {
    let niitDt = 0;
    let niitKt = 0;
    let garBichilt = 0;
    for (const entry of filteredJournal) {
      if (entry.ekhUusver === "manual") garBichilt += 1;
      for (const m of entry.mur) {
        niitDt += Number(m.debet || 0);
        niitKt += Number(m.kredit || 0);
      }
    }
    return { niitDt, niitKt, garBichilt };
  }, [filteredJournal]);

  const exportExcel = () => {
    if (!data) return;
    const wb = XLSX.utils.book_new();
    const rows = [
      ["Огноо", "Баримт", "Харилцагч", "Данс", "Дебет", "Кредит", "Утга", "Эх үүсвэр"],
      ...filteredJournal.flatMap((entry) =>
        entry.mur.map((m, idx) => [
          idx === 0 ? String(entry.ognoo).slice(0, 10) : "",
          idx === 0 ? entry.barimtDugaar : "",
          idx === 0 ? entry.khariltsagch : "",
          `${m.dans} · ${m.ner}`,
          m.debet || 0,
          m.kredit || 0,
          idx === 0 ? entry.tailbar : "",
          idx === 0
            ? entry.ekhUusver === "sukh"
              ? "СӨХ"
              : entry.ekhUusver === "tsalin"
                ? "Цалин"
                : "Гар"
            : "",
        ]),
      ),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "Ерөнхий журнал");
    XLSX.writeFile(wb, `Sankhuu_Guilgee_${dateRange[0]}_${dateRange[1]}.xlsx`);
  };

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
              <ArrowLeftRight className="h-5 w-5 text-emerald-600" />
              Гүйлгээ ба Ерөнхий журнал
            </h1>
            <p className="text-xs text-[color:var(--muted-text)] mt-0.5">
              Журналын гүйлгээ бүртгэх, шүүх, хянах
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <FilterDatePicker
              id="sankhuu-guilgee-date"
              value={dateRange}
              onChange={(_d, mur) =>
                setDateRange(mur?.[0] && mur?.[1] ? [mur[0], mur[1]] : getDefaultDateRange())
              }
              placeholder="Огноо сонгох"
              className="w-full sm:w-[230px]"
            />
            <select
              value={ekhFilter}
              onChange={(e) => setEkhFilter(e.target.value as any)}
              className="h-9 rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3 text-xs font-medium text-[color:var(--panel-text)]"
            >
              <option value="all">Бүх эх үүсвэр</option>
              <option value="manual">Гар бичилт</option>
              <option value="sukh">СӨХ</option>
              <option value="tsalin">Цалин</option>
            </select>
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

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Нийт бичилт</div>
            <div className="mt-1 text-base font-bold text-[color:var(--panel-text)] tabular-nums">
              {filteredJournal.length}
            </div>
          </div>
          <div className="rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Гар бичилт</div>
            <div className="mt-1 text-base font-bold text-[color:var(--panel-text)] tabular-nums">
              {totals.garBichilt}
            </div>
          </div>
          <div className="rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Нийт Дебет</div>
            <div className="mt-1 text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {mungu(totals.niitDt)}
            </div>
          </div>
          <div className="rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Нийт Кредит</div>
            <div className="mt-1 text-base font-bold text-[color:var(--panel-text)] tabular-nums">
              {mungu(totals.niitKt)}
            </div>
          </div>
        </div>
      </section>

      {/* Журналын хүснэгт */}
      <section className="rounded-2xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-5 shadow-[var(--ctl-shadow)]">
        {loading && !data ? (
          <div className="py-16 text-center text-sm text-[color:var(--muted-text)]">
            Гүйлгээний мэдээлэл ачаалж байна...
          </div>
        ) : !data ? (
          <div className="py-16 text-center text-sm text-[color:var(--muted-text)]">
            Барилга сонгоно уу.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <h2 className="text-base font-bold text-[color:var(--panel-text)] mb-3">
              Ерөнхий журнал ({filteredJournal.length} бичилт)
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
                  <th className="py-2.5 px-2 text-right no-print"></th>
                </tr>
              </thead>
              <tbody>
                {filteredJournal.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-[color:var(--muted-text)]">
                      Сонгосон хугацаанд гүйлгээ алга
                    </td>
                  </tr>
                ) : (
                  filteredJournal.flatMap((entry) =>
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
                              {entry.ekhUusver === "sukh"
                                ? "СӨХ"
                                : entry.ekhUusver === "tsalin"
                                  ? "Цалин"
                                  : "Гар"}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-right no-print">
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
