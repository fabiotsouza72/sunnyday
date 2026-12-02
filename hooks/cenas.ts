// Gera o SVG do fundo em estilo de ilustração de paisagem: camadas com perspectiva atmosférica.
// O sol percorre o céu conforme o uso da janela de 5 horas: manhã clara, meio-dia, hora dourada,
// pôr do sol e, perto de 100%, crepúsculo com a paisagem em silhueta e as primeiras estrelas.
// A partir de 75% chegam bancos de nuvens que fecham o céu como alerta.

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

// Gerador pseudoaleatório estável, para que a mesma cena saia sempre igual.
const sorteio = (semente: number) => {
  let s = semente >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

// ---------- luz do dia conforme o uso ----------

// [pct, topo, meio, horizonte, sol]
const CEU: [number, string, string, string, string][] = [
  [0, '#7fb0db', '#b4d3ea', '#efe4c9', '#fff4d2'],
  [40, '#2f6db0', '#6ea5d5', '#d3e5ef', '#fffbe9'],
  [68, '#3f6297', '#9fb3c9', '#efcf9a', '#ffe2a8'],
  [86, '#28396a', '#9a5a72', '#ee8a4c', '#ff9d5c'],
  [100, '#0b1130', '#2c2752', '#93485a', '#e2683f'],
]

export const ceu = (pct: number) => {
  const p = Math.max(0, Math.min(100, pct))
  let i = 0
  while (i < CEU.length - 2 && p > CEU[i + 1]![0]) i++
  const [p0, t0, m0, h0, s0] = CEU[i]!
  const [p1, t1, m1, h1, s1] = CEU[i + 1]!
  const t = (p - p0) / (p1 - p0)
  return {
    topo: mistura(t0, t1, t),
    meio: mistura(m0, m1, t),
    horizonte: mistura(h0, h1, t),
    sol: mistura(s0, s1, t),
    // 0 de dia, 1 no crepúsculo: escurece a paisagem até a silhueta.
    escuro: Math.pow(lim((p - 58) / 42), 1.15),
    // calor da hora dourada / pôr do sol, máximo perto de 86%.
    dourado: lim(1 - Math.abs(p - 86) / 22),
  }
}

type Luz = ReturnType<typeof ceu>

const NOITE = '#0d1226'
/** Cor de um elemento da paisagem sob a luz atual: aquece no fim da tarde e vira silhueta no crepúsculo. */
const tom = (luz: Luz, cor: string, distancia = 0) => {
  const quente = mistura(cor, '#d9845a', luz.dourado * 0.22)
  const noite = mistura(quente, NOITE, luz.escuro * (0.86 - distancia * 0.3))
  // névoa de distância: puxa para a cor do horizonte
  return mistura(noite, luz.horizonte, distancia * 0.55)
}

/** Posição do sol: arco da esquerda (manhã) até tocar o horizonte à direita (100%). */
export const posicaoSol = (pct: number) => {
  const t = Math.max(0, Math.min(100, pct)) / 100
  return {
    x: Math.round(260 + t * 1080),
    y: Math.round(HZ + 10 - (HZ - 120) * Math.sin(Math.PI * (0.14 + 0.86 * t))),
  }
}

/** Quantos bancos de nuvens de alerta: 0 abaixo de 75%, até 5 em 100%. */
export const nuvensDeAlerta = (pct: number) => (pct < 75 ? 0 : Math.min(5, 1 + Math.floor(((pct - 75) / 25) * 5)))

const ESTILO =
  '<style>' +
  '.nuvem{animation:deriva 140s ease-in-out infinite alternate}' +
  '.brilho{animation:cintila 6s ease-in-out infinite alternate}' +
  '.folha{transform-box:fill-box;transform-origin:0% 100%;animation:balanco 11s ease-in-out infinite alternate}' +
  '@keyframes deriva{from{transform:translateX(-40px)}to{transform:translateX(60px)}}' +
  '@keyframes cintila{from{opacity:.45}to{opacity:.8}}' +
  '@keyframes balanco{from{transform:rotate(-1.5deg)}to{transform:rotate(1.5deg)}}' +
  '@media (prefers-reduced-motion: reduce){.nuvem,.brilho,.folha{animation:none}}' +
  '</style>'

// Nuvem macia: elipses sobrepostas desfocadas, mais claras em cima e tingidas pela luz embaixo.
const nuvem = (x: number, y: number, larg: number, alt: number, cor: string, base: string, op: number, dur: number) =>
  `<g class="nuvem" style="animation-duration:${dur}s" opacity="${op.toFixed(2)}" filter="url(#macio)">` +
  `<ellipse cx="${x}" cy="${y + alt * 0.35}" rx="${larg}" ry="${alt * 0.55}" fill="${base}"/>` +
  `<ellipse cx="${x - larg * 0.35}" cy="${y}" rx="${larg * 0.55}" ry="${alt * 0.6}" fill="${cor}"/>` +
  `<ellipse cx="${x + larg * 0.2}" cy="${y - alt * 0.25}" rx="${larg * 0.6}" ry="${alt * 0.7}" fill="${cor}"/>` +
  `</g>`

// Linha de relevo suave e aleatória (morros, dunas, copas).
const relevo = (rnd: () => number, base: number, amp: number, passos: number, y0 = H) => {
  let d = `M0 ${y0}L0 ${base}`
  const dx = W / passos
  let yAnt = base
  for (let i = 1; i <= passos; i++) {
    const y = base - rnd() * amp
    d += `Q${((i - 0.5) * dx).toFixed(0)} ${yAnt.toFixed(0)} ${(i * dx).toFixed(0)} ${((y + yAnt) / 2).toFixed(0)}`
    yAnt = y
  }
  return `${d}L${W} ${y0}Z`
}

// ---------- paisagens ----------

const praia = (luz: Luz, sol: { x: number; y: number }) => {
  const rnd = sorteio(7)
  const marLonge = tom(luz, '#3f7fa8', 0.5)
  const marPerto = tom(luz, '#2c6a8e')
  const areia = tom(luz, '#d9c39a')
  const areiaUmida = tom(luz, '#b9a27c')
  // reflexo do sol na água: traços finos que se abrem ao se aproximar
  let reflexo = ''
  for (let i = 0; i < 14; i++) {
    const y = HZ + 6 + i * i * 0.9 + i * 4
    const w = 18 + i * 9 + rnd() * 20
    reflexo += `M${(sol.x - w / 2 + (rnd() - 0.5) * 16).toFixed(0)} ${y.toFixed(0)}h${w.toFixed(0)}`
  }
  // folhas da palmeira: curvas finas e afiladas
  const folhas = [-150, -115, -70, -30, 15, 55, 100, 150]
    .map(a => {
      const r = (a * Math.PI) / 180
      const L = 210
      const ex = Math.cos(r) * L
      const ey = Math.sin(r) * L * 0.55 + 70
      return `<path class="folha" style="animation-delay:-${Math.abs(a) % 7}s" d="M0 0Q${(ex * 0.5).toFixed(0)} ${(ey * 0.2 - 60).toFixed(0)} ${ex.toFixed(0)} ${ey.toFixed(0)}Q${(ex * 0.55).toFixed(0)} ${(ey * 0.25 - 40).toFixed(0)} 0 6Z"/>`
    })
    .join('')
  return (
    `<!-- promontorio ao longe -->` +
    `<path d="M1040 ${HZ}C1160 ${HZ - 70} 1260 ${HZ - 95} 1360 ${HZ - 80}C1460 ${HZ - 66} 1540 ${HZ - 40} 1600 ${HZ - 36}V${HZ}Z" fill="${tom(luz, '#5f7f86', 0.75)}"/>` +
    `<path d="M1220 ${HZ}C1320 ${HZ - 42} 1440 ${HZ - 55} 1600 ${HZ - 30}V${HZ}Z" fill="${tom(luz, '#4b6a6a', 0.5)}"/>` +
    `<!-- mar -->` +
    `<defs><linearGradient id="mar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${marLonge}"/><stop offset="1" stop-color="${marPerto}"/></linearGradient></defs>` +
    `<rect x="0" y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#mar)"/>` +
    `<path class="brilho" d="${reflexo}" stroke="${luz.sol}" stroke-width="3" stroke-linecap="round" opacity="0.6"/>` +
    `<!-- espuma e areia -->` +
    `<path d="M0 820C260 806 520 830 800 818C1080 806 1340 826 1600 812V840H0Z" fill="${mistura(marPerto, '#e8eef0', 0.55 - luz.escuro * 0.4)}" opacity="0.75"/>` +
    `<path d="M0 836C300 822 620 846 900 832C1180 820 1420 838 1600 828V${H}H0Z" fill="${areiaUmida}"/>` +
    `<path d="M0 872C360 852 700 884 1040 866C1300 852 1480 864 1600 858V${H}H0Z" fill="${areia}"/>` +
    `<!-- palmeira no canto -->` +
    `<path d="M128 ${H}C140 880 150 760 205 610L216 614C168 760 160 880 156 ${H}Z" fill="${tom(luz, '#5a4632')}"/>` +
    `<g fill="${tom(luz, '#2f4a35')}" transform="translate(208 612)">${folhas}</g>`
  )
}

const campo = (luz: Luz) => {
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
    arvores += `M${x.toFixed(0)} ${HZ + 46}a${r.toFixed(0)} ${(r * 1.3).toFixed(0)} 0 1 1 0.1 0Z`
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
    `<path d="M1268 ${HZ + 196}C1272 ${HZ + 140} 1270 ${HZ + 100} 1262 ${HZ + 60}H1278C1286 ${HZ + 100} 1288 ${HZ + 140} 1292 ${HZ + 196}Z" fill="${tom(luz, '#3b2f24')}"/>` +
    `<path d="M1180 ${HZ + 70}C1150 ${HZ + 20} 1190 ${HZ - 40} 1240 ${HZ - 50}C1260 ${HZ - 100} 1330 ${HZ - 100} 1350 ${HZ - 50}C1400 ${HZ - 40} 1420 ${HZ + 20} 1380 ${HZ + 70}C1340 ${HZ + 96} 1220 ${HZ + 96} 1180 ${HZ + 70}Z" fill="${tom(luz, '#3d5f33')}"/>`
  )
}

// Silhuetas de prédios com topos variados; janelas acendem ao anoitecer.
const skyline = (
  luz: Luz,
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
  let x = x0
  while (x < x1) {
    const w = 60 + rnd() * 90
    const h = altMin + rnd() * (altMax - altMin)
    const topo = base - h
    const tipo = rnd()
    corpo += `M${x.toFixed(0)} ${base}V${topo.toFixed(0)}`
    if (tipo < 0.25) corpo += `h${(w * 0.2).toFixed(0)}v-24h${(w * 0.6).toFixed(0)}v24h${(w * 0.2).toFixed(0)}`
    else if (tipo < 0.4) corpo += `h${(w * 0.45).toFixed(0)}l${(w * 0.05).toFixed(0)}-60l${(w * 0.05).toFixed(0)} 60h${(w * 0.45).toFixed(0)}`
    else corpo += `h${w.toFixed(0)}`
    corpo += `V${base}Z`
    if (janelas) {
      for (let y = topo + 18; y < base - 24; y += 26) {
        for (let jx = x + 10; jx < x + w - 14; jx += 18) {
          const r = rnd()
          const q = `M${jx.toFixed(0)} ${y.toFixed(0)}h8v13h-8Z`
          if (r < 0.55) vidros += q
          if (r < 0.32) acesas += q
        }
      }
    }
    x += w + 4 + rnd() * 10
  }
  const corVidro = mistura(luz.horizonte, '#ffffff', 0.25)
  const luzes = lim((luz.escuro - 0.15) / 0.6)
  return (
    `<path d="${corpo}" fill="${tom(luz, cor, dist)}"/>` +
    (vidros ? `<path d="${vidros}" fill="${corVidro}" opacity="${(0.28 * (1 - luzes)).toFixed(2)}"/>` : '') +
    (acesas && luzes > 0 ? `<path d="${acesas}" fill="#ffd38a" opacity="${(0.9 * luzes).toFixed(2)}"/>` : '')
  )
}

const cidade = (luz: Luz) =>
  `<!-- cidade em tres planos -->` +
  skyline(luz, 3, HZ + 20, 120, 260, '#8ea0b4', 0.75, false) +
  skyline(luz, 5, H - 40, 260, 420, '#617890', 0.4, true) +
  skyline(luz, 9, H - 40, 260, 520, '#3e5064', 0.08, true, -20, 520) +
  skyline(luz, 13, H - 40, 240, 480, '#3e5064', 0.08, true, 1120, W + 20) +
  `<!-- orla -->` +
  `<rect x="0" y="${H - 40}" width="${W}" height="40" fill="${tom(luz, '#2e3a46')}"/>`

const escritorio = (luz: Luz) => {
  const parede = tom(luz, '#d8d2c6')
  const parede2 = tom(luz, '#c8c1b3')
  const caixilho = tom(luz, '#2b2f33')
  const abajur = lim((luz.escuro - 0.3) / 0.5)
  return (
    `<!-- vista -->` +
    skyline(luz, 17, HZ + 40, 120, 280, '#8ea0b4', 0.65, false) +
    skyline(luz, 19, HZ + 160, 180, 360, '#5d7389', 0.3, true) +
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
    `<!-- luz do sol no piso e abajur ao anoitecer -->` +
    `<path d="M140 800L60 ${H}H1300L1460 800Z" fill="${luz.sol}" opacity="${(0.1 * (1 - luz.escuro)).toFixed(3)}"/>` +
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

export const descricao = (paisagem: Paisagem, pct: number) => {
  const hora = pct < 30 ? 'manhã de sol' : pct < 70 ? 'meio-dia ensolarado' : pct < 90 ? 'pôr do sol' : 'crepúsculo com nuvens'
  const lugar = { praia: 'na praia', campo: 'no campo', cidade: 'sobre a cidade', escritorio: 'visto da janela do escritório' }[paisagem]
  return `${hora.charAt(0).toUpperCase()}${hora.slice(1)} ${lugar}: ${Math.round(pct)}% do limite de 5 horas usado`
}

export const cena = (paisagem: Paisagem, pct: number): string => {
  const luz = ceu(pct)
  const sol = posicaoSol(pct)
  const alerta = nuvensDeAlerta(pct)
  const rnd = sorteio(99)

  // nuvens: brancas de dia, tingidas no pôr do sol, escuras no crepúsculo
  const corNuvem = mistura(mistura('#ffffff', luz.horizonte, 0.3 + luz.dourado * 0.3), '#3b3a55', luz.escuro * 0.8)
  const baseNuvem = mistura(corNuvem, luz.sol, 0.25 + luz.dourado * 0.35)
  const corAlerta = mistura(mistura('#c3c7d2', '#6d6f82', alerta / 5), '#262640', luz.escuro * 0.7)

  const ALERTA: [number, number, number, number][] = [
    [sol.x + 30, sol.y + 5, 260, 70],
    [560, 200, 460, 60],
    [1180, 150, 420, 55],
    [300, 340, 380, 50],
    [960, 300, 520, 70],
  ]
  const bancos = ALERTA.slice(0, alerta)
    .map(([x, y, l, a], i) => nuvem(x, y, l, a, corAlerta, mistura(corAlerta, '#20202e', 0.25), 0.82 + alerta * 0.03, 110 + i * 23))
    .join('')

  let estrelas = ''
  if (pct >= 88) {
    for (let i = 0; i < 46; i++) estrelas += `M${(rnd() * W).toFixed(0)} ${(rnd() * 330).toFixed(0)}h2v2h-2Z`
  }
  const opEstrelas = lim((pct - 88) / 12) * 0.9

  const chao = { praia: praia(luz, sol), campo: campo(luz), cidade: cidade(luz), escritorio: escritorio(luz) }[paisagem]

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    ESTILO +
    `<defs>` +
    `<linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${luz.topo}"/><stop offset="0.55" stop-color="${luz.meio}"/><stop offset="0.66" stop-color="${luz.horizonte}"/><stop offset="1" stop-color="${luz.horizonte}"/></linearGradient>` +
    `<radialGradient id="aura"><stop offset="0" stop-color="${luz.sol}" stop-opacity="0.75"/><stop offset="0.35" stop-color="${luz.sol}" stop-opacity="0.25"/><stop offset="1" stop-color="${luz.sol}" stop-opacity="0"/></radialGradient>` +
    `<filter id="macio" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>` +
    `</defs>` +
    `<!-- ceu -->` +
    `<rect width="${W}" height="${H}" fill="url(#ceu)"/>` +
    (estrelas ? `<path d="${estrelas}" fill="#ffffff" opacity="${opEstrelas.toFixed(2)}"/>` : '') +
    `<!-- sol -->` +
    `<circle cx="${sol.x}" cy="${sol.y}" r="${(260 + luz.dourado * 120).toFixed(0)}" fill="url(#aura)"/>` +
    `<circle cx="${sol.x}" cy="${sol.y}" r="${(54 + luz.dourado * 14).toFixed(0)}" fill="${luz.sol}"/>` +
    `<!-- nuvens -->` +
    nuvem(560, 210, 150, 34, corNuvem, baseNuvem, 0.75, 150) +
    nuvem(1220, 140, 120, 26, corNuvem, baseNuvem, 0.6, 180) +
    nuvem(980, 330, 90, 18, corNuvem, baseNuvem, 0.5, 130) +
    bancos +
    chao +
    `<!-- calor do fim de tarde e penumbra do crepusculo -->` +
    `<rect width="${W}" height="${H}" fill="#ff8a4a" opacity="${(luz.dourado * 0.1).toFixed(3)}"/>` +
    `<rect width="${W}" height="${H}" fill="${NOITE}" opacity="${(luz.escuro * 0.28).toFixed(3)}"/>` +
    `</svg>`
  )
}
