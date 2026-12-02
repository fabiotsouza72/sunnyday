// Classifica o assunto de um prompt por palavras-chave: sem chamar modelo, sem gastar limite.
// Cada termo casa no início de uma palavra; termo terminado em espaço casa só a palavra inteira.

export type Assunto = 'trabalho' | 'lazer'

const TRABALHO = [
  // jurídico
  'contrato', 'peticao', 'processo', 'cliente', 'audiencia', 'prazo', 'parecer', 'recurso', 'sentenca',
  'acordao', 'jurisprudencia', 'advogad', 'tribunal', 'juiz', 'clausula', 'procuracao', 'notificacao',
  'contestacao', 'apelacao', 'liminar', 'honorario', 'oab ', 'stj ', 'stf ', 'tjsp', 'lei ', 'artigo',
  'condominio', 'sindico', 'assembleia', 'ata ', 'licitacao', 'edital', 'compliance', 'lgpd',
  // escritório / negócios
  'reuniao', 'relatorio', 'planilha', 'e-mail', 'email', 'proposta', 'orcamento', 'nota fiscal', 'fatura',
  'empresa', 'projeto', 'cronograma', 'apresentacao', 'slide', 'memorando', 'oficio', 'minuta', 'documento',
  'trabalho', 'escritorio', 'chefe', 'equipe', 'kpi ', 'meta ', 'vendas', 'financeiro', 'imposto', 'boleto',
  // tecnologia
  'codigo', 'bug', 'deploy', 'api ', 'funcao', 'script', 'banco de dados', 'sql ', 'servidor', 'repositorio',
  'commit', 'teste', 'erro', 'python', 'javascript', 'typescript', 'plugin', 'mod ',
]

const LAZER = [
  'viagem', 'viajar', 'ferias', 'feriado', 'receita', 'cozinhar', 'filme', 'serie', 'musica', 'cancao',
  'jogo', 'game', 'praia', 'futebol', 'esporte', 'livro', 'romance', 'passeio', 'hobby', 'fim de semana',
  'churrasco', 'festa', 'aniversario', 'presente', 'restaurante', 'vinho', 'cerveja', 'pet ', 'cachorro',
  'gato', 'jardim', 'planta', 'trilha', 'camping', 'academia', 'treino', 'corrida', 'piada', 'poema',
  'curiosidade', 'familia', 'filho', 'filha', 'namor', 'casamento', 'diversao', 'desenho', 'anime',
  'pescaria', 'campo', 'fazenda', 'sitio', 'turismo', 'hotel', 'museu', 'show ', 'cinema', 'netflix',
]

export const normalizar = (texto: string) =>
  ` ${texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9@\- ]+/g, ' ')
    .replace(/\s+/g, ' ')} `

const contar = (texto: string, termos: readonly string[]) =>
  termos.reduce((n, termo) => (texto.includes(` ${termo}`) ? n + 1 : n), 0)

/** 'trabalho', 'lazer', ou null quando não dá para decidir (empate ou nenhum termo). */
export const classificar = (texto: string): Assunto | null => {
  const t = normalizar(texto)
  const trabalho = contar(t, TRABALHO)
  const lazer = contar(t, LAZER)
  if (trabalho === lazer) return null
  return trabalho > lazer ? 'trabalho' : 'lazer'
}
