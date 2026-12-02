"use client";

import React, { useCallback, useEffect, useState } from "react";
import * as XLSX from "xlsx";
import { FileText, Printer } from "lucide-react";
import ExcelButton from "@/components/ui/ExcelButton";
import { useBuilding } from "@/context/BuildingContext";
import { useAuth } from "@/lib/useAuth";
import uilchilgee from "@/lib/uilchilgee";
import { openErrorOverlay } from "@/components/ui/ErrorOverlay";
import formatNumber from "../../../../../tools/function/formatNumber";

interface HhoatRow {
  dugaar: number;
  ovog: string;
  ner: string;
  register: string;
  albanTushaal: string;
  niitOrlogo: number;
  ndshAjiltan: number;
  tatvarNogdokh: number;
  tootsoolsonTatvar: number;
  khungulult: number;
  suutgasanHhoat: number;
}

const mungu = (v: number) => `${formatNumber(v || 0, 0)} ₮`;

export default function HhoatTailanPage() {
  const { token, ajiltan } = useAuth();
  const { selectedBuildingId } = useBuilding();

  const [sar, setSar] = useState(() => new Date().toISOString().slice(0, 7));
  const [loading, setLoading] = useState(false);
  const [niit, setNiit] = useState({
    tatvarTulugchToo: 0,
    niitOrlogo: 0,
    ndshAjiltan: 0,
    tatvarNogdokh: 0,
    tootsoolsonTatvar: 0,
    khungulult: 0,
    suutgasanHhoat: 0,
  });
  const [jagsaalt, setJagsaalt] = useState<HhoatRow[]>([]);

  const barilgiinId =
    selectedBuildingId || ajiltan?.defaultBarilga || ajiltan?.barilguud?.[0] || "";

  const loadData = useCallback(async () => {
    if (!token || !barilgiinId) return;
    setLoading(true);
    try {
      const res = await uilchilgee(token).post("/sankhuu/hhoat/tailan", {
        barilgiinId,
        sar,
      });
      setNiit(
        res.data?.niit || {
          tatvarTulugchToo: 0,
          niitOrlogo: 0,
          ndshAjiltan: 0,
          tatvarNogdokh: 0,
          tootsoolsonTatvar: 0,
          khungulult: 0,
          suutgasanHhoat: 0,
        },
      );
      setJagsaalt(res.data?.jagsaalt || []);
    } catch (err: any) {
      openErrorOverlay(err?.response?.data?.message || "ХХОАТ тайлан татахад алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  }, [token, barilgiinId, sar]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    const rows = [
      ["ТТ-11 МАЯГТ — ХУВЬ ХҮНИЙ ОРЛОГЫН АЛБАН ТАТВАРЫН ТАЙЛАН", sar],
      [
        "№",
        "Овог",
        "Нэр",
        "Регистр",
        "Нийт орлого",
        "НДШ",
        "Татвар ногдох орлого",
        "Тооцоолсон ХХОАТ (10%)",
        "Хуулийн хөнгөлөлт",
        "Суутгасан ХХОАТ",
      ],
      ...jagsaalt.map((r) => [
        r.dugaar,
        r.ovog,
        r.ner,
        r.register,
        r.niitOrlogo,
        r.ndshAjiltan,
        r.tatvarNogdokh,
        r.tootsoolsonTatvar,
        r.khungulult,
        r.suutgasanHhoat,
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "ТТ-11 ХХОАТ");
    XLSX.writeFile(wb, `HHOAT_TT11_${sar}.xlsx`);
  };

  return (
    <div className="space-y-4 pb-8">
      <section className="rounded-2xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-4 shadow-[var(--ctl-shadow)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[color:var(--panel-text)] flex items-center gap-2">
              <FileText className="h-5 w-5 text-emerald-600" />
              ХОАТ-ын тайлан (ТТ-11)
            </h1>
            <p className="text-xs text-[color:var(--muted-text)] mt-0.5">
              Хувь хүний орлогын албан татварын суутган тооцооллын тайлан
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 no-print">
            <input
              type="month"
              value={sar}
              onChange={(e) => setSar(e.target.value)}
              className="rounded-xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] px-3 py-2 text-xs"
            />
            <ExcelButton onClick={exportExcel} disabled={jagsaalt.length === 0} />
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
            <div className="text-[11px] text-[color:var(--muted-text)]">Нийт орлого</div>
            <div className="mt-1 text-base font-bold tabular-nums">{mungu(niit.niitOrlogo)}</div>
          </div>
          <div className="rounded-xl border border-[color:var(--ctl-border)] p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Татвар ногдох</div>
            <div className="mt-1 text-base font-bold tabular-nums">{mungu(niit.tatvarNogdokh)}</div>
          </div>
          <div className="rounded-xl border border-[color:var(--ctl-border)] p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Тооцоолсон татвар</div>
            <div className="mt-1 text-base font-bold tabular-nums">{mungu(niit.tootsoolsonTatvar)}</div>
          </div>
          <div className="rounded-xl border border-[color:var(--ctl-border)] p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">ХХОАТ хөнгөлөлт</div>
            <div className="mt-1 text-base font-bold tabular-nums">{mungu(niit.khungulult)}</div>
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
            <div className="text-[11px] text-[color:var(--muted-text)]">Төлөх ХХОАТ</div>
            <div className="mt-1 text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {mungu(niit.suutgasanHhoat)}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[color:var(--ctl-border)] bg-[color:var(--surface-bg)] p-4 shadow-[var(--ctl-shadow)] overflow-x-auto">
        {loading ? (
          <div className="py-10 text-center text-xs text-[color:var(--muted-text)]">Уншиж байна...</div>
        ) : (
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-[color:var(--ctl-border)] text-[color:var(--muted-text)]">
                <th className="py-2.5 px-3 text-left">№</th>
                <th className="py-2.5 px-3 text-left">Овог, Нэр</th>
                <th className="py-2.5 px-3 text-left">Регистр</th>
                <th className="py-2.5 px-3 text-right">Нийт орлого</th>
                <th className="py-2.5 px-3 text-right">НДШ</th>
                <th className="py-2.5 px-3 text-right">Татвар ногдох</th>
                <th className="py-2.5 px-3 text-right">Тооцоолсон татвар</th>
                <th className="py-2.5 px-3 text-right">Хөнгөлөлт</th>
                <th className="py-2.5 px-3 text-right">Суутгасан ХХОАТ</th>
              </tr>
            </thead>
            <tbody>
              {jagsaalt.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-[color:var(--muted-text)]">
                    Тухайн сарын цалин бодолт олдсонгүй
                  </td>
                </tr>
              ) : (
                jagsaalt.map((r) => (
                  <tr key={r.dugaar} className="border-b border-[color:var(--ctl-border)]/40">
                    <td className="py-2.5 px-3">{r.dugaar}</td>
                    <td className="py-2.5 px-3 font-medium">
                      {r.ovog} {r.ner}
                    </td>
                    <td className="py-2.5 px-3">{r.register || "-"}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{formatNumber(r.niitOrlogo, 0)}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{formatNumber(r.ndshAjiltan, 0)}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{formatNumber(r.tatvarNogdokh, 0)}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{formatNumber(r.tootsoolsonTatvar, 0)}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{formatNumber(r.khungulult, 0)}</td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums text-emerald-600">
                      {formatNumber(r.suutgasanHhoat, 0)}
                    </td>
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
