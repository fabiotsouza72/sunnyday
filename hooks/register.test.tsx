import { expect, test } from 'claude-code/testing'

import { classificar } from './assunto'
import { cena, nuvensDeAlerta, posicaoSol, tempo } from './cenas'

const BACKDROP = { plugin: 'sunnyday', component: 'Backdrop', props: { scene: 'dia', plugin: 'sunnyday', glass: { blur: 18, opacity: 0.55 } } } as const

const medir = (percentUsed: number) => ({
  context: { window: 200000, tokens: 50000, percent: 25 },
  rateLimits: [
    { kind: 'five_hour', percentUsed },
    { kind: 'seven_day', percentUsed: 10 },
  ],
  changed: ['rateLimits' as const],
})

const rodar = (args: string) => ({
  command: 'paisagem',
  args,
  origin: { kind: 'composer' as const },
  presentation: { isFullscreen: false, columns: 100 },
})

const enviar = (text: string) => ({ text, wait: false, origin: { kind: 'composer' as const } })

test('classifica trabalho, lazer e neutro', () => {
  expect(classificar('Revise esta petição de apelação do cliente até o prazo')).toBe('trabalho')
  expect(classificar('Preciso corrigir um bug no código antes do deploy')).toBe('trabalho')
  expect(classificar('Sugira uma viagem de férias para a praia com a família')).toBe('lazer')
  expect(classificar('Me passa uma receita de bolo para o fim de semana')).toBe('lazer')
  expect(classificar('olá, tudo bem?')).toBe(null)
  // "pet" não casa dentro de "petição"
  expect(classificar('petição')).toBe('trabalho')
})

test('o sol desce pelo lado direito, longe da conversa, e o tempo fecha com o uso', () => {
  for (const pct of [0, 25, 50, 75, 100]) expect(posicaoSol(pct).x).toBeGreaterThan(1100)
  expect(posicaoSol(50).y).toBeGreaterThan(posicaoSol(5).y)
  expect(posicaoSol(95).y).toBeGreaterThan(posicaoSol(50).y)
  expect(nuvensDeAlerta(15)).toBe(0)
  expect(nuvensDeAlerta(25)).toBeGreaterThan(0)
  expect(nuvensDeAlerta(100)).toBe(5)
})

test('chuvisco começa logo depois de 30% e vira tempestade a partir de 85%', () => {
  expect(cena('campo', 28).includes('class="chuvaLonge"')).toBe(false)
  expect(cena('campo', 33).includes('class="chuvaLonge"')).toBe(true)
  expect(cena('campo', 33).includes('class="chuvaPerto"')).toBe(false)
  expect(cena('campo', 60).includes('class="chuvaPerto"')).toBe(true)
  expect(cena('campo', 80).includes('class="clarao"')).toBe(false)
  expect(cena('campo', 88).includes('class="clarao"')).toBe(true)
  expect(tempo(10)).toBe('dia de sol')
  expect(tempo(41)).toBe('chuvisco')
  expect(tempo(95)).toBe('tempestade')
})

test('todas as cenas são SVG enxutos e sem imagem embutida', () => {
  for (const p of ['praia', 'campo', 'cidade', 'escritorio'] as const) {
    for (const pct of [0, 50, 80, 100]) {
      const svg = cena(p, pct)
      expect(svg.startsWith('<svg')).toBe(true)
      expect(svg.length).toBeLessThan(55000)
      expect(svg.includes('<image')).toBe(false)
      expect(svg.includes('href')).toBe(false)
    }
  }
  expect(cena('campo', 100).split('class="nuvem"').length).toBeGreaterThan(cena('campo', 10).split('class="nuvem"').length)
})

test('o primeiro prompt com assunto define a cena, e ela fica na conversa', async ($, on) => {
  on('prompt.submit', (_$, e) => ({ text: e.text }))
  on('ui.status', () => ({ value: undefined }))

  const alt = async () => {
    const ui = await $.ui.mount({ ...BACKDROP, surface: 'desktop' })
    const texto = String((await ui.find({ type: 'Svg' }))?.props.alt)
    await ui.unmount()
    return texto
  }

  expect(await alt()).toContain('no campo')

  // Neutro: ainda não decide.
  await $.prompt.submit(enviar('olá, tudo bem?'))
  expect(await alt()).toContain('no campo')

  await $.prompt.submit(enviar('Preciso redigir um contrato e um parecer para o cliente'))
  const trabalho = await alt()
  expect(trabalho).toMatch(/cidade|escritório/)

  // Assunto de lazer depois: a cena não muda.
  await $.prompt.submit(enviar('Quero ideias de passeio na praia nas férias'))
  expect(await alt()).toBe(trabalho)
})

test('o uso de 5h aparece na descrição da cena', async ($, on) => {
  on('session.measure', (_$, e) => ({ changed: e.changed }))
  on('ui.status', () => ({ value: undefined }))

  await $.session.measure(medir(92))
  const ui = await $.ui.mount({ ...BACKDROP, surface: 'desktop' })
  expect(String((await ui.find({ type: 'Svg' }))?.props.alt)).toContain('92% do limite de 5 horas')
  await ui.unmount()
})

test('/paisagem fixa a cena e /paisagem auto libera', async ($, on) => {
  on('prompt.submit', (_$, e) => ({ text: e.text }))
  on('ui.status', () => ({ value: undefined }))

  const r = await $.command.run(rodar('escritorio'))
  expect(r.text).toContain('escritório')

  await $.prompt.submit(enviar('Sugira uma viagem de férias para a praia'))
  const fixa = await $.ui.mount({ ...BACKDROP, surface: 'desktop' })
  expect(String((await fixa.find({ type: 'Svg' }))?.props.alt)).toContain('escritório')
  await fixa.unmount()

  await $.command.run(rodar('auto'))
  await $.prompt.submit(enviar('Sugira uma viagem de férias para a praia'))
  const livre = await $.ui.mount({ ...BACKDROP, surface: 'desktop' })
  expect(String((await livre.find({ type: 'Svg' }))?.props.alt)).toMatch(/praia|campo/)
  await livre.unmount()

  const erro = await $.command.run(rodar('lua'))
  expect(erro.text).toContain('desconhecida')
})

test('no terminal o fundo fica com o engine', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  const ui = await $.ui.mount({ ...BACKDROP, surface: 'terminal' })
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  await ui.unmount()
})

test('o fundo de outro tema não é desenhado por este mod', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>outro tema</Text>
  })
  const ui = await $.ui.mount({ ...BACKDROP, props: { ...BACKDROP.props, plugin: 'outro-tema' }, surface: 'desktop' })
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  await ui.unmount()
})
