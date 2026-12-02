import { expect, test } from 'claude-code/testing'

import { classificar } from './assunto'
import { cena, nuvensDeAlerta, posicaoSol } from './cenas'

const BACKDROP = { plugin: 'dia-ensolarado', component: 'Backdrop', props: { scene: 'dia', plugin: 'dia-ensolarado', glass: { blur: 18, opacity: 0.55 } } } as const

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

test('o sol desce e as nuvens chegam conforme o uso', () => {
  expect(posicaoSol(50).y).toBeLessThan(posicaoSol(5).y)
  expect(posicaoSol(95).y).toBeGreaterThan(posicaoSol(50).y)
  expect(posicaoSol(95).x).toBeGreaterThan(posicaoSol(10).x)
  expect(nuvensDeAlerta(60)).toBe(0)
  expect(nuvensDeAlerta(76)).toBeGreaterThan(0)
  expect(nuvensDeAlerta(100)).toBe(5)
})

test('todas as cenas são SVG enxutos e sem imagem embutida', () => {
  for (const p of ['praia', 'campo', 'cidade', 'escritorio'] as const) {
    for (const pct of [0, 50, 80, 100]) {
      const svg = cena(p, pct)
      expect(svg.startsWith('<svg')).toBe(true)
      expect(svg.length).toBeLessThan(40000)
      expect(svg.includes('<image')).toBe(false)
      expect(svg.includes('href')).toBe(false)
    }
  }
  expect(cena('campo', 100).split('class="nuvem"').length).toBeGreaterThan(cena('campo', 10).split('class="nuvem"').length)
})

test('prompt de trabalho troca para cidade/escritório; de lazer, para praia/campo', async ($, on) => {
  on('prompt.submit', (_$, e) => ({ text: e.text }))
  on('ui.status', () => ({ value: undefined }))

  const antes = await $.ui.mount({ ...BACKDROP, surface: 'desktop' })
  expect((await antes.find({ type: 'Svg' }))?.props.alt).toContain('no campo')
  await antes.unmount()

  await $.prompt.submit(enviar('Preciso redigir um contrato e um parecer para o cliente'))
  const trabalho = await $.ui.mount({ ...BACKDROP, surface: 'desktop' })
  expect(String((await trabalho.find({ type: 'Svg' }))?.props.alt)).toMatch(/cidade|escritório/)
  await trabalho.unmount()

  await $.prompt.submit(enviar('Quero ideias de passeio na praia nas férias'))
  const lazer = await $.ui.mount({ ...BACKDROP, surface: 'desktop' })
  expect(String((await lazer.find({ type: 'Svg' }))?.props.alt)).toMatch(/praia|campo/)
  await lazer.unmount()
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
