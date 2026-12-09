// Gera o banner animado (claro e escuro), o rodapé e os botões de contato do README.
// Uso, na raiz do repositório:  node scripts/gerar-banner.mjs
// Para trocar o texto, edite NOME, SAUDACAO e FRASES e rode de novo.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const NOME = 'Daniel Vasconcelos';
const SAUDACAO = 'Olá, eu sou';
const FRASES = [
  'Cloud & DevOps no Azure',
  'Segurança com Cloudflare e Zero Trust',
  'Automação e IA no dia a dia',
];

// Identidade visual da Target: #B20000 destaque, #1F140F texto, #757575 suporte.
const TEMAS = {
  light: {
    fundo: ['#FFFFFF', '#FBF3F1'], borda: '#EADFDB', bordaOpac: 1,
    brilho: '#B20000', brilhoOpac: 0.1,
    pontos: '#1F140F', pontosOpac: 0.12,
    saudacao: '#757575', nome: '#1F140F', frase: '#3A2A23', destaque: '#B20000',
    hubFundo: '#FFFFFF', hubIcone: '#B20000', linha: '#B20000', linhaOpac: 0.28,
  },
  dark: {
    fundo: ['#241712', '#140D0A'], borda: '#FFFFFF', bordaOpac: 0.08,
    brilho: '#E0221B', brilhoOpac: 0.26,
    pontos: '#FFFFFF', pontosOpac: 0.08,
    saudacao: '#BCAFA9', nome: '#FFFFFF', frase: '#EFE7E4', destaque: '#FF4D45',
    hubFundo: '#2B1B15', hubIcone: '#FFFFFF', linha: '#FF4D45', linhaOpac: 0.35,
  },
};
const ONDAS = ['#B20000', '#7E0B05', '#3A2620']; // vermelho -> grafite

const W = 1280;
const H = 320;
const SANS = "'Poppins','Segoe UI',system-ui,-apple-system,'Helvetica Neue',Arial,sans-serif";
const MONO = "'Cascadia Code','JetBrains Mono','SF Mono',Consolas,Menlo,'DejaVu Sans Mono',monospace";
const PASTA = fileURLToPath(new URL('../assets/', import.meta.url));

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fx = (v, d = 2) => String(+v.toFixed(d));
const len = (s) => [...s].length;

// ---------- Ondas (o gradiente fica parado; só o recorte da onda se move) ----------
const LAMBDA = 640;

function caminhoOnda(y, amp, largura, fundo) {
  let d = `M0 ${y}Q${LAMBDA / 4} ${y - 2 * amp} ${LAMBDA / 2} ${y}`;
  for (let x = LAMBDA; x <= largura + 2 * LAMBDA; x += LAMBDA / 2) d += `T${x} ${y}`;
  return `${d}V${fundo}H0Z`;
}

function ondas(id, camadas, largura, altura) {
  const defs = [
    `<linearGradient id="${id}g" x1="0" y1="0" x2="${largura}" y2="0" gradientUnits="userSpaceOnUse">` +
      ONDAS.map((c, i) => `<stop offset="${[0, 0.55, 1][i]}" stop-color="${c}"/>`).join('') +
      '</linearGradient>',
  ];
  const corpo = [];
  camadas.forEach((c, i) => {
    const [de, para] = c.direita ? [`-${LAMBDA} 0`, '0 0'] : ['0 0', `-${LAMBDA} 0`];
    defs.push(
      `<clipPath id="${id}${i}"><path d="${caminhoOnda(c.y, c.amp, largura, altura)}">` +
        `<animateTransform attributeName="transform" type="translate" from="${de}" to="${para}" dur="${c.dur}s" repeatCount="indefinite"/>` +
        '</path></clipPath>',
    );
    corpo.push(`<rect width="${largura}" height="${altura}" fill="url(#${id}g)" clip-path="url(#${id}${i})" opacity="${c.opac}"/>`);
  });
  return { defs: defs.join('\n'), corpo: corpo.join('\n') };
}

// ---------- Subtítulo digitando ----------
// Fonte mono com textLength fixo: cada caractere ocupa exatamente 0,6 em em qualquer sistema,
// então o recorte e o cursor andam de caractere em caractere.
function digitacao(t, x, y, fs) {
  const cw = fs * 0.6;
  const porChar = 0.07, pausa = 2.4, apagar = 0.03, intervalo = 0.5, inicio = 0.8;
  const passos = [[0, 0]];
  const janelas = [];
  let s = inicio;
  for (const f of FRASES) {
    const n = len(f);
    const ini = s;
    for (let k = 1; k <= n; k++) passos.push([s + k * porChar, k * cw]);
    s += n * porChar + pausa;
    for (let k = 1; k <= n; k++) passos.push([s + k * apagar, (n - k) * cw]);
    s += n * apagar;
    janelas.push([ini, s]);
    s += intervalo;
  }
  const total = s;
  const dur = `${fx(total)}s`;
  const keyTimes = passos.map(([p]) => fx(p / total, 5)).join(';');
  const anim = (attr, values) =>
    `<animate attributeName="${attr}" calcMode="discrete" values="${values}" keyTimes="${keyTimes}" dur="${dur}" repeatCount="indefinite"/>`;
  // Estado estático (se a animação não rodar): primeira frase inteira.
  const w0 = len(FRASES[0]) * cw;

  const defs =
    `<clipPath id="digitar"><rect x="${x}" y="${y - fs}" width="${fx(w0)}" height="${fx(fs * 1.5)}">` +
    anim('width', passos.map(([, w]) => fx(w)).join(';')) +
    '</rect></clipPath>';
  const textos = FRASES.map((f, i) => {
    const [a, b] = janelas[i];
    return (
      `<text x="${x}" y="${y}" font-family="${MONO}" font-size="${fs}" fill="${t.frase}" textLength="${fx(len(f) * cw)}" lengthAdjust="spacing" opacity="${i === 0 ? 1 : 0}">${esc(f)}` +
      `<animate attributeName="opacity" calcMode="discrete" values="0;1;0" keyTimes="0;${fx(a / total, 5)};${fx(b / total, 5)}" dur="${dur}" repeatCount="indefinite"/></text>`
    );
  });
  const corpo = [
    `<path d="M${x - 26} ${y - 16}l9 8-9 8" fill="none" stroke="${t.destaque}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<g clip-path="url(#digitar)">${textos.join('')}</g>`,
    `<rect x="${fx(x + w0 + 2)}" y="${fx(y - fs * 0.8)}" width="3" height="${fs}" rx="1.5" fill="${t.destaque}">` +
      anim('x', passos.map(([, w]) => fx(x + w + 2)).join(';')) +
      '<animate attributeName="opacity" calcMode="discrete" values="1;0" keyTimes="0;0.5" dur="1s" repeatCount="indefinite"/></rect>',
  ];
  return { defs, corpo: corpo.join('\n') };
}

// ---------- Rede à direita: nuvem, escudo e IA ligados, com dados trafegando ----------
const HUBS = [
  { x: 930, y: 116, icone: 'nuvem' },
  { x: 1088, y: 74, icone: 'escudo' },
  { x: 1150, y: 178, icone: 'brilho' },
];
const SATELITES = [[848, 66], [1000, 38], [1206, 44], [1240, 120], [1034, 200], [860, 186]];
const LIGA_HUB_SAT = [[0, 0], [0, 1], [0, 5], [0, 4], [1, 1], [1, 2], [1, 3], [2, 3], [2, 4]];
const LIGA_SAT_SAT = [[2, 3], [4, 5]];

// Ícones desenhados numa grade de 24 x 24.
const ICONES = {
  nuvem: (c) =>
    `<g fill="${c}"><circle cx="12" cy="11" r="5"/><circle cx="7.5" cy="13.5" r="4"/><circle cx="16.5" cy="13.5" r="4"/><rect x="7.5" y="13.5" width="9" height="4"/></g>`,
  escudo: (c, fundo) =>
    `<path fill="${c}" d="M12 2.8 19.2 5.6v5.6c0 4.7-3.1 8.4-7.2 10-4.1-1.6-7.2-5.3-7.2-10V5.6z"/>` +
    `<path d="m8.8 12 2.3 2.3 4.3-4.5" fill="none" stroke="${fundo}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  brilho: (c) =>
    `<g fill="${c}"><path d="M11 5c.5 5 3 7.5 8 8-5 .5-7.5 3-8 8-.5-5-3-7.5-8-8 5-.5 7.5-3 8-8z"/>` +
    '<path d="M18.5 2.5c.2 1.8 1.2 2.8 3 3-1.8.2-2.8 1.2-3 3-.2-1.8-1.2-2.8-3-3 1.8-.2 2.8-1.2 3-3z"/></g>',
};

function rede(t) {
  const out = [];
  const hub = HUBS.map((h) => [h.x, h.y]);
  const linha = (a, b) =>
    `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${t.linha}" stroke-opacity="${t.linhaOpac}" stroke-width="1.4"/>`;
  for (const [h, s] of LIGA_HUB_SAT) out.push(linha(hub[h], SATELITES[s]));
  for (const [a, b] of LIGA_SAT_SAT) out.push(linha(SATELITES[a], SATELITES[b]));
  for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
    out.push(
      `<line x1="${hub[a][0]}" y1="${hub[a][1]}" x2="${hub[b][0]}" y2="${hub[b][1]}" stroke="${t.destaque}" stroke-opacity=".55" stroke-width="2" stroke-dasharray="5 7">` +
        '<animate attributeName="stroke-dashoffset" from="0" to="-24" dur="1.4s" repeatCount="indefinite"/></line>',
    );
  }
  SATELITES.forEach(([x, y], i) => {
    out.push(
      `<circle cx="${x}" cy="${y}" r="4" fill="${t.destaque}"><animate attributeName="opacity" values="1;.3;1" dur="${fx(2.4 + i * 0.45)}s" begin="${fx(i * 0.35)}s" repeatCount="indefinite"/></circle>`,
    );
  });
  HUBS.forEach((h, i) => {
    out.push(
      `<circle cx="${h.x}" cy="${h.y}" r="28" fill="none" stroke="${t.destaque}" stroke-width="2" opacity="0">` +
        `<animate attributeName="r" values="28;50" dur="3s" begin="${i}s" repeatCount="indefinite"/>` +
        `<animate attributeName="opacity" values=".6;0" dur="3s" begin="${i}s" repeatCount="indefinite"/></circle>`,
    );
  });
  // Pacotes circulando entre os hubs (ficam ocultos se a animação não rodar).
  const triangulo = (ordem) => `M${ordem.map((k) => hub[k].join(' ')).join('L')}Z`;
  for (const [ordem, dur] of [[[0, 1, 2], 7.5], [[2, 1, 0], 9]]) {
    out.push(
      `<g opacity="0"><set attributeName="opacity" to="1"/><circle r="8" fill="${t.destaque}" opacity=".22"/><circle r="3.5" fill="${t.destaque}"/>` +
        `<animateMotion dur="${dur}s" repeatCount="indefinite" path="${triangulo(ordem)}"/></g>`,
    );
  }
  HUBS.forEach((h) => {
    out.push(`<circle cx="${h.x}" cy="${h.y}" r="28" fill="${t.hubFundo}" stroke="${t.destaque}" stroke-width="2"/>`);
    out.push(`<g transform="translate(${h.x - 18} ${h.y - 18}) scale(1.5)">${ICONES[h.icone](t.hubIcone, t.hubFundo)}</g>`);
  });
  return out.join('\n');
}

// ---------- Banner ----------
function cabecalho(nomeTema) {
  const t = TEMAS[nomeTema];
  const onda = ondas('o', [
    { y: 252, amp: 15, opac: 0.35, dur: 24, direita: true },
    { y: 268, amp: 13, opac: 0.6, dur: 16, direita: false },
    { y: 284, amp: 11, opac: 0.95, dur: 11, direita: true },
  ], W, H);
  const dig = digitacao(t, 108, 214, 26);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${NOME}: ${FRASES.join(', ')}`)}">
<title>${esc(NOME)}</title>
<defs>
<clipPath id="card"><rect width="${W}" height="${H}" rx="22"/></clipPath>
<linearGradient id="fundo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.fundo[0]}"/><stop offset="1" stop-color="${t.fundo[1]}"/></linearGradient>
<radialGradient id="brilho" cx="1060" cy="110" r="440" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${t.brilho}" stop-opacity="${t.brilhoOpac}"/><stop offset="1" stop-color="${t.brilho}" stop-opacity="0"/></radialGradient>
<pattern id="pontos" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="1.3" fill="${t.pontos}" fill-opacity="${t.pontosOpac}"/></pattern>
<linearGradient id="esmaecer" x1="560" y1="0" x2="${W}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
<mask id="mascaraPontos"><rect width="${W}" height="${H}" fill="url(#esmaecer)"/></mask>
${onda.defs}
${dig.defs}
</defs>
<g clip-path="url(#card)">
<rect width="${W}" height="${H}" fill="url(#fundo)"/>
<rect width="${W}" height="${H}" fill="url(#brilho)"/>
<rect width="${W}" height="${H}" fill="url(#pontos)" mask="url(#mascaraPontos)"/>
${rede(t)}
${onda.corpo}
<g>
<animate attributeName="opacity" values="0;1" dur=".9s" fill="freeze"/>
<animateTransform attributeName="transform" type="translate" values="0 12;0 0" keyTimes="0;1" keySplines=".22 1 .36 1" calcMode="spline" dur=".9s" fill="freeze"/>
<rect x="80" y="82" width="26" height="4" rx="2" fill="${t.destaque}"/>
<text x="118" y="90" font-family="${SANS}" font-size="15" font-weight="600" letter-spacing="3" fill="${t.saudacao}">${esc(SAUDACAO.toUpperCase())}</text>
<text x="76" y="162" font-family="${SANS}" font-size="64" font-weight="700" letter-spacing="-1" fill="${t.nome}">${esc(NOME)}<tspan fill="${t.destaque}">.</tspan></text>
</g>
${dig.corpo}
</g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="21.5" fill="none" stroke="${t.borda}" stroke-opacity="${t.bordaOpac}"/>
</svg>
`;
}

// ---------- Rodapé ----------
function rodape() {
  const FH = 96;
  const onda = ondas('r', [
    { y: 40, amp: 12, opac: 0.35, dur: 24, direita: false },
    { y: 56, amp: 10, opac: 0.6, dur: 16, direita: true },
    { y: 72, amp: 9, opac: 0.95, dur: 11, direita: false },
  ], W, FH);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${FH}" viewBox="0 0 ${W} ${FH}" role="img" aria-label="Rodapé em ondas">
<defs>
<clipPath id="card"><rect width="${W}" height="${FH}" rx="22"/></clipPath>
${onda.defs}
</defs>
<g clip-path="url(#card)">
${onda.corpo}
</g>
</svg>
`;
}

// ---------- Botões de contato ----------
const BOTOES = [
  { arquivo: 'badge-teams', rotulo: 'Teams', cor: '#5B5FC7', icone: 'chat' },
  { arquivo: 'badge-linkedin', rotulo: 'LinkedIn', cor: '#0A66C2', icone: 'linkedin' },
  { arquivo: 'badge-email', rotulo: 'E-mail', cor: '#B20000', icone: 'email' },
  { arquivo: 'badge-target', rotulo: 'Target Software', cor: '#1F140F', icone: 'maleta', borda: '#4A3A33' },
];
const ICONES_BOTAO = {
  chat: () =>
    '<path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-4.5 3.5V17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>' +
    '<g fill="#fff"><circle cx="8.2" cy="10.5" r="1.2"/><circle cx="12" cy="10.5" r="1.2"/><circle cx="15.8" cy="10.5" r="1.2"/></g>',
  linkedin: (cor) =>
    `<rect x="2" y="2" width="20" height="20" rx="3.5" fill="#fff"/><circle cx="7.3" cy="7.4" r="1.7" fill="${cor}"/><rect x="5.9" y="10" width="2.8" height="8.2" fill="${cor}"/>` +
    `<path fill="${cor}" d="M11 10h2.7v1.2c.5-.8 1.5-1.4 2.9-1.4 2.3 0 3.4 1.4 3.4 4v4.4h-2.8v-3.9c0-1.3-.5-2-1.6-2-1.1 0-1.8.8-1.8 2.1v3.8H11z"/>`,
  email: () =>
    '<g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/></g>',
  maleta: () =>
    '<g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></g>',
};

// Largura aproximada das maiúsculas (em "em"), para o espaçamento ficar parelho entre os botões.
const LARGURA_LETRA = {
  A: 0.66, B: 0.6, C: 0.62, D: 0.7, E: 0.53, F: 0.51, G: 0.7, H: 0.72, I: 0.28, J: 0.4, K: 0.61, L: 0.5, M: 0.88,
  N: 0.74, O: 0.74, P: 0.58, Q: 0.74, R: 0.61, S: 0.54, T: 0.56, U: 0.7, V: 0.64, W: 0.96, X: 0.62, Y: 0.59, Z: 0.57,
  '-': 0.38, ' ': 0.27,
};

function botao({ rotulo, cor, icone, borda }) {
  const h = 40;
  const fs = 14;
  const texto = rotulo.toUpperCase();
  const L = Math.round([...texto].reduce((soma, c) => soma + (LARGURA_LETRA[c] ?? 0.65) * fs, 0) + (len(texto) - 1) * 1.6);
  const w = 44 + L + 18;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(rotulo)}">
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="10" fill="${cor}"${borda ? ` stroke="${borda}"` : ''}/>
<g transform="translate(14 10) scale(.8333)">${ICONES_BOTAO[icone](cor)}</g>
<text x="44" y="25" font-family="${SANS}" font-size="${fs}" font-weight="600" fill="#fff" textLength="${L}" lengthAdjust="spacing">${esc(texto)}</text>
</svg>
`;
}

// ---------- Gravação ----------
mkdirSync(PASTA, { recursive: true });
const salvar = (nome, svg) => {
  writeFileSync(PASTA + nome, svg, 'utf8');
  console.log(`assets/${nome}  ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB`);
};
salvar('header-light.svg', cabecalho('light'));
salvar('header-dark.svg', cabecalho('dark'));
salvar('footer.svg', rodape());
for (const b of BOTOES) salvar(`${b.arquivo}.svg`, botao(b));
