"use client";

import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import formatNumber from "../../../../../tools/function/formatNumber";
import type { ResidentSummary } from "./SukhTailanView";

export type KhuvKhunTabKey = "sbt" | "odt" | "mgt" | "todruulga";

export const KHUV_KHUN_TABS: { key: KhuvKhunTabKey; label: string; code: string }[] = [
  { key: "sbt", label: "Хөрөнгө, өр төлбөрийн тайлан", code: "ХӨТ" },
  { key: "odt", label: "Орлого, зарлагын тайлан", code: "ОЗТ" },
  { key: "mgt", label: "Мөнгөн гүйлгээний тайлан", code: "МГТ" },
  { key: "todruulga", label: "Тодруулга", code: "ТОД" },
];

type Pair = [number, number];

interface KhuvKhunFormState {
  sbt: {
    belenMungu: Pair;
    khadgalamjDans: Pair;
    avlaga: Pair;
    busadErgeltiin: Pair;
    ulKhudlukh: Pair;
    teeverTukhuurumj: Pair;
    busadKhurungu: Pair;
    zeeliinUr: Pair;
    tatvariinUglug: Pair;
    busadUglug: Pair;
    ekhniiUuriinKhurungu: Pair;
    khurimtUrDun: Pair;
  };
  odt: {
    tsalinKhulsOrlogo: Pair;
    ajilUilchilgeeOrlogo: Pair;
    tureesKhuuOrlogo: Pair;
    busadOrlogo: Pair;
    amidralAkhuiZardal: Pair;
    uilAjillagaaZardal: Pair;
    ndshZardal: Pair;
    zeeliinKhuu: Pair;
    busadZardal: Pair;
    khhoatPercent: number;
  };
  mgt: {
    tsalinUilchilgeeOrson: Pair;
    busadOrson: Pair;
    akhuiUilchilgeeGarsan: Pair;
    tatvarNdshGarsan: Pair;
    khurunguAvsan: Pair;
    zeelAvsan: Pair;
    zeelTulsun: Pair;
    ekhniiMungu: Pair;
  };
  todruulga: {
    ner: string;
    dun: number;
    tailbar: string;
  }[];
}

const DEFAULT_TODRUULGA = [
  "Хувь хүний орлогын албан татвар (ХХОАТ)",
  "Нийгмийн даатгалын шимтгэл (НДШ)",
  "Мөнгөн хөрөнгө ба хадгаламж",
  "Авлага ба өглөгийн задаргаа",
  "Үл хөдлөх ба бусад хөрөнгө",
  "Зээл ба өр төлбөрийн нөхцөл",
];

const num = (v: number) => formatNumber(v || 0, 2);

function FormattedNumberInput({
  value,
  onChange,
}: {
  value: number;
  onChange: (val: number) => void;
}) {
  const [focused, setFocused] = useState(false);
  const [raw, setRaw] = useState("");

  return (
    <input
      type="text"
      inputMode="decimal"
      value={focused ? raw : num(value)}
      onFocus={() => {
        setFocused(true);
        setRaw(value ? String(value) : "");
      }}
      onChange={(e) => {
        const cleaned = e.target.value.replace(/,/g, "");
        if (/^-?\d*\.?\d*$/.test(cleaned)) {
          setRaw(cleaned);
          const parsed = Number(cleaned);
          if (cleaned !== "" && cleaned !== "-" && !Number.isNaN(parsed)) {
            onChange(parsed);
          } else if (cleaned === "") {
            onChange(0);
          }
        }
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = Number(raw.replace(/,/g, ""));
        onChange(Number.isFinite(parsed) ? parsed : 0);
      }}
      className="w-full bg-transparent text-right tabular-nums text-blue-600 dark:text-blue-400 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500/40 rounded px-1 py-0.5"
    />
  );
}

function sheetWithNumberFormat(rows: any[][]) {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  for (const addr of Object.keys(ws)) {
    if (addr.startsWith("!")) continue;
    const cell = ws[addr];
    if (cell && cell.t === "n") {
      cell.z = "#,##0.00";
    }
  }
  return ws;
}

function buildInitialState(tailan4: any, residentSummary?: ResidentSummary | null): KhuvKhunFormState {
  const b1 = tailan4?.sankhuuBaidal?.ekhnii;
  const b2 = tailan4?.sankhuuBaidal?.etssiin;
  const o1 = tailan4?.orlogoDelgerengui?.omnoh;
  const o2 = tailan4?.orlogoDelgerengui?.tailant;
  const m = tailan4?.mungunGuilgee;

  return {
    sbt: {
      belenMungu: [b1?.mungu || 0, b2?.mungu || 0],
      khadgalamjDans: [0, 0],
      avlaga: residentSummary
        ? [residentSummary.ekhniiAvlaga, residentSummary.etssiinAvlaga]
        : [b1?.avlaga || 0, b2?.avlaga || 0],
      busadErgeltiin: [(b1?.baraa || 0) + (b1?.urdchiljTulsun || 0), (b2?.baraa || 0) + (b2?.urdchiljTulsun || 0)],
      ulKhudlukh: [b1?.undsenKhurungu || 0, b2?.undsenKhurungu || 0],
      teeverTukhuurumj: [0, 0],
      busadKhurungu: [b1?.bietBusKhurungu || 0, b2?.bietBusKhurungu || 0],
      zeeliinUr: [b1?.urtUglug || 0, b2?.urtUglug || 0],
      tatvariinUglug: [b1?.tatvarUglug || 0, b2?.tatvarUglug || 0],
      busadUglug: [(b1?.dansniiUglug || 0) + (b1?.tsalinUglug || 0), (b2?.dansniiUglug || 0) + (b2?.tsalinUglug || 0)],
      ekhniiUuriinKhurungu: [b1?.khuviNiiluulsen || 0, b2?.khuviNiiluulsen || 0],
      khurimtUrDun: [b1?.khurimtlagdsanAshig || 0, b2?.khurimtlagdsanAshig || 0],
    },
    odt: {
      tsalinKhulsOrlogo: [0, 0],
      ajilUilchilgeeOrlogo: [
        o1?.borluulaltOrlogo || 0,
        residentSummary ? residentSummary.niitTulukh : o2?.borluulaltOrlogo || 0,
      ],
      tureesKhuuOrlogo: [0, 0],
      busadOrlogo: [o1?.busadOrlogo || 0, o2?.busadOrlogo || 0],
      amidralAkhuiZardal: [0, 0],
      uilAjillagaaZardal: [
        (o1?.borluulaltUrtug || 0) + (o1?.ashiglaltZardal || 0),
        (o2?.borluulaltUrtug || 0) + (o2?.ashiglaltZardal || 0),
      ],
      ndshZardal: [o1?.ndshZardal || 0, o2?.ndshZardal || 0],
      zeeliinKhuu: [0, 0],
      busadZardal: [
        (o1?.tsalinZardal || 0) + (o1?.elegdelZardal || 0) + (o1?.udirdlagaZardal || 0),
        (o2?.tsalinZardal || 0) + (o2?.elegdelZardal || 0) + (o2?.udirdlagaZardal || 0),
      ],
      khhoatPercent: 10,
    },
    mgt: {
      tsalinUilchilgeeOrson: [0, residentSummary ? residentSummary.niitTulsun : m?.undsenOrlogo || 0],
      busadOrson: [0, 0],
      akhuiUilchilgeeGarsan: [0, m?.undsenZarlaga || 0],
      tatvarNdshGarsan: [0, 0],
      khurunguAvsan: [0, m?.khurunguZarlaga || 0],
      zeelAvsan: [0, m?.sankhuuOrlogo || 0],
      zeelTulsun: [0, m?.sankhuuZarlaga || 0],
      ekhniiMungu: [0, m?.ekhniiMungu || 0],
    },
    todruulga: DEFAULT_TODRUULGA.map((ner) => ({
      ner,
      dun: 0,
      tailbar: "",
    })),
  };
}

export function KhuvKhunTailanView({
  activeTab,
  tailan4,
  residentSummary,
  org,
  dateRange,
  registerExporter,
}: {
  activeTab: KhuvKhunTabKey;
  tailan4: any;
  residentSummary?: ResidentSummary | null;
  org?: { ner?: string; register?: string; barilgaNer?: string };
  dateRange: [string, string];
  registerExporter: (fn: () => void) => void;
}) {
  const [state, setState] = useState<KhuvKhunFormState>(() =>
    buildInitialState(tailan4, residentSummary),
  );

  useEffect(() => {
    setState(buildInitialState(tailan4, residentSummary));
  }, [tailan4, residentSummary]);

  const calc = useMemo(() => {
    const s = state.sbt;
    const ergeltiin: Pair = [
      s.belenMungu[0] + s.khadgalamjDans[0] + s.avlaga[0] + s.busadErgeltiin[0],
      s.belenMungu[1] + s.khadgalamjDans[1] + s.avlaga[1] + s.busadErgeltiin[1],
    ];
    const urtKhugatsaat: Pair = [
      s.ulKhudlukh[0] + s.teeverTukhuurumj[0] + s.busadKhurungu[0],
      s.ulKhudlukh[1] + s.teeverTukhuurumj[1] + s.busadKhurungu[1],
    ];
    const niitKhurungu: Pair = [ergeltiin[0] + urtKhugatsaat[0], ergeltiin[1] + urtKhugatsaat[1]];
    const niitUrTulbur: Pair = [
      s.zeeliinUr[0] + s.tatvariinUglug[0] + s.busadUglug[0],
      s.zeeliinUr[1] + s.tatvariinUglug[1] + s.busadUglug[1],
    ];
    const niitTseverKhurungu: Pair = [
      s.ekhniiUuriinKhurungu[0] + s.khurimtUrDun[0],
      s.ekhniiUuriinKhurungu[1] + s.khurimtUrDun[1],
    ];
    const urPlusTsever: Pair = [
      niitUrTulbur[0] + niitTseverKhurungu[0],
      niitUrTulbur[1] + niitTseverKhurungu[1],
    ];
    const zuruu: Pair = [niitKhurungu[0] - urPlusTsever[0], niitKhurungu[1] - urPlusTsever[1]];

    const o = state.odt;
    const niitOrlogo: Pair = [
      o.tsalinKhulsOrlogo[0] + o.ajilUilchilgeeOrlogo[0] + o.tureesKhuuOrlogo[0] + o.busadOrlogo[0],
      o.tsalinKhulsOrlogo[1] + o.ajilUilchilgeeOrlogo[1] + o.tureesKhuuOrlogo[1] + o.busadOrlogo[1],
    ];
    const niitZardal: Pair = [
      o.amidralAkhuiZardal[0] + o.uilAjillagaaZardal[0] + o.ndshZardal[0] + o.zeeliinKhuu[0] + o.busadZardal[0],
      o.amidralAkhuiZardal[1] + o.uilAjillagaaZardal[1] + o.ndshZardal[1] + o.zeeliinKhuu[1] + o.busadZardal[1],
    ];
    const tatvariinUmnukh: Pair = [niitOrlogo[0] - niitZardal[0], niitOrlogo[1] - niitZardal[1]];
    const rate = Math.max(0, o.khhoatPercent) / 100;
    const khhoat: Pair = [
      tatvariinUmnukh[0] > 0 ? Math.round(tatvariinUmnukh[0] * rate * 100) / 100 : 0,
      tatvariinUmnukh[1] > 0 ? Math.round(tatvariinUmnukh[1] * rate * 100) / 100 : 0,
    ];
    const tseverOrlogo: Pair = [
      tatvariinUmnukh[0] - khhoat[0],
      tatvariinUmnukh[1] - khhoat[1],
    ];

    const mg = state.mgt;
    const undsenTsever: Pair = [
      mg.tsalinUilchilgeeOrson[0] + mg.busadOrson[0] - mg.akhuiUilchilgeeGarsan[0] - mg.tatvarNdshGarsan[0],
      mg.tsalinUilchilgeeOrson[1] + mg.busadOrson[1] - mg.akhuiUilchilgeeGarsan[1] - mg.tatvarNdshGarsan[1],
    ];
    const sankhuuKhurunguTsever: Pair = [
      mg.zeelAvsan[0] - mg.zeelTulsun[0] - mg.khurunguAvsan[0],
      mg.zeelAvsan[1] - mg.zeelTulsun[1] - mg.khurunguAvsan[1],
    ];
    const munguUurchlult: Pair = [
      undsenTsever[0] + sankhuuKhurunguTsever[0],
      undsenTsever[1] + sankhuuKhurunguTsever[1],
    ];
    const etssiinMungu: Pair = [
      mg.ekhniiMungu[0] + munguUurchlult[0],
      mg.ekhniiMungu[1] + munguUurchlult[1],
    ];

    return {
      ergeltiin,
      urtKhugatsaat,
      niitKhurungu,
      niitUrTulbur,
      niitTseverKhurungu,
      urPlusTsever,
      zuruu,
      niitOrlogo,
      niitZardal,
      tatvariinUmnukh,
      khhoat,
      tseverOrlogo,
      undsenTsever,
      sankhuuKhurunguTsever,
      munguUurchlult,
      etssiinMungu,
    };
  }, [state]);

  useEffect(() => {
    registerExporter(() => {
      const wb = XLSX.utils.book_new();
      const s = state.sbt;
      const o = state.odt;
      const mg = state.mgt;

      XLSX.utils.book_append_sheet(
        wb,
        sheetWithNumberFormat([
          ["ХУВЬ ХҮНИЙ ХӨРӨНГӨ, ӨР ТӨЛБӨРИЙН ТАЙЛАН", "", ""],
          ["Үзүүлэлт", "Эхний үлдэгдэл", "Эцсийн үлдэгдэл"],
          ["Бэлэн мөнгө, харилцах", s.belenMungu[0], s.belenMungu[1]],
          ["Хадгаламж", s.khadgalamjDans[0], s.khadgalamjDans[1]],
          ["Авлага", s.avlaga[0], s.avlaga[1]],
          ["Бусад эргэлтийн хөрөнгө", s.busadErgeltiin[0], s.busadErgeltiin[1]],
          ["Нийт эргэлтийн хөрөнгө", calc.ergeltiin[0], calc.ergeltiin[1]],
          ["Үл хөдлөх хөрөнгө", s.ulKhudlukh[0], s.ulKhudlukh[1]],
          ["Тээврийн хэрэгсэл, тоног төхөөрөмж", s.teeverTukhuurumj[0], s.teeverTukhuurumj[1]],
          ["Бусад урт хугацаат хөрөнгө", s.busadKhurungu[0], s.busadKhurungu[1]],
          ["НИЙТ ХӨРӨНГӨ", calc.niitKhurungu[0], calc.niitKhurungu[1]],
          ["Зээлийн өр", s.zeeliinUr[0], s.zeeliinUr[1]],
          ["Татвар, НДШ-ийн өглөг", s.tatvariinUglug[0], s.tatvariinUglug[1]],
          ["Бусад өр төлбөр", s.busadUglug[0], s.busadUglug[1]],
          ["НИЙТ ӨР ТӨЛБӨР", calc.niitUrTulbur[0], calc.niitUrTulbur[1]],
          ["Эхний өөрийн хөрөнгө", s.ekhniiUuriinKhurungu[0], s.ekhniiUuriinKhurungu[1]],
          ["Хуримтлагдсан үр дүн", s.khurimtUrDun[0], s.khurimtUrDun[1]],
          ["НИЙТ ЦЭВЭР ХӨРӨНГӨ", calc.niitTseverKhurungu[0], calc.niitTseverKhurungu[1]],
          ["ӨР ТӨЛБӨР БА ЦЭВЭР ХӨРӨНГӨ", calc.urPlusTsever[0], calc.urPlusTsever[1]],
          ["Балансын зөрүү (0 байх)", calc.zuruu[0], calc.zuruu[1]],
        ]),
        "Хөрөнгө өр төлбөр",
      );

      XLSX.utils.book_append_sheet(
        wb,
        sheetWithNumberFormat([
          ["ХУВЬ ХҮНИЙ ОРЛОГО, ЗАРЛАГЫН ТАЙЛАН", "", ""],
          ["Үзүүлэлт", "Өмнөх үе", "Тайлант үе"],
          ["Цалин хөлс, урамшууллын орлого", o.tsalinKhulsOrlogo[0], o.tsalinKhulsOrlogo[1]],
          ["Ажил үйлчилгээ, үйл ажиллагааны орлого", o.ajilUilchilgeeOrlogo[0], o.ajilUilchilgeeOrlogo[1]],
          ["Түрээс, хүү, ногдол ашгийн орлого", o.tureesKhuuOrlogo[0], o.tureesKhuuOrlogo[1]],
          ["Бусад орлого", o.busadOrlogo[0], o.busadOrlogo[1]],
          ["НИЙТ ОРЛОГО", calc.niitOrlogo[0], calc.niitOrlogo[1]],
          ["Амьдрал ахуйн зардал", o.amidralAkhuiZardal[0], o.amidralAkhuiZardal[1]],
          ["Үйл ажиллагааны зардал", o.uilAjillagaaZardal[0], o.uilAjillagaaZardal[1]],
          ["НДШ-ийн зардал", o.ndshZardal[0], o.ndshZardal[1]],
          ["Зээлийн хүүгийн зардал", o.zeeliinKhuu[0], o.zeeliinKhuu[1]],
          ["Бусад зардал", o.busadZardal[0], o.busadZardal[1]],
          ["НИЙТ ЗАРДАЛ", calc.niitZardal[0], calc.niitZardal[1]],
          ["Татвар төлөхийн өмнөх үр дүн", calc.tatvariinUmnukh[0], calc.tatvariinUmnukh[1]],
          [`ХХОАТ (${o.khhoatPercent}%)`, calc.khhoat[0], calc.khhoat[1]],
          ["ТАТВАРЫН ДАРААХ ЦЭВЭР ОРЛОГО", calc.tseverOrlogo[0], calc.tseverOrlogo[1]],
        ]),
        "Орлого зарлага",
      );

      XLSX.utils.book_append_sheet(
        wb,
        sheetWithNumberFormat([
          ["ХУВЬ ХҮНИЙ МӨНГӨН ГҮЙЛГЭЭНИЙ ТАЙЛАН", "", ""],
          ["Үзүүлэлт", "Өмнөх үе", "Тайлант үе"],
          ["Цалин, үйлчилгээний мөнгөн орлого", mg.tsalinUilchilgeeOrson[0], mg.tsalinUilchilgeeOrson[1]],
          ["Бусад мөнгөн орлого", mg.busadOrson[0], mg.busadOrson[1]],
          ["Ахуй, үйл ажиллагаанд төлсөн", mg.akhuiUilchilgeeGarsan[0], mg.akhuiUilchilgeeGarsan[1]],
          ["Татвар, НДШ-д төлсөн", mg.tatvarNdshGarsan[0], mg.tatvarNdshGarsan[1]],
          ["Үндсэн цэвэр мөнгөн гүйлгээ", calc.undsenTsever[0], calc.undsenTsever[1]],
          ["Хөрөнгө худалдан авсан", mg.khurunguAvsan[0], mg.khurunguAvsan[1]],
          ["Зээл авсан", mg.zeelAvsan[0], mg.zeelAvsan[1]],
          ["Зээл төлсөн", mg.zeelTulsun[0], mg.zeelTulsun[1]],
          ["Мөнгөний цэвэр өөрчлөлт", calc.munguUurchlult[0], calc.munguUurchlult[1]],
          ["Мөнгөний эхний үлдэгдэл", mg.ekhniiMungu[0], mg.ekhniiMungu[1]],
          ["Мөнгөний эцсийн үлдэгдэл", calc.etssiinMungu[0], calc.etssiinMungu[1]],
        ]),
        "Мөнгөн гүйлгээ",
      );

      XLSX.utils.book_append_sheet(
        wb,
        sheetWithNumberFormat([
          ["ХУВЬ ХҮНИЙ САНХҮҮГИЙН ТАЙЛАНГИЙН ТОДРУУЛГА", "", ""],
          ["Тодруулгын нэр", "Дүн", "Тайлбар"],
          ...state.todruulga.map((r) => [r.ner, r.dun, r.tailbar]),
        ]),
        "Тодруулга",
      );

      XLSX.writeFile(wb, `KHUV_KHUN_Sankhuugiin_Tailan_${dateRange[0]}_${dateRange[1]}.xlsx`);
    });
  }, [registerExporter, state, calc, dateRange]);

  const setSbt = (key: keyof KhuvKhunFormState["sbt"], col: 0 | 1, val: number) =>
    setState((prev) => ({
      ...prev,
      sbt: {
        ...prev.sbt,
        [key]: col === 0 ? [val, prev.sbt[key][1]] : [prev.sbt[key][0], val],
      },
    }));

  const setOdt = (key: Exclude<keyof KhuvKhunFormState["odt"], "khhoatPercent">, col: 0 | 1, val: number) =>
    setState((prev) => ({
      ...prev,
      odt: {
        ...prev.odt,
        [key]: col === 0 ? [val, prev.odt[key][1]] : [prev.odt[key][0], val],
      },
    }));

  const setMgt = (key: keyof KhuvKhunFormState["mgt"], col: 0 | 1, val: number) =>
    setState((prev) => ({
      ...prev,
      mgt: {
        ...prev.mgt,
        [key]: col === 0 ? [val, prev.mgt[key][1]] : [prev.mgt[key][0], val],
      },
    }));

  const renderEditablePairRow = (
    label: string,
    pair: Pair,
    onChange: (col: 0 | 1, val: number) => void,
  ) => (
    <tr key={label} className="border-b border-[color:var(--ctl-border)]">
      <td className="border border-[color:var(--ctl-border)] py-1.5 px-3">{label}</td>
      <td className="border border-[color:var(--ctl-border)] py-1 px-2 text-right">
        <FormattedNumberInput value={pair[0]} onChange={(val) => onChange(0, val)} />
      </td>
      <td className="border border-[color:var(--ctl-border)] py-1 px-2 text-right">
        <FormattedNumberInput value={pair[1]} onChange={(val) => onChange(1, val)} />
      </td>
    </tr>
  );

  const renderSumPairRow = (
    label: string,
    pair: Pair,
    variant: "sub" | "total" | "warn" = "sub",
  ) => {
    const cls =
      variant === "total"
        ? "bg-emerald-500/10 font-bold text-[color:var(--panel-text)]"
        : variant === "warn"
          ? pair[0] === 0 && pair[1] === 0
            ? "bg-emerald-500/10 font-bold text-emerald-700 dark:text-emerald-300"
            : "bg-rose-500/10 font-bold text-rose-600 dark:text-rose-400"
          : "bg-slate-50 dark:bg-white/[0.04] font-semibold text-[color:var(--panel-text)]";
    return (
      <tr key={label} className={cls}>
        <td className="border border-[color:var(--ctl-border)] py-2 px-3">{label}</td>
        <td className="border border-[color:var(--ctl-border)] py-2 px-3 text-right tabular-nums">
          {num(pair[0])}
        </td>
        <td className="border border-[color:var(--ctl-border)] py-2 px-3 text-right tabular-nums">
          {num(pair[1])}
        </td>
      </tr>
    );
  };

  return (
    <div>
      <div className="mb-4 border-b border-[color:var(--ctl-border)] pb-3 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[color:var(--panel-text)]">
            {activeTab === "sbt"
              ? "ХУВЬ ХҮНИЙ ХӨРӨНГӨ, ӨР ТӨЛБӨРИЙН ТАЙЛАН"
              : activeTab === "odt"
                ? "ХУВЬ ХҮНИЙ ОРЛОГО, ЗАРЛАГЫН ТАЙЛАН"
                : activeTab === "mgt"
                  ? "ХУВЬ ХҮНИЙ МӨНГӨН ГҮЙЛГЭЭНИЙ ТАЙЛАН"
                  : "ХУВЬ ХҮНИЙ САНХҮҮГИЙН ТАЙЛАНГИЙН ТОДРУУЛГА"}
          </h2>
          <span className="text-[11px] text-[color:var(--muted-text)]">Хэмжих нэгж: төгрөг</span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[color:var(--muted-text)]">
          <div>
            Хувь хүн / Хариуцагч:{" "}
            <span className="font-semibold text-[color:var(--panel-text)]">
              {org?.ner || org?.barilgaNer || "__________________"}
            </span>
          </div>
          <div>
            Тайлант хугацаа:{" "}
            <span className="font-semibold text-[color:var(--panel-text)] tabular-nums">
              {dateRange[0]} — {dateRange[1]}
            </span>
          </div>
        </div>
      </div>

      {activeTab === "sbt" && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse border border-[color:var(--ctl-border)]">
            <thead>
              <tr className="bg-slate-100 dark:bg-white/[0.06] text-[color:var(--panel-text)]">
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-left">Үзүүлэлт</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-44">Эхний үлдэгдэл</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-44">Эцсийн үлдэгдэл</th>
              </tr>
            </thead>
            <tbody>
              {renderEditablePairRow("Бэлэн мөнгө, харилцах", state.sbt.belenMungu, (c, v) => setSbt("belenMungu", c, v))}
              {renderEditablePairRow("Хадгаламж", state.sbt.khadgalamjDans, (c, v) => setSbt("khadgalamjDans", c, v))}
              {renderEditablePairRow("Авлага", state.sbt.avlaga, (c, v) => setSbt("avlaga", c, v))}
              {renderEditablePairRow("Бусад эргэлтийн хөрөнгө", state.sbt.busadErgeltiin, (c, v) => setSbt("busadErgeltiin", c, v))}
              {renderSumPairRow("Нийт эргэлтийн хөрөнгө", calc.ergeltiin, "sub")}
              {renderEditablePairRow("Үл хөдлөх хөрөнгө", state.sbt.ulKhudlukh, (c, v) => setSbt("ulKhudlukh", c, v))}
              {renderEditablePairRow("Тээврийн хэрэгсэл, тоног төхөөрөмж", state.sbt.teeverTukhuurumj, (c, v) => setSbt("teeverTukhuurumj", c, v))}
              {renderEditablePairRow("Бусад урт хугацаат хөрөнгө", state.sbt.busadKhurungu, (c, v) => setSbt("busadKhurungu", c, v))}
              {renderSumPairRow("Нийт урт хугацаат хөрөнгө", calc.urtKhugatsaat, "sub")}
              {renderSumPairRow("НИЙТ ХӨРӨНГӨ", calc.niitKhurungu, "total")}
              {renderEditablePairRow("Зээлийн өр", state.sbt.zeeliinUr, (c, v) => setSbt("zeeliinUr", c, v))}
              {renderEditablePairRow("Татвар, НДШ-ийн өглөг", state.sbt.tatvariinUglug, (c, v) => setSbt("tatvariinUglug", c, v))}
              {renderEditablePairRow("Бусад өр төлбөр", state.sbt.busadUglug, (c, v) => setSbt("busadUglug", c, v))}
              {renderSumPairRow("НИЙТ ӨР ТӨЛБӨР", calc.niitUrTulbur, "sub")}
              {renderEditablePairRow("Эхний өөрийн хөрөнгө", state.sbt.ekhniiUuriinKhurungu, (c, v) => setSbt("ekhniiUuriinKhurungu", c, v))}
              {renderEditablePairRow("Хуримтлагдсан үр дүн", state.sbt.khurimtUrDun, (c, v) => setSbt("khurimtUrDun", c, v))}
              {renderSumPairRow("НИЙТ ЦЭВЭР ХӨРӨНГӨ", calc.niitTseverKhurungu, "sub")}
              {renderSumPairRow("ӨР ТӨЛБӨР БА ЦЭВЭР ХӨРӨНГӨ", calc.urPlusTsever, "total")}
              {renderSumPairRow("Балансын зөрүү (0 байх)", calc.zuruu, "warn")}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "odt" && (
        <div className="space-y-3">
          <div className="flex items-center justify-end gap-2 text-xs">
            <span className="text-[color:var(--muted-text)]">ХХОАТ хувь (%):</span>
            <input
              type="number"
              min={0}
              max={100}
              step={0.5}
              value={state.odt.khhoatPercent}
              onChange={(e) =>
                setState((p) => ({
                  ...p,
                  odt: { ...p.odt, khhoatPercent: Number(e.target.value || 0) },
                }))
              }
              className="w-20 rounded-lg border border-[color:var(--ctl-border)] bg-transparent px-2 py-1 text-right tabular-nums text-blue-600 dark:text-blue-400 font-semibold"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse border border-[color:var(--ctl-border)]">
              <thead>
                <tr className="bg-slate-100 dark:bg-white/[0.06] text-[color:var(--panel-text)]">
                  <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-left">Үзүүлэлт</th>
                  <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-44">Өмнөх үе</th>
                  <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-44">Тайлант үе</th>
                </tr>
              </thead>
              <tbody>
                {renderEditablePairRow("Цалин хөлс, урамшууллын орлого", state.odt.tsalinKhulsOrlogo, (c, v) => setOdt("tsalinKhulsOrlogo", c, v))}
                {renderEditablePairRow("Ажил үйлчилгээ, үйл ажиллагааны орлого", state.odt.ajilUilchilgeeOrlogo, (c, v) => setOdt("ajilUilchilgeeOrlogo", c, v))}
                {renderEditablePairRow("Түрээс, хүү, ногдол ашгийн орлого", state.odt.tureesKhuuOrlogo, (c, v) => setOdt("tureesKhuuOrlogo", c, v))}
                {renderEditablePairRow("Бусад орлого", state.odt.busadOrlogo, (c, v) => setOdt("busadOrlogo", c, v))}
                {renderSumPairRow("НИЙТ ОРЛОГО", calc.niitOrlogo, "sub")}
                {renderEditablePairRow("Амьдрал ахуйн зардал", state.odt.amidralAkhuiZardal, (c, v) => setOdt("amidralAkhuiZardal", c, v))}
                {renderEditablePairRow("Үйл ажиллагааны зардал", state.odt.uilAjillagaaZardal, (c, v) => setOdt("uilAjillagaaZardal", c, v))}
                {renderEditablePairRow("НДШ-ийн зардал", state.odt.ndshZardal, (c, v) => setOdt("ndshZardal", c, v))}
                {renderEditablePairRow("Зээлийн хүүгийн зардал", state.odt.zeeliinKhuu, (c, v) => setOdt("zeeliinKhuu", c, v))}
                {renderEditablePairRow("Бусад зардал", state.odt.busadZardal, (c, v) => setOdt("busadZardal", c, v))}
                {renderSumPairRow("НИЙТ ЗАРДАЛ", calc.niitZardal, "sub")}
                {renderSumPairRow("Татвар төлөхийн өмнөх үр дүн", calc.tatvariinUmnukh, "sub")}
                {renderSumPairRow(`ХХОАТ (${state.odt.khhoatPercent}%)`, calc.khhoat, "sub")}
                {renderSumPairRow("ТАТВАРЫН ДАРААХ ЦЭВЭР ОРЛОГО", calc.tseverOrlogo, "total")}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "mgt" && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse border border-[color:var(--ctl-border)]">
            <thead>
              <tr className="bg-slate-100 dark:bg-white/[0.06] text-[color:var(--panel-text)]">
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-left">Үзүүлэлт</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-44">Өмнөх үе</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-44">Тайлант үе</th>
              </tr>
            </thead>
            <tbody>
              {renderEditablePairRow("Цалин, үйлчилгээний мөнгөн орлого", state.mgt.tsalinUilchilgeeOrson, (c, v) => setMgt("tsalinUilchilgeeOrson", c, v))}
              {renderEditablePairRow("Бусад мөнгөн орлого", state.mgt.busadOrson, (c, v) => setMgt("busadOrson", c, v))}
              {renderEditablePairRow("Ахуй, үйл ажиллагаанд төлсөн", state.mgt.akhuiUilchilgeeGarsan, (c, v) => setMgt("akhuiUilchilgeeGarsan", c, v))}
              {renderEditablePairRow("Татвар, НДШ-д төлсөн", state.mgt.tatvarNdshGarsan, (c, v) => setMgt("tatvarNdshGarsan", c, v))}
              {renderSumPairRow("Үндсэн цэвэр мөнгөн гүйлгээ", calc.undsenTsever, "sub")}
              {renderEditablePairRow("Хөрөнгө худалдан авсан", state.mgt.khurunguAvsan, (c, v) => setMgt("khurunguAvsan", c, v))}
              {renderEditablePairRow("Зээл авсан", state.mgt.zeelAvsan, (c, v) => setMgt("zeelAvsan", c, v))}
              {renderEditablePairRow("Зээл төлсөн", state.mgt.zeelTulsun, (c, v) => setMgt("zeelTulsun", c, v))}
              {renderSumPairRow("Мөнгөний цэвэр өөрчлөлт", calc.munguUurchlult, "sub")}
              {renderEditablePairRow("Мөнгөний эхний үлдэгдэл", state.mgt.ekhniiMungu, (c, v) => setMgt("ekhniiMungu", c, v))}
              {renderSumPairRow("Мөнгөний эцсийн үлдэгдэл", calc.etssiinMungu, "total")}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "todruulga" && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse border border-[color:var(--ctl-border)]">
            <thead>
              <tr className="bg-slate-100 dark:bg-white/[0.06] text-[color:var(--panel-text)]">
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-left w-72">Тодруулгын нэр</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-44">Дүн</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-left">Тайлбар</th>
              </tr>
            </thead>
            <tbody>
              {state.todruulga.map((row, idx) => (
                <tr key={row.ner} className="border-b border-[color:var(--ctl-border)]">
                  <td className="border border-[color:var(--ctl-border)] py-2 px-3 font-medium">{row.ner}</td>
                  <td className="border border-[color:var(--ctl-border)] py-1 px-2 text-right">
                    <FormattedNumberInput
                      value={row.dun}
                      onChange={(val) =>
                        setState((prev) => ({
                          ...prev,
                          todruulga: prev.todruulga.map((r, i) =>
                            i === idx ? { ...r, dun: val } : r,
                          ),
                        }))
                      }
                    />
                  </td>
                  <td className="border border-[color:var(--ctl-border)] py-1 px-2">
                    <input
                      type="text"
                      value={row.tailbar}
                      placeholder="Тайлбар оруулах..."
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          todruulga: prev.todruulga.map((r, i) =>
                            i === idx ? { ...r, tailbar: e.target.value } : r,
                          ),
                        }))
                      }
                      className="w-full bg-transparent text-blue-600 dark:text-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-500/40 rounded px-1 py-0.5"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[color:var(--panel-text)]">
        <div>Тайлан гаргасан: ______________________________</div>
        <div>Хянасан / Баталгаажуулсан: ______________________________</div>
      </div>
    </div>
  );
}
