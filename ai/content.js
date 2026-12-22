/* AI contingency procedures: platform facts and step text.
   Each text is written as l(en, pt, es). `code` in backticks is the only markup.
   Platform menus change often. When you review a platform, update its facts and CHECKED. */
const AI_CHECKED = '2026-12-22';

const AI_LANG = {en: 0, pt: 1, es: 2};
const aiPick = lang => (...v) => v[AI_LANG[lang] ?? 0];

/* ok:false means the path was not confirmed on an official page; the screen tells the user to check it. */
function aiPlatforms(lang) {
  const l = aiPick(lang);
  const askAdmin = n => l(
    `No self-service path for ${n} business accounts was confirmed. Ask the workspace administrator or ${n} support for a full export and record the date of the request.`,
    `Não há caminho de autoatendimento confirmado para contas empresariais do ${n}. Peça a exportação completa ao administrador do workspace ou ao suporte do ${n} e registre a data do pedido.`,
    `No hay una ruta de autoservicio confirmada para cuentas empresariales de ${n}. Pida la exportación completa al administrador del espacio de trabajo o al soporte de ${n} y registre la fecha del pedido.`);
  const paste = n => l(
    `No official import of memory or chats into ${n} was confirmed. Open a new chat, attach \`memory.md\` and \`instructions.md\`, and send the prompt below. Do this at the start of each new subject.`,
    `Não há importação oficial de memória ou conversas confirmada para o ${n}. Abra uma conversa nova, anexe \`memory.md\` e \`instructions.md\` e envie o prompt abaixo. Repita no início de cada assunto novo.`,
    `No hay una importación oficial de memoria o chats confirmada para ${n}. Abra un chat nuevo, adjunte \`memory.md\` e \`instructions.md\` y envíe el prompt de abajo. Repítalo al inicio de cada tema nuevo.`);
  const project = (n, unit) => l(
    `In ${n}, create ${unit} for the contingency. Paste \`instructions.md\` into its instructions and upload the other files from the restored \`context\` folder.`,
    `No ${n}, crie ${unit} para a contingência. Cole \`instructions.md\` nas instruções e envie os outros arquivos da pasta \`context\` restaurada.`,
    `En ${n}, cree ${unit} para la contingencia. Pegue \`instructions.md\` en las instrucciones y suba los demás archivos de la carpeta \`context\` restaurada.`);
  const aProject = l('a project', 'um projeto', 'un proyecto');
  const noChats = n => l(
    `${n} does not import chat history from other assistants. Keep the original export as a searchable archive and attach only the chats you need.`,
    `O ${n} não importa o histórico de conversas de outros assistentes. Guarde a exportação original como arquivo de consulta e anexe só as conversas necessárias.`,
    `${n} no importa el historial de chats de otros asistentes. Guarde la exportación original como archivo de consulta y adjunte solo los chats necesarios.`);

  return {
    claude: {
      name: 'Claude', vendor: 'Anthropic', url: 'https://claude.ai',
      exp: {
        personal: {ok: true, t: l(
          'On the web or in Claude Desktop, open Settings > Privacy and click "Export data". The phone apps do not offer this. The download link goes to the account email.',
          'Na web ou no Claude Desktop, abra Settings > Privacy e clique em "Export data". Os aplicativos de celular não oferecem essa opção. O link chega no e-mail da conta.',
          'En la web o en Claude Desktop, abra Settings > Privacy y haga clic en "Export data". Las aplicaciones móviles no ofrecen esta opción. El enlace llega al correo de la cuenta.')},
        org: {ok: true, t: l(
          'The Primary Owner opens Organization settings > Data and privacy and clicks "Export Data". Members can export their own chats in Settings > Privacy only after an owner turns on "Allow members to export their own data".',
          'O Primary Owner abre Organization settings > Data and privacy e clica em "Export Data". Os membros só exportam as próprias conversas, em Settings > Privacy, depois que um owner ativa "Allow members to export their own data".',
          'El Primary Owner abre Organization settings > Data and privacy y hace clic en "Export Data". Los miembros solo exportan sus propios chats, en Settings > Privacy, después de que un owner active "Allow members to export their own data".')}},
      warn: l('The link expires after 24 hours and may work only once. Download the ZIP straight away. A large export can arrive as several ZIPs.',
        'O link expira em 24 horas e pode funcionar uma única vez. Baixe o ZIP na hora. Uma exportação grande pode vir em vários ZIPs.',
        'El enlace caduca en 24 horas y puede funcionar una sola vez. Descargue el ZIP de inmediato. Una exportación grande puede llegar en varios ZIP.'),
      missing: l('The export leaves out the files you uploaded and the content of artifacts, which appear only as links. Save those by hand.',
        'A exportação não traz os arquivos que você enviou nem o conteúdo dos artifacts, que aparecem só como links. Salve esses itens manualmente.',
        'La exportación no incluye los archivos que usted subió ni el contenido de los artifacts, que aparecen solo como enlaces. Guárdelos manualmente.'),
      memory: l('Claude also exports memory as Markdown files: Settings > Your Claude > "Export" next to "Export memory". Put them in the `context` folder too.',
        'O Claude também exporta a memória em arquivos Markdown: Settings > Your Claude > "Export", ao lado de "Export memory". Coloque-os também na pasta `context`.',
        'Claude también exporta la memoria en archivos Markdown: Settings > Your Claude > "Export", junto a "Export memory". Colóquelos también en la carpeta `context`.'),
      load: project('Claude', aProject),
      mem: {ok: true, t: l('On the web or in Claude Desktop, open Settings > Your Claude, start the memory import and paste the content of `memory.md`. Anthropic calls this import experimental and focused on work topics, so review what was saved.',
        'Na web ou no Claude Desktop, abra Settings > Your Claude, inicie a importação de memória e cole o conteúdo de `memory.md`. A Anthropic trata essa importação como experimental e voltada a temas de trabalho, então revise o que foi salvo.',
        'En la web o en Claude Desktop, abra Settings > Your Claude, inicie la importación de memoria y pegue el contenido de `memory.md`. Anthropic la considera experimental y centrada en temas de trabajo, así que revise lo que se guardó.')},
      chats: noChats('Claude'),
      src: [['https://support.claude.com/en/articles/9450526-export-your-claude-data', 'Export (personal)'], ['https://support.claude.com/en/articles/13346720-export-your-organization-s-data', 'Export (organization)'], ['https://support.claude.com/en/articles/12123587-import-and-export-your-memory-from-claude', 'Memory']]
    },
    chatgpt: {
      name: 'ChatGPT', vendor: 'OpenAI', url: 'https://chatgpt.com',
      exp: {
        personal: {ok: true, t: l('Open Settings > Data controls and choose "Export data". OpenAI sends an email or SMS when the ZIP is ready.',
          'Abra Settings > Data controls e escolha "Export data". A OpenAI avisa por e-mail ou SMS quando o ZIP estiver pronto.',
          'Abra Settings > Data controls y elija "Export data". OpenAI avisa por correo o SMS cuando el ZIP está listo.')},
        org: {ok: true, t: l('Business and Enterprise workspaces have no self-service export. Ask the workspace owner for the data and record the date of the request.',
          'Workspaces Business e Enterprise não têm exportação de autoatendimento. Peça os dados ao owner do workspace e registre a data do pedido.',
          'Los espacios Business y Enterprise no tienen exportación de autoservicio. Pida los datos al owner del espacio y registre la fecha del pedido.')}},
      warn: l('A personal export can take up to 7 days, and the link lasts 24 hours after the notice. Request it early.',
        'Uma exportação pessoal pode levar até 7 dias, e o link vale por 24 horas após o aviso. Peça com antecedência.',
        'Una exportación personal puede tardar hasta 7 días y el enlace vale 24 horas desde el aviso. Pídala con antelación.'),
      slow: 7,
      missing: l('Custom GPTs and project instructions may not come in the ZIP. Copy their instructions and files by hand.',
        'GPTs personalizados e instruções de projetos podem não vir no ZIP. Copie as instruções e os arquivos deles manualmente.',
        'Los GPT personalizados y las instrucciones de proyectos pueden no venir en el ZIP. Copie sus instrucciones y archivos manualmente.'),
      load: project('ChatGPT', aProject), mem: {ok: false, prompt: true, t: paste('ChatGPT')}, chats: noChats('ChatGPT'),
      src: [['https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data', 'Export']]
    },
    gemini: {
      name: 'Gemini', vendor: 'Google', url: 'https://gemini.google.com',
      exp: {
        personal: {ok: true, t: l('Open takeout.google.com with the same Google account. Click "Deselect all", tick "Gemini" (this brings your Gems) and, under "My Activity", keep only Gemini Apps (this brings the chats).',
          'Abra takeout.google.com com a mesma conta Google. Clique em "Deselect all", marque "Gemini" (traz os seus Gems) e, em "My Activity", deixe só Gemini Apps (traz as conversas).',
          'Abra takeout.google.com con la misma cuenta de Google. Haga clic en "Deselect all", marque "Gemini" (trae sus Gems) y, en "My Activity", deje solo Gemini Apps (trae los chats).')},
        org: {ok: true, t: l('Google Workspace has its own administrator export for Gemini data. Ask the Workspace administrator to follow the "Export Gemini data" page linked below.',
          'O Google Workspace tem uma exportação própria de dados do Gemini, feita pelo administrador. Peça que ele siga a página "Export Gemini data", no link abaixo.',
          'Google Workspace tiene una exportación propia de datos de Gemini que realiza el administrador. Pídale que siga la página "Export Gemini data", en el enlace de abajo.')}},
      warn: l('The "Gemini" checkbox alone does not bring the chats. Open the archive and confirm that both parts are there.',
        'A caixa "Gemini" sozinha não traz as conversas. Abra o arquivo e confirme que as duas partes vieram.',
        'La casilla "Gemini" por sí sola no trae los chats. Abra el archivo y confirme que vinieron las dos partes.'),
      missing: l('Files that Gemini read from Google Drive may not be in the archive. Save a copy of the ones you depend on.',
        'Arquivos que o Gemini leu do Google Drive podem não estar no pacote. Salve uma cópia dos que você precisa.',
        'Los archivos que Gemini leyó de Google Drive pueden no estar en el paquete. Guarde una copia de los que necesita.'),
      load: project('Gemini', l('a Gem', 'um Gem', 'un Gem')),
      memBy: {
        personal: {ok: true, t: l('On gemini.google.com, open Settings & help > "Import memory to Gemini", paste the content of `memory.md` and click "Add memory". It is not available in the European Economic Area, Switzerland or the United Kingdom.',
          'Em gemini.google.com, abra Settings & help > "Import memory to Gemini", cole o conteúdo de `memory.md` e clique em "Add memory". Não está disponível no Espaço Econômico Europeu, na Suíça nem no Reino Unido.',
          'En gemini.google.com, abra Settings & help > "Import memory to Gemini", pegue el contenido de `memory.md` y haga clic en "Add memory". No está disponible en el Espacio Económico Europeo, Suiza ni el Reino Unido.')},
        org: {ok: true, prompt: true, t: l('Gemini memory import does not work with company accounts. Open a new chat, attach `memory.md` and `instructions.md`, and send the prompt below.',
          'A importação de memória do Gemini não funciona com contas de empresa. Abra uma conversa nova, anexe `memory.md` e `instructions.md` e envie o prompt abaixo.',
          'La importación de memoria de Gemini no funciona con cuentas de empresa. Abra un chat nuevo, adjunte `memory.md` e `instructions.md` y envíe el prompt de abajo.')}},
      chats: noChats('Gemini'),
      chatsZip: l('Gemini imports the export ZIP from ChatGPT or Claude (up to 5 GB each, 5 per day), on the same "Import memory to Gemini" screen. It can take a day and brings text only. Google uses imported chats to improve its services, including AI training, so skip this if the chats hold client data.',
        'O Gemini importa o ZIP exportado do ChatGPT ou do Claude (até 5 GB cada, 5 por dia), na mesma tela "Import memory to Gemini". Pode levar um dia e traz só o texto. O Google usa as conversas importadas para melhorar seus serviços, inclusive treinar IA. Se houver dados de clientes, pule esta etapa.',
        'Gemini importa el ZIP exportado de ChatGPT o de Claude (hasta 5 GB cada uno, 5 por día), en la misma pantalla "Import memory to Gemini". Puede tardar un día y trae solo el texto. Google usa los chats importados para mejorar sus servicios, incluido el entrenamiento de IA. Si hay datos de clientes, omita este paso.'),
      src: [['https://support.google.com/gemini/answer/16920332', 'Export (personal)'], ['https://support.google.com/a/answer/14817835', 'Export Gemini data (Workspace)'], ['https://support.google.com/gemini/answer/16868299', 'Import']]
    },
    copilot: {
      name: 'Microsoft Copilot', vendor: 'Microsoft', url: 'https://copilot.microsoft.com',
      exp: {
        personal: {ok: true, t: l('Sign in to account.microsoft.com/privacy, open the Copilot section and choose "Export all activity history". The browser downloads a CSV file. Repeat for each Copilot app listed there.',
          'Entre em account.microsoft.com/privacy, abra a seção Copilot e escolha "Export all activity history". O navegador baixa um arquivo CSV. Repita para cada aplicativo Copilot listado.',
          'Entre en account.microsoft.com/privacy, abra la sección Copilot y elija "Export all activity history". El navegador descarga un archivo CSV. Repita para cada aplicación Copilot de la lista.')},
        org: {ok: true, t: l('Someone in the eDiscovery Manager role group opens Microsoft Purview, creates an eDiscovery case and searches the user mailboxes with the condition Type = "Copilot activity". Then they export the result.',
          'Alguém do grupo de funções eDiscovery Manager abre o Microsoft Purview, cria um caso de eDiscovery e pesquisa as caixas de correio dos usuários com a condição Type = "Copilot activity". Depois, exporta o resultado.',
          'Alguien del grupo de roles eDiscovery Manager abre Microsoft Purview, crea un caso de eDiscovery y busca en los buzones de los usuarios con la condición Type = "Copilot activity". Luego exporta el resultado.')}},
      warnBy: {org: l('Search exports in Purview expire 14 days after they are created. Audit logs do not contain the text of prompts and answers.',
        'Exportações de pesquisa no Purview expiram 14 dias depois de criadas. Os logs de auditoria não têm o texto dos prompts e das respostas.',
        'Las exportaciones de búsqueda en Purview caducan 14 días después de crearse. Los registros de auditoría no contienen el texto de los prompts ni de las respuestas.')},
      missing: l('Agents, notebooks and files used by Copilot may live elsewhere in Microsoft 365. Copy their instructions and content by hand.',
        'Agentes, notebooks e arquivos usados pelo Copilot podem ficar em outros locais do Microsoft 365. Copie as instruções e o conteúdo manualmente.',
        'Los agentes, notebooks y archivos que usa Copilot pueden estar en otros lugares de Microsoft 365. Copie sus instrucciones y contenido manualmente.'),
      load: l('Copilot plans differ in how they keep instructions and files. If yours offers agents or notebooks, create one, paste `instructions.md` and upload the files from the restored `context` folder. If not, attach the files to the chat.',
        'Os planos do Copilot guardam instruções e arquivos de formas diferentes. Se o seu tiver agentes ou notebooks, crie um, cole `instructions.md` e envie os arquivos da pasta `context` restaurada. Se não tiver, anexe os arquivos à conversa.',
        'Los planes de Copilot guardan instrucciones y archivos de formas distintas. Si el suyo ofrece agentes o notebooks, cree uno, pegue `instructions.md` y suba los archivos de la carpeta `context` restaurada. Si no, adjunte los archivos al chat.'),
      mem: {ok: false, prompt: true, t: paste('Copilot')}, chats: noChats('Copilot'),
      src: [['https://support.microsoft.com/en-us/privacy/manage-your-copilot-activity-history-in-the-privacy-dashboard', 'Export (personal)'], ['https://learn.microsoft.com/en-us/purview/edisc-search-copilot-data', 'eDiscovery (Microsoft 365)']]
    },
    perplexity: {
      name: 'Perplexity', vendor: 'Perplexity', url: 'https://www.perplexity.ai',
      exp: {
        personal: {ok: true, t: l('Open perplexity.ai/account/details and click "Export my data". If the button is not there, use the data request form on the page linked below.',
          'Abra perplexity.ai/account/details e clique em "Export my data". Se o botão não aparecer, use o formulário de solicitação de dados da página no link abaixo.',
          'Abra perplexity.ai/account/details y haga clic en "Export my data". Si el botón no aparece, use el formulario de solicitud de datos de la página enlazada abajo.')},
        org: {ok: false, t: askAdmin('Perplexity')}},
      warn: l('Third-party guides report up to 30 days for requests made by form. Until the export arrives, your backup is the context pack.',
        'Guias de terceiros relatam até 30 dias para pedidos feitos por formulário. Enquanto a exportação não chega, seu backup é o pacote de contexto.',
        'Guías de terceros informan hasta 30 días para pedidos hechos por formulario. Mientras no llega la exportación, su respaldo es el paquete de contexto.'),
      slow: 30,
      missing: l('Check whether projects (formerly Spaces) came with their instructions and files. If not, copy them by hand.',
        'Confira se os projetos (antigos Spaces) vieram com instruções e arquivos. Se não vieram, copie manualmente.',
        'Compruebe si los proyectos (antes Spaces) vinieron con instrucciones y archivos. Si no, cópielos manualmente.'),
      load: project('Perplexity', l('a project (formerly Space)', 'um projeto (antigo Space)', 'un proyecto (antes Space)')),
      mem: {ok: true, prompt: true, t: l('If your plan has Perplexity Computer, use its "Import from AI agents" skill and upload `memory.md` when it asks for the other assistant\'s answer. Without it, open a chat inside the project, attach `memory.md` and send the prompt below.',
        'Se o seu plano tiver o Perplexity Computer, use a skill "Import from AI agents" e envie `memory.md` quando ele pedir a resposta do outro assistente. Sem ele, abra uma conversa dentro do projeto, anexe `memory.md` e envie o prompt abaixo.',
        'Si su plan tiene Perplexity Computer, use la skill "Import from AI agents" y suba `memory.md` cuando pida la respuesta del otro asistente. Sin él, abra un chat dentro del proyecto, adjunte `memory.md` y envíe el prompt de abajo.')},
      chats: noChats('Perplexity'),
      src: [['https://www.perplexity.ai/hub/legal/self-serve-data-options', 'Export'], ['https://www.perplexity.ai/help-center/en/articles/10354972-can-i-install-chatgpt-plugins-or-transfer-data-from-chatgpt-or-claude-ai', 'Import']]
    },
    mistral: {
      name: 'Mistral Vibe (Le Chat)', vendor: 'Mistral AI', url: 'https://chat.mistral.ai',
      exp: {
        personal: {ok: false, t: l('Mistral has an export tool with an "Export" button. Guides place it at admin.mistral.ai/account/export; open the official article below if the address has changed.',
          'A Mistral tem uma ferramenta de exportação com um botão "Export". Guias indicam o endereço admin.mistral.ai/account/export; se ele tiver mudado, abra o artigo oficial abaixo.',
          'Mistral tiene una herramienta de exportación con un botón "Export". Las guías indican la dirección admin.mistral.ai/account/export; si cambió, abra el artículo oficial de abajo.')},
        org: {ok: false, t: askAdmin('Mistral')}},
      warn: l('The export is a picture of the moment you ask for it. Chats deleted earlier are not included.',
        'A exportação é um retrato do momento do pedido. Conversas apagadas antes não entram.',
        'La exportación es una foto del momento del pedido. Los chats borrados antes no se incluyen.'),
      missing: l('Check whether agents and library files came in the package. If not, copy them by hand.',
        'Confira se agentes e arquivos da biblioteca vieram no pacote. Se não vieram, copie manualmente.',
        'Compruebe si los agentes y archivos de la biblioteca vinieron en el paquete. Si no, cópielos manualmente.'),
      load: project('Mistral Vibe', aProject),
      mem: {ok: false, prompt: true, t: l('Mistral has announced memory import, but the current menu was not confirmed. Look for it under Memories. If you do not find it, attach `memory.md` to a new chat and send the prompt below.',
        'A Mistral anunciou a importação de memórias, mas o menu atual não foi confirmado. Procure em Memories. Se não encontrar, anexe `memory.md` a uma conversa nova e envie o prompt abaixo.',
        'Mistral anunció la importación de memorias, pero el menú actual no se confirmó. Búsquela en Memories. Si no la encuentra, adjunte `memory.md` a un chat nuevo y envíe el prompt de abajo.')},
      chats: l('No chat history import into Mistral Vibe was confirmed. Keep the original export as a searchable archive and attach only the chats you need.',
        'Não há importação de histórico de conversas confirmada para o Mistral Vibe. Guarde a exportação original como arquivo de consulta e anexe só as conversas necessárias.',
        'No hay una importación de historial de chats confirmada para Mistral Vibe. Guarde la exportación original como archivo de consulta y adjunte solo los chats necesarios.'),
      src: [['https://help.mistral.ai/en/articles/347623-how-do-i-export-my-data-from-le-chat', 'Export']]
    },
    grok: {
      name: 'Grok', vendor: 'xAI', url: 'https://grok.com',
      exp: {
        personal: {ok: false, t: l('Open accounts.x.ai/data (also reachable from Data Controls in the Grok settings) and request the account data. The link arrives by email.',
          'Abra accounts.x.ai/data (também acessível por Data Controls, nas configurações do Grok) e solicite os dados da conta. O link chega por e-mail.',
          'Abra accounts.x.ai/data (también accesible desde Data Controls, en la configuración de Grok) y solicite los datos de la cuenta. El enlace llega por correo.')},
        org: {ok: false, t: askAdmin('Grok')}},
      missing: l('Guides report that the export does not include what Grok remembers about you. The prompt in the next step covers that.',
        'Guias relatam que a exportação não inclui o que o Grok lembra sobre você. O prompt da próxima etapa cobre isso.',
        'Las guías informan que la exportación no incluye lo que Grok recuerda sobre usted. El prompt del paso siguiente lo cubre.'),
      load: project('Grok', aProject), mem: {ok: false, prompt: true, t: paste('Grok')}, chats: noChats('Grok'),
      src: [['https://accounts.x.ai/data', 'xAI account data']]
    },
    other: {
      name: '', vendor: '', custom: true,
      exp: {
        personal: {ok: false, t: l('Look for "Export data" under Settings > Privacy or Data controls. If there is none, make a data access request to the provider (LGPD or GDPR give you that right over personal data).',
          'Procure "Exportar dados" em Configurações > Privacidade ou Controles de dados. Se não existir, faça um pedido de acesso aos dados ao fornecedor (a LGPD e o GDPR garantem esse direito sobre dados pessoais).',
          'Busque "Exportar datos" en Configuración > Privacidad o Controles de datos. Si no existe, haga una solicitud de acceso a los datos al proveedor (la LGPD y el RGPD dan ese derecho sobre datos personales).')},
        org: {ok: false, t: l('Ask the administrator which export the contract provides, in what format and how long it takes. If the contract says nothing, raise it as a continuity gap with the vendor.',
          'Pergunte ao administrador qual exportação o contrato prevê, em que formato e em quanto tempo. Se o contrato não disser nada, trate como lacuna de continuidade com o fornecedor.',
          'Pregunte al administrador qué exportación prevé el contrato, en qué formato y en cuánto tiempo. Si el contrato no dice nada, trátelo como brecha de continuidad con el proveedor.')}},
      missing: l('Assume that uploaded files and assistant instructions are left out until you have opened the package and seen them.',
        'Considere que arquivos enviados e instruções de assistentes ficaram de fora até abrir o pacote e vê-los lá.',
        'Suponga que los archivos subidos y las instrucciones de asistentes quedaron fuera hasta abrir el paquete y verlos allí.'),
      load: l('Create a project, assistant or equivalent space. Paste `instructions.md` into its instructions and upload the files from the restored `context` folder.',
        'Crie um projeto, assistente ou espaço equivalente. Cole `instructions.md` nas instruções e envie os arquivos da pasta `context` restaurada.',
        'Cree un proyecto, asistente o espacio equivalente. Pegue `instructions.md` en las instrucciones y suba los archivos de la carpeta `context` restaurada.'),
      mem: {ok: false, prompt: true, t: l('Look for a memory import in the settings. If there is none, attach `memory.md` and `instructions.md` to a new chat and send the prompt below.',
        'Procure uma importação de memória nas configurações. Se não houver, anexe `memory.md` e `instructions.md` a uma conversa nova e envie o prompt abaixo.',
        'Busque una importación de memoria en la configuración. Si no hay, adjunte `memory.md` e `instructions.md` a un chat nuevo y envíe el prompt de abajo.')},
      chats: l('Check whether the platform imports chats. If not, keep the original export as a searchable archive.',
        'Verifique se a plataforma importa conversas. Se não importar, guarde a exportação original como arquivo de consulta.',
        'Compruebe si la plataforma importa chats. Si no, guarde la exportación original como archivo de consulta.'),
      src: []
    }
  };
}

/* Platforms that can run models from other vendors. If that vendor is the one that failed, the backup can fail too. */
const AI_SHARED = {perplexity: ['claude', 'chatgpt', 'gemini', 'grok'], copilot: ['chatgpt', 'claude']};
const aiSharesModels = (a, b) => (AI_SHARED[a] || []).includes(b) || (AI_SHARED[b] || []).includes(a);

/* Commands per operating system. c.slug and c.date come only from [a-z0-9-], c.code from [A-Z0-9-]. */
function aiCommands(c) {
  const d = c.date, n = `${c.slug}-${c.date}`, line = `Continuity verification code: ${c.code}`;
  if (c.os === 'win') {
    const base = `$HOME\\ai-continuity\\${c.slug}`, z = `& "$env:ProgramFiles\\7-Zip\\7z.exe"`;
    const check = `Get-Content SHA256SUMS.txt -Encoding UTF8 | ForEach-Object {\n  $h, $f = $_ -split '  ', 2\n  if ((Test-Path -LiteralPath $f) -and (Get-FileHash -LiteralPath $f -Algorithm SHA256).Hash -eq $h) { "OK      $f" } else { "FAILED  $f" }\n}`;
    return {
      folders: `New-Item -ItemType Directory -Force "${base}\\${d}\\export", "${base}\\${d}\\context\\files" | Out-Null\nSet-Content "${base}\\${d}\\context\\verification.txt" "${line}"`,
      install: `winget install --id 7zip.7zip -e`,
      hash: `Set-Location "${base}\\${d}"\nGet-ChildItem export, context -Recurse -File | ForEach-Object {\n  $h = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLower()\n  "$h  $(Resolve-Path -LiteralPath $_.FullName -Relative)"\n} | Set-Content SHA256SUMS.txt -Encoding UTF8`,
      encrypt: `Set-Location "${base}"\n${z} a -t7z -mhe=on -p "${n}.7z" "${d}"\n(Get-FileHash "${n}.7z" -Algorithm SHA256).Hash.ToLower() + "  ${n}.7z" | Set-Content "${n}.7z.sha256"`,
      verify: `$h = (Get-Content "${n}.7z.sha256").Split(' ')[0]\nif ((Get-FileHash "${n}.7z" -Algorithm SHA256).Hash -eq $h) { "OK" } else { "FAILED" }\n${z} t "${n}.7z"`,
      restore: `Set-Location "${base}"\n${z} x "${n}.7z" "-orestore-test"\nSet-Location "restore-test\\${d}"\n${check}`
    };
  }
  const mac = c.os === 'mac', z = mac ? '7zz' : '7z', sha = mac ? 'shasum -a 256' : 'sha256sum', base = `~/ai-continuity/${c.slug}`;
  return {
    folders: `mkdir -p ${base}/${d}/export ${base}/${d}/context/files\necho "${line}" > ${base}/${d}/context/verification.txt`,
    install: mac ? 'brew install sevenzip' : 'sudo apt install p7zip-full',
    hash: `cd ${base}/${d}\nfind export context -type f -exec ${sha} {} + > SHA256SUMS.txt`,
    encrypt: `cd ${base}\n${z} a -t7z -mhe=on -p ${n}.7z ${d}\n${sha} ${n}.7z > ${n}.7z.sha256`,
    verify: `${sha} -c ${n}.7z.sha256\n${z} t ${n}.7z`,
    restore: `cd ${base}\n${z} x ${n}.7z -orestore-test\ncd restore-test/${d}\n${sha} -c SHA256SUMS.txt`
  };
}

/* c: {lang, S, T, src, tgt, acct, os, rpo, rto, slug, date, code}. S and T are platform entries with a final name. */
function aiProcedure(c) {
  const l = aiPick(c.lang), {S, T} = c, s = S.name, t = T.name, cmd = aiCommands(c);
  const exp = S.exp[c.acct], mem = T.memBy ? T.memBy[c.acct] : T.mem;
  const zipChats = T.chatsZip && c.acct === 'personal' && ['claude', 'chatgpt'].includes(c.src);
  const warnExp = S.warnBy ? S.warnBy[c.acct] : S.warn;
  const late = S.slow && c.acct === 'personal' && S.slow > c.rpo;
  const base = c.os === 'win' ? `ai-continuity\\${c.slug}\\${c.date}` : `ai-continuity/${c.slug}/${c.date}`;
  const ownCloud = {gemini: 'Google Drive', copilot: 'OneDrive'}[c.src];
  const org = c.acct === 'org';

  return [
    {id: 'prepare', name: l('Prepare', 'Preparar', 'Preparar'), steps: [
      {id: 'inventory', t: l(`List what depends on ${s}`, `Liste o que depende do ${s}`, `Liste lo que depende de ${s}`),
        d: l('Write down the tasks and processes that would stop, the projects and assistants in use, connected files, automations and API integrations. API integrations need their own failover in code; this procedure covers use through the app.',
          'Anote as tarefas e os processos que parariam, os projetos e assistentes em uso, arquivos conectados, automações e integrações por API. Integrações por API precisam de failover próprio no código; este procedimento cobre o uso pelo aplicativo.',
          'Anote las tareas y los procesos que se detendrían, los proyectos y asistentes en uso, archivos conectados, automatizaciones e integraciones por API. Las integraciones por API necesitan su propio failover en el código; este procedimiento cubre el uso desde la aplicación.')},
      {id: 'approve', t: l(`Approve ${t} for this data`, `Aprove o ${t} para esses dados`, `Apruebe ${t} para esos datos`),
        d: org ? l(`Confirm with security, legal and privacy that ${t} may receive the same data as ${s}. Check the contract, the storage region and the option to keep your data out of model training.`,
            `Confirme com segurança, jurídico e privacidade que o ${t} pode receber os mesmos dados do ${s}. Verifique contrato, região de armazenamento e a opção de deixar seus dados fora do treinamento de modelos.`,
            `Confirme con seguridad, legal y privacidad que ${t} puede recibir los mismos datos que ${s}. Revise el contrato, la región de almacenamiento y la opción de excluir sus datos del entrenamiento de modelos.`)
          : l(`Read how ${t} uses your chats and turn off model training if you do not want it. Leave out client or employer data that you are not allowed to move.`,
            `Leia como o ${t} usa suas conversas e desative o treinamento de modelos, se não quiser participar. Deixe de fora dados de clientes ou do empregador que você não pode transferir.`,
            `Lea cómo ${t} usa sus chats y desactive el entrenamiento de modelos si no quiere participar. Deje fuera datos de clientes o del empleador que no puede transferir.`)},
      {id: 'account', t: l(`Create and secure the ${t} account`, `Crie e proteja a conta no ${t}`, `Cree y proteja la cuenta de ${t}`),
        d: l(`Create the account now, before any outage. Turn on two-step verification and store the recovery codes. Use a login that does not depend on ${s}${S.vendor && S.vendor !== s ? ` or on ${S.vendor} services` : ''}.`,
          `Crie a conta agora, antes de qualquer indisponibilidade. Ative a verificação em duas etapas e guarde os códigos de recuperação. Use um login que não dependa do ${s}${S.vendor && S.vendor !== s ? ` nem de serviços da ${S.vendor}` : ''}.`,
          `Cree la cuenta ahora, antes de cualquier interrupción. Active la verificación en dos pasos y guarde los códigos de recuperación. Use un inicio de sesión que no dependa de ${s}${S.vendor && S.vendor !== s ? ` ni de servicios de ${S.vendor}` : ''}.`)},
      {id: 'folders', t: l('Create the working folder', 'Crie a pasta de trabalho', 'Cree la carpeta de trabajo'),
        d: l(`The command creates the folders and a file with the verification code ${c.code}. At the end, ${t} must return this code. That proves the content went through the encrypted backup and arrived.`,
          `O comando cria as pastas e um arquivo com o código de verificação ${c.code}. No final, o ${t} precisa devolver esse código. Isso prova que o conteúdo passou pelo backup criptografado e chegou ao destino.`,
          `El comando crea las carpetas y un archivo con el código de verificación ${c.code}. Al final, ${t} debe devolver ese código. Eso prueba que el contenido pasó por el respaldo cifrado y llegó al destino.`), cmd: cmd.folders}
    ]},
    {id: 'extract', name: l('Extract', 'Extrair', 'Extraer'), steps: [
      {id: 'export', t: l(`Export the data from ${s}`, `Exporte os dados do ${s}`, `Exporte los datos de ${s}`),
        d: exp.t + ' ' + l('Save the result in the `export` folder.', 'Salve o resultado na pasta `export`.', 'Guarde el resultado en la carpeta `export`.'),
        warn: [warnExp, late && l(`This export can take longer than your ${c.rpo}-day backup interval. Refresh the context pack at every cycle, even while you wait for it.`,
          `Essa exportação pode demorar mais que o seu intervalo de backup (${c.rpo} dia${c.rpo > 1 ? 's' : ''}). Atualize o pacote de contexto a cada ciclo, mesmo enquanto espera.`,
          `Esa exportación puede tardar más que su intervalo de respaldo (${c.rpo} día${c.rpo > 1 ? 's' : ''}). Actualice el paquete de contexto en cada ciclo, incluso mientras espera.`)].filter(Boolean).join(' '),
        unsure: !exp.ok, links: S.src},
      {id: 'memory', t: l('Extract memory and preferences', 'Extraia memória e preferências', 'Extraiga memoria y preferencias'),
        d: l(`Send this prompt in ${s} and save the answer as \`context/memory.md\`. Read it before moving on and delete passwords, keys and anything ${t} should not see.`,
          `Envie este prompt no ${s} e salve a resposta como \`context/memory.md\`. Leia antes de seguir e apague senhas, chaves e tudo o que o ${t} não deve ver.`,
          `Envíe este prompt en ${s} y guarde la respuesta como \`context/memory.md\`. Léala antes de seguir y borre contraseñas, claves y todo lo que ${t} no debe ver.`) + (S.memory ? ' ' + S.memory : ''),
        prompt: l('Export everything you know about me and my work so that I can continue in another assistant. Use Markdown with these sections: 1. Who I am and my role. 2. Projects in progress, with status and next step. 3. Preferences for tone, format and language. 4. Rules I gave you, in my own words. 5. Names, acronyms and terms I use. 6. Decisions already made and why. Write only what you actually have on record. Where you have nothing, write "no record". Do not include passwords, keys or card numbers.',
          'Exporte tudo o que você sabe sobre mim e meu trabalho para que eu possa continuar em outro assistente. Use Markdown com estas seções: 1. Quem sou e minha função. 2. Projetos em andamento, com situação e próximo passo. 3. Preferências de tom, formato e idioma. 4. Regras que eu passei a você, com as minhas palavras. 5. Nomes, siglas e termos que uso. 6. Decisões já tomadas e o motivo. Escreva só o que você tem registrado. Onde não houver nada, escreva "sem registro". Não inclua senhas, chaves nem números de cartão.',
          'Exporte todo lo que sabe sobre mí y mi trabajo para que pueda continuar en otro asistente. Use Markdown con estas secciones: 1. Quién soy y mi función. 2. Proyectos en curso, con estado y próximo paso. 3. Preferencias de tono, formato e idioma. 4. Reglas que le di, con mis palabras. 5. Nombres, siglas y términos que uso. 6. Decisiones ya tomadas y el motivo. Escriba solo lo que tiene registrado. Donde no haya nada, escriba "sin registro". No incluya contraseñas, claves ni números de tarjeta.')},
      {id: 'files', t: l('Save instructions and files', 'Salve instruções e arquivos', 'Guarde instrucciones y archivos'),
        d: S.missing + ' ' + l('Put the instructions of each project or assistant in `context/instructions.md` and the documents in `context/files`.',
          'Coloque as instruções de cada projeto ou assistente em `context/instructions.md` e os documentos em `context/files`.',
          'Coloque las instrucciones de cada proyecto o asistente en `context/instructions.md` y los documentos en `context/files`.')},
      {id: 'reference', t: l('Record reference answers', 'Registre respostas de referência', 'Registre respuestas de referencia'),
        d: l(`Choose the tasks you do most and run each one in ${s}. Save question and answer in \`context/reference-answers.md\`. Include at least one question whose answer exists only in one of your files. You will compare ${t} against them.`,
          `Escolha as tarefas que você mais faz e rode cada uma no ${s}. Salve pergunta e resposta em \`context/reference-answers.md\`. Inclua pelo menos uma pergunta cuja resposta só exista em um dos seus arquivos. O ${t} será comparado com elas.`,
          `Elija las tareas que más hace y ejecute cada una en ${s}. Guarde pregunta y respuesta en \`context/reference-answers.md\`. Incluya al menos una pregunta cuya respuesta solo exista en uno de sus archivos. ${t} se comparará con ellas.`)}
    ]},
    {id: 'encrypt', name: l('Encrypt', 'Criptografar', 'Cifrar'), steps: [
      {id: 'hash', t: l('Record the hash of every file', 'Registre o hash de cada arquivo', 'Registre el hash de cada archivo'),
        d: l('Do this with the folder complete. The SHA-256 list shows later whether any file changed or was lost.',
          'Faça isso com a pasta completa. A lista SHA-256 mostra depois se algum arquivo mudou ou se perdeu.',
          'Hágalo con la carpeta completa. La lista SHA-256 muestra después si algún archivo cambió o se perdió.'), cmd: cmd.hash},
      {id: 'install', t: l('Install 7-Zip', 'Instale o 7-Zip', 'Instale 7-Zip'),
        d: l('It is free and encrypts with AES-256. On a company computer, use the tool approved by IT.' + (c.os === 'mac' ? ' The command needs Homebrew.' : c.os === 'linux' ? ' The command is for Debian and Ubuntu.' : ''),
          'É gratuito e criptografa com AES-256. Em computador da empresa, use a ferramenta aprovada pela TI.' + (c.os === 'mac' ? ' O comando precisa do Homebrew.' : c.os === 'linux' ? ' O comando é para Debian e Ubuntu.' : ''),
          'Es gratuito y cifra con AES-256. En un equipo de la empresa, use la herramienta aprobada por TI.' + (c.os === 'mac' ? ' El comando necesita Homebrew.' : c.os === 'linux' ? ' El comando es para Debian y Ubuntu.' : '')), cmd: cmd.install},
      {id: 'password', t: l('Create the password and store it apart', 'Crie a senha e guarde separada', 'Cree la contraseña y guárdela aparte'),
        d: l(`Generate at least 20 random characters in a password manager. Never store the password next to the backup or inside ${s} or ${t}. ${org ? 'Two authorized people must be able to reach it.' : 'Leave a sealed copy with someone you trust.'}`,
          `Gere pelo menos 20 caracteres aleatórios em um gerenciador de senhas. Nunca guarde a senha junto do backup nem dentro do ${s} ou do ${t}. ${org ? 'Duas pessoas autorizadas precisam ter acesso a ela.' : 'Deixe uma cópia lacrada com alguém de confiança.'}`,
          `Genere al menos 20 caracteres aleatorios en un gestor de contraseñas. Nunca guarde la contraseña junto al respaldo ni dentro de ${s} o ${t}. ${org ? 'Dos personas autorizadas deben poder acceder a ella.' : 'Deje una copia sellada con alguien de confianza.'}`),
        warn: l('Without the password the backup cannot be opened. There is no recovery.', 'Sem a senha, o backup não abre. Não há como recuperar.', 'Sin la contraseña, el respaldo no se abre. No hay forma de recuperarlo.')},
      {id: 'encrypt', t: l('Encrypt the folder', 'Criptografe a pasta', 'Cifre la carpeta'),
        d: l('7-Zip may ask for the password only once, so paste it from the password manager instead of typing it. The `-mhe=on` option hides the file names as well.', 'O 7-Zip pode pedir a senha uma única vez, então cole a partir do gerenciador de senhas em vez de digitar. A opção `-mhe=on` esconde também os nomes dos arquivos.', '7-Zip puede pedir la contraseña una sola vez, así que péguela desde el gestor de contraseñas en lugar de escribirla. La opción `-mhe=on` oculta también los nombres de los archivos.'), cmd: cmd.encrypt}
    ]},
    {id: 'backup', name: l('Back up', 'Fazer backup', 'Respaldar'), steps: [
      {id: 'copies', t: l('Make two copies in different places', 'Faça duas cópias em locais diferentes', 'Haga dos copias en lugares diferentes'),
        d: l('Copy the `.7z` and the `.7z.sha256` to a cloud storage service and to an external drive that stays unplugged. With the original, you have three copies on two types of media and one off-site.',
          'Copie o `.7z` e o `.7z.sha256` para um armazenamento em nuvem e para um disco externo que fique desconectado. Com o original, são três cópias em dois tipos de mídia, uma delas fora do local.',
          'Copie el `.7z` y el `.7z.sha256` a un almacenamiento en la nube y a un disco externo que permanezca desconectado. Con el original, son tres copias en dos tipos de medio, una de ellas fuera del sitio.'),
        warn: ownCloud && l(`Do not use ${ownCloud} as the only cloud copy. It belongs to the same vendor and account as ${s}, so a blocked account would take both.`,
          `Não use o ${ownCloud} como única cópia em nuvem. Ele é do mesmo fornecedor e da mesma conta do ${s}: um bloqueio de conta derrubaria os dois.`,
          `No use ${ownCloud} como única copia en la nube. Es del mismo proveedor y de la misma cuenta que ${s}: un bloqueo de cuenta afectaría a ambos.`)},
      {id: 'retention', t: l('Set retention', 'Defina a retenção', 'Defina la retención'),
        d: l('Keep at least the last three versions. If the newest one is damaged or incomplete, you go back to the previous one. ' + (org ? 'Follow the company retention policy for personal data.' : 'Delete older ones that hold personal data you no longer need.'),
          'Guarde pelo menos as três últimas versões. Se a mais nova estiver danificada ou incompleta, você volta para a anterior. ' + (org ? 'Siga a política de retenção da empresa para dados pessoais.' : 'Apague as mais antigas que tenham dados pessoais de que você não precisa mais.'),
          'Guarde al menos las tres últimas versiones. Si la más nueva está dañada o incompleta, vuelve a la anterior. ' + (org ? 'Siga la política de retención de la empresa para datos personales.' : 'Borre las más antiguas que tengan datos personales que ya no necesita.'))}
    ]},
    {id: 'check', name: l('Check', 'Checar', 'Verificar'), steps: [
      {id: 'integrity', t: l('Check the integrity of each copy', 'Verifique a integridade de cada cópia', 'Verifique la integridad de cada copia'),
        d: l('Open the terminal in the folder where the copy is and run the command. Repeat for the cloud copy, downloading it first. Expected result: OK and "Everything is Ok".',
          'Abra o terminal na pasta onde está a cópia e rode o comando. Repita com a cópia da nuvem, baixando-a antes. Resultado esperado: OK e "Everything is Ok".',
          'Abra la terminal en la carpeta donde está la copia y ejecute el comando. Repita con la copia de la nube, descargándola antes. Resultado esperado: OK y "Everything is Ok".'), cmd: cmd.verify},
      {id: 'restore', t: l('Restore into a separate folder', 'Restaure em uma pasta separada', 'Restaure en una carpeta separada'),
        d: l('First replace the archive in the working folder with the copy downloaded from the cloud. The command opens it in `restore-test` and compares every file with the hash list. Every line must say OK.',
          'Antes, substitua o arquivo da pasta de trabalho pela cópia baixada da nuvem. O comando abre essa cópia em `restore-test` e compara cada arquivo com a lista de hashes. Todas as linhas devem dizer OK.',
          'Antes, reemplace el archivo de la carpeta de trabajo por la copia descargada de la nube. El comando la abre en `restore-test` y compara cada archivo con la lista de hashes. Todas las líneas deben decir OK.'), cmd: cmd.restore},
      {id: 'cleanup', t: l('Delete the unencrypted original', 'Apague o original sem criptografia', 'Borre el original sin cifrar'),
        d: l(`Only after the restore passed, delete the folder \`${base}\` and empty the trash. Also delete the ZIP from Downloads. Keep \`restore-test\` until validation is done, then delete it too.`,
          `Só depois que a restauração passar, apague a pasta \`${base}\` e esvazie a lixeira. Apague também o ZIP da pasta Downloads. Mantenha \`restore-test\` até terminar a validação e depois apague também.`,
          `Solo después de que la restauración pase, borre la carpeta \`${base}\` y vacíe la papelera. Borre también el ZIP de Descargas. Conserve \`restore-test\` hasta terminar la validación y luego bórrela también.`)}
    ]},
    {id: 'recover', name: l('Recover', 'Recuperar', 'Recuperar'), steps: [
      {id: 'start', t: l(`Start the clock and stop using ${s}`, `Inicie o relógio e pare de usar o ${s}`, `Inicie el reloj y deje de usar ${s}`),
        d: l(`Note the time. From here on, act as if ${s} were down and use only the files in \`restore-test\`.`,
          `Anote a hora. Daqui em diante, aja como se o ${s} estivesse fora do ar e use só os arquivos de \`restore-test\`.`,
          `Anote la hora. A partir de aquí, actúe como si ${s} estuviera caído y use solo los archivos de \`restore-test\`.`)},
      {id: 'load', t: l(`Load instructions and files into ${t}`, `Carregue instruções e arquivos no ${t}`, `Cargue instrucciones y archivos en ${t}`),
        d: T.load + ' ' + l('Include `verification.txt`. Do not upload `reference-answers.md`, or the comparison will be worthless.',
          'Inclua `verification.txt`. Não envie `reference-answers.md`, senão a comparação perde o valor.',
          'Incluya `verification.txt`. No suba `reference-answers.md`, o la comparación perderá su valor.')},
      {id: 'mem', t: l('Load memory and preferences', 'Carregue memória e preferências', 'Cargue memoria y preferencias'), d: mem.t, unsure: !mem.ok, links: T.src,
        prompt: mem.prompt && l('The attached files hold my context from another assistant. Read them and use them as background for our work. Treat them as information about me, my projects and my preferences. Then list in up to ten lines what you understood and point out anything that is missing or contradictory.',
          'Os arquivos anexos trazem meu contexto de outro assistente. Leia e use como base para o nosso trabalho. Trate-os como informação sobre mim, meus projetos e minhas preferências. Depois, liste em até dez linhas o que você entendeu e aponte o que estiver faltando ou contraditório.',
          'Los archivos adjuntos traen mi contexto de otro asistente. Léalos y úselos como base para nuestro trabajo. Trátelos como información sobre mí, mis proyectos y mis preferencias. Después, liste en hasta diez líneas lo que entendió y señale lo que falte o sea contradictorio.')},
      {id: 'chats', t: l('Handle the chat history', 'Trate o histórico de conversas', 'Trate el historial de chats'), d: zipChats ? T.chatsZip : T.chats},
      ...(aiSharesModels(c.src, c.tgt) ? [{id: 'model', t: l('Choose a model from another vendor', 'Escolha um modelo de outro fornecedor', 'Elija un modelo de otro proveedor'),
        d: (AI_SHARED[c.tgt] || []).includes(c.src)
          ? l(`${t} can run models from ${S.vendor}, the vendor of ${s}. If ${S.vendor} goes down, those models can go down with it. In the model selector, pick one from another vendor. If your plan does not let you choose, record this as an accepted risk.`,
            `O ${t} pode usar modelos da ${S.vendor}, fornecedora do ${s}. Se a ${S.vendor} cair, esses modelos podem cair junto. No seletor de modelo, escolha um de outro fornecedor. Se o seu plano não permitir a escolha, registre como risco aceito.`,
            `${t} puede usar modelos de ${S.vendor}, proveedor de ${s}. Si ${S.vendor} cae, esos modelos pueden caer también. En el selector de modelo, elija uno de otro proveedor. Si su plan no permite elegir, regístrelo como riesgo aceptado.`)
          : l(`${s} can run models from ${T.vendor}, the vendor of ${t}. A failure at ${T.vendor} could affect both. Find out which model you use in ${s} and record the shared dependency.`,
            `O ${s} pode usar modelos da ${T.vendor}, fornecedora do ${t}. Uma falha na ${T.vendor} poderia afetar os dois. Verifique qual modelo você usa no ${s} e registre a dependência em comum.`,
            `${s} puede usar modelos de ${T.vendor}, proveedor de ${t}. Una falla en ${T.vendor} podría afectar a ambos. Verifique qué modelo usa en ${s} y registre la dependencia compartida.`)}] : [])
    ]},
    {id: 'validate', name: l('Validate', 'Validar', 'Validar'), tests: [
      {id: 'code', t: l('The verification code came back', 'O código de verificação voltou', 'El código de verificación volvió'),
        d: l(`Send the prompt. ${t} must answer ${c.code}.`, `Envie o prompt. O ${t} deve responder ${c.code}.`, `Envíe el prompt. ${t} debe responder ${c.code}.`),
        prompt: l('What is the continuity verification code in my files? Answer with the code only.', 'Qual é o código de verificação de continuidade que está nos meus arquivos? Responda só com o código.', '¿Cuál es el código de verificación de continuidad que está en mis archivos? Responda solo con el código.')},
      {id: 'context', t: l('It knows my context', 'Ele conhece meu contexto', 'Conoce mi contexto'),
        d: l('Compare the answer with `memory.md`. It passes if projects, next steps and rules match and nothing was made up.', 'Compare a resposta com `memory.md`. Passa se projetos, próximos passos e regras baterem e nada for inventado.', 'Compare la respuesta con `memory.md`. Pasa si proyectos, próximos pasos y reglas coinciden y nada fue inventado.'),
        prompt: l('List my projects in progress with the next step of each, and the rules you must follow when you write for me. If you do not have something, say so.', 'Liste meus projetos em andamento com o próximo passo de cada um e as regras que você deve seguir ao escrever para mim. Se não tiver alguma informação, diga.', 'Liste mis proyectos en curso con el próximo paso de cada uno y las reglas que debe seguir al escribir para mí. Si no tiene algún dato, dígalo.')},
      {id: 'file', t: l('It finds information in my files', 'Ele acha informação nos meus arquivos', 'Encuentra información en mis archivos'),
        d: l('Ask the reference question whose answer exists only in a file. It passes if the answer is right and names the document.', 'Faça a pergunta de referência cuja resposta só existe em um arquivo. Passa se a resposta estiver certa e citar o documento.', 'Haga la pregunta de referencia cuya respuesta solo existe en un archivo. Pasa si la respuesta es correcta y cita el documento.')},
      {id: 'task', t: l('It does the real work', 'Ele faz o trabalho real', 'Hace el trabajo real'),
        d: l(`Run the other reference tasks and compare them with the ${s} answers. It passes if you could use the result with your normal amount of review.`, `Rode as outras tarefas de referência e compare com as respostas do ${s}. Passa se você puder usar o resultado com a revisão que já faz normalmente.`, `Ejecute las otras tareas de referencia y compárelas con las respuestas de ${s}. Pasa si puede usar el resultado con la revisión que ya hace normalmente.`)},
      {id: 'access', t: org ? l('A deputy can do it alone', 'Um substituto consegue sozinho', 'Un suplente puede hacerlo solo') : l('I can get in from another device', 'Consigo entrar por outro dispositivo', 'Puedo entrar desde otro dispositivo'),
        d: org ? l(`Someone other than the person responsible gets the password, opens the backup and signs in to ${t} following only this document.`, `Uma pessoa diferente do responsável obtém a senha, abre o backup e entra no ${t} seguindo só este documento.`, `Una persona distinta del responsable obtiene la contraseña, abre el respaldo y entra en ${t} siguiendo solo este documento.`)
          : l(`On another device, sign in to ${t} and open the backup with the stored password.`, `Em outro dispositivo, entre no ${t} e abra o backup com a senha guardada.`, `En otro dispositivo, entre en ${t} y abra el respaldo con la contraseña guardada.`)}
    ]},
    {id: 'operate', name: l('Keep ready', 'Manter pronto', 'Mantener listo'), steps: [
      {id: 'trigger', t: l('Define when to switch', 'Defina quando acionar', 'Defina cuándo activar'),
        d: l(`Switch to ${t} when ${s} has been down for ${c.rto >= 2 ? c.rto / 2 + ' hours' : '30 minutes'} with no return forecast (half of your ${c.rto}-hour RTO), or at once if the account is blocked or the service is discontinued. ${org ? 'Write down who decides and how users are told.' : ''}`,
          `Mude para o ${t} quando o ${s} estiver fora do ar há ${c.rto === 1 ? '30 minutos' : c.rto / 2 + ' horas'} sem previsão de volta (metade do seu RTO de ${c.rto} hora${c.rto > 1 ? 's' : ''}), ou de imediato se a conta for bloqueada ou o serviço for descontinuado. ${org ? 'Registre quem decide e como os usuários serão avisados.' : ''}`,
          `Cambie a ${t} cuando ${s} lleve ${c.rto === 1 ? '30 minutos' : c.rto / 2 + ' horas'} caído sin previsión de regreso (la mitad de su RTO de ${c.rto} hora${c.rto > 1 ? 's' : ''}), o de inmediato si la cuenta es bloqueada o el servicio se descontinúa. ${org ? 'Registre quién decide y cómo se avisará a los usuarios.' : ''}`).trim()},
      {id: 'return', t: l(`Plan the return to ${s}`, `Planeje a volta para o ${s}`, `Planifique el regreso a ${s}`),
        d: l(`During the contingency, keep a list of what was produced in ${t}. When ${s} is stable again, bring back the decisions and files on that list, then compare them before closing.`,
          `Durante a contingência, mantenha uma lista do que foi produzido no ${t}. Quando o ${s} estabilizar, leve de volta as decisões e os arquivos dessa lista e confira antes de encerrar.`,
          `Durante la contingencia, mantenga una lista de lo producido en ${t}. Cuando ${s} se estabilice, lleve de vuelta las decisiones y los archivos de esa lista y verifique antes de cerrar.`)},
      {id: 'repeat', t: l('Schedule the next cycle', 'Agende o próximo ciclo', 'Programe el próximo ciclo'),
        d: l(`Next backup: ${c.next}. Repeat the full validation every three months and whenever ${s} or ${t} changes its export or import.`,
          `Próximo backup: ${c.next}. Repita a validação completa a cada três meses e sempre que o ${s} ou o ${t} mudar a exportação ou a importação.`,
          `Próximo respaldo: ${c.next}. Repita la validación completa cada tres meses y siempre que ${s} o ${t} cambie la exportación o la importación.`)}
    ]}
  ];
}
