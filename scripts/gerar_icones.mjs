// Gera os ícones PNG do PWA (app/public) sem dependências: três barras brancas sobre fundo verde.
// Uso, na raiz do repositório: node scripts/gerar_icones.mjs
import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const VERDE = [14, 159, 110]
const BRANCO = [255, 255, 255]

function crc32(buf) {
  let c, crc = 0xffffffff
  for (const b of buf) {
    c = (crc ^ b) & 0xff
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    crc = (crc >>> 8) ^ c
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(tipo, dados) {
  const corpo = Buffer.concat([Buffer.from(tipo), dados])
  const out = Buffer.alloc(corpo.length + 8)
  out.writeUInt32BE(dados.length, 0)
  corpo.copy(out, 4)
  out.writeUInt32BE(crc32(corpo), corpo.length + 4)
  return out
}

/** Quadro de 512 px: retângulos arredondados (x, y, largura, altura, raio) em coordenadas do desenho. */
function dentro(x, y, [rx, ry, rw, rh, r]) {
  if (x < rx || x >= rx + rw || y < ry || y >= ry + rh) return false
  const cx = Math.min(Math.max(x, rx + r), rx + rw - r)
  const cy = Math.min(Math.max(y, ry + r), ry + rh - r)
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r
}

const BARRAS = [
  [108, 268, 68, 140, 16],
  [222, 196, 68, 212, 16],
  [336, 116, 68, 292, 16],
]

function png(tamanho, { arredondado, escala }) {
  const ss = 3 // supersampling para bordas suaves
  const linhas = []
  for (let py = 0; py < tamanho; py++) {
    const linha = Buffer.alloc(1 + tamanho * 4)
    for (let px = 0; px < tamanho; px++) {
      let acc = [0, 0, 0, 0]
      for (let sy = 0; sy < ss; sy++)
        for (let sx = 0; sx < ss; sx++) {
          const x = ((px + (sx + 0.5) / ss) / tamanho) * 512
          const y = ((py + (sy + 0.5) / ss) / tamanho) * 512
          const fundo = arredondado ? dentro(x, y, [0, 0, 512, 512, 112]) : true
          // escala < 1 afasta o desenho das bordas (ícone "maskable" precisa de margem de segurança)
          const gx = (x - 256) / escala + 256
          const gy = (y - 256) / escala + 256
          const cor = BARRAS.some((b) => dentro(gx, gy, b)) ? BRANCO : VERDE
          if (fundo) acc = [acc[0] + cor[0], acc[1] + cor[1], acc[2] + cor[2], acc[3] + 255]
        }
      const n = ss * ss
      const o = 1 + px * 4
      linha[o] = acc[0] / n
      linha[o + 1] = acc[1] / n
      linha[o + 2] = acc[2] / n
      linha[o + 3] = acc[3] / n
    }
    linhas.push(linha)
  }
  const cab = Buffer.alloc(13)
  cab.writeUInt32BE(tamanho, 0)
  cab.writeUInt32BE(tamanho, 4)
  cab.set([8, 6, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', cab),
    chunk('IDAT', deflateSync(Buffer.concat(linhas))),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const destino = new URL('../app/public/', import.meta.url)
writeFileSync(new URL('pwa-192.png', destino), png(192, { arredondado: true, escala: 1 }))
writeFileSync(new URL('pwa-512.png', destino), png(512, { arredondado: true, escala: 1 }))
writeFileSync(new URL('maskable-512.png', destino), png(512, { arredondado: false, escala: 0.7 }))
writeFileSync(new URL('apple-touch-icon.png', destino), png(180, { arredondado: false, escala: 0.85 }))
console.log('ícones gerados em app/public')
