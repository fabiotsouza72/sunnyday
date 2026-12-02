// Gera o SVG do fundo: um dia ensolarado cujo sol percorre o céu conforme o uso da janela
// de 5 horas (0% = manhã, 50% = meio-dia, 100% = pôr do sol) e que ganha nuvens a partir de 75%.

import type { Paisagem } from '../types'

const W = 1600
const H = 1000

type Rgb = [number, number, number]

const hex = (c: string): Rgb => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) as Rgb
const paraHex = (c: Rgb) => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`
const mistura = (a: string, b: string, t: number) => {
  const x = hex(a)
  const y = hex(b)
  return paraHex([0, 1, 2].map(i => x[i]! + (y[i]! - x[i]!) * t) as Rgb)
}

// Paradas do céu ao longo do uso: [pct, topo, horizonte, sol]
const CEU: [number, string, string, string][] = [
  [0, '#8fcbf2', '#fdf1cf', '#ffe680'],
  [50, '#3b8fdc', '#c4e6fb', '#fff3a6'],
  [85, '#6c8fd0', '#ffd08a', '#ffc24d'],
  [100, '#5b57a6', '#ff8f5e', '#ff8a3d'],
]

export const ceu = (pct: number) => {
  const p = Math.max(0, Math.min(100, pct))
  let i = 0
  while (i < CEU.length - 2 && p > CEU[i + 1]![0]) i++
  const [p0, t0, h0, s0] = CEU[i]!
  const [p1, t1, h1, s1] = CEU[i + 1]!
  const t = (p - p0) / (p1 - p0)
  return { topo: mistura(t0, t1, t), horizonte: mistura(h0, h1, t), sol: mistura(s0, s1, t) }
}

/** Posição do sol: um arco da esquerda (manhã) à direita (pôr do sol). */
export const posicaoSol = (pct: number) => {
  const t = Math.max(0, Math.min(100, pct)) / 100
  return {
    x: Math.round(220 + t * 1160),
    y: Math.round(600 - 450 * Math.sin(Math.PI * (0.14 + 0.8 * t))),
  }
}

/** Quantas nuvens de alerta (além das duas de enfeite): 0 abaixo de 75%, até 5 em 100%. */
export const nuvensDeAlerta = (pct: number) => (pct < 75 ? 0 : Math.min(5, 1 + Math.floor(((pct - 75) / 25) * 5)))

const nuvem = (x: number, y: number, s: number, cor: string, op: number, dur: number, classe = 'nuvem') =>
  `<g class="${classe}" style="animation-duration:${dur}s" opacity="${op}">` +
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${cor}">` +
  `<ellipse cx="0" cy="20" rx="110" ry="34"/><circle cx="-45" cy="2" r="42"/>` +
  `<circle cx="10" cy="-18" r="56"/><circle cx="62" cy="6" r="38"/></g></g>`

const ESTILO =
  '<style>' +
  '.nuvem{animation:deriva 90s ease-in-out infinite alternate}' +
  '.halo{animation:pulso 9s ease-in-out infinite alternate}' +
  '.onda{animation:onda 11s ease-in-out infinite alternate}' +
  '.capim{transform-box:fill-box;transform-origin:50% 100%;animation:balanco 7s ease-in-out infinite alternate}' +
  '.folha{transform-box:fill-box;transform-origin:0% 50%;animation:balanco 9s ease-in-out infinite alternate}' +
  '@keyframes deriva{from{transform:translateX(-50px)}to{transform:translateX(70px)}}' +
  '@keyframes pulso{from{opacity:.35}to{opacity:.6}}' +
  '@keyframes onda{from{transform:translateX(-45px)}to{transform:translateX(45px)}}' +
  '@keyframes balanco{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}' +
  '@media (prefers-reduced-motion: reduce){.nuvem,.halo,.onda,.capim,.folha{animation:none}}' +
  '</style>'

// ---------- paisagens ----------

const praia = (c: ReturnType<typeof ceu>, sol: { x: number; y: number }) => {
  const mar = mistura('#1f8fc6', c.topo, 0.25)
  const marFundo = mistura('#57b6df', c.horizonte, 0.3)
  const reflexo = [0, 1, 2, 3, 4]
    .map(i => `<rect x="${sol.x - 60 + i * 9}" y="${650 + i * 22}" width="${120 - i * 18}" height="5" rx="2"/>`)
    .join('')
  return (
    `<!-- mar -->` +
    `<rect x="0" y="640" width="${W}" height="200" fill="${marFundo}"/>` +
    `<rect x="0" y="700" width="${W}" height="140" fill="${mar}"/>` +
    `<g fill="${c.sol}" opacity="0.55">${reflexo}</g>` +
    `<g class="onda" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.7">` +
    `<path d="M-80 690 q40 -14 80 0 t80 0 t80 0 M300 720 q40 -14 80 0 t80 0 M820 680 q40 -14 80 0 t80 0 t80 0 M1250 730 q40 -14 80 0 t80 0"/>` +
    `</g>` +
    `<path class="onda" d="M-100 800 Q200 770 500 800 T1100 795 T1700 800 V840 H-100 Z" fill="#ffffff" opacity="0.8"/>` +
    `<!-- areia -->` +
    `<path d="M0 805 Q400 780 800 810 T1600 800 V${H} H0 Z" fill="#f4dca4"/>` +
    `<path d="M0 880 Q500 850 1000 885 T1600 870 V${H} H0 Z" fill="#ecd093"/>` +
    `<!-- coqueiro -->` +
    `<path d="M210 900 C190 780 205 640 260 520" fill="none" stroke="#8a5a2e" stroke-width="22" stroke-linecap="round"/>` +
    `<g transform="translate(260 520)" fill="#3f9a4a">` +
    `<path class="folha" d="M0 0 C60 -40 140 -30 200 20 C130 0 70 0 0 0 Z"/>` +
    `<path class="folha" d="M0 0 C50 -80 130 -110 190 -90 C120 -70 60 -40 0 0 Z"/>` +
    `<path class="folha" d="M0 0 C-60 -50 -140 -50 -200 0 C-130 -20 -60 -15 0 0 Z"/>` +
    `<path class="folha" d="M0 0 C-30 -80 -100 -120 -160 -110 C-100 -80 -50 -40 0 0 Z"/>` +
    `<path class="folha" d="M0 0 C20 60 10 120 -30 170 C-10 110 -5 60 0 0 Z"/>` +
    `<circle cx="-8" cy="12" r="13" fill="#6b4423"/><circle cx="14" cy="10" r="12" fill="#6b4423"/>` +
    `</g>` +
    `<!-- guarda-sol -->` +
    `<path d="M1390 930 L1340 760" stroke="#ffffff" stroke-width="7"/>` +
    `<path d="M1240 790 Q1330 690 1440 730 Z" fill="#ef6f5c"/>` +
    `<path d="M1240 790 Q1290 720 1340 740 Z" fill="#ffffff" opacity="0.85"/>`
  )
}

const campo = (c: ReturnType<typeof ceu>) => {
  const flores = Array.from({ length: 34 }, (_, i) => {
    const x = (i * 211) % W
    const y = 860 + ((i * 53) % 120)
    const cor = ['#ffffff', '#ffd84d', '#ff8fb1', '#c59bff'][i % 4]
    return `<circle cx="${x}" cy="${y}" r="${5 + (i % 3)}" fill="${cor}"/>`
  }).join('')
  const capins = Array.from({ length: 22 }, (_, i) => {
    const x = 20 + i * 75
    return `<path class="capim" style="animation-delay:-${i % 7}s" d="M${x} ${H} q6 -50 -6 -90 M${x + 12} ${H} q2 -40 12 -70" stroke="#3f8a3a" stroke-width="4" fill="none" stroke-linecap="round"/>`
  }).join('')
  return (
    `<!-- colinas -->` +
    `<path d="M0 640 Q300 560 650 620 T1300 600 T1600 610 V${H} H0 Z" fill="${mistura('#a9d68a', c.horizonte, 0.25)}"/>` +
    `<path d="M0 720 Q400 640 800 710 T1600 690 V${H} H0 Z" fill="#7cc163"/>` +
    `<path d="M0 820 Q500 760 1000 815 T1600 800 V${H} H0 Z" fill="#5aa64b"/>` +
    `<!-- cerca -->` +
    `<g stroke="#b78b5a" stroke-width="7" stroke-linecap="round">` +
    `<path d="M0 760 L520 735 M0 790 L520 765"/>` +
    `<path d="M40 805 V740 M150 800 V735 M260 795 V730 M370 790 V725 M480 785 V720"/></g>` +
    `<!-- arvore -->` +
    `<g transform="translate(200 40)">` +
    `<rect x="1300" y="560" width="34" height="200" rx="10" fill="#7a5230"/>` +
    `<g fill="#3e8f3f"><circle cx="1317" cy="520" r="95"/><circle cx="1240" cy="570" r="70"/><circle cx="1395" cy="575" r="72"/></g>` +
    `<g fill="#56a84e"><circle cx="1290" cy="490" r="45"/><circle cx="1360" cy="530" r="38"/></g></g>` +
    flores +
    capins
  )
}

const predios = (
  c: ReturnType<typeof ceu>,
  base: number,
  lista: [number, number, number][],
  cor: string,
  janelas: boolean,
) => {
  const vidro = mistura('#dff1ff', c.horizonte, 0.45)
  const corpo = lista.map(([x, w, h]) => `M${x} ${base}V${base - h}h${w}V${base}Z`).join('')
  let jan = ''
  if (janelas) {
    for (const [x, w, h] of lista) {
      for (let y = base - h + 22; y < base - 30; y += 34) {
        for (let jx = x + 14; jx < x + w - 22; jx += 30) jan += `M${jx} ${y}h16v20h-16Z`
      }
    }
  }
  return `<path d="${corpo}" fill="${cor}"/>` + (jan ? `<path d="${jan}" fill="${vidro}" opacity="0.85"/>` : '')
}

const cidade = (c: ReturnType<typeof ceu>) =>
  `<!-- fundo da cidade -->` +
  predios(
    c,
    760,
    [[0, 90, 180], [100, 70, 260], [180, 110, 210], [470, 80, 300], [560, 120, 190], [1040, 90, 280], [1140, 70, 200], [1380, 110, 250], [1500, 100, 170]],
    mistura('#a8bdd1', c.horizonte, 0.35),
    false,
  ) +
  `<!-- predios da frente, nas laterais -->` +
  predios(
    c,
    900,
    [[-10, 150, 470], [150, 120, 360], [280, 140, 420], [1150, 130, 400], [1290, 160, 500], [1460, 150, 380]],
    '#5b7590',
    true,
  ) +
  predios(c, 900, [[430, 180, 240], [620, 130, 200], [860, 170, 230], [1040, 100, 180]], '#7690aa', true) +
  `<!-- rua -->` +
  `<rect x="0" y="900" width="${W}" height="100" fill="#6d7a86"/>` +
  `<path d="M0 950 H${W}" stroke="#f2f2f2" stroke-width="6" stroke-dasharray="50 40"/>` +
  `<rect x="0" y="895" width="${W}" height="10" fill="#c7cdd3"/>` +
  `<g fill="#4f9a48"><circle cx="760" cy="860" r="34"/><circle cx="1010" cy="865" r="30"/></g>` +
  `<g fill="#6b4a2c"><rect x="756" y="870" width="8" height="28"/><rect x="1006" y="872" width="8" height="26"/></g>`

const escritorio = (c: ReturnType<typeof ceu>) => {
  // janela: abertura de 170..1430 x 110..760
  const parede = '#efe3cf'
  const persiana = Array.from({ length: 6 }, (_, i) => `<rect x="170" y="${110 + i * 22}" width="1260" height="18" fill="#f8f1e4"/>`).join('')
  return (
    `<!-- vista pela janela -->` +
    predios(
      c,
      780,
      [[170, 120, 260], [300, 90, 340], [400, 140, 230], [1000, 110, 300], [1120, 90, 220], [1220, 140, 330], [1370, 70, 250]],
      mistura('#93aac2', c.horizonte, 0.3),
      true,
    ) +
    `<!-- parede com o vao da janela -->` +
    `<path fill-rule="evenodd" fill="${parede}" d="M0 0H${W}V${H}H0Z M170 110V760H1430V110Z"/>` +
    persiana +
    `<rect x="160" y="100" width="1280" height="14" fill="#ffffff"/>` +
    `<!-- caixilho -->` +
    `<g fill="#ffffff"><rect x="160" y="100" width="14" height="670"/><rect x="1426" y="100" width="14" height="670"/>` +
    `<rect x="793" y="100" width="14" height="670"/><rect x="160" y="420" width="1280" height="12"/></g>` +
    `<!-- peitoril -->` +
    `<rect x="130" y="760" width="1340" height="34" rx="4" fill="#d6c3a2"/>` +
    `<rect x="0" y="794" width="${W}" height="206" fill="#e4d6bd"/>` +
    `<!-- planta -->` +
    `<path d="M230 760 L245 690 H325 L340 760 Z" fill="#c8693f"/>` +
    `<g fill="#4c9a4a"><ellipse cx="260" cy="650" rx="22" ry="50" transform="rotate(-25 260 650)"/>` +
    `<ellipse cx="290" cy="635" rx="22" ry="60"/><ellipse cx="320" cy="650" rx="22" ry="50" transform="rotate(25 320 650)"/></g>` +
    `<!-- caneca -->` +
    `<rect x="1300" y="705" width="56" height="55" rx="8" fill="#3b7dc4"/>` +
    `<path d="M1356 718 q26 0 26 18 q0 18 -26 18" fill="none" stroke="#3b7dc4" stroke-width="8"/>` +
    `<path d="M1316 690 q-10 -20 4 -36 M1336 690 q-10 -20 4 -36" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.7" class="halo"/>` +
    `<!-- luz do sol entrando -->` +
    `<path d="M170 760 L360 1000 H1120 L1430 760 Z" fill="${c.sol}" opacity="0.12"/>`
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
  const hora = pct < 30 ? 'manhã de sol' : pct < 70 ? 'meio-dia ensolarado' : pct < 90 ? 'fim de tarde dourado' : 'pôr do sol com nuvens'
  const lugar = { praia: 'na praia', campo: 'no campo', cidade: 'sobre a cidade', escritorio: 'visto da janela do escritório' }[paisagem]
  return `${hora.charAt(0).toUpperCase()}${hora.slice(1)} ${lugar}: ${Math.round(pct)}% do limite de 5 horas usado`
}

export const cena = (paisagem: Paisagem, pct: number): string => {
  const c = ceu(pct)
  const arco = posicaoSol(pct)
  // No escritório o sol passa mais baixo, para aparecer abaixo da persiana.
  const sol = paisagem === 'escritorio' ? { x: arco.x, y: arco.y + 110 } : arco
  const alerta = nuvensDeAlerta(pct)
  const tarde = Math.max(0, (pct - 70) / 30)

  const corNuvem = mistura('#ffffff', '#c3c9d4', Math.min(1, alerta / 5))
  // Nuvens de alerta: a primeira sobre o sol, as outras espalhadas pelo alto.
  const ALERTA: [number, number, number][] = [
    [sol.x + 40, sol.y + 10, 1.2],
    [520, 170, 1.4],
    [1050, 140, 1.3],
    [260, 300, 1.1],
    [1380, 260, 1.2],
  ]
  const nuvensAlerta = ALERTA.slice(0, alerta)
    .map(([x, y, s], i) => nuvem(x, y, s, corNuvem, 0.75 + 0.05 * alerta, 70 + i * 17))
    .join('')

  const chao = { praia: praia(c, sol), campo: campo(c), cidade: cidade(c), escritorio: escritorio(c) }[paisagem]

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    ESTILO +
    `<defs>` +
    `<linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.topo}"/><stop offset="1" stop-color="${c.horizonte}"/></linearGradient>` +
    `<radialGradient id="brilho"><stop offset="0" stop-color="${c.sol}" stop-opacity="0.9"/><stop offset="1" stop-color="${c.sol}" stop-opacity="0"/></radialGradient>` +
    `</defs>` +
    `<!-- ceu -->` +
    `<rect width="${W}" height="${H}" fill="url(#ceu)"/>` +
    `<!-- sol -->` +
    `<circle class="halo" cx="${sol.x}" cy="${sol.y}" r="190" fill="url(#brilho)" opacity="0.5"/>` +
    `<circle cx="${sol.x}" cy="${sol.y}" r="72" fill="${c.sol}"/>` +
    `<!-- nuvens -->` +
    nuvem(620, 210, 0.8, '#ffffff', 0.9, 95) +
    nuvem(1180, 120, 0.6, '#ffffff', 0.85, 120) +
    nuvensAlerta +
    chao +
    `<!-- luz de fim de tarde -->` +
    `<rect width="${W}" height="${H}" fill="#ff7a45" opacity="${(tarde * 0.18).toFixed(3)}"/>` +
    `</svg>`
  )
}
