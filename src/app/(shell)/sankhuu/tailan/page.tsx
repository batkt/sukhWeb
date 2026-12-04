"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Printer, RefreshCw } from "lucide-react";
import ExcelButton from "@/components/ui/ExcelButton";
import { useBuilding } from "@/context/BuildingContext";
import { useAuth } from "@/lib/useAuth";
import uilchilgee from "@/lib/uilchilgee";
import { openErrorOverlay } from "@/components/ui/ErrorOverlay";
import formatNumber from "../../../../../tools/function/formatNumber";
import { SUKH_TABS, SukhTabKey, SukhTailanView } from "./SukhTailanView";
import { useTulburFooterTotals } from "@/lib/useTulburFooterTotals";

interface SankhuuTailanResponse {
  baiguullaga?: { ner: string; register: string; barilgaNer: string };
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
      {/* 5 карт — shilenDans хэв маягаар */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5 no-print">
        <SummaryCard
          title="Мөнгөн хөрөнгө"
          value={loading ? "…" : mungu(t?.sankhuuBaidal?.etssiin?.mungu || 0)}
          tone="success"
        />
        <SummaryCard
          title="Оршин суугчдын авлага"
          value={loading ? "…" : mungu(residentSummary.etssiinAvlaga)}
        />
        <SummaryCard
          title="Нийт өр төлбөр"
          value={loading ? "…" : mungu(t?.sankhuuBaidal?.etssiin?.niitUrTulbur || 0)}
        />
        <SummaryCard
          title="Тайлант үеийн орлого"
          value={loading ? "…" : mungu(residentSummary.niitTulukh)}
        />
        <SummaryCard
          title="Оршин суугчдаас төлсөн"
          value={loading ? "…" : mungu(residentSummary.niitTulsun)}
          tone="success"
        />
      </div>

      {/* Үндсэн хэсэг */}
      <section className="rounded-2xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-4 shadow-[var(--ctl-shadow)]">
        {/* Хэрэгслийн мөр */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 no-print">
          <div className="flex flex-wrap items-center gap-1.5">
            {SUKH_TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition ${
                    active
                      ? "border-theme bg-theme text-white shadow-sm"
                      : "border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] text-[color:var(--panel-text)] hover:bg-[color:var(--surface-hover)]"
                  }`}
                >
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-[color:var(--surface-hover)] text-[color:var(--muted-text)]"
                    }`}
                  >
                    {tab.code}
                  </span>
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
            <select
              aria-label="Тайлант жил"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="h-9 rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3 text-xs font-medium text-[color:var(--panel-text)] focus:border-theme focus:outline-none focus:ring-2 focus:ring-theme/20"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y} он
                </option>
              ))}
            </select>

            <label className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3 text-xs text-[color:var(--panel-text)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={oroltsuulakhSukh}
                onChange={(e) => setOroltsuulakhSukh(e.target.checked)}
                className="accent-theme"
              />
              СӨХ гүйлгээ оруулах
            </label>

            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="btn-minimal flex h-9 items-center gap-1.5 px-3 text-[12px]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} strokeWidth={1.75} />
              Шинэчлэх
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="btn-minimal flex h-9 items-center gap-1.5 px-3 text-[12px]"
            >
              <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
              Хэвлэх
            </button>

            <ExcelButton
              onClick={() => sukhExporterRef.current?.()}
              disabled={!data || loading}
            />
          </div>
        </div>

        {!t ? (
          <div className="py-12 text-center text-sm text-[color:var(--muted-text)]">
            {loading ? "Уншиж байна..." : "Өгөгдөл олдсонгүй"}
          </div>
        ) : (
          <SukhTailanView
            activeTab={activeTab}
            tailan4={t}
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
  tone,
}: {
  title: string;
  value: string;
  tone?: "success" | "danger";
}) {
  const valueCls =
    tone === "success"
      ? "text-success"
      : tone === "danger"
        ? "text-danger"
        : "text-[color:var(--panel-text)]";
  return (
    <div className="rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3.5 py-2.5 text-left shadow-sm">
      <div className="text-xs font-medium text-[color:var(--muted-text)]">{title}</div>
      <div className={`mt-1 text-lg sm:text-xl font-bold leading-tight tabular-nums ${valueCls}`}>
        {value}
      </div>
    </div>
  );
}
