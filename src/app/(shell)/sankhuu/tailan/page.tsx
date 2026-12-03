"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FileSpreadsheet, Printer, RefreshCw } from "lucide-react";
import ExcelButton from "@/components/ui/ExcelButton";
import { useBuilding } from "@/context/BuildingContext";
import { useAuth } from "@/lib/useAuth";
import uilchilgee from "@/lib/uilchilgee";
import { openErrorOverlay } from "@/components/ui/ErrorOverlay";
import formatNumber from "../../../../../tools/function/formatNumber";
import { SUKH_TABS, SukhTabKey, SukhTailanView, TovchooMur } from "./SukhTailanView";
import { useTulburFooterTotals } from "@/lib/useTulburFooterTotals";

interface SankhuuTailanResponse {
  baiguullaga?: { ner: string; register: string; barilgaNer: string };
  dansniiTovchoo?: TovchooMur[];
  tailan4: any;
}

const mungu = (v: number) => `${formatNumber(v || 0, 2)} ₮`;

const aldaaZurvas = (err: any, fallback: string) =>
  err?.response?.data?.message || err?.response?.data?.aldaa || err?.message || fallback;

export default function Sankhuu4TailanPage() {
  const { token, ajiltan } = useAuth();
  const { selectedBuildingId } = useBuilding();

  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const dateRange = useMemo<[string, string]>(
    () => [`${selectedYear}-01-01`, `${selectedYear}-12-31`],
    [selectedYear],
  );
  const yearOptions = useMemo(
    () => Array.from({ length: 6 }, (_, i) => currentYear + 1 - i),
    [currentYear],
  );
  const [oroltsuulakhSukh, setOroltsuulakhSukh] = useState(true);
  const [activeTab, setActiveTab] = useState<SukhTabKey>("sbt");
  const [data, setData] = useState<SankhuuTailanResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const sukhExporterRef = useRef<(() => void) | null>(null);

  const barilgiinId =
    selectedBuildingId || ajiltan?.defaultBarilga || ajiltan?.barilguud?.[0] || "";

  const tulburTotals = useTulburFooterTotals(
    token || null,
    ajiltan?.baiguullagiinId || null,
    barilgiinId || undefined,
    dateRange[0],
    dateRange[1],
  );

  const residentSummary = useMemo(
    () => ({
      ekhniiAvlaga: tulburTotals.totalEkhniiUldegdel || 0,
      etssiinAvlaga: tulburTotals.totalUldegdel || 0,
      niitTulukh: tulburTotals.totalBilled || 0,
      niitTulsun: tulburTotals.totalPaid || 0,
    }),
    [
      tulburTotals.totalEkhniiUldegdel,
      tulburTotals.totalUldegdel,
      tulburTotals.totalBilled,
      tulburTotals.totalPaid,
    ],
  );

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

  const t = data?.tailan4;

  return (
    <div className="space-y-4 pb-8">
      {/* Толгой ба шүүлтүүр */}
      <section className="rounded-2xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-4 shadow-[var(--ctl-shadow)] no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[color:var(--panel-text)] flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
              СӨХ-ийн санхүүгийн тайлан
            </h1>
            <p className="text-xs text-[color:var(--muted-text)] mt-0.5">
              Санхүүгийн байдал · Орлого, үр дүн · Мөнгөн гүйлгээ · Цэвэр хөрөнгө · Тодруулга
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Тайлант жил"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="h-9 rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3 text-xs font-semibold text-[color:var(--panel-text)]"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y} он
                </option>
              ))}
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
            <ExcelButton
              onClick={() => sukhExporterRef.current?.()}
              disabled={!data || loading}
            />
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
              value={mungu(t.sankhuuBaidal?.etssiin?.mungu || 0)}
              accent="emerald"
            />
            <SummaryCard
              title="Оршин суугчдын авлага"
              value={mungu(residentSummary.etssiinAvlaga)}
            />
            <SummaryCard
              title="Нийт өр төлбөр"
              value={mungu(t.sankhuuBaidal?.etssiin?.niitUrTulbur || 0)}
            />
            <SummaryCard
              title="Тайлант үеийн орлого"
              value={mungu(residentSummary.niitTulukh)}
            />
            <SummaryCard
              title="Оршин суугчдаас төлсөн"
              value={mungu(residentSummary.niitTulsun)}
              accent="emerald"
            />
          </div>
        )}
      </section>

      {/* Табууд */}
      <div className="flex flex-wrap gap-2 no-print">
        {SUKH_TABS.map((tab) => {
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
          <SukhTailanView
            activeTab={activeTab}
            tailan4={t}
            dansniiTovchoo={data?.dansniiTovchoo}
            residentSummary={residentSummary}
            org={data?.baiguullaga}
            dateRange={dateRange}
            registerExporter={(fn) => {
              sukhExporterRef.current = fn;
            }}
          />
        )}
      </section>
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
      ? "border-emerald-500/30 bg-emerald-500/5"
      : accent === "rose"
        ? "border-rose-500/30 bg-rose-500/5"
        : "border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)]";
  return (
    <div className={`rounded-xl border p-3 ${bg}`}>
      <div className="text-[11px] text-[color:var(--muted-text)]">{title}</div>
      <div className="mt-1 text-base font-bold text-[color:var(--panel-text)] tabular-nums">
        {value}
      </div>
    </div>
  );
}
