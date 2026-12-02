import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit, ThemeSetArgs, ThemeStyle } from 'claude-code'

import type { Paisagem } from '../types'
import { classificar } from './assunto'
import { cena, descricao, NOMES } from './cenas'
import { makeColors } from './make-colors.js'

const paisagem = atom({ plugin: 'sunnyday', key: 'paisagem' } as const, 'campo' as Paisagem)
const uso5h = atom({ plugin: 'sunnyday', key: 'uso5h' } as const, 0)
const manual = atom({ plugin: 'sunnyday', key: 'manual' } as const, false)
// true depois que um prompt definiu a categoria da conversa: a cena não muda mais nela.
const definido = atom({ plugin: 'sunnyday', key: 'definido' } as const, false)

const PAISAGENS: readonly Paisagem[] = ['praia', 'campo', 'cidade', 'escritorio']
const TRABALHO: readonly Paisagem[] = ['cidade', 'escritorio']
const LAZER: readonly Paisagem[] = ['praia', 'campo']

// Escolha estável entre as duas cenas da categoria, a partir do texto do prompt.
const sortear = (opcoes: readonly Paisagem[], texto: string) => {
  let h = 0
  for (let i = 0; i < texto.length; i++) h = (h * 31 + texto.charCodeAt(i)) >>> 0
  return opcoes[h % opcoes.length]
}

const cincoHoras = (janelas: readonly SessionRateLimit[]) =>
  janelas.find(j => j.kind === 'five_hour')?.percentUsed ?? 0

// ---------- visual: dia claro e quente ----------

const { theme, problems } = makeColors({
  label: 'Sunnyday',
  roles: { accent: '#1f78b4', danger: '#c0392b', success: '#3f8a3a', warning: '#b7791f', pro: '#7a52a8' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#efe9dc',
        'surface-1': '#f6f2e8',
        'surface-2': '#fcfaf4',
        'text-primary': '#1d2731',
        'text-secondary': '#3b4853',
        'text-muted': '#55626d',
      },
    },
  },
  only: 'light',
})

const CARTAO = { radius: 14, padding: 14, shadow: { x: 0, y: 3, blur: 10, color: '#1d273126' } } as const

const ESTILO: ThemeStyle = {
  UserMessage: { ...CARTAO, color: '#1d2731', backgroundColor: '#fff6dc' },
  AssistantMessage: { ...CARTAO, color: '#1d2731', backgroundColor: '#fffdf8' },
  ToolUse: { color: '#1d2731', backgroundColor: '#fffdf8', radius: 8, paddingX: 8 },
}

const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: 'dia', glass: { blur: 18, tint: '#fdfaf2', opacity: 0.55 } },
  overrideColorScheme: 'light',
}

// Diagnóstico do último session.start e do último desenho do fundo (para /paisagem status).
const diag: string[] = []
let ultimoFundo = 'o app ainda não pediu o fundo'

let preparado = false

// Aplica o tema, registra /paisagem e lê o uso. Roda uma vez por carga do módulo.
const preparar = async ($: EngineInterface, origem: string) => {
  preparado = true
  diag.length = 0
  diag.push(`preparado em: ${origem}`)

  const naoPinta = problems.find(l => l.startsWith("Desktop won't paint"))
  if (naoPinta !== undefined) diag.push(naoPinta)

  try {
    const set = await $.theme.set({ ...LOOK, style: ESTILO })
    diag.push(set.isDrawn ? 'tema: aplicado (com estilo)' : `tema: não desenhado — ${set.reason}`)
  } catch (erro) {
    diag.push(`tema com estilo recusado: ${String(erro)}`)
    try {
      const set = await $.theme.set(LOOK)
      diag.push(set.isDrawn ? 'tema: aplicado (sem estilo)' : `tema: não desenhado — ${set.reason}`)
    } catch (erro2) {
      diag.push(`tema recusado: ${String(erro2)}`)
    }
  }

  try {
    await $.command.register({
      name: 'paisagem',
      description: 'Troca o fundo ensolarado: praia, campo, cidade, escritorio, auto ou status',
    })
  } catch (erro) {
    diag.push(`comando /paisagem recusado: ${String(erro)}`)
  }

  try {
    const u = await $.session.usage()
    await update($, uso5h, () => cincoHoras(u.rateLimits))
  } catch {
    // sem leitura de uso ainda
  }
  await status($)
}

const status = async ($: EngineInterface) => {
  const p = await read($, paisagem)
  const pct = await read($, uso5h)
  const fixo = await read($, manual)
  $.ui.status(`☀ ${Math.round(pct)}% de 5h · ${NOMES[p]}${fixo ? ' (fixa)' : ''}`)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    await preparar($, `início da sessão, ${e.surface ?? 'sem superfície'}`)
    return r
  })

  // Um mod carregado com a conversa já em andamento não recebe session.start:
  // prepara no primeiro turno (o turno começa antes do prompt ser enviado ao modelo).
  on('turn.start', async ($, e, next) => {
    if (!preparado) await preparar($, 'primeiro turno')
    return next(e)
  })

  // Uso da janela de 5h: move o sol e chama as nuvens.
  on('session.measure', async ($, e, next) => {
    const pct = cincoHoras(e.rateLimits)
    if (pct !== (await read($, uso5h))) {
      await update($, uso5h, () => pct)
      await status($)
    }
    return next(e)
  })

  // Assunto do prompt: trabalho → cidade/escritório; lazer → praia/campo.
  on('prompt.submit', async ($, e, next) => {
    const doUsuario = e.origin.kind === 'composer' || e.origin.kind === 'bridge' || e.origin.kind === 'sdk'
    // Só o primeiro prompt que decide a categoria escolhe a cena; depois ela fica na conversa.
    if (doUsuario && !e.command && !e.isMeta && !(await read($, manual)) && !(await read($, definido))) {
      const assunto = classificar(e.text)
      if (assunto !== null) {
        const opcoes = assunto === 'trabalho' ? TRABALHO : LAZER
        await update($, paisagem, () => sortear(opcoes, e.text))
        await update($, definido, () => true)
        await status($)
      }
    }
    return next(e)
  })

  on('command.run', { command: 'paisagem' }, async ($, e) => {
    const pedido = e.args.trim().toLowerCase().replace('escritório', 'escritorio')
    if (pedido === 'status') {
      return { text: [...diag, `fundo: ${ultimoFundo}`, `paisagem: ${NOMES[await read($, paisagem)]} · uso 5h: ${await read($, uso5h)}%`].join('\n') }
    }
    if (pedido === 'auto' || pedido === '') {
      await update($, manual, () => false)
      await update($, definido, () => false)
      await status($)
      return { text: 'Paisagem automática: o próximo prompt com assunto claro escolhe a cena (trabalho → cidade/escritório, lazer → praia/campo), que fica até o fim da conversa.' }
    }
    if (!PAISAGENS.includes(pedido as Paisagem)) {
      return { text: `Paisagem desconhecida: "${pedido}". Use praia, campo, cidade, escritorio, auto ou status.` }
    }
    await update($, paisagem, () => pedido as Paisagem)
    await update($, manual, () => true)
    await status($)
    return { text: `Paisagem fixada em ${NOMES[pedido as Paisagem]}. Use /paisagem auto para voltar ao automático.` }
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    ultimoFundo = `pedido em ${e.surface}, cena "${e.props.scene}"`
    // Desenha só o fundo deste mod: outro tema instalado tem o seu próprio.
    if (e.props.plugin !== 'sunnyday' || e.props.scene !== 'dia') return next(e)
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)

    const { Svg } = $.ui.resolve(e)
    const p = await read($, paisagem)
    const pct = await read($, uso5h)
    return <Svg source={cena(p, pct)} alt={descricao(p, pct)} isInteractive />
  })
}
