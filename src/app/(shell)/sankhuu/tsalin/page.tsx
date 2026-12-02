"use client";

import React, { useCallback, useEffect, useState } from "react";
import * as XLSX from "xlsx";
import { Calculator, CheckCircle2, Plus, Save, Trash2 } from "lucide-react";
import ExcelButton from "@/components/ui/ExcelButton";
import { useBuilding } from "@/context/BuildingContext";
import { useAuth } from "@/lib/useAuth";
import uilchilgee from "@/lib/uilchilgee";
import { openErrorOverlay } from "@/components/ui/ErrorOverlay";
import { openSuccessOverlay } from "@/components/ui/SuccessOverlay";
import formatNumber from "../../../../../tools/function/formatNumber";

interface TsalinMur {
  ajiltniiId?: string;
  ovog: string;
  ner: string;
  register: string;
  albanTushaal: string;
  undsenTsalin: number;
  niitAjliinUdur: number;
  ajillasanUdur: number;
  nemegdel: number;
  shagnal: number;
  amraltUvchtei: number;
  niitTsalin: number;
  ndshAjiltan: number;
  ndshAjilOlgogch: number;
  tatvarNogdokh: number;
  hhoat: number;
  hhoatKhungulult: number;
  busadSuutgal: number;
  gartOlgokh: number;
}

interface TsalinTokhirgoo {
  ndshAjiltanKhuvi: number;
  ndshAjilOlgogchKhuvi: number;
  hhoatKhuvi: number;
  khhdh: number;
}

const calcKhungulult = (tatvarNogdokh: number) => {
  if (tatvarNogdokh <= 0) return 0;
  if (tatvarNogdokh <= 500000) return 20000;
  if (tatvarNogdokh <= 1000000) return 18000;
  if (tatvarNogdokh <= 1500000) return 16000;
  if (tatvarNogdokh <= 2000000) return 14000;
  if (tatvarNogdokh <= 2500000) return 12000;
  if (tatvarNogdokh <= 3000000) return 10000;
  return 0;
};

function recalcRow(r: TsalinMur, cfg: TsalinTokhirgoo): TsalinMur {
  const daysTotal = Math.max(1, Number(r.niitAjliinUdur || 21));
  const daysWorked = Math.max(0, Number(r.ajillasanUdur ?? daysTotal));
  const base = Math.round((Number(r.undsenTsalin || 0) * daysWorked) / daysTotal);
  const niitTsalin =
    base +
    Number(r.nemegdel || 0) +
    Number(r.shagnal || 0) +
    Number(r.amraltUvchtei || 0);
  const ndshSuuri = Math.min(niitTsalin, Number(cfg.khhdh || 792000) * 10);
  const ndshAjiltan = Math.round((ndshSuuri * Number(cfg.ndshAjiltanKhuvi || 11.5)) / 100);
  const ndshAjilOlgogch = Math.round((ndshSuuri * Number(cfg.ndshAjilOlgogchKhuvi || 12.5)) / 100);
  const tatvarNogdokh = Math.max(0, niitTsalin - ndshAjiltan);
  const rawHhoat = Math.round((tatvarNogdokh * Number(cfg.hhoatKhuvi || 10)) / 100);
  const hhoatKhungulult = Math.min(rawHhoat, calcKhungulult(tatvarNogdokh));
  const hhoat = Math.max(0, rawHhoat - hhoatKhungulult);
  const gartOlgokh = tatvarNogdokh - hhoat - Number(r.busadSuutgal || 0);
  return {
    ...r,
    niitTsalin,
    ndshAjiltan,
    ndshAjilOlgogch,
    tatvarNogdokh,
    hhoatKhungulult,
    hhoat,
    gartOlgokh,
  };
}

const mungu = (v: number) => `${formatNumber(v || 0, 0)} ₮`;

export default function TsalinBodoltPage() {
  const { token, ajiltan } = useAuth();
  const { selectedBuildingId } = useBuilding();

  const [sar, setSar] = useState(() => new Date().toISOString().slice(0, 7));
  const [tuluv, setTuluv] = useState<"noogduulalt" | "batalsan">("noogduulalt");
  const [mur, setMur] = useState<TsalinMur[]>([]);
  const [tokhirgoo, setTokhirgoo] = useState<TsalinTokhirgoo>({
    ndshAjiltanKhuvi: 11.5,
    ndshAjilOlgogchKhuvi: 12.5,
    hhoatKhuvi: 10,
    khhdh: 792000,
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const barilgiinId =
    selectedBuildingId || ajiltan?.defaultBarilga || ajiltan?.barilguud?.[0] || "";

  const loadData = useCallback(async () => {
    if (!token || !barilgiinId) return;
    setLoading(true);
    try {
      const res = await uilchilgee(token).post("/sankhuu/tsalin/avya", {
        barilgiinId,
        sar,
      });
      const doc = res.data?.result;
      if (doc) {
        const cfg = doc.tokhirgoo || {
          ndshAjiltanKhuvi: 11.5,
          ndshAjilOlgogchKhuvi: 12.5,
          hhoatKhuvi: 10,
          khhdh: 792000,
        };
        setTokhirgoo(cfg);
        setTuluv(doc.tuluv || "noogduulalt");
        setMur((doc.ajilchdiinMur || []).map((r: TsalinMur) => recalcRow(r, cfg)));
      }
    } catch (err: any) {
      openErrorOverlay(err?.response?.data?.message || "Цалингийн мэдээлэл татахад алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  }, [token, barilgiinId, sar]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateRow = (idx: number, patch: Partial<TsalinMur>) => {
    setMur((prev) =>
      prev.map((r, i) => (i === idx ? recalcRow({ ...r, ...patch }, tokhirgoo) : r)),
    );
  };

  const addEmptyRow = () => {
    setMur((prev) => [
      ...prev,
      recalcRow(
        {
          ovog: "",
          ner: "Шинэ ажилтан",
          register: "",
          albanTushaal: "",
          undsenTsalin: 1500000,
          niitAjliinUdur: 21,
          ajillasanUdur: 21,
          nemegdel: 0,
          shagnal: 0,
          amraltUvchtei: 0,
          niitTsalin: 0,
          ndshAjiltan: 0,
          ndshAjilOlgogch: 0,
          tatvarNogdokh: 0,
          hhoat: 0,
          hhoatKhungulult: 0,
          busadSuutgal: 0,
          gartOlgokh: 0,
        },
        tokhirgoo,
      ),
    ]);
  };

  const handleSave = async () => {
    if (!token || !barilgiinId) return;
    setSaving(true);
    try {
      const res = await uilchilgee(token).post("/sankhuu/tsalin/khadgalakh", {
        barilgiinId,
        sar,
        ajilchdiinMur: mur,
        tokhirgoo,
      });
      if (res.data?.result) {
        setMur(res.data.result.ajilchdiinMur || []);
        setTuluv(res.data.result.tuluv || "noogduulalt");
      }
      openSuccessOverlay("Цалингийн хүснэгт хадгалагдлаа");
    } catch (err: any) {
      openErrorOverlay(err?.response?.data?.message || "Хадгалахад алдаа гарлаа");
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async () => {
    if (!token || !barilgiinId) return;
    setSaving(true);
    try {
      await uilchilgee(token).post("/sankhuu/tsalin/khadgalakh", {
        barilgiinId,
        sar,
        ajilchdiinMur: mur,
        tokhirgoo,
      });
      const res = await uilchilgee(token).post("/sankhuu/tsalin/batlakh", {
        barilgiinId,
        sar,
      });
      setTuluv(res.data?.result?.tuluv || "batalsan");
      openSuccessOverlay("Цалин баталгаажиж, Ерөнхий журналд бичигдлээ");
    } catch (err: any) {
      openErrorOverlay(err?.response?.data?.message || "Баталгаажуулахад алдаа гарлаа");
    } finally {
      setSaving(false);
    }
  };

  const totals = mur.reduce(
    (acc, r) => {
      acc.niitTsalin += r.niitTsalin || 0;
      acc.ndshAjiltan += r.ndshAjiltan || 0;
      acc.ndshAjilOlgogch += r.ndshAjilOlgogch || 0;
      acc.hhoat += r.hhoat || 0;
      acc.gartOlgokh += r.gartOlgokh || 0;
      return acc;
    },
    { niitTsalin: 0, ndshAjiltan: 0, ndshAjilOlgogch: 0, hhoat: 0, gartOlgokh: 0 },
  );

  const exportExcel = () => {
    const rows = [
      [
        "№",
        "Овог",
        "Нэр",
        "Регистр",
        "Албан тушаал",
        "Үндсэн цалин",
        "Ажилласан өдөр",
        "Нэмэгдэл",
        "Шагнал",
        "Нийт цалин",
        "Ажилтны НДШ",
        "Татвар ногдох",
        "ХХОАТ хөнгөлөлт",
        "ХХОАТ",
        "Бусад суутгал",
        "Гарт олгох",
        "Ажил олгогчийн НДШ",
      ],
      ...mur.map((r, i) => [
        i + 1,
        r.ovog,
        r.ner,
        r.register,
        r.albanTushaal,
        r.undsenTsalin,
        r.ajillasanUdur,
        r.nemegdel,
        r.shagnal,
        r.niitTsalin,
        r.ndshAjiltan,
        r.tatvarNogdokh,
        r.hhoatKhungulult,
        r.hhoat,
        r.busadSuutgal,
        r.gartOlgokh,
        r.ndshAjilOlgogch,
      ]),
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), `Tsalin_${sar}`);
    XLSX.writeFile(wb, `Tsalin_Bodolt_${sar}.xlsx`);
  };

  return (
    <div className="space-y-4 pb-8">
      <section className="rounded-2xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-4 shadow-[var(--ctl-shadow)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[color:var(--panel-text)] flex items-center gap-2">
              <Calculator className="h-5 w-5 text-emerald-600" />
              Цалин бодолт
              {tuluv === "batalsan" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-600">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Баталгаажсан
                </span>
              )}
            </h1>
            <p className="text-xs text-[color:var(--muted-text)] mt-0.5">
              Ажилтны НДШ {tokhirgoo.ndshAjiltanKhuvi}% · Ажил олгогч {tokhirgoo.ndshAjilOlgogchKhuvi}% · ХХОАТ {tokhirgoo.hhoatKhuvi}%
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              value={sar}
              onChange={(e) => setSar(e.target.value)}
              className="rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={addEmptyRow}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[color:var(--ctl-border)] px-3 py-2 text-xs font-medium hover:bg-[color:var(--surface-hover)]"
            >
              <Plus className="h-3.5 w-3.5" /> Ажилтан нэмэх
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" /> Хадгалах
            </button>
            <button
              type="button"
              onClick={handleApprove}
              disabled={saving || loading || mur.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Батлах & Журналд бичих
            </button>
            <ExcelButton onClick={exportExcel} disabled={mur.length === 0} />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-[color:var(--ctl-border)] p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Нийт бодогдсон цалин</div>
            <div className="mt-1 text-base font-bold tabular-nums">{mungu(totals.niitTsalin)}</div>
          </div>
          <div className="rounded-xl border border-[color:var(--ctl-border)] p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Ажилтны НДШ</div>
            <div className="mt-1 text-base font-bold tabular-nums">{mungu(totals.ndshAjiltan)}</div>
          </div>
          <div className="rounded-xl border border-[color:var(--ctl-border)] p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Ажил олгогчийн НДШ</div>
            <div className="mt-1 text-base font-bold tabular-nums">{mungu(totals.ndshAjilOlgogch)}</div>
          </div>
          <div className="rounded-xl border border-[color:var(--ctl-border)] p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Суутгасан ХХОАТ</div>
            <div className="mt-1 text-base font-bold tabular-nums">{mungu(totals.hhoat)}</div>
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Нийт гарт олгох</div>
            <div className="mt-1 text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {mungu(totals.gartOlgokh)}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-4 shadow-[var(--ctl-shadow)] overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[1100px]">
          <thead>
            <tr className="border-b border-[color:var(--ctl-border)] text-[color:var(--muted-text)]">
              <th className="py-2 px-2 text-left">Ажилтан</th>
              <th className="py-2 px-2 text-left">Регистр</th>
              <th className="py-2 px-2 text-right">Үндсэн цалин</th>
              <th className="py-2 px-2 text-center">Аж/өдөр</th>
              <th className="py-2 px-2 text-right">Нэмэгдэл</th>
              <th className="py-2 px-2 text-right">Шагнал</th>
              <th className="py-2 px-2 text-right">Нийт цалин</th>
              <th className="py-2 px-2 text-right">НДШ (Аж)</th>
              <th className="py-2 px-2 text-right">ХХОАТ</th>
              <th className="py-2 px-2 text-right">Суутгал</th>
              <th className="py-2 px-2 text-right">Гарт олгох</th>
              <th className="py-2 px-2 text-right">НДШ (Байг)</th>
              <th className="py-2 px-2 text-center"></th>
            </tr>
          </thead>
          <tbody>
            {mur.length === 0 ? (
              <tr>
                <td colSpan={13} className="py-10 text-center text-[color:var(--muted-text)]">
                  {loading ? "Уншиж байна..." : "Ажилтан байхгүй байна. «Ажилтан нэмэх» дарна уу."}
                </td>
              </tr>
            ) : (
              mur.map((r, i) => (
                <tr key={i} className="border-b border-[color:var(--ctl-border)]/40">
                  <td className="py-1.5 px-2">
                    <input
                      value={r.ner}
                      onChange={(e) => updateRow(i, { ner: e.target.value })}
                      className="w-32 rounded-lg border border-[color:var(--ctl-border)] bg-transparent px-2 py-1"
                    />
                  </td>
                  <td className="py-1.5 px-2">
                    <input
                      value={r.register}
                      onChange={(e) => updateRow(i, { register: e.target.value })}
                      placeholder="РД"
                      className="w-24 rounded-lg border border-[color:var(--ctl-border)] bg-transparent px-2 py-1"
                    />
                  </td>
                  <td className="py-1.5 px-2 text-right">
                    <input
                      type="number"
                      value={r.undsenTsalin}
                      onChange={(e) => updateRow(i, { undsenTsalin: Number(e.target.value || 0) })}
                      className="w-24 rounded-lg border border-[color:var(--ctl-border)] bg-transparent px-2 py-1 text-right tabular-nums"
                    />
                  </td>
                  <td className="py-1.5 px-2 text-center">
                    <input
                      type="number"
                      value={r.ajillasanUdur}
                      onChange={(e) => updateRow(i, { ajillasanUdur: Number(e.target.value || 0) })}
                      className="w-14 rounded-lg border border-[color:var(--ctl-border)] bg-transparent px-1.5 py-1 text-center tabular-nums"
                    />
                  </td>
                  <td className="py-1.5 px-2 text-right">
                    <input
                      type="number"
                      value={r.nemegdel}
                      onChange={(e) => updateRow(i, { nemegdel: Number(e.target.value || 0) })}
                      className="w-20 rounded-lg border border-[color:var(--ctl-border)] bg-transparent px-2 py-1 text-right tabular-nums"
                    />
                  </td>
                  <td className="py-1.5 px-2 text-right">
                    <input
                      type="number"
                      value={r.shagnal}
                      onChange={(e) => updateRow(i, { shagnal: Number(e.target.value || 0) })}
                      className="w-20 rounded-lg border border-[color:var(--ctl-border)] bg-transparent px-2 py-1 text-right tabular-nums"
                    />
                  </td>
                  <td className="py-1.5 px-2 text-right font-semibold tabular-nums">
                    {formatNumber(r.niitTsalin, 0)}
                  </td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    {formatNumber(r.ndshAjiltan, 0)}
                  </td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    {formatNumber(r.hhoat, 0)}
                  </td>
                  <td className="py-1.5 px-2 text-right">
                    <input
                      type="number"
                      value={r.busadSuutgal}
                      onChange={(e) => updateRow(i, { busadSuutgal: Number(e.target.value || 0) })}
                      className="w-20 rounded-lg border border-[color:var(--ctl-border)] bg-transparent px-2 py-1 text-right tabular-nums"
                    />
                  </td>
                  <td className="py-1.5 px-2 text-right font-bold text-emerald-600 tabular-nums">
                    {formatNumber(r.gartOlgokh, 0)}
                  </td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    {formatNumber(r.ndshAjilOlgogch, 0)}
                  </td>
                  <td className="py-1.5 px-2 text-center">
                    <button
                      type="button"
                      onClick={() => setMur((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-rose-500 hover:text-rose-700 p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
