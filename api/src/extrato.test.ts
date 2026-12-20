import assert from 'node:assert/strict'
import { test } from 'node:test'
import { acharRegra, idsDosMovimentos, normalizar, type Regra } from './dominio.ts'
import { ExtratoInvalido, juntarDescricao, lerData, lerExtrato, lerValor } from './extrato.ts'

const bytes = (t: string) => new TextEncoder().encode(t)

test('lerValor aceita formatos brasileiros e americanos', () => {
  assert.equal(lerValor('1.234,56'), 123456)
  assert.equal(lerValor('-R$ 10,00'), -1000)
  assert.equal(lerValor('1234.5'), 123450)
  assert.equal(lerValor('(25,90)'), -2590)
  assert.equal(lerValor('-1500'), -150000)
  assert.equal(lerValor('abc'), null)
})

test('lerData aceita os formatos de banco', () => {
  assert.equal(lerData('05/03/2026'), '2026-03-05')
  assert.equal(lerData('20260305120000[-3:BRT]'), '2026-03-05')
  assert.equal(lerData('2026-03-05'), '2026-03-05')
  assert.equal(lerData('31/02/2026'), null)
})

test('OFX 1.x sem tags de fechamento', () => {
  const ofx = `OFXHEADER:100\r\n<OFX><BANKTRANLIST>
<STMTTRN>\r\n<TRNTYPE>DEBIT\r\n<DTPOSTED>20260305120000[-3:BRT]\r\n<TRNAMT>-42.50\r\n<FITID>abc1\r\n<MEMO>IFOOD *PEDIDO\r\n</STMTTRN>
<STMTTRN>\r\n<DTPOSTED>20260306\r\n<TRNAMT>1000.00\r\n<FITID>abc2\r\n<NAME>PIX RECEBIDO\r\n</STMTTRN></BANKTRANLIST></OFX>`
  const m = lerExtrato(bytes(ofx))
  assert.deepEqual(m, [
    { data: '2026-03-05', descricao: 'IFOOD *PEDIDO', chave: 'IFOOD *PEDIDO', valor: -4250, idExterno: 'abc1' },
    { data: '2026-03-06', descricao: 'PIX RECEBIDO', chave: 'PIX RECEBIDO', valor: 100000, idExterno: 'abc2' },
  ])
})

test('CSV não é mais aceito', () => {
  assert.throws(() => lerExtrato(bytes('Data,Valor,Descrição\n05/03/2026,-42.50,Padaria\n')), /Só OFX/)
})

test('arquivo inválido e PDF dão erro claro', () => {
  assert.throws(() => lerExtrato(bytes('qualquer coisa')), ExtratoInvalido)
  assert.throws(() => lerExtrato(bytes('%PDF-1.7 ...')), /PDF/)
})

test('regras: a mais específica vence', () => {
  const regras: Regra[] = [
    { id: '1', padrao: 'ifood', categoriaId: 'ifood', fixaId: null },
    { id: '2', padrao: 'ifood club', categoriaId: 'assinatura', fixaId: null },
  ]
  assert.equal(acharRegra('IFOOD *Pedido', regras)?.id, '1')
  assert.equal(acharRegra('IFOOD CLUB mensal', regras)?.id, '2')
  assert.equal(acharRegra('Padaria Boa', regras), null)
  assert.equal(normalizar('Ação*Café'), 'acao cafe')
})

test('ids estáveis; lançamentos idênticos no mesmo dia continuam distintos', () => {
  const m = { data: '2026-03-05', descricao: 'Café', valor: -500 }
  const a = idsDosMovimentos([m, m])
  assert.notEqual(a[0], a[1])
  assert.deepEqual(idsDosMovimentos([m, m]), a)
})

test('beneficiário do Pix: OFX junta MEMO e NAME sem repetir', () => {
  assert.equal(juntarDescricao(['PIX ENVIADO', 'FULANO DE TAL']), 'PIX ENVIADO - FULANO DE TAL')
  assert.equal(juntarDescricao(['PIX ENVIADO FULANO', 'Fulano']), 'PIX ENVIADO FULANO')
  assert.equal(juntarDescricao(['Pix', 'PIX AGENDADO FULANO']), 'PIX AGENDADO FULANO')
  assert.equal(juntarDescricao([undefined, '  ']), 'Sem descrição')
})
