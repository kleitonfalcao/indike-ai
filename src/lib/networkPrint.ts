import { FUNNEL_STAGE_LABELS } from '@/lib/constants';
import { formatCurrency, formatDateBr, formatPhone } from '@/lib/masks';
import type { PersonRecord, SaleRecord } from '@/types/domain';

interface PrintNetworkParams {
  tenantName: string;
  viewMode: 'list' | 'details' | 'tree';
  focusPerson: PersonRecord | null;
  filterSummary: string;
  filteredPeople: PersonRecord[];
  rootNodes: PersonRecord[];
  childrenMap: Map<string, PersonRecord[]>;
  personById: Map<string, PersonRecord>;
  relativeLevelsMap: Map<string, number>;
  globalLevelsMap: Map<string, number>;
  descendantsMap: Map<string, number>;
  salesByBuyer: Map<string, SaleRecord[]>;
  matchedIds: Set<string>;
}

function esc(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildTreeRowsHtml(params: PrintNetworkParams): string {
  const rows: string[] = [];
  const visited = new Set<string>();

  function walk(node: PersonRecord, depth: number) {
    if (visited.has(node.id)) return;
    visited.add(node.id);
    const rel = params.relativeLevelsMap.get(node.id) ?? depth;
    const glob = params.globalLevelsMap.get(node.id) ?? depth;
    const levelBadge = params.focusPerson && rel > 0 ? `L${rel} (N${glob})` : `N${glob}`;
    const sales = params.salesByBuyer.get(node.id) ?? [];
    const totalCredit = sales.reduce((acc, s) => acc + Number(s.credit_value), 0);
    const desc = params.descendantsMap.get(node.id) ?? 0;
    const muted = !params.matchedIds.has(node.id) ? ' style="opacity:0.45"' : '';
    const indentPx = Math.min(depth, 7) * 18;
    const phone = node.is_root ? 'Raiz' : formatPhone(node.phone);
    const interest =
      node.intent === 'buyer'
        ? [node.interest_goal, node.credit_range].filter(Boolean).join(' · ')
        : '';

    rows.push(
      `<tr${muted}>
        <td class="chk">☐</td>
        <td style="padding-left:${indentPx + 8}px">
          <span class="lvl">${esc(levelBadge)}</span>
          <strong>${esc(node.full_name)}</strong>
          <span class="code">${esc(node.referral_code)}</span>
          ${interest ? `<div class="sub">${esc(interest)}</div>` : ''}
        </td>
        <td class="nowrap">${esc(phone)}</td>
        <td>${esc(FUNNEL_STAGE_LABELS[node.funnel_stage])}${sales.length > 0 ? ` · <strong>${esc(formatCurrency(totalCredit))}</strong>` : ''}</td>
        <td class="nowrap">+${desc}</td>
        <td class="notes"></td>
      </tr>`,
    );

    for (const child of params.childrenMap.get(node.id) ?? []) {
      walk(child, depth + 1);
    }
  }

  for (const root of params.rootNodes) {
    walk(root, 0);
  }
  return rows.join('');
}

function buildFlatRowsHtml(params: PrintNetworkParams): string {
  return params.filteredPeople
    .map((person) => {
      const rel = params.relativeLevelsMap.get(person.id) ?? 0;
      const glob = params.globalLevelsMap.get(person.id) ?? 0;
      const levelBadge = params.focusPerson && rel > 0 ? `L${rel} (N${glob})` : `N${glob}`;
      const parent = person.parent_id ? params.personById.get(person.parent_id) : null;
      const sales = params.salesByBuyer.get(person.id) ?? [];
      const totalCredit = sales.reduce((acc, s) => acc + Number(s.credit_value), 0);
      const phone = person.is_root ? 'Raiz' : formatPhone(person.phone);
      const extraParts = [
        person.intent === 'buyer' ? person.interest_goal : '',
        person.intent === 'buyer' ? person.credit_range : '',
        person.next_followup_at ? `Retorno: ${formatDateBr(person.next_followup_at)}` : '',
        person.loss_reason ? `Motivo: ${person.loss_reason}` : '',
      ].filter(Boolean);

      return `<tr>
        <td class="chk">☐</td>
        <td class="nowrap"><span class="lvl">${esc(levelBadge)}</span><div class="sub">${esc(person.role_name)}</div></td>
        <td>
          <strong>${esc(person.full_name)}</strong> <span class="code">${esc(person.referral_code)}</span>
          ${extraParts.length > 0 ? `<div class="sub">${esc(extraParts.join(' · '))}</div>` : ''}
        </td>
        <td class="nowrap">${esc(phone)}</td>
        <td>${esc(parent ? parent.full_name : 'Raiz')}</td>
        <td>${esc(FUNNEL_STAGE_LABELS[person.funnel_stage])}${sales.length > 0 ? `<div class="sub"><strong>${esc(formatCurrency(totalCredit))}</strong></div>` : ''}</td>
        <td class="notes"></td>
      </tr>`;
    })
    .join('');
}

/** Open a clean A4 print sheet (or Save as PDF) reflecting the exact active filters in NetworkView. */
export function printNetworkReport(params: PrintNetworkParams): void {
  const isTree = params.viewMode === 'tree';
  const nowStr = new Date().toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const scopeTitle = params.focusPerson
    ? `Linha de ${params.focusPerson.full_name} (Nível ${params.globalLevelsMap.get(params.focusPerson.id) ?? 0} geral)`
    : 'Rede Completa (Raiz Principal)';

  const tableHead = isTree
    ? '<tr><th class="chk">✓</th><th>Árvore / Nome</th><th>WhatsApp</th><th>Etapa / Vendas</th><th>Rede</th><th>Anotações</th></tr>'
    : '<tr><th class="chk">✓</th><th>Linha</th><th>Nome &amp; Interesse</th><th>WhatsApp</th><th>Indicado por</th><th>Etapa / Venda</th><th>Anotações</th></tr>';

  const tableBody = isTree ? buildTreeRowsHtml(params) : buildFlatRowsHtml(params);

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>${esc(params.tenantName)} — Relatório da Rede</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  body { font-family: "Segoe UI", Arial, sans-serif; color: #1c1d1f; margin: 0; font-size: 11px; }
  .head { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #a86544; padding-bottom: 8px; margin-bottom: 10px; }
  .brand { font-size: 18px; font-weight: 700; color: #1c1d1f; }
  .meta { font-size: 10px; color: #555; margin-top: 3px; }
  .right { text-align: right; font-size: 10px; color: #555; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #f3f1ee; text-align: left; padding: 6px 8px; font-size: 10px; border-bottom: 1px solid #ccc; }
  td { padding: 6px 8px; border-bottom: 1px solid #e5e2dc; vertical-align: top; }
  tr { page-break-inside: avoid; }
  .chk { width: 22px; text-align: center; font-size: 13px; color: #666; }
  .nowrap { white-space: nowrap; }
  .lvl { display: inline-block; background: #eeeae4; color: #1c1d1f; font-weight: 600; font-size: 9px; padding: 1px 5px; border-radius: 99px; margin-right: 4px; }
  .code { font-family: monospace; font-size: 9px; color: #666; margin-left: 4px; }
  .sub { font-size: 9.5px; color: #555; margin-top: 2px; }
  .notes { width: 150px; }
</style>
</head>
<body>
  <div class="head">
    <div>
      <div class="brand">${esc(params.tenantName)} · Relatório de Prospecção da Rede</div>
      <div class="meta"><strong>Escopo:</strong> ${esc(scopeTitle)} &nbsp;|&nbsp; <strong>Filtros:</strong> ${esc(params.filterSummary)}</div>
    </div>
    <div class="right">
      <div><strong>${params.filteredPeople.length}</strong> contato(s) filtrado(s)</div>
      <div>Impresso em ${esc(nowStr)}</div>
    </div>
  </div>
  <table>
    <thead>${tableHead}</thead>
    <tbody>${tableBody || '<tr><td colspan="7">Nenhum contato neste filtro.</td></tr>'}</tbody>
  </table>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  iframe.contentWindow.focus();
  window.setTimeout(() => {
    iframe.contentWindow?.print();
    window.setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 1000);
  }, 150);
}
