// Fictional company, to try the module. Texts are data, so they are written in the language in use.
import * as M from './model.js';

export function loadDemo(state, lang, now = Date.now()) {
  const l = (en, pt, es) => ({ en, pt, es }[lang]);
  const ago = (min) => new Date(now - min * 60e3).toISOString();
  const pay = l('Payment processing', 'Processamento de pagamentos', 'Procesamiento de pagos');
  const onb = l('Customer onboarding', 'Cadastro de clientes', 'Alta de clientes');
  const sys = (id, name, rto_hours, processes, depends_on = []) => ({ id, name, kind: 'system', source: 'demo', missing: false, rto_hours, processes, depends_on });
  const db = sys('d_db', l('Core database', 'Banco de dados central', 'Base de datos central'), 2, [pay, onb]);
  const api = sys('d_api', l('Payments API', 'API de pagamentos', 'API de pagos'), 2, [pay], ['d_db']);
  const crm = sys('d_crm', 'CRM', 24, [onb], ['d_db']);
  const mail = sys('d_mail', l('Corporate email', 'E-mail corporativo', 'Correo corporativo'), 8, []);
  for (const c of [db, api, crm, mail]) if (!state.catalog.some((x) => x.id === c.id)) state.catalog.push(c);
  const [ana, bruno, carla, diego] = ['Ana Prado', 'Bruno Lima', 'Carla Nunes', 'Diego Rocha'];
  if (!state.team.length) state.team.push(
    { id: 'p1', demo: true, name: ana, role: l('Business continuity', 'Continuidade de negócios', 'Continuidad del negocio'), contact: 'ana@example.com' },
    { id: 'p2', demo: true, name: bruno, role: l('Infrastructure', 'Infraestrutura', 'Infraestructura'), contact: 'bruno@example.com' },
    { id: 'p3', demo: true, name: carla, role: l('Communications', 'Comunicação', 'Comunicación'), contact: 'carla@example.com' },
    { id: 'p4', demo: true, name: diego, role: l('Legal', 'Jurídico', 'Legal'), contact: 'diego@example.com' });

  const old = M.declareIncident(state, {
    name: l('Corporate email unavailable', 'E-mail corporativo indisponível', 'Correo corporativo no disponible'), type: 'supplier', severity: 'medium',
    started_at: ago(12 * 1440), impacts: [mail], lead: bruno,
    summary: l('Supplier outage. Teams used the chat tool meanwhile.', 'Queda no fornecedor. As equipes usaram o chat enquanto isso.', 'Caída del proveedor. Los equipos usaron el chat mientras tanto.'),
  }, bruno, now - (12 * 1440 - 15) * 60e3);
  M.restore(old, old.impacts[0].id, ago(12 * 1440 - 200), bruno, now);
  M.setStatus(old, 'resolved', bruno, now - (12 * 1440 - 220) * 60e3);
  old.actions.push({ id: M.newId('a'), kind: 'followup', text: l('Review the supplier SLA and the escalation contact', 'Revisar o SLA do fornecedor e o contato de escalonamento', 'Revisar el SLA del proveedor y el contacto de escalamiento'), owner: bruno, due: ago(1440), done_at: null });

  const inc = M.declareIncident(state, {
    name: l('Payments failing after storage fault', 'Pagamentos falhando após defeito no storage', 'Pagos fallando tras un defecto de almacenamiento'), type: 'it_outage', severity: 'critical',
    started_at: ago(98), impacts: [db, api], lead: ana,
    summary: l('The central database stopped responding. Customers cannot complete payments.', 'O banco de dados central parou de responder. Clientes não conseguem concluir pagamentos.', 'La base de datos central dejó de responder. Los clientes no logran completar pagos.'),
  }, ana, now - 90 * 60e3);
  Object.assign(inc.roles, { technical: bruno, communications: carla, scribe: ana, crisis_leader: ana, legal: diego });
  M.setStatus(inc, 'investigating', bruno, now - 82 * 60e3);
  M.log(inc, 'update', { text: l('Fault confirmed in the primary storage. The replica is intact.', 'Defeito confirmado no storage principal. A réplica está íntegra.', 'Defecto confirmado en el almacenamiento principal. La réplica está íntegra.') }, bruno, ago(60));
  inc.crisis.criteria = ['rto', 'reputation'];
  M.declareCrisis(inc, { by: ana, reason: l('The payments RTO is at risk and complaints are growing on social media.', 'O RTO de pagamentos está em risco e as reclamações crescem nas redes sociais.', 'El RTO de pagos está en riesgo y crecen las quejas en redes sociales.'), criteria: inc.crisis.criteria }, ana, now - 45 * 60e3);
  inc.crisis.checklist = ['safety', 'convene', 'facts'];
  M.log(inc, 'decision', { text: l('Fail over to the secondary site instead of waiting for the repair.', 'Acionar o site secundário em vez de esperar o reparo.', 'Activar el sitio secundario en vez de esperar la reparación.'), owner: ana }, ana, ago(38));
  M.setStatus(inc, 'fixing', bruno, now - 35 * 60e3);
  inc.actions.push(
    { id: M.newId('a'), kind: 'action', text: l('Promote the database replica at the secondary site', 'Promover a réplica do banco no site secundário', 'Promover la réplica de la base en el sitio secundario'), owner: bruno, due: ago(-15), done_at: null },
    { id: M.newId('a'), kind: 'action', text: l('Open a priority case with the storage vendor', 'Abrir chamado prioritário com o fornecedor do storage', 'Abrir un caso prioritario con el proveedor'), owner: bruno, due: ago(50), done_at: ago(55) });
  for (const i of [old, inc]) { i.demo = true; for (const e of i.timeline) e.recorded_at = e.at; }
  return inc;
}
export const hasDemo = (state) => state.incidents.some((i) => i.demo);
export function removeDemo(state) {
  state.incidents = state.incidents.filter((i) => !i.demo);
  state.catalog = state.catalog.filter((c) => c.source !== 'demo');
  state.team = state.team.filter((p) => !p.demo);
}
