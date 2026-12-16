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

test('CSV do extrato do Nubank', () => {
  const csv = 'Data,Valor,Identificador,Descrição\n05/03/2026,-42.50,id-1,Compra no débito - Padaria\n06/03/2026,1000.00,id-2,Transferência recebida\n'
  const m = lerExtrato(bytes(csv))
  assert.equal(m.length, 2)
  assert.equal(m[0].valor, -4250)
  assert.equal(m[0].idExterno, 'id-1')
  assert.equal(m[1].valor, 100000)
})

test('CSV da fatura do Nubank: compra positiva vira saída', () => {
  const csv = 'date,category,title,amount\n2026-03-05,restaurante,Ifood *Pedido,35.90\n2026-03-06,pagamento,Pagamento recebido,-500.00\n'
  const m = lerExtrato(bytes(csv))
  assert.equal(m[0].valor, -3590)
  assert.equal(m[1].valor, 50000)
})

test('CSV genérico com ; e colunas de débito e crédito', () => {
  const csv = 'Data;Histórico;Débito;Crédito\n05/03/2026;Energia;775,00;\n06/03/2026;Salário;;3.000,00\n'
  const m = lerExtrato(bytes(csv))
  assert.deepEqual(m.map((x) => x.valor), [-77500, 300000])
})

test('arquivo inválido e PDF dão erro claro', () => {
  assert.throws(() => lerExtrato(bytes('qualquer coisa')), ExtratoInvalido)
  assert.throws(() => lerExtrato(bytes('%PDF-1.7 ...')), /PDF/)
})

test('regras: a mais específica vence e respeita o perfil', () => {
  const regras: Regra[] = [
    { id: '1', padrao: 'ifood', categoriaId: 'ifood', fixaId: null, perfil: null },
    { id: '2', padrao: 'ifood club', categoriaId: 'assinatura', fixaId: null, perfil: null },
    { id: '3', padrao: 'padaria', categoriaId: 'mae-padaria', fixaId: null, perfil: 'mae' },
  ]
  assert.equal(acharRegra('IFOOD *Pedido', 'eu', regras)?.id, '1')
  assert.equal(acharRegra('IFOOD CLUB mensal', 'eu', regras)?.id, '2')
  assert.equal(acharRegra('Padaria Boa', 'eu', regras), null)
  assert.equal(acharRegra('Padaria Boa', 'mae', regras)?.id, '3')
  assert.equal(normalizar('Ação*Café'), 'acao cafe')
})

test('ids estáveis; lançamentos idênticos no mesmo dia continuam distintos', () => {
  const m = { data: '2026-03-05', descricao: 'Café', valor: -500 }
  const a = idsDosMovimentos('eu', [m, m])
  assert.notEqual(a[0], a[1])
  assert.deepEqual(idsDosMovimentos('eu', [m, m]), a)
  assert.notEqual(idsDosMovimentos('mae', [m])[0], a[0])
})

test('beneficiário do Pix: OFX junta MEMO e NAME sem repetir', () => {
  assert.equal(juntarDescricao(['PIX ENVIADO', 'FULANO DE TAL']), 'PIX ENVIADO - FULANO DE TAL')
  assert.equal(juntarDescricao(['PIX ENVIADO FULANO', 'Fulano']), 'PIX ENVIADO FULANO')
  assert.equal(juntarDescricao(['Pix', 'PIX AGENDADO FULANO']), 'PIX AGENDADO FULANO')
  assert.equal(juntarDescricao([undefined, '  ']), 'Sem descrição')
})
