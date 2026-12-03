"use client";

import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { ChevronDown, ChevronRight } from "lucide-react";
import formatNumber from "../../../../../tools/function/formatNumber";

export type SukhTabKey = "sbt" | "odt" | "mgt" | "uut" | "gb" | "todruulga";

export const SUKH_TABS: { key: SukhTabKey; label: string; code: string }[] = [
  { key: "sbt", label: "Санхүүгийн байдлын тайлан", code: "СБТ" },
  { key: "odt", label: "Орлого, үр дүнгийн тайлан", code: "ОҮТ" },
  { key: "mgt", label: "Мөнгөн гүйлгээний тайлан", code: "МГТ" },
  { key: "uut", label: "Цэвэр хөрөнгийн өөрчлөлтийн тайлан", code: "ЦХӨТ" },
  { key: "gb", label: "Гүйлгээ баланс", code: "ГБ" },
  { key: "todruulga", label: "Санхүүгийн тайлангийн тодруулга", code: "ТОД" },
];

export interface TovchooMur {
  dans: string;
  ner: string;
  turul?: string;
  ekhniiDebet: number;
  ekhniiKredit: number;
  guilgeeDebet: number;
  guilgeeKredit: number;
  etssiinDebet: number;
  etssiinKredit: number;
}

type Pair = [number, number];

interface SukhFormState {
  sbt: {
    mungu: Pair;
    orshinSuugchAvlaga: Pair;
    busadAvlaga: Pair;
    baraaMaterial: Pair;
    urdchiljZardal: Pair;
    undsenKhurungu: Pair;
    elegdel: Pair;
    tsalinUglug: Pair;
    ndshTatvarUglug: Pair;
    niiluulegchUglug: Pair;
    urdchiljOrlogo: Pair;
    busadUrTulbur: Pair;
    zasvariinSan: Pair;
    busadSan: Pair;
    khurimtUrDun: Pair;
  };
  odt: {
    sukhTulburOrlogo: Pair;
    ashiglaltTulbur: Pair;
    zogsoolOrlogo: Pair;
    tureesOrlogo: Pair;
    busadOrlogo: Pair;
    tsalin: Pair;
    ndsh: Pair;
    tsakhilgaan: Pair;
    usDulaan: Pair;
    tseverlegee: Pair;
    kharuul: Pair;
    lift: Pair;
    ursgalZasvar: Pair;
    elegdel: Pair;
    bankShimtgel: Pair;
    busadZardal: Pair;
  };
  mgt: {
    orshinSuugchAvsan: Pair;
    tureesBusadOrlogo: Pair;
    tsalindTulsun: Pair;
    ndshTatvarTulsun: Pair;
    baraaUilchilgeeTulsun: Pair;
    khurunguBorluulsan: Pair;
    khurunguAvsan: Pair;
    zeelAvsan: Pair;
    zeelTulsun: Pair;
    ekhniiMungu: Pair;
  };
  uut: {
    ekhnii: [number, number, number];
    shiljuulsen: [number, number, number];
    busad: [number, number, number];
  };
  todruulga: {
    ner: string;
    dun: number;
    tailbar: string;
  }[];
}

const DEFAULT_TODRUULGA_ROWS = [
  "Нягтлан бодох бүртгэлийн бодлого",
  "Мөнгөн хөрөнгийн задаргаа",
  "Авлагын задаргаа",
  "Бараа материал",
  "Үндсэн хөрөнгийн хөдөлгөөн",
  "Өр төлбөрийн задаргаа",
  "Орлогын задаргаа",
  "Зардлын задаргаа",
  "Засварын сангийн хөдөлгөөн",
  "Болзошгүй өр төлбөр, үүрэг",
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

export interface ResidentSummary {
  ekhniiAvlaga: number;
  etssiinAvlaga: number;
  niitTulukh: number;
  niitTulsun: number;
}

function buildInitialState(tailan4: any, residentSummary?: ResidentSummary | null): SukhFormState {
  const b1 = tailan4?.sankhuuBaidal?.ekhnii;
  const b2 = tailan4?.sankhuuBaidal?.etssiin;
  const o1 = tailan4?.orlogoDelgerengui?.omnoh;
  const o2 = tailan4?.orlogoDelgerengui?.tailant;
  const m = tailan4?.mungunGuilgee;
  const u = tailan4?.umchiinUurchlult;

  return {
    sbt: {
      mungu: [b1?.mungu || 0, b2?.mungu || 0],
      orshinSuugchAvlaga: residentSummary
        ? [residentSummary.ekhniiAvlaga, residentSummary.etssiinAvlaga]
        : [b1?.avlaga || 0, b2?.avlaga || 0],
      busadAvlaga: [0, 0],
      baraaMaterial: [b1?.baraa || 0, b2?.baraa || 0],
      urdchiljZardal: [b1?.urdchiljTulsun || 0, b2?.urdchiljTulsun || 0],
      undsenKhurungu: [b1?.undsenKhurungu || 0, b2?.undsenKhurungu || 0],
      elegdel: [0, 0],
      tsalinUglug: [b1?.tsalinUglug || 0, b2?.tsalinUglug || 0],
      ndshTatvarUglug: [b1?.tatvarUglug || 0, b2?.tatvarUglug || 0],
      niiluulegchUglug: [b1?.dansniiUglug || 0, b2?.dansniiUglug || 0],
      urdchiljOrlogo: [b1?.urdchiljOrson || 0, b2?.urdchiljOrson || 0],
      busadUrTulbur: [b1?.urtUglug || 0, b2?.urtUglug || 0],
      zasvariinSan: [b1?.nuuts || 0, b2?.nuuts || 0],
      busadSan: [b1?.khuviNiiluulsen || 0, b2?.khuviNiiluulsen || 0],
      khurimtUrDun: [b1?.khurimtlagdsanAshig || 0, b2?.khurimtlagdsanAshig || 0],
    },
    odt: {
      sukhTulburOrlogo: [
        o1?.borluulaltOrlogo || 0,
        residentSummary ? residentSummary.niitTulukh : o2?.borluulaltOrlogo || 0,
      ],
      ashiglaltTulbur: [0, 0],
      zogsoolOrlogo: [0, 0],
      tureesOrlogo: [0, 0],
      busadOrlogo: [o1?.busadOrlogo || 0, o2?.busadOrlogo || 0],
      tsalin: [o1?.tsalinZardal || 0, o2?.tsalinZardal || 0],
      ndsh: [o1?.ndshZardal || 0, o2?.ndshZardal || 0],
      tsakhilgaan: [0, 0],
      usDulaan: [0, 0],
      tseverlegee: [0, 0],
      kharuul: [0, 0],
      lift: [0, 0],
      ursgalZasvar: [o1?.ashiglaltZardal || 0, o2?.ashiglaltZardal || 0],
      elegdel: [o1?.elegdelZardal || 0, o2?.elegdelZardal || 0],
      bankShimtgel: [0, 0],
      busadZardal: [o1?.udirdlagaZardal || 0, o2?.udirdlagaZardal || 0],
    },
    mgt: {
      orshinSuugchAvsan: [0, residentSummary ? residentSummary.niitTulsun : m?.undsenOrlogo || 0],
      tureesBusadOrlogo: [0, 0],
      tsalindTulsun: [0, 0],
      ndshTatvarTulsun: [0, 0],
      baraaUilchilgeeTulsun: [0, m?.undsenZarlaga || 0],
      khurunguBorluulsan: [0, m?.khurunguOrlogo || 0],
      khurunguAvsan: [0, m?.khurunguZarlaga || 0],
      zeelAvsan: [0, m?.sankhuuOrlogo || 0],
      zeelTulsun: [0, m?.sankhuuZarlaga || 0],
      ekhniiMungu: [0, m?.ekhniiMungu || 0],
    },
    uut: {
      ekhnii: [u?.ekhnii?.reserve || 0, u?.ekhnii?.capital || 0, u?.ekhnii?.retained || 0],
      shiljuulsen: [u?.nemelt?.reserve || 0, u?.nemelt?.capital || 0, u?.nemelt?.retained || 0],
      busad: [0, 0, u?.nogdolAshig?.retained || 0],
    },
    todruulga: DEFAULT_TODRUULGA_ROWS.map((ner) => ({
      ner,
      dun: 0,
      tailbar: "",
    })),
  };
}

export function SukhTailanView({
  activeTab,
  tailan4,
  dansniiTovchoo,
  residentSummary,
  org,
  dateRange,
  registerExporter,
}: {
  activeTab: SukhTabKey;
  tailan4: any;
  dansniiTovchoo?: TovchooMur[];
  residentSummary?: ResidentSummary | null;
  org?: { ner?: string; register?: string; barilgaNer?: string };
  dateRange: [string, string];
  registerExporter: (fn: () => void) => void;
}) {
  const [state, setState] = useState<SukhFormState>(() => buildInitialState(tailan4, residentSummary));

  useEffect(() => {
    setState(buildInitialState(tailan4, residentSummary));
  }, [tailan4, residentSummary]);

  const calc = useMemo(() => {
    const s = state.sbt;
    const ergeltiin: Pair = [
      s.mungu[0] + s.orshinSuugchAvlaga[0] + s.busadAvlaga[0] + s.baraaMaterial[0] + s.urdchiljZardal[0],
      s.mungu[1] + s.orshinSuugchAvlaga[1] + s.busadAvlaga[1] + s.baraaMaterial[1] + s.urdchiljZardal[1],
    ];
    const ergeltiinBus: Pair = [
      s.undsenKhurungu[0] - s.elegdel[0],
      s.undsenKhurungu[1] - s.elegdel[1],
    ];
    const niitKhurungu: Pair = [ergeltiin[0] + ergeltiinBus[0], ergeltiin[1] + ergeltiinBus[1]];
    const niitUrTulbur: Pair = [
      s.tsalinUglug[0] + s.ndshTatvarUglug[0] + s.niiluulegchUglug[0] + s.urdchiljOrlogo[0] + s.busadUrTulbur[0],
      s.tsalinUglug[1] + s.ndshTatvarUglug[1] + s.niiluulegchUglug[1] + s.urdchiljOrlogo[1] + s.busadUrTulbur[1],
    ];
    const niitTseverKhurungu: Pair = [
      s.zasvariinSan[0] + s.busadSan[0] + s.khurimtUrDun[0],
      s.zasvariinSan[1] + s.busadSan[1] + s.khurimtUrDun[1],
    ];
    const urPlusTsever: Pair = [
      niitUrTulbur[0] + niitTseverKhurungu[0],
      niitUrTulbur[1] + niitTseverKhurungu[1],
    ];
    const zuruu: Pair = [niitKhurungu[0] - urPlusTsever[0], niitKhurungu[1] - urPlusTsever[1]];

    const o = state.odt;
    const niitOrlogo: Pair = [
      o.sukhTulburOrlogo[0] + o.ashiglaltTulbur[0] + o.zogsoolOrlogo[0] + o.tureesOrlogo[0] + o.busadOrlogo[0],
      o.sukhTulburOrlogo[1] + o.ashiglaltTulbur[1] + o.zogsoolOrlogo[1] + o.tureesOrlogo[1] + o.busadOrlogo[1],
    ];
    const niitZardal: Pair = [
      o.tsalin[0] +
        o.ndsh[0] +
        o.tsakhilgaan[0] +
        o.usDulaan[0] +
        o.tseverlegee[0] +
        o.kharuul[0] +
        o.lift[0] +
        o.ursgalZasvar[0] +
        o.elegdel[0] +
        o.bankShimtgel[0] +
        o.busadZardal[0],
      o.tsalin[1] +
        o.ndsh[1] +
        o.tsakhilgaan[1] +
        o.usDulaan[1] +
        o.tseverlegee[1] +
        o.kharuul[1] +
        o.lift[1] +
        o.ursgalZasvar[1] +
        o.elegdel[1] +
        o.bankShimtgel[1] +
        o.busadZardal[1],
    ];
    const tseverUrDun: Pair = [niitOrlogo[0] - niitZardal[0], niitOrlogo[1] - niitZardal[1]];

    const mg = state.mgt;
    const undsenTsever: Pair = [
      mg.orshinSuugchAvsan[0] + mg.tureesBusadOrlogo[0] - mg.tsalindTulsun[0] - mg.ndshTatvarTulsun[0] - mg.baraaUilchilgeeTulsun[0],
      mg.orshinSuugchAvsan[1] + mg.tureesBusadOrlogo[1] - mg.tsalindTulsun[1] - mg.ndshTatvarTulsun[1] - mg.baraaUilchilgeeTulsun[1],
    ];
    const khurunguTsever: Pair = [
      mg.khurunguBorluulsan[0] - mg.khurunguAvsan[0],
      mg.khurunguBorluulsan[1] - mg.khurunguAvsan[1],
    ];
    const sankhuuTsever: Pair = [
      mg.zeelAvsan[0] - mg.zeelTulsun[0],
      mg.zeelAvsan[1] - mg.zeelTulsun[1],
    ];
    const munguUurchlult: Pair = [
      undsenTsever[0] + khurunguTsever[0] + sankhuuTsever[0],
      undsenTsever[1] + khurunguTsever[1] + sankhuuTsever[1],
    ];
    const etssiinMungu: Pair = [
      mg.ekhniiMungu[0] + munguUurchlult[0],
      mg.ekhniiMungu[1] + munguUurchlult[1],
    ];

    const uu = state.uut;
    const ekhniiNiit = uu.ekhnii[0] + uu.ekhnii[1] + uu.ekhnii[2];
    const urDunRow: [number, number, number, number] = [0, 0, tseverUrDun[1], tseverUrDun[1]];
    const shiljNiit = uu.shiljuulsen[0] + uu.shiljuulsen[1] + uu.shiljuulsen[2];
    const busadNiit = uu.busad[0] + uu.busad[1] + uu.busad[2];
    const etssiinCols: [number, number, number] = [
      uu.ekhnii[0] + uu.shiljuulsen[0] + uu.busad[0],
      uu.ekhnii[1] + uu.shiljuulsen[1] + uu.busad[1],
      uu.ekhnii[2] + tseverUrDun[1] + uu.shiljuulsen[2] + uu.busad[2],
    ];
    const etssiinNiit = etssiinCols[0] + etssiinCols[1] + etssiinCols[2];

    return {
      ergeltiin,
      ergeltiinBus,
      niitKhurungu,
      niitUrTulbur,
      niitTseverKhurungu,
      urPlusTsever,
      zuruu,
      niitOrlogo,
      niitZardal,
      tseverUrDun,
      undsenTsever,
      khurunguTsever,
      sankhuuTsever,
      munguUurchlult,
      etssiinMungu,
      ekhniiNiit,
      urDunRow,
      shiljNiit,
      busadNiit,
      etssiinCols,
      etssiinNiit,
    };
  }, [state]);

  useEffect(() => {
    registerExporter(() => {
      const wb = XLSX.utils.book_new();
      const s = state.sbt;
      const o = state.odt;
      const mg = state.mgt;
      const uu = state.uut;
      const sukhName = org?.barilgaNer || org?.ner || "__________________";
      const period = `${dateRange[0]} — ${dateRange[1]}`;

      XLSX.utils.book_append_sheet(
        wb,
        sheetWithNumberFormat([
          ["САНХҮҮГИЙН БАЙДЛЫН ТАЙЛАН", "", ""],
          [`СӨХ-ийн нэр: ${sukhName}`, "", ""],
          [`Тайлант хугацаа: ${period}`, "", ""],
          ["Хэмжих нэгж: төгрөг", "", ""],
          ["Үзүүлэлт", "Эхний үлдэгдэл", "Эцсийн үлдэгдэл"],
          ["Мөнгөн хөрөнгө", s.mungu[0], s.mungu[1]],
          ["Оршин суугчдын авлага", s.orshinSuugchAvlaga[0], s.orshinSuugchAvlaga[1]],
          ["Бусад авлага", s.busadAvlaga[0], s.busadAvlaga[1]],
          ["Бараа материал", s.baraaMaterial[0], s.baraaMaterial[1]],
          ["Урьдчилж төлсөн зардал", s.urdchiljZardal[0], s.urdchiljZardal[1]],
          ["Эргэлтийн хөрөнгө", calc.ergeltiin[0], calc.ergeltiin[1]],
          ["Үндсэн хөрөнгө", s.undsenKhurungu[0], s.undsenKhurungu[1]],
          ["Хуримтлагдсан элэгдэл (эерэг дүнгээр)", s.elegdel[0], s.elegdel[1]],
          ["Эргэлтийн бус хөрөнгө", calc.ergeltiinBus[0], calc.ergeltiinBus[1]],
          ["НИЙТ ХӨРӨНГӨ", calc.niitKhurungu[0], calc.niitKhurungu[1]],
          ["Цалингийн өглөг", s.tsalinUglug[0], s.tsalinUglug[1]],
          ["НДШ, татварын өглөг", s.ndshTatvarUglug[0], s.ndshTatvarUglug[1]],
          ["Нийлүүлэгчийн өглөг", s.niiluulegchUglug[0], s.niiluulegchUglug[1]],
          ["Урьдчилж орсон орлого", s.urdchiljOrlogo[0], s.urdchiljOrlogo[1]],
          ["Бусад өр төлбөр", s.busadUrTulbur[0], s.busadUrTulbur[1]],
          ["НИЙТ ӨР ТӨЛБӨР", calc.niitUrTulbur[0], calc.niitUrTulbur[1]],
          ["Засварын сан", s.zasvariinSan[0], s.zasvariinSan[1]],
          ["Бусад сан", s.busadSan[0], s.busadSan[1]],
          ["Хуримтлагдсан үр дүн", s.khurimtUrDun[0], s.khurimtUrDun[1]],
          ["НИЙТ ЦЭВЭР ХӨРӨНГӨ", calc.niitTseverKhurungu[0], calc.niitTseverKhurungu[1]],
          ["ӨР ТӨЛБӨР БА ЦЭВЭР ХӨРӨНГӨ", calc.urPlusTsever[0], calc.urPlusTsever[1]],
          ["Балансын зөрүү (0 байх)", calc.zuruu[0], calc.zuruu[1]],
        ]),
        "Санхүүгийн байдал",
      );

      XLSX.utils.book_append_sheet(
        wb,
        sheetWithNumberFormat([
          ["ОРЛОГО, ҮР ДҮНГИЙН ТАЙЛАН", "", ""],
          [`СӨХ-ийн нэр: ${sukhName}`, "", ""],
          [`Тайлант хугацаа: ${period}`, "", ""],
          ["Хэмжих нэгж: төгрөг", "", ""],
          ["Үзүүлэлт", "Өмнөх үе", "Тайлант үе"],
          ["СӨХ-ийн төлбөрийн орлого", o.sukhTulburOrlogo[0], o.sukhTulburOrlogo[1]],
          ["Ашиглалтын төлбөр", o.ashiglaltTulbur[0], o.ashiglaltTulbur[1]],
          ["Зогсоолын орлого", o.zogsoolOrlogo[0], o.zogsoolOrlogo[1]],
          ["Түрээсийн орлого", o.tureesOrlogo[0], o.tureesOrlogo[1]],
          ["Бусад орлого", o.busadOrlogo[0], o.busadOrlogo[1]],
          ["НИЙТ ОРЛОГО", calc.niitOrlogo[0], calc.niitOrlogo[1]],
          ["Цалин", o.tsalin[0], o.tsalin[1]],
          ["НДШ", o.ndsh[0], o.ndsh[1]],
          ["Цахилгаан", o.tsakhilgaan[0], o.tsakhilgaan[1]],
          ["Ус, дулаан", o.usDulaan[0], o.usDulaan[1]],
          ["Цэвэрлэгээ", o.tseverlegee[0], o.tseverlegee[1]],
          ["Харуул хамгаалалт", o.kharuul[0], o.kharuul[1]],
          ["Лифтний үйлчилгээ", o.lift[0], o.lift[1]],
          ["Урсгал засвар", o.ursgalZasvar[0], o.ursgalZasvar[1]],
          ["Элэгдэл", o.elegdel[0], o.elegdel[1]],
          ["Банкны шимтгэл", o.bankShimtgel[0], o.bankShimtgel[1]],
          ["Бусад зардал", o.busadZardal[0], o.busadZardal[1]],
          ["НИЙТ ЗАРДАЛ", calc.niitZardal[0], calc.niitZardal[1]],
          ["ЦЭВЭР ҮР ДҮН", calc.tseverUrDun[0], calc.tseverUrDun[1]],
        ]),
        "Орлого үр дүн",
      );

      XLSX.utils.book_append_sheet(
        wb,
        sheetWithNumberFormat([
          ["МӨНГӨН ГҮЙЛГЭЭНИЙ ТАЙЛАН", "", ""],
          ["Үзүүлэлт", "Өмнөх үе", "Тайлант үе"],
          ["Оршин суугчдаас авсан төлбөр", mg.orshinSuugchAvsan[0], mg.orshinSuugchAvsan[1]],
          ["Түрээс болон бусад мөнгөн орлого", mg.tureesBusadOrlogo[0], mg.tureesBusadOrlogo[1]],
          ["Цалинд төлсөн", mg.tsalindTulsun[0], mg.tsalindTulsun[1]],
          ["НДШ, татварт төлсөн", mg.ndshTatvarTulsun[0], mg.ndshTatvarTulsun[1]],
          ["Бараа, үйлчилгээнд төлсөн", mg.baraaUilchilgeeTulsun[0], mg.baraaUilchilgeeTulsun[1]],
          ["Үндсэн үйл ажиллагааны цэвэр гүйлгээ", calc.undsenTsever[0], calc.undsenTsever[1]],
          ["Хөрөнгө борлуулсны орлого", mg.khurunguBorluulsan[0], mg.khurunguBorluulsan[1]],
          ["Хөрөнгө худалдан авсан төлбөр", mg.khurunguAvsan[0], mg.khurunguAvsan[1]],
          ["Хөрөнгө оруулалтын цэвэр гүйлгээ", calc.khurunguTsever[0], calc.khurunguTsever[1]],
          ["Зээл авсан", mg.zeelAvsan[0], mg.zeelAvsan[1]],
          ["Зээл төлсөн", mg.zeelTulsun[0], mg.zeelTulsun[1]],
          ["Санхүүгийн цэвэр гүйлгээ", calc.sankhuuTsever[0], calc.sankhuuTsever[1]],
          ["Мөнгөний цэвэр өөрчлөлт", calc.munguUurchlult[0], calc.munguUurchlult[1]],
          ["Мөнгөний эхний үлдэгдэл", mg.ekhniiMungu[0], mg.ekhniiMungu[1]],
          ["Мөнгөний эцсийн үлдэгдэл", calc.etssiinMungu[0], calc.etssiinMungu[1]],
        ]),
        "Мөнгөн гүйлгээ",
      );

      XLSX.utils.book_append_sheet(
        wb,
        sheetWithNumberFormat([
          ["ЦЭВЭР ХӨРӨНГИЙН ӨӨРЧЛӨЛТИЙН ТАЙЛАН", "", "", "", ""],
          ["Үзүүлэлт", "Засварын сан", "Бусад сан", "Хуримтлагдсан үр дүн", "Нийт"],
          ["Эхний үлдэгдэл", uu.ekhnii[0], uu.ekhnii[1], uu.ekhnii[2], calc.ekhniiNiit],
          ["Тайлант үеийн үр дүн", 0, 0, calc.tseverUrDun[1], calc.tseverUrDun[1]],
          ["Сан хооронд шилжүүлсэн (+/-)", uu.shiljuulsen[0], uu.shiljuulsen[1], uu.shiljuulsen[2], calc.shiljNiit],
          ["Бусад өөрчлөлт (+/-)", uu.busad[0], uu.busad[1], uu.busad[2], calc.busadNiit],
          ["Эцсийн үлдэгдэл", calc.etssiinCols[0], calc.etssiinCols[1], calc.etssiinCols[2], calc.etssiinNiit],
        ]),
        "Цэвэр хөрөнгө",
      );

      const gbRows = (dansniiTovchoo || []).map((r) => [
        r.dans,
        r.ner,
        r.ekhniiDebet || 0,
        r.ekhniiKredit || 0,
        r.guilgeeDebet || 0,
        r.guilgeeKredit || 0,
        r.etssiinDebet || 0,
        r.etssiinKredit || 0,
      ]);
      XLSX.utils.book_append_sheet(
        wb,
        sheetWithNumberFormat([
          ["ГҮЙЛГЭЭ БАЛАНС", "", "", "", "", "", "", ""],
          ["Данс", "Нэр", "Эхний Дт", "Эхний Кт", "Гүйлгээ Дт", "Гүйлгээ Кт", "Эцсийн Дт", "Эцсийн Кт"],
          ...gbRows,
        ]),
        "Гүйлгээ баланс",
      );

      XLSX.utils.book_append_sheet(
        wb,
        sheetWithNumberFormat([
          ["САНХҮҮГИЙН ТАЙЛАНГИЙН ТОДРУУЛГА", "", ""],
          ["Тодруулгын нэр", "Дүн", "Тайлбар"],
          ...state.todruulga.map((r) => [r.ner, r.dun, r.tailbar]),
        ]),
        "Тодруулга",
      );

      XLSX.writeFile(wb, `SUKH_Sankhuugiin_Tailan_${dateRange[0]}_${dateRange[1]}.xlsx`);
    });
  }, [registerExporter, state, calc, org, dateRange, dansniiTovchoo]);

  const setSbt = (key: keyof SukhFormState["sbt"], col: 0 | 1, val: number) =>
    setState((prev) => ({
      ...prev,
      sbt: {
        ...prev.sbt,
        [key]: col === 0 ? [val, prev.sbt[key][1]] : [prev.sbt[key][0], val],
      },
    }));

  const setOdt = (key: keyof SukhFormState["odt"], col: 0 | 1, val: number) =>
    setState((prev) => ({
      ...prev,
      odt: {
        ...prev.odt,
        [key]: col === 0 ? [val, prev.odt[key][1]] : [prev.odt[key][0], val],
      },
    }));

  const setMgt = (key: keyof SukhFormState["mgt"], col: 0 | 1, val: number) =>
    setState((prev) => ({
      ...prev,
      mgt: {
        ...prev.mgt,
        [key]: col === 0 ? [val, prev.mgt[key][1]] : [prev.mgt[key][0], val],
      },
    }));

  const setUut = (row: keyof SukhFormState["uut"], col: 0 | 1 | 2, val: number) =>
    setState((prev) => {
      const next: [number, number, number] = [...prev.uut[row]] as [number, number, number];
      next[col] = val;
      return { ...prev, uut: { ...prev.uut, [row]: next } };
    });

  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const toggleGroup = (key: string) =>
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));

  const renderEditablePairRow = (
    code: string,
    label: string,
    pair: Pair,
    onChange: (col: 0 | 1, val: number) => void,
    indentLevel: 0 | 1 | 2 = 1,
  ) => (
    <tr key={`${code}-${label}`} className="border-b border-[color:var(--ctl-border)]">
      <td className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-center text-[color:var(--muted-text)] w-20">
        {code}
      </td>
      <td
        className={`border border-[color:var(--ctl-border)] py-1.5 px-3 ${
          indentLevel === 2 ? "pl-10" : indentLevel === 1 ? "pl-7" : ""
        }`}
      >
        {label}
      </td>
      <td className="border border-[color:var(--ctl-border)] py-1 px-2 text-right">
        <FormattedNumberInput value={pair[0]} onChange={(val) => onChange(0, val)} />
      </td>
      <td className="border border-[color:var(--ctl-border)] py-1 px-2 text-right">
        <FormattedNumberInput value={pair[1]} onChange={(val) => onChange(1, val)} />
      </td>
    </tr>
  );

  const renderSumPairRow = (
    code: string,
    label: string,
    pair: Pair,
    variant: "sub" | "total" | "warn" = "sub",
    groupKey?: string,
  ) => {
    const cls =
      variant === "total"
        ? "bg-emerald-500/10 font-bold text-[color:var(--panel-text)]"
        : variant === "warn"
          ? pair[0] === 0 && pair[1] === 0
            ? "bg-emerald-500/10 font-bold text-emerald-700 dark:text-emerald-300"
            : "bg-rose-500/10 font-bold text-rose-600 dark:text-rose-400"
          : "bg-slate-50 dark:bg-white/[0.04] font-semibold text-[color:var(--panel-text)]";
    const isClosed = groupKey ? Boolean(collapsed[groupKey]) : false;
    return (
      <tr
        key={`${code}-${label}`}
        onClick={groupKey ? () => toggleGroup(groupKey) : undefined}
        className={`${cls} ${groupKey ? "cursor-pointer select-none hover:bg-slate-100 dark:hover:bg-white/[0.08]" : ""}`}
      >
        <td className="border border-[color:var(--ctl-border)] py-2 px-2 text-center text-[color:var(--muted-text)] w-20">
          {code}
        </td>
        <td className="border border-[color:var(--ctl-border)] py-2 px-3">
          <span className="inline-flex items-center gap-1.5">
            {groupKey &&
              (isClosed ? (
                <ChevronRight className="h-3.5 w-3.5 text-[color:var(--muted-text)]" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-[color:var(--muted-text)]" />
              ))}
            {label}
          </span>
        </td>
        <td className="border border-[color:var(--ctl-border)] py-2 px-3 text-right tabular-nums">
          {num(pair[0])}
        </td>
        <td className="border border-[color:var(--ctl-border)] py-2 px-3 text-right tabular-nums">
          {num(pair[1])}
        </td>
      </tr>
    );
  };

  const renderSectionHeader = (sectionKey: string, title: string) => {
    const isClosed = Boolean(collapsed[sectionKey]);
    return (
      <tr
        key={sectionKey}
        onClick={() => toggleGroup(sectionKey)}
        className="bg-slate-100/80 dark:bg-white/[0.05] cursor-pointer select-none hover:bg-slate-200/70 dark:hover:bg-white/[0.08]"
      >
        <td
          colSpan={4}
          className="border border-[color:var(--ctl-border)] py-2 px-3 font-bold text-center text-[color:var(--panel-text)]"
        >
          <span className="inline-flex items-center justify-center gap-1.5">
            {isClosed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            {title}
          </span>
        </td>
      </tr>
    );
  };

  return (
    <div>
      <SukhHeader
        title={
          activeTab === "sbt"
            ? "САНХҮҮГИЙН БАЙДЛЫН ТАЙЛАН"
            : activeTab === "odt"
              ? "ОРЛОГО, ҮР ДҮНГИЙН ТАЙЛАН"
              : activeTab === "mgt"
                ? "МӨНГӨН ГҮЙЛГЭЭНИЙ ТАЙЛАН"
                : activeTab === "uut"
                  ? "ЦЭВЭР ХӨРӨНГИЙН ӨӨРЧЛӨЛТИЙН ТАЙЛАН"
                  : activeTab === "gb"
                    ? "ГҮЙЛГЭЭ БАЛАНС"
                    : "САНХҮҮГИЙН ТАЙЛАНГИЙН ТОДРУУЛГА"
        }
        org={org}
        dateRange={dateRange}
      />

      {activeTab === "sbt" && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse border border-[color:var(--ctl-border)]">
            <thead>
              <tr className="bg-slate-100 dark:bg-white/[0.06] text-[color:var(--panel-text)]">
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-2 text-center w-20">Мөр</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-left">Үзүүлэлт</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-44">Эхний үлдэгдэл</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-44">Эцсийн үлдэгдэл</th>
              </tr>
            </thead>
            <tbody>
              {renderSectionHeader("sbt-sec-1", "1. ХӨРӨНГӨ")}
              {!collapsed["sbt-sec-1"] && (
                <>
                  {renderSumPairRow("1.1", "Эргэлтийн хөрөнгө", calc.ergeltiin, "sub", "sbt-1.1")}
                  {!collapsed["sbt-1.1"] && (
                    <>
                      {renderEditablePairRow("1.1.1", "Мөнгөн хөрөнгө", state.sbt.mungu, (c, v) => setSbt("mungu", c, v), 2)}
                      {renderEditablePairRow("1.1.2", "Оршин суугчдын авлага", state.sbt.orshinSuugchAvlaga, (c, v) => setSbt("orshinSuugchAvlaga", c, v), 2)}
                      {renderEditablePairRow("1.1.3", "Бусад авлага", state.sbt.busadAvlaga, (c, v) => setSbt("busadAvlaga", c, v), 2)}
                      {renderEditablePairRow("1.1.4", "Бараа материал", state.sbt.baraaMaterial, (c, v) => setSbt("baraaMaterial", c, v), 2)}
                      {renderEditablePairRow("1.1.5", "Урьдчилж төлсөн зардал", state.sbt.urdchiljZardal, (c, v) => setSbt("urdchiljZardal", c, v), 2)}
                    </>
                  )}
                  {renderSumPairRow("1.2", "Эргэлтийн бус хөрөнгө", calc.ergeltiinBus, "sub", "sbt-1.2")}
                  {!collapsed["sbt-1.2"] && (
                    <>
                      {renderEditablePairRow("1.2.1", "Үндсэн хөрөнгө", state.sbt.undsenKhurungu, (c, v) => setSbt("undsenKhurungu", c, v), 2)}
                      {renderEditablePairRow("1.2.2", "Хуримтлагдсан элэгдэл (эерэг дүнгээр)", state.sbt.elegdel, (c, v) => setSbt("elegdel", c, v), 2)}
                    </>
                  )}
                  {renderSumPairRow("1.3", "НИЙТ ХӨРӨНГӨ", calc.niitKhurungu, "total")}
                </>
              )}

              {renderSectionHeader("sbt-sec-2", "2. ӨР ТӨЛБӨР БА ЦЭВЭР ХӨРӨНГӨ")}
              {!collapsed["sbt-sec-2"] && (
                <>
                  {renderSumPairRow("2.1", "НИЙТ ӨР ТӨЛБӨР", calc.niitUrTulbur, "sub", "sbt-2.1")}
                  {!collapsed["sbt-2.1"] && (
                    <>
                      {renderEditablePairRow("2.1.1", "Цалингийн өглөг", state.sbt.tsalinUglug, (c, v) => setSbt("tsalinUglug", c, v), 2)}
                      {renderEditablePairRow("2.1.2", "НДШ, татварын өглөг", state.sbt.ndshTatvarUglug, (c, v) => setSbt("ndshTatvarUglug", c, v), 2)}
                      {renderEditablePairRow("2.1.3", "Нийлүүлэгчийн өглөг", state.sbt.niiluulegchUglug, (c, v) => setSbt("niiluulegchUglug", c, v), 2)}
                      {renderEditablePairRow("2.1.4", "Урьдчилж орсон орлого", state.sbt.urdchiljOrlogo, (c, v) => setSbt("urdchiljOrlogo", c, v), 2)}
                      {renderEditablePairRow("2.1.5", "Бусад өр төлбөр", state.sbt.busadUrTulbur, (c, v) => setSbt("busadUrTulbur", c, v), 2)}
                    </>
                  )}
                  {renderSumPairRow("2.2", "НИЙТ ЦЭВЭР ХӨРӨНГӨ", calc.niitTseverKhurungu, "sub", "sbt-2.2")}
                  {!collapsed["sbt-2.2"] && (
                    <>
                      {renderEditablePairRow("2.2.1", "Засварын сан", state.sbt.zasvariinSan, (c, v) => setSbt("zasvariinSan", c, v), 2)}
                      {renderEditablePairRow("2.2.2", "Бусад сан", state.sbt.busadSan, (c, v) => setSbt("busadSan", c, v), 2)}
                      {renderEditablePairRow("2.2.3", "Хуримтлагдсан үр дүн", state.sbt.khurimtUrDun, (c, v) => setSbt("khurimtUrDun", c, v), 2)}
                    </>
                  )}
                  {renderSumPairRow("2.3", "ӨР ТӨЛБӨР БА ЦЭВЭР ХӨРӨНГӨ", calc.urPlusTsever, "total")}
                  {renderSumPairRow("2.4", "Балансын зөрүү (0 байх)", calc.zuruu, "warn")}
                </>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "odt" && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse border border-[color:var(--ctl-border)]">
            <thead>
              <tr className="bg-slate-100 dark:bg-white/[0.06] text-[color:var(--panel-text)]">
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-2 text-center w-20">Мөр</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-left">Үзүүлэлт</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-44">Өмнөх үе</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-44">Тайлант үе</th>
              </tr>
            </thead>
            <tbody>
              {renderSumPairRow("1", "НИЙТ ОРЛОГО", calc.niitOrlogo, "sub", "odt-1")}
              {!collapsed["odt-1"] && (
                <>
                  {renderEditablePairRow("1.1", "СӨХ-ийн төлбөрийн орлого", state.odt.sukhTulburOrlogo, (c, v) => setOdt("sukhTulburOrlogo", c, v), 1)}
                  {renderEditablePairRow("1.2", "Ашиглалтын төлбөр", state.odt.ashiglaltTulbur, (c, v) => setOdt("ashiglaltTulbur", c, v), 1)}
                  {renderEditablePairRow("1.3", "Зогсоолын орлого", state.odt.zogsoolOrlogo, (c, v) => setOdt("zogsoolOrlogo", c, v), 1)}
                  {renderEditablePairRow("1.4", "Түрээсийн орлого", state.odt.tureesOrlogo, (c, v) => setOdt("tureesOrlogo", c, v), 1)}
                  {renderEditablePairRow("1.5", "Бусад орлого", state.odt.busadOrlogo, (c, v) => setOdt("busadOrlogo", c, v), 1)}
                </>
              )}
              {renderSumPairRow("2", "НИЙТ ЗАРДАЛ", calc.niitZardal, "sub", "odt-2")}
              {!collapsed["odt-2"] && (
                <>
                  {renderEditablePairRow("2.1", "Цалин", state.odt.tsalin, (c, v) => setOdt("tsalin", c, v), 1)}
                  {renderEditablePairRow("2.2", "НДШ", state.odt.ndsh, (c, v) => setOdt("ndsh", c, v), 1)}
                  {renderEditablePairRow("2.3", "Цахилгаан", state.odt.tsakhilgaan, (c, v) => setOdt("tsakhilgaan", c, v), 1)}
                  {renderEditablePairRow("2.4", "Ус, дулаан", state.odt.usDulaan, (c, v) => setOdt("usDulaan", c, v), 1)}
                  {renderEditablePairRow("2.5", "Цэвэрлэгээ", state.odt.tseverlegee, (c, v) => setOdt("tseverlegee", c, v), 1)}
                  {renderEditablePairRow("2.6", "Харуул хамгаалалт", state.odt.kharuul, (c, v) => setOdt("kharuul", c, v), 1)}
                  {renderEditablePairRow("2.7", "Лифтний үйлчилгээ", state.odt.lift, (c, v) => setOdt("lift", c, v), 1)}
                  {renderEditablePairRow("2.8", "Урсгал засвар", state.odt.ursgalZasvar, (c, v) => setOdt("ursgalZasvar", c, v), 1)}
                  {renderEditablePairRow("2.9", "Элэгдэл", state.odt.elegdel, (c, v) => setOdt("elegdel", c, v), 1)}
                  {renderEditablePairRow("2.10", "Банкны шимтгэл", state.odt.bankShimtgel, (c, v) => setOdt("bankShimtgel", c, v), 1)}
                  {renderEditablePairRow("2.11", "Бусад зардал", state.odt.busadZardal, (c, v) => setOdt("busadZardal", c, v), 1)}
                </>
              )}
              {renderSumPairRow("3", "ЦЭВЭР ҮР ДҮН", calc.tseverUrDun, "total")}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "mgt" && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse border border-[color:var(--ctl-border)]">
            <thead>
              <tr className="bg-slate-100 dark:bg-white/[0.06] text-[color:var(--panel-text)]">
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-2 text-center w-20">Мөр</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-left">Үзүүлэлт</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-44">Өмнөх үе</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-44">Тайлант үе</th>
              </tr>
            </thead>
            <tbody>
              {renderSumPairRow("1", "Үндсэн үйл ажиллагааны цэвэр гүйлгээ", calc.undsenTsever, "sub", "mgt-1")}
              {!collapsed["mgt-1"] && (
                <>
                  {renderEditablePairRow("1.1", "Оршин суугчдаас авсан төлбөр", state.mgt.orshinSuugchAvsan, (c, v) => setMgt("orshinSuugchAvsan", c, v), 1)}
                  {renderEditablePairRow("1.2", "Түрээс болон бусад мөнгөн орлого", state.mgt.tureesBusadOrlogo, (c, v) => setMgt("tureesBusadOrlogo", c, v), 1)}
                  {renderEditablePairRow("1.3", "Цалинд төлсөн", state.mgt.tsalindTulsun, (c, v) => setMgt("tsalindTulsun", c, v), 1)}
                  {renderEditablePairRow("1.4", "НДШ, татварт төлсөн", state.mgt.ndshTatvarTulsun, (c, v) => setMgt("ndshTatvarTulsun", c, v), 1)}
                  {renderEditablePairRow("1.5", "Бараа, үйлчилгээнд төлсөн", state.mgt.baraaUilchilgeeTulsun, (c, v) => setMgt("baraaUilchilgeeTulsun", c, v), 1)}
                </>
              )}
              {renderSumPairRow("2", "Хөрөнгө оруулалтын цэвэр гүйлгээ", calc.khurunguTsever, "sub", "mgt-2")}
              {!collapsed["mgt-2"] && (
                <>
                  {renderEditablePairRow("2.1", "Хөрөнгө борлуулсны орлого", state.mgt.khurunguBorluulsan, (c, v) => setMgt("khurunguBorluulsan", c, v), 1)}
                  {renderEditablePairRow("2.2", "Хөрөнгө худалдан авсан төлбөр", state.mgt.khurunguAvsan, (c, v) => setMgt("khurunguAvsan", c, v), 1)}
                </>
              )}
              {renderSumPairRow("3", "Санхүүгийн цэвэр гүйлгээ", calc.sankhuuTsever, "sub", "mgt-3")}
              {!collapsed["mgt-3"] && (
                <>
                  {renderEditablePairRow("3.1", "Зээл авсан", state.mgt.zeelAvsan, (c, v) => setMgt("zeelAvsan", c, v), 1)}
                  {renderEditablePairRow("3.2", "Зээл төлсөн", state.mgt.zeelTulsun, (c, v) => setMgt("zeelTulsun", c, v), 1)}
                </>
              )}
              {renderSumPairRow("4", "Мөнгөний цэвэр өөрчлөлт", calc.munguUurchlult, "sub")}
              {renderEditablePairRow("5", "Мөнгөний эхний үлдэгдэл", state.mgt.ekhniiMungu, (c, v) => setMgt("ekhniiMungu", c, v), 0)}
              {renderSumPairRow("6", "Мөнгөний эцсийн үлдэгдэл", calc.etssiinMungu, "total")}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "uut" && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse border border-[color:var(--ctl-border)]">
            <thead>
              <tr className="bg-slate-100 dark:bg-white/[0.06] text-[color:var(--panel-text)]">
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-left">Үзүүлэлт</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-36">Засварын сан</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-36">Бусад сан</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-40">Хуримтлагдсан үр дүн</th>
                <th className="border border-[color:var(--ctl-border)] py-2.5 px-3 text-right w-36">Нийт</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  { label: "Эхний үлдэгдэл", key: "ekhnii" as const, total: calc.ekhniiNiit },
                  { label: "Сан хооронд шилжүүлсэн (+/-)", key: "shiljuulsen" as const, total: calc.shiljNiit },
                  { label: "Бусад өөрчлөлт (+/-)", key: "busad" as const, total: calc.busadNiit },
                ] as const
              ).map((r) => (
                <React.Fragment key={r.key}>
                  <tr className="border-b border-[color:var(--ctl-border)]">
                    <td className="border border-[color:var(--ctl-border)] py-1.5 px-3">{r.label}</td>
                    {([0, 1, 2] as const).map((col) => (
                      <td key={col} className="border border-[color:var(--ctl-border)] py-1 px-2 text-right">
                        <FormattedNumberInput
                          value={state.uut[r.key][col]}
                          onChange={(val) => setUut(r.key, col, val)}
                        />
                      </td>
                    ))}
                    <td className="border border-[color:var(--ctl-border)] py-2 px-3 text-right tabular-nums font-semibold">
                      {num(r.total)}
                    </td>
                  </tr>
                  {r.key === "ekhnii" && (
                    <tr className="border-b border-[color:var(--ctl-border)]">
                      <td className="border border-[color:var(--ctl-border)] py-2 px-3">Тайлант үеийн үр дүн</td>
                      <td className="border border-[color:var(--ctl-border)] py-2 px-3 text-right tabular-nums">0.00</td>
                      <td className="border border-[color:var(--ctl-border)] py-2 px-3 text-right tabular-nums">0.00</td>
                      <td className="border border-[color:var(--ctl-border)] py-2 px-3 text-right tabular-nums font-semibold">
                        {num(calc.tseverUrDun[1])}
                      </td>
                      <td className="border border-[color:var(--ctl-border)] py-2 px-3 text-right tabular-nums font-semibold">
                        {num(calc.tseverUrDun[1])}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
              <tr className="bg-emerald-500/10 font-bold text-[color:var(--panel-text)]">
                <td className="border border-[color:var(--ctl-border)] py-2 px-3">Эцсийн үлдэгдэл</td>
                <td className="border border-[color:var(--ctl-border)] py-2 px-3 text-right tabular-nums">{num(calc.etssiinCols[0])}</td>
                <td className="border border-[color:var(--ctl-border)] py-2 px-3 text-right tabular-nums">{num(calc.etssiinCols[1])}</td>
                <td className="border border-[color:var(--ctl-border)] py-2 px-3 text-right tabular-nums">{num(calc.etssiinCols[2])}</td>
                <td className="border border-[color:var(--ctl-border)] py-2 px-3 text-right tabular-nums">{num(calc.etssiinNiit)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "gb" && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse border border-[color:var(--ctl-border)]">
            <thead>
              <tr className="bg-slate-100 dark:bg-white/[0.06] text-[color:var(--panel-text)]">
                <th rowSpan={2} className="border border-[color:var(--ctl-border)] py-2 px-2 text-center w-20">Данс</th>
                <th rowSpan={2} className="border border-[color:var(--ctl-border)] py-2 px-3 text-left">Дансны нэр</th>
                <th colSpan={2} className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-center">Эхний үлдэгдэл</th>
                <th colSpan={2} className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-center">Тайлант үеийн гүйлгээ</th>
                <th colSpan={2} className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-center">Эцсийн үлдэгдэл</th>
              </tr>
              <tr className="bg-slate-100 dark:bg-white/[0.06] text-[color:var(--panel-text)]">
                <th className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-right">Дебет</th>
                <th className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-right">Кредит</th>
                <th className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-right">Дебет</th>
                <th className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-right">Кредит</th>
                <th className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-right">Дебет</th>
                <th className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-right">Кредит</th>
              </tr>
            </thead>
            <tbody>
              {(dansniiTovchoo || []).length === 0 ? (
                <tr>
                  <td colSpan={8} className="border border-[color:var(--ctl-border)] py-8 text-center text-[color:var(--muted-text)]">
                    Гүйлгээ балансын мэдээлэл алга
                  </td>
                </tr>
              ) : (
                (dansniiTovchoo || []).map((r) => (
                  <tr key={r.dans} className="border-b border-[color:var(--ctl-border)] hover:bg-[color:var(--surface-hover)]">
                    <td className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-center font-medium text-emerald-700 dark:text-emerald-300">
                      {r.dans}
                    </td>
                    <td className="border border-[color:var(--ctl-border)] py-1.5 px-3">{r.ner}</td>
                    <td className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-right tabular-nums">{num(r.ekhniiDebet)}</td>
                    <td className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-right tabular-nums">{num(r.ekhniiKredit)}</td>
                    <td className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-right tabular-nums">{num(r.guilgeeDebet)}</td>
                    <td className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-right tabular-nums">{num(r.guilgeeKredit)}</td>
                    <td className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-right tabular-nums font-semibold">{num(r.etssiinDebet)}</td>
                    <td className="border border-[color:var(--ctl-border)] py-1.5 px-2 text-right tabular-nums font-semibold">{num(r.etssiinKredit)}</td>
                  </tr>
                ))
              )}
            </tbody>
            {(dansniiTovchoo || []).length > 0 && (
              <tfoot>
                <tr className="bg-emerald-500/10 font-bold text-[color:var(--panel-text)]">
                  <td colSpan={2} className="border border-[color:var(--ctl-border)] py-2 px-3">НИЙТ ДҮН</td>
                  <td className="border border-[color:var(--ctl-border)] py-2 px-2 text-right tabular-nums">
                    {num((dansniiTovchoo || []).reduce((s, r) => s + (r.ekhniiDebet || 0), 0))}
                  </td>
                  <td className="border border-[color:var(--ctl-border)] py-2 px-2 text-right tabular-nums">
                    {num((dansniiTovchoo || []).reduce((s, r) => s + (r.ekhniiKredit || 0), 0))}
                  </td>
                  <td className="border border-[color:var(--ctl-border)] py-2 px-2 text-right tabular-nums">
                    {num((dansniiTovchoo || []).reduce((s, r) => s + (r.guilgeeDebet || 0), 0))}
                  </td>
                  <td className="border border-[color:var(--ctl-border)] py-2 px-2 text-right tabular-nums">
                    {num((dansniiTovchoo || []).reduce((s, r) => s + (r.guilgeeKredit || 0), 0))}
                  </td>
                  <td className="border border-[color:var(--ctl-border)] py-2 px-2 text-right tabular-nums">
                    {num((dansniiTovchoo || []).reduce((s, r) => s + (r.etssiinDebet || 0), 0))}
                  </td>
                  <td className="border border-[color:var(--ctl-border)] py-2 px-2 text-right tabular-nums">
                    {num((dansniiTovchoo || []).reduce((s, r) => s + (r.etssiinKredit || 0), 0))}
                  </td>
                </tr>
              </tfoot>
            )}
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

      {/* Гарын үсэг ба тайлбар */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[color:var(--panel-text)]">
        <div>Дарга: ______________________________</div>
        <div>Нягтлан бодогч: ______________________________</div>
      </div>

      <div className="mt-5 rounded-xl border border-[color:var(--ctl-border)] bg-slate-50/70 dark:bg-white/[0.03] p-3 text-[11px] text-[color:var(--muted-text)] space-y-1">
        <div className="font-semibold text-[color:var(--panel-text)]">СӨХ-ийн санхүүгийн тайлангийн загвар</div>
        <ul className="list-disc pl-4 space-y-0.5">
          <li className="text-blue-600 dark:text-blue-400">Цэнхэр бичвэртэй нүдэнд бодит дүн оруулна.</li>
          <li>Нийлбэр мөрүүд автоматаар бодогдоно.</li>
          <li>Мөнгөн гүйлгээний төлбөрийг эерэг дүнгээр оруулна.</li>
          <li>Балансын зөрүү 0 байх ёстой.</li>
          <li>Албан ёсны батлагдсан маягт биш; СӨХ-д зориулсан ажлын загвар.</li>
        </ul>
      </div>
    </div>
  );
}

function SukhHeader({
  title,
  org,
  dateRange,
}: {
  title: string;
  org?: { ner?: string; register?: string; barilgaNer?: string };
  dateRange: [string, string];
}) {
  return (
    <div className="mb-4 border-b border-[color:var(--ctl-border)] pb-3 space-y-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-[color:var(--panel-text)]">{title}</h2>
        <span className="text-[11px] text-[color:var(--muted-text)]">Хэмжих нэгж: төгрөг</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[color:var(--muted-text)]">
        <div>
          СӨХ-ийн нэр:{" "}
          <span className="font-semibold text-[color:var(--panel-text)]">
            {org?.barilgaNer || org?.ner || "__________________"}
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
  );
}
