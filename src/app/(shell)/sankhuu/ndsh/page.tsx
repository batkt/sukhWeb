"use client";

import React, { useCallback, useEffect, useState } from "react";
import * as XLSX from "xlsx";
import { Printer, ShieldCheck } from "lucide-react";
import ExcelButton from "@/components/ui/ExcelButton";
import { useBuilding } from "@/context/BuildingContext";
import { useAuth } from "@/lib/useAuth";
import uilchilgee from "@/lib/uilchilgee";
import { openErrorOverlay } from "@/components/ui/ErrorOverlay";
import formatNumber from "../../../../../tools/function/formatNumber";

interface Nd7Row {
  san: string;
  khulsSuuri: number;
  ajilOlgogchKhuvi: number;
  ajilOlgogchDun: number;
  ajiltanKhuvi: number;
  ajiltanDun: number;
  niitDun: number;
}

interface Nd8Row {
  dugaar: number;
  ovog: string;
  ner: string;
  register: string;
  albanTushaal: string;
  niitTsalin: number;
  ndshAjiltan: number;
  ndshAjilOlgogch: number;
  niitNdsh: number;
}

const mungu = (v: number) => `${formatNumber(v || 0, 0)} ₮`;

export default function NdshTailanPage() {
  const { token, ajiltan } = useAuth();
  const { selectedBuildingId } = useBuilding();

  const [sar, setSar] = useState(() => new Date().toISOString().slice(0, 7));
  const [tab, setTab] = useState<"nd7" | "nd8">("nd7");
  const [loading, setLoading] = useState(false);
  const [niit, setNiit] = useState({
    daatguulagchToo: 0,
    niitKhuls: 0,
    ajiltanNdsh: 0,
    baiguullagaNdsh: 0,
    niitNdsh: 0,
  });
  const [nd7, setNd7] = useState<Nd7Row[]>([]);
  const [nd8, setNd8] = useState<Nd8Row[]>([]);

  const barilgiinId =
    selectedBuildingId || ajiltan?.defaultBarilga || ajiltan?.barilguud?.[0] || "";

  const loadData = useCallback(async () => {
    if (!token || !barilgiinId) return;
    setLoading(true);
    try {
      const res = await uilchilgee(token).post("/sankhuu/ndsh/tailan", {
        barilgiinId,
        sar,
      });
      setNiit(
        res.data?.niit || {
          daatguulagchToo: 0,
          niitKhuls: 0,
          ajiltanNdsh: 0,
          baiguullagaNdsh: 0,
          niitNdsh: 0,
        },
      );
      setNd7(res.data?.nd7 || []);
      setNd8(res.data?.nd8 || []);
    } catch (err: any) {
      openErrorOverlay(err?.response?.data?.message || "НДШ тайлан татахад алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  }, [token, barilgiinId, sar]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    const s7 = [
      ["НД-7 МАЯГТ — НИЙГМИЙН ДААТГАЛЫН ШИМТГЭЛИЙН ТАЙЛАН", sar],
      ["Даатгалын сан", "Хөлсний суурь", "Байгууллага %", "Байгууллага дүн", "Ажилтан %", "Ажилтан дүн", "Нийт шимтгэл"],
      ...nd7.map((r) => [
        r.san,
        r.khulsSuuri,
        r.ajilOlgogchKhuvi,
        r.ajilOlgogchDun,
        r.ajiltanKhuvi,
        r.ajiltanDun,
        r.niitDun,
      ]),
    ];
    const s8 = [
      ["НД-8 МАЯГТ — ДААТГУУЛАГЧИЙН ЖАГСААЛТ", sar],
      ["№", "Овог", "Нэр", "Регистр", "Албан тушаал", "Хөдөлмөрийн хөлс", "Ажилтны НДШ", "Байгууллагын НДШ", "Нийт НДШ"],
      ...nd8.map((r) => [
        r.dugaar,
        r.ovog,
        r.ner,
        r.register,
        r.albanTushaal,
        r.niitTsalin,
        r.ndshAjiltan,
        r.ndshAjilOlgogch,
        r.niitNdsh,
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s7), "НД-7");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s8), "НД-8");
    XLSX.writeFile(wb, `NDSH_Tailan_${sar}.xlsx`);
  };

  return (
    <div className="space-y-4 pb-8">
      <section className="rounded-2xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-4 shadow-[var(--ctl-shadow)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[color:var(--panel-text)] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              Нийгмийн даатгалын тайлан (НД-7, НД-8)
            </h1>
            <p className="text-xs text-[color:var(--muted-text)] mt-0.5">
              Тухайн сарын цалин бодолтоос автоматаар үүснэ
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 no-print">
            <input
              type="month"
              value={sar}
              onChange={(e) => setSar(e.target.value)}
              className="rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3 py-2 text-xs"
            />
            <ExcelButton onClick={exportExcel} disabled={nd7.length === 0} />
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[color:var(--ctl-border)] px-3 py-2 text-xs font-medium hover:bg-[color:var(--surface-hover)]"
            >
              <Printer className="h-3.5 w-3.5" /> Хэвлэх
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-[color:var(--ctl-border)] p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Даатгуулагч</div>
            <div className="mt-1 text-base font-bold">{niit.daatguulagchToo} хүн</div>
          </div>
          <div className="rounded-xl border border-[color:var(--ctl-border)] p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Хөдөлмөрийн хөлс</div>
            <div className="mt-1 text-base font-bold tabular-nums">{mungu(niit.niitKhuls)}</div>
          </div>
          <div className="rounded-xl border border-[color:var(--ctl-border)] p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Ажилтны НДШ</div>
            <div className="mt-1 text-base font-bold tabular-nums">{mungu(niit.ajiltanNdsh)}</div>
          </div>
          <div className="rounded-xl border border-[color:var(--ctl-border)] p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Байгууллагын НДШ</div>
            <div className="mt-1 text-base font-bold tabular-nums">{mungu(niit.baiguullagaNdsh)}</div>
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Нийт төлөх НДШ</div>
            <div className="mt-1 text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {mungu(niit.niitNdsh)}
            </div>
          </div>
        </div>
      </section>

      <div className="flex gap-2 no-print">
        <button
          type="button"
          onClick={() => setTab("nd7")}
          className={`rounded-xl border px-4 py-2 text-xs font-semibold ${
            tab === "nd7"
              ? "border-emerald-600 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300"
              : "border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)]"
          }`}
        >
          НД-7 · Сангийн тайлан
        </button>
        <button
          type="button"
          onClick={() => setTab("nd8")}
          className={`rounded-xl border px-4 py-2 text-xs font-semibold ${
            tab === "nd8"
              ? "border-emerald-600 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300"
              : "border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)]"
          }`}
        >
          НД-8 · Даатгуулагчийн жагсаалт
        </button>
      </div>

      <section className="rounded-2xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-4 shadow-[var(--ctl-shadow)] overflow-x-auto">
        {loading ? (
          <div className="py-10 text-center text-xs text-[color:var(--muted-text)]">Уншиж байна...</div>
        ) : tab === "nd7" ? (
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-[color:var(--ctl-border)] text-[color:var(--muted-text)]">
                <th className="py-2.5 px-3 text-left">Даатгалын сан</th>
                <th className="py-2.5 px-3 text-right">Хөлсний суурь</th>
                <th className="py-2.5 px-3 text-right">Байгууллага (%)</th>
                <th className="py-2.5 px-3 text-right">Байгууллагын дүн</th>
                <th className="py-2.5 px-3 text-right">Ажилтан (%)</th>
                <th className="py-2.5 px-3 text-right">Ажилтны дүн</th>
                <th className="py-2.5 px-3 text-right">Нийт шимтгэл</th>
              </tr>
            </thead>
            <tbody>
              {nd7.map((r) => (
                <tr key={r.san} className="border-b border-[color:var(--ctl-border)]/40">
                  <td className="py-2.5 px-3 font-medium">{r.san}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{formatNumber(r.khulsSuuri, 0)}</td>
                  <td className="py-2.5 px-3 text-right">{r.ajilOlgogchKhuvi}%</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{formatNumber(r.ajilOlgogchDun, 0)}</td>
                  <td className="py-2.5 px-3 text-right">{r.ajiltanKhuvi}%</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{formatNumber(r.ajiltanDun, 0)}</td>
                  <td className="py-2.5 px-3 text-right font-semibold tabular-nums">{formatNumber(r.niitDun, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-[color:var(--ctl-border)] text-[color:var(--muted-text)]">
                <th className="py-2.5 px-3 text-left">№</th>
                <th className="py-2.5 px-3 text-left">Овог, Нэр</th>
                <th className="py-2.5 px-3 text-left">Регистр</th>
                <th className="py-2.5 px-3 text-left">Албан тушаал</th>
                <th className="py-2.5 px-3 text-right">Хөдөлмөрийн хөлс</th>
                <th className="py-2.5 px-3 text-right">Ажилтны НДШ</th>
                <th className="py-2.5 px-3 text-right">Байгууллагын НДШ</th>
                <th className="py-2.5 px-3 text-right">Нийт шимтгэл</th>
              </tr>
            </thead>
            <tbody>
              {nd8.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[color:var(--muted-text)]">
                    Тухайн сарын цалин бодолт олдсонгүй
                  </td>
                </tr>
              ) : (
                nd8.map((r) => (
                  <tr key={r.dugaar} className="border-b border-[color:var(--ctl-border)]/40">
                    <td className="py-2.5 px-3">{r.dugaar}</td>
                    <td className="py-2.5 px-3 font-medium">
                      {r.ovog} {r.ner}
                    </td>
                    <td className="py-2.5 px-3">{r.register || "-"}</td>
                    <td className="py-2.5 px-3">{r.albanTushaal || "-"}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{formatNumber(r.niitTsalin, 0)}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{formatNumber(r.ndshAjiltan, 0)}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{formatNumber(r.ndshAjilOlgogch, 0)}</td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums">{formatNumber(r.niitNdsh, 0)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
