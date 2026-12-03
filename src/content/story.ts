// Textos narrativos do Episódio 1 (PT-BR). Falas curtas, legíveis em tela pequena.
export interface Line { who: 'PÍXEL' | 'FERRO-7' | 'Z-01' | 'SISTEMA' | 'COMPACTADOR' | 'SENTINELA' | 'ARQUIVO'; text: string; dur?: number }

export const INTRO: Line[] = [
  { who: 'SISTEMA', text: 'REINICIALIZAÇÃO... unidade Z-01 — integridade 31%.', dur: 3 },
  { who: 'PÍXEL', text: 'Ei! Ei! Você ligou! Achei que era só mais uma lata fria.', dur: 3.4 },
  { who: 'PÍXEL', text: 'Sou PÍXEL. Você tá no Ferro-Velho 09... e sem o braço direito, foi mal.', dur: 3.8 },
  { who: 'PÍXEL', text: 'A Prensa recicla tudo que fica parado. Bora sair daqui. Suba pelas caixas!', dur: 3.8 },
];

export const MEMORIES: Record<string, { title: string; lines: string[] }> = {
  m1: { title: 'Registro 01 — Ordem de serviço', lines: ['UNIDADE Z-01 // classe: manutenção autônoma.', 'Tarefa: inspecionar a Prensa Central do Setor 09.', 'Observação do técnico: "Ela anda ouvindo coisas que não deveria."'] },
  m2: { title: 'Registro 02 — Diário de turno', lines: ['As linhas de triagem foram travadas por ordem superior.', 'Os patrulheiros agora carregam bastões de descarga.', 'Ninguém mais desce ao pátio depois do apito.'] },
  m3: { title: 'Registro 03 — Alarme', lines: ['ALERTA: Núcleo-Mãe solicitou reciclagem total do setor.', 'Unidades com consciência ativa: marcar para compactação.', 'Z-01... marcado.'] },
  m4: { title: 'Registro 04 — Mensagem gravada', lines: ['"Se alguém ouvir isto: escondi o esquema do martelo no guindaste."', '"FERRO-7 sabe consertar qualquer coisa. Encontre-o."', '— assinatura ilegível'] },
  m5: { title: 'Registro 05 — Coordenadas', lines: ['Rota de evacuação: Cidade Morta, plataforma norte.', 'Sinal de rádio fraco... alguém ainda transmite de lá.', 'Fim do registro.'] },
  m6: { title: 'Registro 06 — Diário da moradora do 4B', lines: ['"Hoje o aviso tocou de novo. Disseram que é só simulado."', '"Mas o simulado tem horário, e esse não tinha."', '"Deixei a chave com o porteiro-robô. Ele prometeu cuidar do gato."'] },
  m7: { title: 'Registro 07 — Sinal da antena velha', lines: ['[transmissão em loop, 11 anos]', '"Aqui é a Rádio Vale Verde. Se você ouve isto, os abrigos ainda estão fechados por dentro."', '"Repito: os abrigos foram trancados por dentro."'] },
  m8: { title: 'Registro 08 — Evacuação (arquivo da cidade)', lines: ['PROTOCOLO SINAL VERDE // aprovado pela ORDEM.', 'A população foi conduzida aos abrigos antes do desligamento da cidade.', 'Cidade Morta não foi abandonada: foi esvaziada de propósito.', 'Motivo: "preservação por imobilidade".'] },
};

export const LINES = {
  firstMove: { who: 'PÍXEL', text: 'Isso! Agora as caixas — Espaço/⤒ pra pular.', dur: 3 } as Line,
  crate: { who: 'PÍXEL', text: 'Sucata! É a moeda daqui. Guarde bem: perder tudo dói.', dur: 3.2 } as Line,
  yard: { who: 'PÍXEL', text: 'Olha lá: um Patrulheiro. O braço dele parece do seu tamanho...', dur: 3.4 } as Line,
  yardTip: { who: 'PÍXEL', text: 'Quando o bastão brilhar âmbar, esquiva! Depois bata.', dur: 3.2 } as Line,
  drop: { who: 'PÍXEL', text: 'Um Punho Rebitador! Leva até a bancada e monta em você.', dur: 3.4 } as Line,
  equipped: { who: 'PÍXEL', text: 'Olha esse braço! Agora você tem combo e golpe PESADO.', dur: 3.4 } as Line,
  plateHint: { who: 'PÍXEL', text: 'Aquela chapa âmbar está rachada. Um golpe pesado resolve.', dur: 3.4 } as Line,
  triage: { who: 'PÍXEL', text: 'A Linha de Triagem! Três condutores ligam o elevador. Cuidado com as prensas.', dur: 4 } as Line,
  conductor: { who: 'PÍXEL', text: 'Um a menos!', dur: 1.6 } as Line,
  lift: { who: 'PÍXEL', text: 'Elevador destravado! O galpão da oficina fica logo depois.', dur: 3.2 } as Line,
  ambush: { who: 'PÍXEL', text: 'Emboscada! Mantenha distância e trave a mira [Tab/◎].', dur: 3.2 } as Line,
  ambush2: { who: 'PÍXEL', text: 'Segunda leva — o Carregador tem as costas expostas!', dur: 3.2 } as Line,
  cleared: { who: 'PÍXEL', text: 'Limpo! Tem alguém naquela jaula...', dur: 2.8 } as Line,
  ferroFree: { who: 'FERRO-7', text: 'Hm. Faz tempo que ninguém me tira de uma gaiola. Obrigado, latinha.', dur: 3.8 } as Line,
  ferroHub: { who: 'FERRO-7', text: 'Essa bancada é sua agora. Monto, conserto e fabrico — se tiver sucata.', dur: 3.8 } as Line,
  ferroTools: { who: 'FERRO-7', text: 'Perdi três ferramentas pelo ferro-velho. Ache-as e eu reforço sua carcaça.', dur: 4 } as Line,
  bossDoor: { who: 'PÍXEL', text: 'Depois desse portão fica O COMPACTADOR. Salve no terminal antes.', dur: 3.6 } as Line,
  bossIntro: { who: 'COMPACTADOR', text: 'UNIDADE Z-01. MARCADA PARA COMPACTAÇÃO.', dur: 3 } as Line,
  bossTip: { who: 'PÍXEL', text: 'Ele é lento pra virar. Faça ele investir contra as colunas!', dur: 3.6 } as Line,
  boss2: { who: 'COMPACTADOR', text: 'SOBRECARGA. ELIMINAR.', dur: 2.4 } as Line,
  boss3: { who: 'PÍXEL', text: 'A placa caiu! O núcleo está exposto de vez!', dur: 3 } as Line,
  bossDown: { who: 'PÍXEL', text: 'VOCÊ CONSEGUIU! E olha — ele tinha um braço de guincho!', dur: 3.6 } as Line,
  tensor: { who: 'PÍXEL', text: 'Equipe o TENSOR na estação e puxe aquela âncora com [R].', dur: 3.6 } as Line,
  anchor: { who: 'PÍXEL', text: 'Puxa! PUXA! ...Abriu! A Cidade Morta está logo ali.', dur: 3.4 } as Line,
  death: { who: 'PÍXEL', text: 'Te remontei no último terminal. Sua sucata perdida ficou marcada.', dur: 3.6 } as Line,
  noArm: { who: 'PÍXEL', text: 'Sem braço direito só dá pra arranhar. Precisamos de uma peça!', dur: 3.2 } as Line,
  scrapSense: { who: 'PÍXEL', text: 'O Olho de Sucata mostra caches escondidos — procure o brilho âmbar.', dur: 3.6 } as Line,
};

export const LINES2 = {
  arrive: { who: 'PÍXEL', text: 'Cidade Morta. Tá vendo as luzes âmbar? Alguém ainda paga a conta de energia.', dur: 3.8 } as Line,
  arrive2: { who: 'PÍXEL', text: 'Aqui tem Guardas e Drones. Fique perto de carros e muros: cobertura salva.', dur: 3.8 } as Line,
  guard: { who: 'PÍXEL', text: 'Guarda Semáforo! Escudo na frente — dê a volta e bata nas costas.', dur: 3.6 } as Line,
  drone: { who: 'PÍXEL', text: 'Drone Vigia! Se ele apitar, chama amigos. Derrube antes da sirene!', dur: 3.4 } as Line,
  reinf: { who: 'PÍXEL', text: 'A sirene chamou reforços!', dur: 2.2 } as Line,
  terminal: { who: 'PÍXEL', text: 'O terminal de trânsito guarda um Radar ECHO. Pega — e equipa numa bancada.', dur: 3.8 } as Line,
  echo: { who: 'PÍXEL', text: 'Radar ECHO! Aperte [F] e sinais escondidos acendem por 8 segundos.', dur: 3.6 } as Line,
  turret: { who: 'PÍXEL', text: 'Torreta! O laser marca o chão antes — saia da mira e flanqueie.', dur: 3.6 } as Line,
  station: { who: 'PÍXEL', text: 'A Estação Abandonada. Três disjuntores religam o trem de manutenção.', dur: 3.8 } as Line,
  tdoor: { who: 'PÍXEL', text: 'Porta temporizada! Aperte o botão e corra antes de ela fechar.', dur: 3.4 } as Line,
  rails: { who: 'PÍXEL', text: 'Trilho magnético! Ele te empurra pra frente — fique em cima.', dur: 3.2 } as Line,
  breaker: { who: 'PÍXEL', text: 'Um disjuntor a menos!', dur: 1.6 } as Line,
  trainAmb: { who: 'PÍXEL', text: 'Eles estavam esperando! Plataforma cercada!', dur: 2.8 } as Line,
  train: { who: 'PÍXEL', text: 'O trem acordou! O túnel nos leva até os telhados.', dur: 3.2 } as Line,
  roofs: { who: 'PÍXEL', text: 'Telhados de Vigia. Pule entre os prédios — e cuidado com os Perseguidores.', dur: 3.8 } as Line,
  chaser: { who: 'PÍXEL', text: 'Perseguidor! As engrenagens giram antes do pulo — esquiva ou apara.', dur: 3.6 } as Line,
  module: { who: 'PÍXEL', text: 'Módulo de rastreio! E tem uma Bobina de Arco junto. [R] solta a descarga.', dur: 3.8 } as Line,
  archive: { who: 'PÍXEL', text: 'O Arquivo da Cidade. Aqui está o registro da evacuação.', dur: 3.4 } as Line,
  upload1: { who: 'ARQUIVO', text: 'UPLOAD INICIADO. NÃO DESLIGUE A UNIDADE.', dur: 2.8 } as Line,
  upload2: { who: 'PÍXEL', text: 'Protege o terminal! Eles querem derrubar o upload!', dur: 3 } as Line,
  upload3: { who: 'ARQUIVO', text: 'UPLOAD COMPLETO. ARQUIVO PROTEGIDO.', dur: 2.6 } as Line,
  sentinelGate: { who: 'PÍXEL', text: 'Depois do portão fica o cruzamento do Sentinela. Salve no terminal antes.', dur: 3.8 } as Line,
  sentinelIntro: { who: 'SENTINELA', text: 'CRUZAMENTO FECHADO. SINAL VERMELHO PERMANENTE.', dur: 3 } as Line,
  sentinelTip: { who: 'PÍXEL', text: 'Toda investida marca uma faixa no asfalto. Saia dela e bata nas costas!', dur: 3.6 } as Line,
  sentinel2: { who: 'PÍXEL', text: 'Grades elétricas! Quebre os dois geradores laterais pra desligar!', dur: 3.6 } as Line,
  genDown: { who: 'PÍXEL', text: 'Gerador no chão! Falta um!', dur: 2.2 } as Line,
  sentinel3: { who: 'SENTINELA', text: 'SINAL VERDE... NEGADO.', dur: 2.4 } as Line,
  sentinel3b: { who: 'PÍXEL', text: 'Faz ele bater nas barreiras: os eixos ficam expostos!', dur: 3.2 } as Line,
  bossDown: { who: 'PÍXEL', text: 'O semáforo apagou! ...E ele guardava Esteiras LAGARTA!', dur: 3.6 } as Line,
  lagarta: { who: 'PÍXEL', text: 'Equipa as Esteiras na estação. Elas atravessam lama — o caminho do pântano.', dur: 3.8 } as Line,
  swamp: { who: 'PÍXEL', text: 'O viaduto leva à zona úmida. Mas primeiro... você ouviu o arquivo, né?', dur: 3.8 } as Line,
  secret: { who: 'PÍXEL', text: 'Hm, esse lugar não estava no mapa. Segredo achado!', dur: 2.8 } as Line,
  signal: { who: 'PÍXEL', text: 'Sinal captado! Faltam alguns.', dur: 2.2 } as Line,
  noEcho: { who: 'PÍXEL', text: 'Sem o Radar ECHO eu não acho nada. Equipa na cabeça!', dur: 3 } as Line,
};

export const ENDING2 = {
  title: 'EPISÓDIO 2 CONCLUÍDO',
  lines: [
    'O Sentinela apaga o último sinal vermelho da Cidade Morta.',
    'O arquivo confirma: ninguém abandonou a cidade. Todos foram levados para dentro dos abrigos.',
    'Z-01 olha as esteiras novas. Elas vão atravessar o que o ferro-velho nunca teve: lama.',
    '"Se eles estão vivos lá embaixo", pensa Z-01, "a ORDEM mentiu."',
  ],
  next: 'Próximo: MUNDO 3 — PÂNTANO QUÍMICO (em desenvolvimento)',
};

export const ENDING = {
  title: 'EPISÓDIO 1 CONCLUÍDO',
  lines: [
    'O portão da Prensa range e se abre para a noite.',
    'Ao norte, as luzes trêmulas da Cidade Morta.',
    'Z-01 olha para o próprio braço — remendado, emprestado, seu.',
    '"Ainda não estou inteiro", ele pensa. "Mas estou funcionando."',
  ],
  next: 'Siga a trilha ao norte para entrar na CIDADE MORTA — Episódio 2',
};
