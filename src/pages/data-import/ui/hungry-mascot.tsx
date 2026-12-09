import { Upload } from "lucide-react"
import { cn } from "@/shared/lib/utils"
import { tf, usePlayful } from "@/shared/lib/playful"

export type MascotMood =
  | "hungry" // nothing picked yet
  | "open" // a file is being dragged over the drop zone
  | "chewing" // just ate a file (brief)
  | "gagging" // just got fed something that isn't .xlsx or .csv (brief)
  | "fed" // has files, waiting for Preview
  | "stuffed" // 5+ files picked
  | "digesting" // preview / commit running
  | "full" // every file imported
  | "sick" // the import came back with failures

const FACES: Record<MascotMood, { face: string; line: { th: string; en: string }; anim?: string }> = {
  hungry: { face: "🥺", line: { th: "หิวจัง… ขอไฟล์ Excel หรือ CSV หน่อย", en: "So hungry… feed me an Excel or CSV file" } },
  open: { face: "😮", line: { th: "อ้ามมม~", en: "Aaah~" }, anim: "scale-125" },
  chewing: { face: "😋", line: { th: "หม่ำ หม่ำ หม่ำ", en: "Nom nom nom" }, anim: "animate-chew" },
  gagging: { face: "🤢", line: { th: "แหวะ! กินได้แค่ .xlsx กับ .csv นะ", en: "Yuck! Only .xlsx or .csv, please" }, anim: "animate-head-shake" },
  fed: { face: "😊", line: { th: "อร่อย! กด Preview ให้ย่อยหน่อย", en: "Yum! Hit Preview so I can digest" } },
  stuffed: { face: "🥵", line: { th: "จุกแล้ว… ขอพักก่อน", en: "So full… give me a sec" } },
  digesting: { face: "🤔", line: { th: "กำลังย่อย…", en: "Digesting…" }, anim: "animate-chew" },
  full: { face: "😌", line: { th: "อิ่มแล้ว ขอบคุณที่เลี้ยงนะ 🍽️", en: "All full — thanks for the meal 🍽️" } },
  sick: { face: "😵‍💫", line: { th: "ท้องเสีย… บางไฟล์มีปัญหา", en: "Tummy ache… some files had problems" } },
}

/**
 * Data Import's drop-zone mascot, in place of the upload icon: begs for
 * files, opens wide while you drag one over, chews when you drop it, gags
 * on anything that isn't .xlsx or .csv, digests during preview/commit and burps
 * when the import is done. Purely decorative — the drop zone's own text
 * still says what to do.
 */
export function HungryMascot({ mood }: { mood: MascotMood }) {
  const playful = usePlayful()
  const { face, anim } = FACES[mood]
  const line = tf(FACES[mood].line)

  // Extras off: the drop zone's original upload tile.
  if (!playful) {
    return (
      <div
        className={cn(
          "flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-8 ring-primary/5 transition-transform",
          mood === "open" ? "scale-110" : "group-hover:-translate-y-0.5"
        )}
      >
        <Upload className="size-6" />
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center" aria-hidden="true">
      <span
        key={line}
        className="mb-2 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-semibold whitespace-nowrap text-foreground shadow-xs animate-in fade-in zoom-in-95 duration-200 motion-reduce:animate-none"
      >
        {line}
      </span>
      <div className="relative flex size-14 items-center justify-center rounded-2xl bg-primary/10 ring-8 ring-primary/5">
        {/* Hover drools (group = the drop zone), unless something more specific is going on */}
        <span
          key={face}
          className={cn(
            "text-3xl leading-none transition-transform duration-200 motion-reduce:animate-none motion-reduce:transition-none",
            anim,
            mood === "hungry" && "group-hover:hidden"
          )}
        >
          {face}
        </span>
        {mood === "hungry" && <span className="hidden text-3xl leading-none group-hover:inline">🤤</span>}
        {mood === "full" && (
          <span className="absolute -top-2 -right-6 animate-burp text-[11px] font-bold text-muted-foreground italic motion-reduce:animate-none">
            {tf({ th: "เอิ้ก~", en: "Burp~" })}
          </span>
        )}
      </div>
    </div>
  )
}
