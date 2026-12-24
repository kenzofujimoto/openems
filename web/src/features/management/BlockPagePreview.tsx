import { ShieldCheck } from "lucide-react";
import type { BlockPage } from "@/lib/blockPage";
import { t } from "@/lib/messages";

/** The agent renders the same layout. The host and category here are illustrative only. */
export function BlockPagePreview({ page }: { page: BlockPage }) {
  const { primary_color: primary, secondary_color: secondary } = page;
  return <section aria-label={t("Prévia da página de bloqueio")} className="min-w-0">
    <p className="mb-2 text-sm font-medium text-ink">{t("Prévia")}</p>
    <div className="overflow-hidden rounded-lg border border-line bg-[#f6f7f9] text-base leading-[1.6] text-[#515356]">
      <svg aria-hidden className="h-1.5 w-full" viewBox="0 0 100 6" preserveAspectRatio="none">
        <rect width="10" height="6" fill="#888b8d" />
        <rect x="10" width="20" height="6" fill={secondary} />
        <rect x="30" width="70" height="6" fill={primary} />
      </svg>
      <div className="flex flex-wrap items-center gap-3 p-6">
        {page.logo_png
          ? <img src={"data:image/png;base64," + page.logo_png} alt={page.organization} className="h-10 max-w-40 object-contain" />
          : <ShieldCheck size={40} color={primary} aria-hidden />}
        <svg role="presentation" height="32" className="min-w-36 flex-1 text-[21px] font-semibold">
          <text y="23" fill={primary} textLength={page.organization.length > 18 ? "98%" : undefined}
            lengthAdjust="spacingAndGlyphs">{page.organization}</text>
        </svg>
      </div>
      <div className="m-6 rounded-2xl border border-[#e7e9ec] bg-white px-6 py-8 text-center wrap-anywhere">
        <div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-[#e7f6f3]">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden>
            <rect x="4" y="10.5" width="16" height="10" rx="2.5" stroke={primary} strokeWidth="1.8" />
            <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke={primary} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="12" cy="15.5" r="1.4" fill={secondary} />
          </svg>
        </div>
        <h3 className="text-[28px] font-medium tracking-tight text-[#1f2428]">{page.title}</h3>
        <span className="my-4 inline-block rounded-lg border border-[#e7e9ec] bg-[#f6f7f9] px-3.5 py-2 font-mono text-[15px] text-[#1f2428]">example.com</span>
        {page.show_category && <p className="-mt-2 mb-5 font-medium text-[#1f2428]">Category: Social media</p>}
        <p className="whitespace-pre-line">{page.message}</p>
        {page.contact && <p className="mt-2">{page.contact}</p>}
      </div>
      {page.footer && <p className="p-5 text-center text-[13px] wrap-anywhere">{page.footer}</p>}
    </div>
    <p className="mt-2 text-xs text-ink-muted">{t("A prévia usa um domínio e uma categoria de exemplo.")}</p>
  </section>;
}
