import * as React from "react"
import { ChevronRight, X, Sparkles, CheckCircle2 } from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import { DatePickerField } from "@/shared/ui/date-picker-field"
import { getCurrentIsoDate } from "@/shared/lib/date-filter"
import { formatCurrency } from "@/shared/lib/format-currency"
import { useBrandCodes, useBrandName } from "@/shared/model/brands"
import type { DailySalesEntry } from "../model/types"
import { formatDayDate } from "@/shared/lib/iso-date"
import { useEscapeKey } from "@/shared/lib/use-escape-key"

interface DailySalesEntryModalProps {
  isOpen: boolean
  mode: "add" | "edit" | "view"
  entry?: DailySalesEntry | null
  onClose: () => void
  onSave: (savedEntry: DailySalesEntry) => void
}

function ModalWizardForm({
  mode,
  entry,
  onClose,
  onSave,
}: {
  mode: "add" | "edit" | "view"
  entry?: DailySalesEntry | null
  onClose: () => void
  onSave: (savedEntry: DailySalesEntry) => void
}) {
  const brandName = useBrandName()
  const [step, setStep] = React.useState<1 | 2 | 3>(1)
  const [activeAdsTab, setActiveAdsTab] = React.useState<"META" | "SHOPEE" | "LAZADA" | "TIKTOK">("META")
  const isReadOnly = mode === "view"
  const [brandSelectOpened, setBrandSelectOpened] = React.useState(false)
  const BRAND_OPTIONS = useBrandCodes(brandSelectOpened)

  // Fixed Header State
  const [brand, setBrand] = React.useState<string>(entry?.brand || BRAND_OPTIONS[0] || "")
  const [date, setDate] = React.useState<string>(entry?.date || getCurrentIsoDate())

  // This wizard is currently unreachable (mode is only ever "view" — see
  // daily-sales-page.tsx's commented-out handleOpenAdd/no edit handler), so
  // there's no saved breakdown to prefill from; every field starts at "0".
  // Step 1: Normal Basket GMV per Platform
  const [shopeeNormal, setShopeeNormal] = React.useState<string>("0")
  const [lazadaNormal, setLazadaNormal] = React.useState<string>("0")
  const [tiktokNormal, setTiktokNormal] = React.useState<string>("0")

  // Step 2: Official Live & Affiliate Live per Platform
  const [shopeeOfficialLive, setShopeeOfficialLive] = React.useState<string>("0")
  const [shopeeAffiliateLive, setShopeeAffiliateLive] = React.useState<string>("0")
  const [lazadaOfficialLive, setLazadaOfficialLive] = React.useState<string>("0")
  const [lazadaAffiliateLive, setLazadaAffiliateLive] = React.useState<string>("0")
  const [tiktokOfficialLive, setTiktokOfficialLive] = React.useState<string>("0")
  const [tiktokAffiliateLive, setTiktokAffiliateLive] = React.useState<string>("0")

  // Step 3: Ads Breakdown
  // Meta
  const [metaCpasExpense, setMetaCpasExpense] = React.useState<string>("0")
  const [metaCpasGmv, setMetaCpasGmv] = React.useState<string>("0")
  const [metaAwarenessExpense, setMetaAwarenessExpense] = React.useState<string>("0")
  const [metaAwarenessImpr, setMetaAwarenessImpr] = React.useState<string>("0")

  // Shopee Ads
  const [shopeeAdsTotalExpense, setShopeeAdsTotalExpense] = React.useState<string>("0")
  const [shopeeAdsTotalGmv, setShopeeAdsTotalGmv] = React.useState<string>("0")
  const [shopeeAdsCpcExpense, setShopeeAdsCpcExpense] = React.useState<string>("0")
  const [shopeeAdsCpcGmv, setShopeeAdsCpcGmv] = React.useState<string>("0")
  const [shopeeAdsSearchExpense, setShopeeAdsSearchExpense] = React.useState<string>("0")
  const [shopeeAdsSearchGmv, setShopeeAdsSearchGmv] = React.useState<string>("0")
  const [shopeeAdsLiveExpense, setShopeeAdsLiveExpense] = React.useState<string>("0")
  const [shopeeAdsLiveGmv, setShopeeAdsLiveGmv] = React.useState<string>("0")

  // Lazada Ads
  const [lazadaAdsExpense, setLazadaAdsExpense] = React.useState<string>("0")
  const [lazadaAdsGmv, setLazadaAdsGmv] = React.useState<string>("0")

  // TikTok Ads
  const [tiktokAdsTotalExpense, setTiktokAdsTotalExpense] = React.useState<string>("0")
  const [tiktokAdsTotalGmv, setTiktokAdsTotalGmv] = React.useState<string>("0")
  const [tiktokAdsAwarenessExpense, setTiktokAdsAwarenessExpense] = React.useState<string>("0")
  const [tiktokAdsAwarenessImpr, setTiktokAdsAwarenessImpr] = React.useState<string>("0")

  // Helper for parsing numbers
  const pNum = (val: string) => parseFloat(val) || 0

  // Calculate Total GMV in Real-time
  const totalGmvSum =
    pNum(shopeeNormal) +
    pNum(lazadaNormal) +
    pNum(tiktokNormal) +
    pNum(shopeeOfficialLive) +
    pNum(shopeeAffiliateLive) +
    pNum(lazadaOfficialLive) +
    pNum(lazadaAffiliateLive) +
    pNum(tiktokOfficialLive) +
    pNum(tiktokAffiliateLive)

  // Calculate Total Ads GMV & Expense
  const totalAdsGmvSum =
    pNum(metaCpasGmv) +
    pNum(shopeeAdsTotalGmv) +
    pNum(lazadaAdsGmv) +
    pNum(tiktokAdsTotalGmv)

  const totalAdsExpenseSum =
    pNum(metaCpasExpense) +
    pNum(metaAwarenessExpense) +
    pNum(shopeeAdsTotalExpense) +
    pNum(lazadaAdsExpense) +
    pNum(tiktokAdsTotalExpense) +
    pNum(tiktokAdsAwarenessExpense)

  const overallRoas =
    totalAdsExpenseSum > 0
      ? (totalAdsGmvSum / totalAdsExpenseSum).toFixed(2)
      : "0.00"

  // Helper to compute ROAS text
  const getRoasText = (expStr: string, gmvStr: string) => {
    const exp = pNum(expStr)
    const gmvVal = pNum(gmvStr)
    if (exp <= 0 || gmvVal <= 0) return "—"
    return `${(gmvVal / exp).toFixed(2)}x`
  }

  // Helper to compute CPM text
  const getCpmText = (expStr: string, imprStr: string) => {
    const exp = pNum(expStr)
    const impr = pNum(imprStr)
    if (exp <= 0 || impr <= 0) return "—"
    return `฿${((exp / impr) * 1000).toFixed(2)}`
  }

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isReadOnly) {
      onClose()
      return
    }

    const dateGroup = formatDayDate(date || new Date())

    const finalGmv = totalGmvSum > 0 ? totalGmvSum : pNum(entry?.gmv.replace(/[^\d.]/g, "") || "0")
    const finalAdsGmv = totalAdsGmvSum > 0 ? totalAdsGmvSum : pNum(entry?.adsGmv.replace(/[^\d.]/g, "") || "0")
    const finalExpense = totalAdsExpenseSum > 0 ? totalAdsExpenseSum : pNum(entry?.adsExpense.replace(/[^\d.]/g, "") || "0")
    const finalRoas = finalExpense > 0 ? (finalAdsGmv / finalExpense).toFixed(2) : overallRoas

    const newEntry: DailySalesEntry = {
      id: entry?.id || `ds_${Date.now()}_${brand.toLowerCase()}`,
      brand,
      brandCode: entry?.brandCode || brand,
      date,
      dateGroup,
      gmv: `฿${formatCurrency(finalGmv)}`,
      adsGmv: `฿${formatCurrency(finalAdsGmv)}`,
      adsExpense: `฿${formatCurrency(finalExpense)}`,
      roas: `${finalRoas}x`,
      rawRoas: parseFloat(finalRoas),
    }

    onSave(newEntry)
    onClose()
  }

  return (
    <div
      className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xl transition-all"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Modal Top Header */}
      <div className="flex items-center justify-between border-b border-border/80 px-8 py-5 bg-card/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary shadow-xs">
            <Sparkles className="size-5 stroke-[2.2]" />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground">
              {mode === "add"
                ? "Add Yesterday's Entry"
                : mode === "edit"
                ? `Edit Daily Entry — ${brand}`
                : `Daily Entry Details — ${brand}`}
            </h2>
            <p className="text-xs font-medium text-muted-foreground mt-0.5">
              Fill in daily figures step by step with automatic ROAS computation
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="group/icon flex size-7.5 cursor-pointer items-center justify-center rounded-xl border border-border/60 bg-card text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-95"
        >
          <X className="size-4 transition-transform duration-200 group-hover/icon:rotate-90" />
        </button>
      </div>

      {/* Persistent Brand & Date Header + Step Bar */}
      <div className="border-b border-border/70 bg-muted/15 px-8 pt-5 pb-4">
        <div className="grid grid-cols-2 gap-5">
          {/* Brand */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-foreground">
              Brand Selection
            </label>
            {isReadOnly ? (
              <div className="flex h-10 items-center rounded-xl border border-border bg-card px-3.5 text-xs font-bold text-foreground shadow-2xs">
                {brand}
              </div>
            ) : (
              <Select
                value={brand}
                onValueChange={(val) => val && setBrand(val)}
                onOpenChange={(open) => open && setBrandSelectOpened(true)}
              >
                <SelectTrigger className="h-10 w-full rounded-xl border-border/80 bg-card px-3.5 text-xs font-semibold text-foreground shadow-2xs">
                  <SelectValue placeholder="Select Brand">{(v: string) => (v ? brandName(v) : "Select Brand")}</SelectValue>
                </SelectTrigger>
                <SelectContent className="min-w-[150px]">
                  {BRAND_OPTIONS.map((b) => (
                    <SelectItem key={b} value={b}>
                      {brandName(b)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Date */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-foreground">
              Entry Date
            </label>
            <DatePickerField
              value={date}
              onChange={setDate}
              disabled={isReadOnly}
            />
          </div>
        </div>

        {/* 3 Steps Navigation Tab Pills */}
        <div className="mt-5 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`flex items-center justify-center gap-2 rounded-xl py-2 px-3 text-xs font-bold transition-all ${
              step === 1
                ? "bg-primary text-primary-foreground shadow-xs shadow-primary/25"
                : step > 1
                ? "bg-card border border-border text-foreground hover:bg-muted/40"
                : "bg-card border border-border/70 text-muted-foreground hover:bg-muted/40"
            }`}
          >
            <span className="flex size-4.5 items-center justify-center rounded-full bg-black/15 text-[10px]">
              1
            </span>
            <span>Normal Basket</span>
          </button>

          <button
            type="button"
            onClick={() => setStep(2)}
            className={`flex items-center justify-center gap-2 rounded-xl py-2 px-3 text-xs font-bold transition-all ${
              step === 2
                ? "bg-primary text-primary-foreground shadow-xs shadow-primary/25"
                : step > 2
                ? "bg-card border border-border text-foreground hover:bg-muted/40"
                : "bg-card border border-border/70 text-muted-foreground hover:bg-muted/40"
            }`}
          >
            <span className="flex size-4.5 items-center justify-center rounded-full bg-black/15 text-[10px]">
              2
            </span>
            <span>Live Streams</span>
          </button>

          <button
            type="button"
            onClick={() => setStep(3)}
            className={`flex items-center justify-center gap-2 rounded-xl py-2 px-3 text-xs font-bold transition-all ${
              step === 3
                ? "bg-primary text-primary-foreground shadow-xs shadow-primary/25"
                : "bg-card border border-border/70 text-muted-foreground hover:bg-muted/40"
            }`}
          >
            <span className="flex size-4.5 items-center justify-center rounded-full bg-black/15 text-[10px]">
              3
            </span>
            <span>Ads Breakdown</span>
          </button>
        </div>
      </div>

      {/* Scrollable Step Content Body */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 [scrollbar-width:thin]">
        {/* ================= STEP 1 ================= */}
        {step === 1 && (
          <div className="flex flex-col gap-6 animate-in fade-in duration-200">
            <div>
              <h3 className="text-base font-bold text-foreground">
                Step 1 — Normal Basket GMV per Platform
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Enter regular store checkout gross merchandise value for each channel.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {/* Shopee */}
              <div className="flex flex-col gap-2 rounded-2xl border border-border/80 bg-card p-4.5 shadow-2xs transition-all hover:border-primary/30">
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-[#f97316]" />
                  <span className="text-xs font-bold text-foreground">Shopee Basket</span>
                </div>
                <div className="relative flex items-center mt-1">
                  <span className="pointer-events-none absolute left-3.5 text-xs font-bold text-muted-foreground">฿</span>
                  <input
                    type="number"
                    disabled={isReadOnly}
                    value={shopeeNormal}
                    onChange={(e) => setShopeeNormal(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border/80 bg-card pl-8 pr-3.5 text-sm font-bold text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              {/* Lazada */}
              <div className="flex flex-col gap-2 rounded-2xl border border-border/80 bg-card p-4.5 shadow-2xs transition-all hover:border-primary/30">
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-[#6366f1]" />
                  <span className="text-xs font-bold text-foreground">Lazada Basket</span>
                </div>
                <div className="relative flex items-center mt-1">
                  <span className="pointer-events-none absolute left-3.5 text-xs font-bold text-muted-foreground">฿</span>
                  <input
                    type="number"
                    disabled={isReadOnly}
                    value={lazadaNormal}
                    onChange={(e) => setLazadaNormal(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border/80 bg-card pl-8 pr-3.5 text-sm font-bold text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              {/* TikTok */}
              <div className="flex flex-col gap-2 rounded-2xl border border-border/80 bg-card p-4.5 shadow-2xs transition-all hover:border-primary/30">
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-[#06b6d4]" />
                  <span className="text-xs font-bold text-foreground">TikTok Basket</span>
                </div>
                <div className="relative flex items-center mt-1">
                  <span className="pointer-events-none absolute left-3.5 text-xs font-bold text-muted-foreground">฿</span>
                  <input
                    type="number"
                    disabled={isReadOnly}
                    value={tiktokNormal}
                    onChange={(e) => setTiktokNormal(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border/80 bg-card pl-8 pr-3.5 text-sm font-bold text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 2 ================= */}
        {step === 2 && (
          <div className="flex flex-col gap-6 animate-in fade-in duration-200">
            <div>
              <h3 className="text-base font-bold text-foreground">
                Step 2 — Official Live & Affiliate Live per Platform
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Enter gross merchandise value generated through brand official live streams and affiliate creators.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {/* Shopee Live */}
              <div className="rounded-2xl border border-border/80 bg-card p-4.5 shadow-2xs flex flex-col gap-3">
                <div className="flex items-center gap-2 border-b border-border/50 pb-2">
                  <span className="size-2 rounded-full bg-[#f97316]" />
                  <span className="text-xs font-bold text-foreground">Shopee Live Stream</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-muted-foreground uppercase">Official Live (฿)</label>
                    <input
                      type="number"
                      disabled={isReadOnly}
                      value={shopeeOfficialLive}
                      onChange={(e) => setShopeeOfficialLive(e.target.value)}
                      className="h-9.5 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-muted-foreground uppercase">Affiliate Live (฿)</label>
                    <input
                      type="number"
                      disabled={isReadOnly}
                      value={shopeeAffiliateLive}
                      onChange={(e) => setShopeeAffiliateLive(e.target.value)}
                      className="h-9.5 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Lazada Live */}
              <div className="rounded-2xl border border-border/80 bg-card p-4.5 shadow-2xs flex flex-col gap-3">
                <div className="flex items-center gap-2 border-b border-border/50 pb-2">
                  <span className="size-2 rounded-full bg-[#6366f1]" />
                  <span className="text-xs font-bold text-foreground">Lazada Live Stream</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-muted-foreground uppercase">Official Live (฿)</label>
                    <input
                      type="number"
                      disabled={isReadOnly}
                      value={lazadaOfficialLive}
                      onChange={(e) => setLazadaOfficialLive(e.target.value)}
                      className="h-9.5 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-muted-foreground uppercase">Affiliate Live (฿)</label>
                    <input
                      type="number"
                      disabled={isReadOnly}
                      value={lazadaAffiliateLive}
                      onChange={(e) => setLazadaAffiliateLive(e.target.value)}
                      className="h-9.5 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* TikTok Live */}
              <div className="rounded-2xl border border-border/80 bg-card p-4.5 shadow-2xs flex flex-col gap-3">
                <div className="flex items-center gap-2 border-b border-border/50 pb-2">
                  <span className="size-2 rounded-full bg-[#06b6d4]" />
                  <span className="text-xs font-bold text-foreground">TikTok Live Stream</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-muted-foreground uppercase">Official Live (฿)</label>
                    <input
                      type="number"
                      disabled={isReadOnly}
                      value={tiktokOfficialLive}
                      onChange={(e) => setTiktokOfficialLive(e.target.value)}
                      className="h-9.5 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-muted-foreground uppercase">Affiliate Live (฿)</label>
                    <input
                      type="number"
                      disabled={isReadOnly}
                      value={tiktokAffiliateLive}
                      onChange={(e) => setTiktokAffiliateLive(e.target.value)}
                      className="h-9.5 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Total Calculated GMV Banner */}
            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4.5 flex items-center justify-between shadow-2xs">
              <div>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  Total Calculated Daily GMV
                </span>
                <p className="text-[11px] text-muted-foreground">
                  (Normal Basket + Official Live + Affiliate Live)
                </p>
              </div>
              <span className="text-2xl font-black text-emerald-500">
                ฿{formatCurrency(totalGmvSum)}
              </span>
            </div>
          </div>
        )}

        {/* ================= STEP 3 ================= */}
        {step === 3 && (
          <div className="flex flex-col gap-6 animate-in fade-in duration-200">
            <div>
              <h3 className="text-base font-bold text-foreground">
                Step 3 — Ads Breakdown (ROAS Calculated Live)
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Enter expense and GMV figures. ROAS and CPM are automatically computed in real-time.
              </p>
            </div>

            {/* Platform Sub-Tabs */}
            <div className="flex items-center gap-2 border-b border-border pb-3">
              {(["META", "SHOPEE", "LAZADA", "TIKTOK"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveAdsTab(tab)}
                  className={`flex h-9 cursor-pointer items-center rounded-xl px-4 text-xs font-bold transition-all ${
                    activeAdsTab === tab
                      ? "bg-primary text-primary-foreground shadow-xs shadow-primary/25"
                      : "bg-card border border-border/70 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Platform Tab 1: META */}
            {activeAdsTab === "META" && (
              <div className="flex flex-col gap-4 animate-in fade-in duration-150">
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-border/50 pb-2">
                    <span className="text-xs font-bold text-foreground">Meta CPAS Campaign</span>
                    <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                      ROAS: {getRoasText(metaCpasExpense, metaCpasGmv)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">CPAS Expense (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={metaCpasExpense}
                        onChange={(e) => setMetaCpasExpense(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">CPAS GMV (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={metaCpasGmv}
                        onChange={(e) => setMetaCpasGmv(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs flex flex-col gap-4">
                  <span className="text-xs font-bold text-foreground border-b border-border/50 pb-2">Meta Awareness Campaign</span>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">Awareness Expense (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={metaAwarenessExpense}
                        onChange={(e) => setMetaAwarenessExpense(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">Awareness Impr./View</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={metaAwarenessImpr}
                        onChange={(e) => setMetaAwarenessImpr(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Platform Tab 2: SHOPEE */}
            {activeAdsTab === "SHOPEE" && (
              <div className="flex flex-col gap-4 animate-in fade-in duration-150">
                {/* Total Shopee */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-border/50 pb-2">
                    <span className="text-xs font-bold text-foreground">Total Shopee Ads</span>
                    <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                      ROAS: {getRoasText(shopeeAdsTotalExpense, shopeeAdsTotalGmv)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">Total Expense (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={shopeeAdsTotalExpense}
                        onChange={(e) => setShopeeAdsTotalExpense(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">Total GMV (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={shopeeAdsTotalGmv}
                        onChange={(e) => setShopeeAdsTotalGmv(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* CPC Shopee */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-border/50 pb-2">
                    <span className="text-xs font-bold text-foreground">CPC Ads</span>
                    <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                      ROAS: {getRoasText(shopeeAdsCpcExpense, shopeeAdsCpcGmv)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">CPC Expense (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={shopeeAdsCpcExpense}
                        onChange={(e) => setShopeeAdsCpcExpense(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">CPC GMV (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={shopeeAdsCpcGmv}
                        onChange={(e) => setShopeeAdsCpcGmv(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Search Brand Ads */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-border/50 pb-2">
                    <span className="text-xs font-bold text-foreground">Search Brand Ads</span>
                    <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                      ROAS: {getRoasText(shopeeAdsSearchExpense, shopeeAdsSearchGmv)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">Search Brand Expense (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={shopeeAdsSearchExpense}
                        onChange={(e) => setShopeeAdsSearchExpense(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">Search Brand GMV (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={shopeeAdsSearchGmv}
                        onChange={(e) => setShopeeAdsSearchGmv(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Live Ads */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-border/50 pb-2">
                    <span className="text-xs font-bold text-foreground">Live Ads</span>
                    <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                      ROAS: {getRoasText(shopeeAdsLiveExpense, shopeeAdsLiveGmv)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">Live Expense (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={shopeeAdsLiveExpense}
                        onChange={(e) => setShopeeAdsLiveExpense(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">Live GMV (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={shopeeAdsLiveGmv}
                        onChange={(e) => setShopeeAdsLiveGmv(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Platform Tab 3: LAZADA */}
            {activeAdsTab === "LAZADA" && (
              <div className="flex flex-col gap-4 animate-in fade-in duration-150">
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-border/50 pb-2">
                    <span className="text-xs font-bold text-foreground">Lazada Ads Campaign</span>
                    <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                      ROAS: {getRoasText(lazadaAdsExpense, lazadaAdsGmv)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">Lazada Expense (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={lazadaAdsExpense}
                        onChange={(e) => setLazadaAdsExpense(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">Lazada GMV (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={lazadaAdsGmv}
                        onChange={(e) => setLazadaAdsGmv(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Platform Tab 4: TIKTOK */}
            {activeAdsTab === "TIKTOK" && (
              <div className="flex flex-col gap-4 animate-in fade-in duration-150">
                {/* Total TikTok Ads */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-border/50 pb-2">
                    <span className="text-xs font-bold text-foreground">Total TikTok Ads</span>
                    <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                      ROAS: {getRoasText(tiktokAdsTotalExpense, tiktokAdsTotalGmv)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">Total Expense (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={tiktokAdsTotalExpense}
                        onChange={(e) => setTiktokAdsTotalExpense(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">Total GMV (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={tiktokAdsTotalGmv}
                        onChange={(e) => setTiktokAdsTotalGmv(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* TikTok Awareness */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-border/50 pb-2">
                    <span className="text-xs font-bold text-foreground">TikTok Awareness</span>
                    <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
                      CPM: {getCpmText(tiktokAdsAwarenessExpense, tiktokAdsAwarenessImpr)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">Awareness Expense (฿)</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={tiktokAdsAwarenessExpense}
                        onChange={(e) => setTiktokAdsAwarenessExpense(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase">Awareness Impression</label>
                      <input
                        type="number"
                        disabled={isReadOnly}
                        value={tiktokAdsAwarenessImpr}
                        onChange={(e) => setTiktokAdsAwarenessImpr(e.target.value)}
                        className="h-10 rounded-xl border border-border/80 bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal Footer Controls */}
      <div className="flex items-center justify-between border-t border-border/80 px-8 py-4 bg-card">
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 cursor-pointer items-center rounded-xl border border-border/80 bg-card px-5 text-xs font-bold text-foreground transition-all hover:bg-muted active:scale-95"
        >
          Cancel
        </button>

        <div className="flex items-center gap-2.5">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-border/80 bg-card px-5 text-xs font-bold text-foreground transition-all hover:bg-muted active:scale-95"
            >
              ← Back
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-xl bg-primary px-6 text-xs font-bold text-primary-foreground shadow-sm shadow-primary/25 transition-all duration-200 hover:bg-primary/90 active:scale-95"
            >
              <span>Next</span>
              <ChevronRight className="size-3.5 stroke-[2.5]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinalSubmit}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-xl bg-primary px-7 text-xs font-bold text-primary-foreground shadow-sm shadow-primary/25 transition-all duration-200 hover:bg-primary/90 active:scale-95"
            >
              <CheckCircle2 className="size-4" />
              <span>{isReadOnly ? "Close" : "Save Entry"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function DailySalesEntryModal({
  isOpen,
  mode,
  entry,
  onClose,
  onSave,
}: DailySalesEntryModalProps) {
  useEscapeKey(isOpen, onClose)
  if (!isOpen) return null

  return (
    <div
      data-modal
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 sm:p-6 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <ModalWizardForm
        key={`${mode}-${entry?.id || "new"}`}
        mode={mode}
        entry={entry}
        onClose={onClose}
        onSave={onSave}
      />
    </div>
  )
}
