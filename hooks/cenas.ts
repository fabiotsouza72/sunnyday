// Gera o SVG do fundo em estilo de ilustração de paisagem: camadas com perspectiva atmosférica.
//
// O uso da janela de 5 horas conduz o tempo:
//   0–15%   dia de sol; o sol, no terço direito do céu (fora da coluna da conversa), vai descendo;
//   15–30%  nuvens chegando, o céu começa a acinzentar;
//   30–45%  chuvisco;
//   45–60%  chuva fina;
//   60–75%  chuva;
//   75–85%  chuva forte, vento inclinando as gotas;
//   85–100% tempestade: céu escuro, chuva densa e um relâmpago de tempos em tempos.
// A luz também cai ao longo do uso: a paisagem escurece até quase a silhueta.

import type { Paisagem } from '../types'

const W = 1600
const H = 1000
const HZ = 640 // linha do horizonte

type Rgb = [number, number, number]

const hex = (c: string): Rgb => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) as Rgb
const paraHex = (c: Rgb) => `#${c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`
export const mistura = (a: string, b: string, t: number) => {
  const x = hex(a)
  const y = hex(b)
  const k = Math.max(0, Math.min(1, t))
  return paraHex([0, 1, 2].map(i => x[i]! + (y[i]! - x[i]!) * k) as Rgb)
}
const lim = (v: number) => Math.max(0, Math.min(1, v))
const n0 = (v: number) => v.toFixed(0)

// Gerador pseudoaleatório estável, para que a mesma cena saia sempre igual.
const sorteio = (semente: number) => {
  let s = semente >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

// ---------- tempo conforme o uso ----------

// Luz do dia: [pct, topo, meio, horizonte, sol]
const CEU: [number, string, string, string, string][] = [
  [0, '#4f95d6', '#8fc0e8', '#e6eef0', '#fff6da'],
  [20, '#3a76b8', '#7fb0da', '#dbe8ee', '#fff2c8'],
  [55, '#4b6488', '#8d9cb0', '#c9bda6', '#ffd79a'],
  [100, '#0f1628', '#262b3c', '#3e4250', '#c98a5a'],
]
// Céu de tempestade, para onde o céu puxa conforme fecha.
const TEMPORAL = { topo: '#2c3442', meio: '#4a535f', horizonte: '#69717b' }

/** Quanto o céu está fechado: 0 até 15%, 1 em 80%. */
export const nublado = (pct: number) => lim((pct - 15) / 65)
/** Intensidade da chuva: 0 até 30% (chuvisco logo depois), 1 em 90%. */
export const chuva = (pct: number) => lim((pct - 30) / 60)

export const ceu = (pct: number) => {
  const p = Math.max(0, Math.min(100, pct))
  let i = 0
  while (i < CEU.length - 2 && p > CEU[i + 1]![0]) i++
  const [p0, t0, m0, h0, s0] = CEU[i]!
  const [p1, t1, m1, h1, s1] = CEU[i + 1]!
  const t = (p - p0) / (p1 - p0)
  const fecha = nublado(p) * 0.85
  return {
    topo: mistura(mistura(t0, t1, t), TEMPORAL.topo, fecha * (1 - lim((p - 85) / 15) * 0.5)),
    meio: mistura(mistura(m0, m1, t), TEMPORAL.meio, fecha),
    horizonte: mistura(mistura(h0, h1, t), TEMPORAL.horizonte, fecha),
    sol: mistura(s0, s1, t),
    // 0 de dia, 1 no fim: escurece a paisagem até quase a silhueta.
    escuro: lim((p - 30) / 70),
    // calor da luz baixa da tarde, antes do temporal.
    dourado: lim(1 - Math.abs(p - 40) / 18) * 0.35,
    nublado: nublado(p),
    chuva: chuva(p),
  }
}

type Luz = ReturnType<typeof ceu>
type Sol = { x: number; y: number }

const NOITE = '#0d1226'
/** Cor de um elemento da paisagem sob a luz atual: aquece na luz baixa e escurece com o temporal. */
const tom = (luz: Luz, cor: string, distancia = 0) => {
  const quente = mistura(cor, '#d9845a', luz.dourado * 0.2)
  const molhado = mistura(quente, '#3d4652', luz.nublado * 0.25)
  const noite = mistura(molhado, NOITE, luz.escuro * (0.78 - distancia * 0.3))
  // névoa de distância (e de chuva): puxa para a cor do horizonte
  return mistura(noite, luz.horizonte, distancia * (0.55 + luz.chuva * 0.25))
}

/** Quanto a luz direta marca faces e sombras: forte com sol, some quando o céu fecha. */
const direta = (luz: Luz) => (1 - luz.nublado) * (1 - luz.escuro)

/**
 * Posição do sol: sempre no terço direito do céu, longe da coluna da conversa.
 * Começa alto (manhã/meio-dia) e desce até o horizonte conforme o uso.
 */
export const posicaoSol = (pct: number) => {
  const t = Math.max(0, Math.min(100, pct)) / 100
  return {
    x: Math.round(1150 + t * 300),
    y: Math.round(170 + (HZ + 10 - 170) * Math.pow(t, 1.5)),
  }
}

/** Quantos bancos de nuvens de chuva: 0 até 20%, até 5 a partir de 90%. */
export const nuvensDeAlerta = (pct: number) => (pct < 20 ? 0 : Math.min(5, 1 + Math.floor(((pct - 20) / 70) * 5)))

// ---------- nuvens ----------

// Gradiente de borda macia para nuvens: opaco no miolo, some na borda. Sai mais barato
// que um filtro de desfoque, que o app pode congelar em telas grandes.
const gradNuvem = (id: string, cor: string) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${cor}" stop-opacity="0.95"/>` +
  `<stop offset="0.55" stop-color="${cor}" stop-opacity="0.75"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></radialGradient>`

// Nuvem macia: elipses sobrepostas, claras em cima (gradiente `topo`) e mais escuras embaixo (`base`).
const nuvem = (x: number, y: number, larg: number, alt: number, topo: string, base: string, op: number, dur: number) =>
  `<g class="nuvem" style="animation-duration:${dur}s" opacity="${op.toFixed(2)}">` +
  `<ellipse cx="${n0(x)}" cy="${n0(y + alt * 0.4)}" rx="${n0(larg * 1.15)}" ry="${n0(alt * 0.75)}" fill="url(#${base})"/>` +
  `<ellipse cx="${n0(x - larg * 0.35)}" cy="${n0(y)}" rx="${n0(larg * 0.7)}" ry="${n0(alt * 0.85)}" fill="url(#${topo})"/>` +
  `<ellipse cx="${n0(x + larg * 0.25)}" cy="${n0(y - alt * 0.2)}" rx="${n0(larg * 0.8)}" ry="${n0(alt)}" fill="url(#${topo})"/>` +
  `</g>`

// ---------- chuva ----------

type Camada = { id: string; n: number; compr: number; larg: number; op: number; dur: number; cor: string }

/**
 * Uma camada de chuva: traços finos inclinados pelo vento, em duas cópias empilhadas que
 * descem juntas em laço contínuo. Traços finos e translúcidos para não virar pisca-pisca.
 */
const camadaChuva = (c: Camada, angulo: number, semente: number) => {
  const rnd = sorteio(semente)
  const tg = Math.tan((angulo * Math.PI) / 180)
  const dx = -c.compr * tg
  const desloc = H * tg
  let tracos = ''
  for (let i = 0; i < c.n; i++) {
    const x = -200 + rnd() * (W + 500)
    const y = rnd() * H
    tracos += `M${n0(x)} ${n0(y)}l${n0(dx)} ${n0(c.compr)}`
  }
  const keyframes = `@keyframes ${c.id}{from{transform:translate(0px,0px)}to{transform:translate(${n0(-desloc)}px,${H}px)}}`
  const linhas =
    `<path d="${tracos}"/>` + `<path transform="translate(${n0(desloc)} ${-H})" d="${tracos}"/>`
  return {
    estilo: `${keyframes}.${c.id}{animation:${c.id} ${c.dur.toFixed(2)}s linear infinite}`,
    svg: `<g class="${c.id}" stroke="${c.cor}" stroke-width="${c.larg}" stroke-linecap="round" opacity="${c.op.toFixed(2)}" fill="none">${linhas}</g>`,
  }
}

const desenharChuva = (luz: Luz, pct: number) => {
  const k = luz.chuva
  if (k <= 0) return { estilo: '', svg: '' }
  const angulo = 6 + 22 * k
  const cor = mistura('#dfe7f0', '#aab6c4', luz.escuro)
  const camadas: Camada[] = [
    { id: 'chuvaLonge', n: Math.round(70 + 200 * k), compr: 18 + 24 * k, larg: 1.3, op: 0.32 + 0.18 * k, dur: 1.6 - 0.6 * k, cor },
  ]
  if (k > 0.2) {
    camadas.push({ id: 'chuvaPerto', n: Math.round(20 + 140 * k), compr: 38 + 46 * k, larg: 1.8, op: 0.25 + 0.25 * k, dur: 1.05 - 0.4 * k, cor })
  }
  const partes = camadas.map((c, i) => camadaChuva(c, angulo, 31 + i * 17))
  let estilo = partes.map(p => p.estilo).join('')
  let svg = partes.map(p => p.svg).join('')

  // Tempestade: um relâmpago de tempos em tempos (um clarão só por ciclo, longe de piscar).
  if (pct >= 85) {
    const ciclo = 13 - (pct - 85) * 0.35
    estilo +=
      `@keyframes clarao{0%,92%{opacity:0}93.5%{opacity:.42}96%{opacity:0}100%{opacity:0}}` +
      `.clarao{animation:clarao ${ciclo.toFixed(1)}s ease-out infinite;opacity:0}`
    svg +=
      `<g class="clarao"><rect width="${W}" height="${HZ}" fill="#e8ecff" opacity="0.5"/>` +
      `<path d="M1270 120l-38 120h34l-52 150 96-170h-36l40-100Z" fill="#f4f6ff"/></g>`
  }
  return { estilo, svg: `<!-- chuva -->${svg}` }
}

// ---------- luz direcional ----------

/** Sombra projetada no chão a partir de (x, y), apontando para longe do sol; mais longa com o sol baixo. */
const sombraNoChao = (luz: Luz, sol: Sol, x: number, y: number, larg: number) => {
  const forca = direta(luz)
  if (forca < 0.05) return ''
  const baixo = lim((sol.y - 170) / (HZ - 170)) // 0 com o sol alto, 1 no horizonte
  const compr = larg * (1.2 + baixo * 3.5)
  const lado = sol.x < x ? 1 : -1
  const cx = x + lado * compr * 0.5
  return `<ellipse cx="${n0(cx)}" cy="${n0(y)}" rx="${n0(compr * 0.55)}" ry="${n0(larg * 0.16)}" fill="${NOITE}" opacity="${(0.22 * forca).toFixed(3)}"/>`
}

/** Brilho na copa do lado do sol. */
const brilhoCopa = (luz: Luz, sol: Sol, cx: number, cy: number, r: number) => {
  const forca = direta(luz)
  if (forca < 0.05) return ''
  const lado = sol.x < cx ? -1 : 1
  return `<ellipse cx="${n0(cx + lado * r * 0.35)}" cy="${n0(cy - r * 0.25)}" rx="${n0(r * 0.55)}" ry="${n0(r * 0.5)}" fill="${luz.sol}" opacity="${(0.2 * forca).toFixed(3)}"/>`
}

// Linha de relevo suave e aleatória (morros, dunas).
const relevo = (rnd: () => number, base: number, amp: number, passos: number, y0 = H) => {
  let d = `M0 ${y0}L0 ${base}`
  const dx = W / passos
  let yAnt = base
  for (let i = 1; i <= passos; i++) {
    const y = base - rnd() * amp
    d += `Q${n0((i - 0.5) * dx)} ${n0(yAnt)} ${n0(i * dx)} ${n0((y + yAnt) / 2)}`
    yAnt = y
  }
  return `${d}L${W} ${y0}Z`
}

// ---------- paisagens ----------

const praia = (luz: Luz, sol: Sol) => {
  const rnd = sorteio(7)
  const marLonge = tom(luz, '#3f7fa8', 0.5)
  const marPerto = tom(luz, '#2c6a8e')
  const areia = tom(luz, '#d9c39a')
  const areiaUmida = tom(luz, '#b9a27c')
  // reflexo do sol na água: traços finos que se abrem ao se aproximar (some quando fecha)
  let reflexo = ''
  for (let i = 0; i < 14; i++) {
    const y = HZ + 6 + i * i * 0.9 + i * 4
    const w = 18 + i * 9 + rnd() * 20
    reflexo += `M${n0(sol.x - w / 2 + (rnd() - 0.5) * 16)} ${n0(y)}h${n0(w)}`
  }
  // folhas da palmeira: curvas finas e afiladas, que balançam mais com o vento
  const folhas = [-150, -115, -70, -30, 15, 55, 100, 150]
    .map(a => {
      const r = (a * Math.PI) / 180
      const L = 210
      const ex = Math.cos(r) * L
      const ey = Math.sin(r) * L * 0.55 + 70
      return `<path class="folha" style="animation-delay:-${Math.abs(a) % 7}s" d="M0 0Q${n0(ex * 0.5)} ${n0(ey * 0.2 - 60)} ${n0(ex)} ${n0(ey)}Q${n0(ex * 0.55)} ${n0(ey * 0.25 - 40)} 0 6Z"/>`
    })
    .join('')
  // mar agitado: cristas brancas conforme a chuva
  let cristas = ''
  if (luz.chuva > 0.3) {
    const r2 = sorteio(77)
    const n = Math.round(luz.chuva * 26)
    for (let i = 0; i < n; i++) {
      const y = HZ + 20 + r2() * 160
      cristas += `M${n0(r2() * W)} ${n0(y)}q14 -5 28 0`
    }
  }
  return (
    `<!-- promontorio ao longe -->` +
    `<path d="M1040 ${HZ}C1160 ${HZ - 70} 1260 ${HZ - 95} 1360 ${HZ - 80}C1460 ${HZ - 66} 1540 ${HZ - 40} 1600 ${HZ - 36}V${HZ}Z" fill="${tom(luz, '#5f7f86', 0.75)}"/>` +
    `<path d="M1220 ${HZ}C1320 ${HZ - 42} 1440 ${HZ - 55} 1600 ${HZ - 30}V${HZ}Z" fill="${tom(luz, '#4b6a6a', 0.5)}"/>` +
    `<!-- mar -->` +
    `<defs><linearGradient id="mar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${marLonge}"/><stop offset="1" stop-color="${marPerto}"/></linearGradient></defs>` +
    `<rect x="0" y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#mar)"/>` +
    (direta(luz) > 0.05
      ? `<path class="brilho" d="${reflexo}" stroke="${luz.sol}" stroke-width="3" stroke-linecap="round" opacity="${(0.6 * direta(luz)).toFixed(2)}"/>`
      : '') +
    (cristas ? `<path d="${cristas}" stroke="#e8eef2" stroke-width="2" fill="none" opacity="${(0.25 + luz.chuva * 0.3).toFixed(2)}"/>` : '') +
    `<!-- espuma e areia -->` +
    `<path d="M0 820C260 806 520 830 800 818C1080 806 1340 826 1600 812V840H0Z" fill="${mistura(marPerto, '#e8eef0', 0.55 - luz.escuro * 0.4)}" opacity="0.75"/>` +
    `<path d="M0 836C300 822 620 846 900 832C1180 820 1420 838 1600 828V${H}H0Z" fill="${areiaUmida}"/>` +
    `<path d="M0 872C360 852 700 884 1040 866C1300 852 1480 864 1600 858V${H}H0Z" fill="${mistura(areia, areiaUmida, luz.chuva * 0.7)}"/>` +
    `<!-- palmeira no canto -->` +
    sombraNoChao(luz, sol, 142, 960, 70) +
    `<path d="M128 ${H}C140 880 150 760 205 610L216 614C168 760 160 880 156 ${H}Z" fill="${tom(luz, '#5a4632')}"/>` +
    `<g fill="${tom(luz, '#2f4a35')}" transform="translate(208 612)">${folhas}</g>`
  )
}

const campo = (luz: Luz, sol: Sol) => {
  const rnd = sorteio(21)
  const camadas = [
    { base: HZ - 30, amp: 55, cor: '#7f9a8c', dist: 0.8 },
    { base: HZ + 10, amp: 50, cor: '#6f9466', dist: 0.55 },
    { base: HZ + 70, amp: 45, cor: '#5e8a4e', dist: 0.3 },
    { base: HZ + 150, amp: 35, cor: '#4f7c3e', dist: 0.1 },
  ]
  const morros = camadas.map(c => `<path d="${relevo(rnd, c.base, c.amp, 6)}" fill="${tom(luz, c.cor, c.dist)}"/>`).join('')
  // fileira de árvores numa crista média
  let arvores = ''
  for (let x = 380; x < 1160; x += 22 + rnd() * 18) {
    const r = 10 + rnd() * 10
    arvores += `M${n0(x)} ${HZ + 46}a${n0(r)} ${n0(r * 1.3)} 0 1 1 0.1 0Z`
  }
  // linhas de plantio no primeiro plano, convergindo para o horizonte
  let linhas = ''
  for (let i = -8; i <= 16; i++) {
    linhas += `M${800 + i * 18} ${HZ + 190}L${800 + i * 140} ${H}`
  }
  return (
    morros +
    `<path d="${arvores}" fill="${tom(luz, '#4d6a45', 0.45)}"/>` +
    `<!-- campo cultivado -->` +
    `<path d="M0 ${HZ + 190}H${W}V${H}H0Z" fill="${tom(luz, '#8a9a4e')}"/>` +
    `<path d="${linhas}" stroke="${tom(luz, '#6f7f3a')}" stroke-width="5" opacity="0.6"/>` +
    `<!-- arvore solitaria -->` +
    sombraNoChao(luz, sol, 1280, HZ + 196, 120) +
    `<path d="M1268 ${HZ + 196}C1272 ${HZ + 140} 1270 ${HZ + 100} 1262 ${HZ + 60}H1278C1286 ${HZ + 100} 1288 ${HZ + 140} 1292 ${HZ + 196}Z" fill="${tom(luz, '#3b2f24')}"/>` +
    `<path class="copa" d="M1180 ${HZ + 70}C1150 ${HZ + 20} 1190 ${HZ - 40} 1240 ${HZ - 50}C1260 ${HZ - 100} 1330 ${HZ - 100} 1350 ${HZ - 50}C1400 ${HZ - 40} 1420 ${HZ + 20} 1380 ${HZ + 70}C1340 ${HZ + 96} 1220 ${HZ + 96} 1180 ${HZ + 70}Z" fill="${tom(luz, '#3d5f33')}"/>` +
    brilhoCopa(luz, sol, 1280, HZ + 10, 110)
  )
}

// Silhuetas de prédios com topos variados; face virada para o sol mais clara; janelas acendem ao escurecer.
const skyline = (
  luz: Luz,
  sol: Sol,
  semente: number,
  base: number,
  altMin: number,
  altMax: number,
  cor: string,
  dist: number,
  janelas: boolean,
  x0 = 0,
  x1 = W,
) => {
  const rnd = sorteio(semente)
  let corpo = ''
  let vidros = ''
  let acesas = ''
  let claro = ''
  let sombra = ''
  let x = x0
  while (x < x1) {
    const w = 60 + rnd() * 90
    const h = altMin + rnd() * (altMax - altMin)
    const topo = base - h
    const tipo = rnd()
    corpo += `M${n0(x)} ${base}V${n0(topo)}`
    if (tipo < 0.25) corpo += `h${n0(w * 0.2)}v-24h${n0(w * 0.6)}v24h${n0(w * 0.2)}`
    else if (tipo < 0.4) corpo += `h${n0(w * 0.45)}l${n0(w * 0.05)}-60l${n0(w * 0.05)} 60h${n0(w * 0.45)}`
    else corpo += `h${n0(w)}`
    corpo += `V${base}Z`
    const faixa = w * 0.32
    const solAEsquerda = sol.x < x + w / 2
    claro += `M${n0(solAEsquerda ? x : x + w - faixa)} ${base}V${n0(topo)}h${n0(faixa)}V${base}Z`
    sombra += `M${n0(solAEsquerda ? x + w - faixa : x)} ${base}V${n0(topo)}h${n0(faixa)}V${base}Z`
    if (janelas) {
      for (let y = topo + 18; y < base - 24; y += 26) {
        for (let jx = x + 10; jx < x + w - 14; jx += 18) {
          const r = rnd()
          const q = `M${n0(jx)} ${n0(y)}h8v13h-8Z`
          if (r < 0.55) vidros += q
          if (r < 0.32) acesas += q
        }
      }
    }
    x += w + 4 + rnd() * 10
  }
  const corVidro = mistura(luz.horizonte, '#ffffff', 0.25)
  const luzes = lim((luz.escuro - 0.15) / 0.55)
  const forca = direta(luz) * (1 - dist * 0.7)
  return (
    `<path d="${corpo}" fill="${tom(luz, cor, dist)}"/>` +
    (forca > 0.02
      ? `<path d="${claro}" fill="${luz.sol}" opacity="${(0.16 * forca).toFixed(3)}"/>` +
        `<path d="${sombra}" fill="${NOITE}" opacity="${(0.22 * forca).toFixed(3)}"/>`
      : '') +
    (vidros ? `<path d="${vidros}" fill="${corVidro}" opacity="${(0.28 * (1 - luzes)).toFixed(2)}"/>` : '') +
    (acesas && luzes > 0 ? `<path d="${acesas}" fill="#ffd38a" opacity="${(0.9 * luzes).toFixed(2)}"/>` : '')
  )
}

const cidade = (luz: Luz, sol: Sol) =>
  `<!-- cidade em tres planos -->` +
  skyline(luz, sol, 3, HZ + 20, 120, 260, '#8ea0b4', 0.75, false) +
  skyline(luz, sol, 5, H - 40, 260, 420, '#617890', 0.4, true) +
  skyline(luz, sol, 9, H - 40, 260, 520, '#3e5064', 0.08, true, -20, 520) +
  skyline(luz, sol, 13, H - 40, 240, 480, '#3e5064', 0.08, true, 1120, W + 20) +
  `<!-- orla -->` +
  `<rect x="0" y="${H - 40}" width="${W}" height="40" fill="${tom(luz, '#2e3a46')}"/>`

const escritorio = (luz: Luz, sol: Sol) => {
  const parede = tom(luz, '#d8d2c6')
  const parede2 = tom(luz, '#c8c1b3')
  const caixilho = tom(luz, '#2b2f33')
  const abajur = lim((luz.escuro - 0.25) / 0.5)
  return (
    `<!-- vista -->` +
    skyline(luz, sol, 17, HZ + 40, 120, 280, '#8ea0b4', 0.65, false) +
    skyline(luz, sol, 19, HZ + 160, 180, 360, '#5d7389', 0.3, true) +
    `<!-- parede com janela do piso ao teto -->` +
    `<defs><linearGradient id="parede" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${parede2}"/><stop offset="0.5" stop-color="${parede}"/><stop offset="1" stop-color="${parede2}"/></linearGradient>` +
    `<linearGradient id="cortina" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${tom(luz, '#efe9de')}" stop-opacity="0.95"/><stop offset="1" stop-color="${tom(luz, '#efe9de')}" stop-opacity="0.55"/></linearGradient>` +
    `<radialGradient id="abajur"><stop offset="0" stop-color="#ffcf87" stop-opacity="0.55"/><stop offset="1" stop-color="#ffcf87" stop-opacity="0"/></radialGradient></defs>` +
    `<path fill-rule="evenodd" fill="url(#parede)" d="M0 0H${W}V${H}H0Z M140 70V800H1460V70Z"/>` +
    `<!-- caixilhos finos -->` +
    `<g fill="${caixilho}"><rect x="134" y="64" width="1332" height="10"/><rect x="134" y="64" width="10" height="740"/><rect x="1456" y="64" width="10" height="740"/>` +
    `<rect x="580" y="70" width="6" height="730"/><rect x="1014" y="70" width="6" height="730"/></g>` +
    `<!-- cortina -->` +
    `<path d="M1330 70H1470V808H1350C1360 600 1320 300 1330 70Z" fill="url(#cortina)"/>` +
    `<!-- mesa e objetos -->` +
    `<rect x="0" y="800" width="${W}" height="200" fill="${tom(luz, '#4a3b2e')}"/>` +
    `<rect x="0" y="800" width="${W}" height="8" fill="${tom(luz, '#6b5644')}"/>` +
    `<path d="M300 800L318 760H520L538 800Z" fill="${tom(luz, '#3a3d42')}"/>` +
    `<rect x="1180" y="770" width="40" height="30" rx="4" fill="${tom(luz, '#e9e4da')}"/>` +
    `<!-- planta -->` +
    `<g fill="${tom(luz, '#3f5f3a')}">` +
    `<path d="M196 800C190 740 150 700 110 690C150 690 196 720 206 780Z"/>` +
    `<path d="M210 800C210 720 240 660 290 640C250 680 226 730 222 800Z"/>` +
    `<path d="M204 800C196 720 200 650 230 600C214 660 214 730 216 800Z"/>` +
    `</g>` +
    `<!-- luz do sol no piso e abajur ao escurecer -->` +
    `<path d="M140 800L60 ${H}H1300L1460 800Z" fill="${luz.sol}" opacity="${(0.1 * direta(luz)).toFixed(3)}"/>` +
    (abajur > 0
      ? `<circle cx="1480" cy="720" r="300" fill="url(#abajur)" opacity="${abajur.toFixed(2)}"/>` +
        `<path d="M1450 640H1510L1530 690H1430Z" fill="#f3e0b8" opacity="${abajur.toFixed(2)}"/>`
      : '')
  )
}

// ---------- cena completa ----------

export const NOMES: Record<Paisagem, string> = {
  praia: 'praia',
  campo: 'campo',
  cidade: 'cidade',
  escritorio: 'escritório',
}

/** Como está o tempo, em palavras, para cada faixa de uso. */
export const tempo = (pct: number) =>
  pct < 15
    ? 'dia de sol'
    : pct < 30
      ? 'sol entre nuvens'
      : pct < 45
        ? 'chuvisco'
        : pct < 60
          ? 'chuva fina'
          : pct < 75
            ? 'chuva'
            : pct < 85
              ? 'chuva forte'
              : 'tempestade'

export const descricao = (paisagem: Paisagem, pct: number) => {
  const hora = tempo(pct)
  const lugar = { praia: 'na praia', campo: 'no campo', cidade: 'sobre a cidade', escritorio: 'vista da janela do escritório' }[paisagem]
  return `${hora.charAt(0).toUpperCase()}${hora.slice(1)} ${lugar}: ${Math.round(pct)}% do limite de 5 horas usado`
}

export const cena = (paisagem: Paisagem, pct: number): string => {
  const luz = ceu(pct)
  const sol = posicaoSol(pct)
  const alerta = nuvensDeAlerta(pct)

  // nuvens: brancas com sol, cinza-chumbo no temporal
  const corNuvem = mistura(mistura('#ffffff', luz.horizonte, 0.25 + luz.dourado * 0.3), '#3b3f4d', luz.escuro * 0.7)
  const baseNuvem = mistura(corNuvem, luz.sol, 0.15 + luz.dourado * 0.3)
  const corAlerta = mistura(mistura('#b9bfca', '#59606d', alerta / 5), '#1f2430', luz.escuro * 0.6)
  // véu claro da faixa de leitura (o tema é claro)
  const veu = '#fdfaf2'
  // some ao escurecer, para não virar uma listra clara no temporal
  const opVeu = (0.18 * (1 - 0.8 * luz.escuro)).toFixed(3)

  const ALERTA: [number, number, number, number][] = [
    [sol.x + 20, sol.y + 5, 300, 80],
    [520, 180, 520, 70],
    [1100, 120, 480, 65],
    [260, 330, 460, 60],
    [900, 290, 600, 80],
  ]
  const bancos = ALERTA.slice(0, alerta)
    .map(([x, y, l, a], i) => nuvem(x, y, l, a, 'alertaTopo', 'alertaBase', 0.82 + alerta * 0.035, 110 + i * 23))
    .join('')

  const ch = desenharChuva(luz, pct)
  const chao = { praia: praia(luz, sol), campo: campo(luz, sol), cidade: cidade(luz, sol), escritorio: escritorio(luz, sol) }[paisagem]
  const vento = 1.5 + luz.chuva * 3.5 // graus de balanço de folhas e copas

  const estilo =
    '<style>' +
    `.nuvem{animation:deriva ${n0(140 - luz.chuva * 80)}s ease-in-out infinite alternate}` +
    '.brilho{animation:cintila 6s ease-in-out infinite alternate}' +
    `.folha{transform-box:fill-box;transform-origin:0% 100%;animation:balanco ${(11 - luz.chuva * 6).toFixed(1)}s ease-in-out infinite alternate}` +
    `@keyframes deriva{from{transform:translateX(-40px)}to{transform:translateX(${n0(60 + luz.chuva * 80)}px)}}` +
    '@keyframes cintila{from{opacity:.45}to{opacity:.8}}' +
    `@keyframes balanco{from{transform:rotate(-${vento.toFixed(1)}deg)}to{transform:rotate(${vento.toFixed(1)}deg)}}` +
    ch.estilo +
    '@media (prefers-reduced-motion: reduce){.nuvem,.brilho,.folha,.chuvaLonge,.chuvaPerto{animation:none}.clarao{animation:none;opacity:0}}' +
    '</style>'

  const opSol = 1 - luz.nublado * 0.85

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    estilo +
    `<defs>` +
    `<linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${luz.topo}"/><stop offset="0.55" stop-color="${luz.meio}"/><stop offset="0.66" stop-color="${luz.horizonte}"/><stop offset="1" stop-color="${luz.horizonte}"/></linearGradient>` +
    `<radialGradient id="aura"><stop offset="0" stop-color="${luz.sol}" stop-opacity="0.75"/><stop offset="0.35" stop-color="${luz.sol}" stop-opacity="0.25"/><stop offset="1" stop-color="${luz.sol}" stop-opacity="0"/></radialGradient>` +
    gradNuvem('nuvemTopo', corNuvem) +
    gradNuvem('nuvemBase', baseNuvem) +
    gradNuvem('alertaTopo', corAlerta) +
    gradNuvem('alertaBase', mistura(corAlerta, '#161a24', 0.3)) +
    `<linearGradient id="leitura" x1="0" y1="0" x2="1" y2="0"><stop offset="0.18" stop-color="${veu}" stop-opacity="0"/>` +
    `<stop offset="0.32" stop-color="${veu}" stop-opacity="${opVeu}"/><stop offset="0.68" stop-color="${veu}" stop-opacity="${opVeu}"/>` +
    `<stop offset="0.82" stop-color="${veu}" stop-opacity="0"/></linearGradient>` +
    `<clipPath id="janela"><rect x="140" y="70" width="1320" height="730"/></clipPath>` +
    `</defs>` +
    `<!-- ceu -->` +
    `<rect width="${W}" height="${H}" fill="url(#ceu)"/>` +
    `<!-- sol -->` +
    `<g opacity="${opSol.toFixed(2)}">` +
    `<circle cx="${sol.x}" cy="${sol.y}" r="${n0(240 + luz.dourado * 120)}" fill="url(#aura)"/>` +
    `<circle cx="${sol.x}" cy="${sol.y}" r="${n0(56 + luz.dourado * 12)}" fill="${luz.sol}"/></g>` +
    `<!-- nuvens -->` +
    nuvem(380, 210, 150, 34, 'nuvemTopo', 'nuvemBase', 0.8, 150) +
    nuvem(900, 130, 120, 26, 'nuvemTopo', 'nuvemBase', 0.65, 180) +
    nuvem(1420, 330, 90, 18, 'nuvemTopo', 'nuvemBase', 0.55, 130) +
    bancos +
    chao +
    // no escritório a chuva só aparece pela janela
    (paisagem === 'escritorio' && ch.svg ? `<g clip-path="url(#janela)">${ch.svg}</g>` : ch.svg) +
    `<!-- calor da tarde e penumbra do temporal -->` +
    `<rect width="${W}" height="${H}" fill="#ff8a4a" opacity="${(luz.dourado * 0.08).toFixed(3)}"/>` +
    `<rect width="${W}" height="${H}" fill="${NOITE}" opacity="${(luz.escuro * 0.3).toFixed(3)}"/>` +
    `<!-- faixa de leitura atras da conversa -->` +
    `<rect width="${W}" height="${H}" fill="url(#leitura)"/>` +
    `</svg>`
  )
}
