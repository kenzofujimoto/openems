import { useLocale } from "@/lib/locale";
import { t } from "@/lib/messages";
import { useState } from "react";
import { Plus } from "lucide-react";
import { ConsoleTable, TableCount, TableSearch, TableTools } from "@/features/management/ConsoleTable";
import { ErrorNotice, InfoNotice, PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import {
  useDeleteLocationPolicy, useEndpoints, useIsAdmin, useLocationPolicies,
  useNetworkLocations, useProfileSummaries, useSaveLocationPolicy,
} from "@/lib/queries";
import type { NetworkLocation } from "@/lib/schemas";
import { DeleteLocationDialog, FIELD_CLASS, LocationDialog } from "./LocationDialog";

function signals(location: NetworkLocation): string {
  return [
    location.cidrs.length ? location.cidrs.length === 1 ? t("1 faixa local") : `${location.cidrs.length} ${t("faixas locais")}` : "",
    location.gateway_macs.length ? t("MAC do gateway") : "",
    location.dns_suffixes.length ? t("Sufixo DNS") : "",
    location.public_cidrs.length ? t("IP público") : "",
    location.probe ? t("Certificado interno") : "",
  ].filter(Boolean).join(" · ");
}

function LocationMappings({ locations, isAdmin }: { locations: NetworkLocation[]; isAdmin: boolean }) {
  const mappings = useLocationPolicies();
  const profiles = useProfileSummaries();
  const endpoints = useEndpoints();
  const save = useSaveLocationPolicy();
  const remove = useDeleteLocationPolicy();
  const [group, setGroup] = useState("");
  const [local, setLocal] = useState("");
  const [inside, setInside] = useState("");
  const groups = [...new Set([...(profiles.data ?? []).map((item) => item.vdom), ...(endpoints.data ?? []).map((item) => item.effective_vdom)])].filter(Boolean).sort();
  const profileNames = (profiles.data ?? []).map((profile) => profile.vdom).sort();
  const selectedGroup = groups.includes(group) ? group : groups[0] || "";
  const selectedLocal = locations.some((location) => location.id === local) ? local : locations[0]?.id || "";
  const selectedInside = profileNames.includes(inside) ? inside : profileNames[0] || "";
  const locationName = (id: string) => locations.find((location) => location.id === id)?.name ?? id;
  return (
    <Card>
      <CardHeader title={t("Perfil dentro do local")} description={t("O grupo mantém seu perfil normal fora da empresa. Para desligar o filtro dentro dela, escolha um perfil publicado sem bloqueios.")} />
      <div className="space-y-3 p-4">
        {mappings.isError ? <ErrorNotice message={t("Não foi possível carregar os mapeamentos.")} onRetry={() => void mappings.refetch()} /> : null}
        {mappings.isPending ? <p role="status" className="text-sm text-ink-muted">{t("Carregando mapeamentos…")}</p> : null}
        {isAdmin ? (
          <>
            {profiles.isError || endpoints.isError ? <ErrorNotice message={t("Não foi possível carregar os grupos e perfis.")} onRetry={() => { void profiles.refetch(); void endpoints.refetch(); }} /> : null}
            <form aria-label={t("Perfil dentro do local")} className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-4" onSubmit={(event) => {
              event.preventDefault();
              if (selectedGroup && selectedLocal && selectedInside) save.mutate({ vdom: selectedGroup, location_id: selectedLocal, inside_vdom: selectedInside });
            }}>
              <label className="text-sm text-ink-soft">{t("Grupo")}<select className={`mt-1 ${FIELD_CLASS}`} value={selectedGroup} onChange={(event) => setGroup(event.target.value)}>{groups.map((value) => <option key={value}>{value}</option>)}</select></label>
              <label className="text-sm text-ink-soft">{t("Local")}<select className={`mt-1 ${FIELD_CLASS}`} value={selectedLocal} onChange={(event) => setLocal(event.target.value)}>{locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}</select></label>
              <label className="text-sm text-ink-soft">{t("Perfil interno")}<select className={`mt-1 ${FIELD_CLASS}`} value={selectedInside} onChange={(event) => setInside(event.target.value)}>{profileNames.map((value) => <option key={value}>{value}</option>)}</select></label>
              <Button type="submit" variant="primary" disabled={save.isPending || mappings.isPending || mappings.isError || !selectedGroup || !selectedLocal || !selectedInside || profiles.isError || endpoints.isError}>{save.isPending ? t("Salvando…") : t("Salvar mapeamento")}</Button>
            </form>
            {save.isError || remove.isError ? <p role="alert" className="text-sm text-danger">{t("Não foi possível alterar o mapeamento. Confira se o perfil ainda existe e tente de novo.")}</p> : null}
          </>
        ) : null}
        {mappings.isSuccess && !mappings.data.length ? <p className="text-sm text-ink-muted">{t("Sem mapeamentos, os grupos usam sempre a política de fora.")}</p> : null}
        {mappings.data?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] [&_td]:px-3 [&_th]:px-3 [&_tr:hover]:bg-rsm-blue-soft">
              <caption className="sr-only">{t("Perfis por grupo e local")}</caption>
              <thead className="border-y border-line bg-canvas text-ink-soft"><tr><th className="py-2 pr-3 font-medium">{t("Grupo")}</th><th className="py-2 pr-3 font-medium">{t("Local")}</th><th className="py-2 pr-3 font-medium">{t("Perfil interno")}</th>{isAdmin ? <th className="py-2 text-right font-medium">{t("Ações")}</th> : null}</tr></thead>
              <tbody className="divide-y divide-line">
                {mappings.data.map((mapping) => (
                  <tr key={`${mapping.vdom}:${mapping.location_id}`}><td className="py-2 pr-3">{mapping.vdom}</td><td className="py-2 pr-3">{locationName(mapping.location_id)}</td><td className="py-2 pr-3">{mapping.inside_vdom}</td>{isAdmin ? <td className="py-2 text-right"><Button size="sm" variant="ghost" disabled={remove.isPending} aria-label={`${t("Remover mapeamento de")} ${mapping.vdom} ${t("em")} ${locationName(mapping.location_id)}`} onClick={() => remove.mutate(mapping)}>{t("Remover")}</Button></td> : null}</tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </Card>
  );
}

function networkValues(location: NetworkLocation) {
  return [...location.cidrs, ...location.gateway_macs, ...location.dns_suffixes, ...location.public_cidrs, location.probe?.host].filter(Boolean).join(" · ");
}

export function LocationsPage() {
  useLocale();
  const locations = useNetworkLocations();
  const isAdmin = useIsAdmin();
  const [editing, setEditing] = useState<NetworkLocation | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<NetworkLocation | null>(null);
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const rows = (locations.data ?? []).filter((location) =>
    [location.id, location.name, signals(location), networkValues(location)].some((value) => value.toLowerCase().includes(query)));

  return (
    <div className="space-y-4">
      <PageHeader title={t("Locais de rede")} description={t("O agente identifica a rede e escolhe a política mesmo sem contato com o servidor.")} />
      {locations.isError ? <ErrorNotice message={t("Não foi possível carregar os locais de rede.")} onRetry={() => void locations.refetch()} /> : null}
      <Card>
        <CardHeader title={t("Locais cadastrados")} description={t("As definições são enviadas aos grupos que têm um perfil interno mapeado.")} />
        <div className="mt-3">
          <TableTools>
            {isAdmin ? (
              <Button disabled={locations.isPending || locations.isError} onClick={() => setEditing(null)}>
                <Plus className="size-4" aria-hidden="true" />{t("Novo local")}
              </Button>
            ) : null}
            <TableSearch label={t("Buscar locais")} placeholder={t("Nome, identificador ou sinal de rede")} value={search} onChange={setSearch} />
          </TableTools>
        </div>
        {locations.isPending ? <p role="status" className="p-4 text-sm text-ink-muted">{t("Carregando locais…")}</p> : null}
        {locations.data?.length ? (
          <>
            <ConsoleTable caption={t("Locais de rede cadastrados")} columns={[t("Local"), t("Sinais"), ...(isAdmin ? [t("Ações")] : [])]}>
              {rows.map((location) => (
                <tr key={location.id}>
                  <td className="max-w-64 font-semibold break-words">{location.name}<span className="block font-mono text-xs font-normal text-ink-muted">{location.id}</span></td>
                  <td className="min-w-44 text-ink-soft">
                    <details>
                      <summary className="cursor-pointer">{signals(location)}</summary>
                      <p className="mt-1 max-w-xl font-mono text-xs break-words">{networkValues(location)}</p>
                    </details>
                  </td>
                  {isAdmin ? (
                    <td className="w-px">
                      <div className="flex gap-2">
                        <Button size="sm" aria-label={`${t("Editar")} ${location.name}`} onClick={() => setEditing(location)}>{t("Editar")}</Button>
                        <Button size="sm" aria-label={`${t("Excluir")} ${location.name}`} onClick={() => setDeleting(location)}>{t("Excluir")}</Button>
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </ConsoleTable>
            {!rows.length ? <p className="p-4 text-sm text-ink-muted">{t("Nenhum local corresponde à busca.")}</p> : null}
            <TableCount shown={rows.length} total={locations.data.length} noun={t("locais")} />
          </>
        ) : locations.isSuccess ? <p className="p-4 text-sm text-ink-muted">{t("Nenhum local cadastrado.")}{isAdmin ? ` ${t("Adicione os sinais de rede da empresa para começar.")}` : ""}</p> : null}
      </Card>
      <InfoNotice>{t("O IP público de saída pode identificar um local sozinho. Os demais sinais exigem pelo menos dois tipos. Se mais de um local corresponder, vale o primeiro em ordem de nome. Sem confirmação, vale a política de fora.")}</InfoNotice>
      {locations.data ? <LocationMappings locations={locations.data} isAdmin={isAdmin} /> : null}
      {isAdmin && editing !== undefined ? <LocationDialog key={editing?.id ?? "new"} location={editing} onClose={() => setEditing(undefined)} /> : null}
      {isAdmin && deleting ? <DeleteLocationDialog location={deleting} onClose={() => setDeleting(null)} /> : null}
    </div>
  );
}
