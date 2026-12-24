import { useState } from "react";
import { InfoNotice } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FIELD_CLASS, PolicyForm, PolicyWorkspace, type EditorProps } from "@/features/policies/PolicyWorkspace";
import { blockPageSchema, loadRsmPage, neutralPage, readLogo, type BlockPage } from "@/lib/blockPage";
import { t } from "@/lib/messages";
import { BlockPagePreview } from "./BlockPagePreview";

const textFields = [
  ["organization", "Organização", 100],
  ["title", "Título", 100],
  ["message", "Mensagem", 500],
  ["contact", "Contato", 160],
  ["footer", "Rodapé", 160],
] as const;

const colors = [["primary_color", "Cor primária"], ["secondary_color", "Cor secundária"]] as const;

function Editor({ profile, ...props }: EditorProps) {
  const original = profile?.body.block_page;
  const [draft, setDraft] = useState<BlockPage | undefined>(original);
  const [loading, setLoading] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const page = draft ?? neutralPage;
  const dirty = JSON.stringify(draft) !== JSON.stringify(original);
  const valid = blockPageSchema.safeParse(page).success;

  if (!profile) return <InfoNotice>{t("Publique uma política para este grupo antes de personalizar a página de bloqueio.")}</InfoNotice>;

  function update(change: Partial<BlockPage>) {
    setDraft({ ...page, ...change });
  }

  async function load(file?: File) {
    setLoading(true);
    setLogoError(false);
    try {
      if (file) update({ logo_png: await readLogo(file) });
      else setDraft(await loadRsmPage());
    } catch {
      setLogoError(true);
    } finally {
      setLoading(false);
    }
  }

  return <PolicyForm {...props} profile={profile} section="block_page" build={() => draft ?? {}}
    extend={body => {
      if (!draft) delete body.block_page;
      return body;
    }}
    submitDisabled={loading || logoError || !valid || !dirty}>
    <p className="text-sm text-warning">{t("O agente 1.0.0 não suporta personalização. Atualize o agente para exibir esta página.")}</p>
    <div className="grid min-w-0 gap-6 xl:grid-cols-2">
      <fieldset disabled={loading || props.readonly} className="min-w-0 space-y-3 text-sm text-ink-soft">
        <legend className="mb-2 font-medium">{t("Personalização por grupo")} · {profile.vdom} · v{profile.version}</legend>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => void load()}>{t("Usar modelo RSM")}</Button>
          <Button size="sm" onClick={() => { setDraft(undefined); setLogoError(false); }}>{t("Restaurar padrão OpenEMS")}</Button>
        </div>
        {textFields.map(([key, label, limit]) => {
          const input = {
            className: "mt-1 " + FIELD_CLASS, value: page[key] ?? "", maxLength: limit,
            required: key !== "contact" && key !== "footer",
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => update({ [key]: event.target.value }),
          };
          return <label className="block" key={key}>{t(label)}
            {key === "message" ? <textarea {...input} rows={3} /> : <input {...input} />}
          </label>;
        })}
        {!valid && <p role="alert" className="text-danger">{t("Use texto simples. Organização, título e mensagem são obrigatórios.")}</p>}
        <div className="flex flex-wrap gap-6">
          {colors.map(([key, label]) => <label key={key} className="flex items-center gap-2">
            <input type="color" className="size-8 cursor-pointer rounded-sm border border-control" value={page[key]}
              aria-label={t(label)} onChange={event => update({ [key]: event.target.value })} />
            <span>{t(label)}<span className="block font-mono text-xs">{page[key]}</span></span>
          </label>)}
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={page.show_category} onChange={event => update({ show_category: event.target.checked })} />
          {t("Exibir categoria")}
        </label>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex min-w-0 cursor-pointer items-center gap-2">{t("Logo PNG")}
            <input type="file" accept="image/png" className="peer sr-only" aria-label={t("Logo PNG")}
              onChange={event => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void load(file);
              }} />
            <span className="rounded-sm border border-control bg-surface px-2.5 py-1.5 text-[13px] font-medium hover:bg-rsm-blue-soft peer-focus-visible:outline">{t("Escolher PNG")}</span>
          </label>
          {(page.logo_png || logoError) && <Button size="sm" onClick={() => { update({ logo_png: "" }); setLogoError(false); }}>{t("Remover logo")}</Button>}
        </div>
        <p className="text-xs text-ink-muted">{t("Somente PNG estático, até 48 KiB e 1024 × 512 px.")}</p>
        {loading && <p role="status">{t("Carregando…")}</p>}
        {logoError && <p role="alert" className="text-danger">{t("Não foi possível ler o logo. Selecione um PNG estático válido de até 48 KiB e 1024 × 512 px.")}</p>}
      </fieldset>
      <BlockPagePreview page={page} />
    </div>
  </PolicyForm>;
}

export function BlockPageSettings() {
  return <Card id="block-page" className="scroll-mt-16 p-4">
    <PolicyWorkspace publishedOnly title={t("Página de bloqueio")}
      description={t("O conteúdo abaixo é exibido nos dispositivos do grupo. O idioma do painel não altera esses textos.")}>
      {props => <Editor {...props} />}
    </PolicyWorkspace>
  </Card>;
}
