/**
 * Confere que o CSV do backup sobrevive à ida e volta: o que `tabelaParaCsv` escreve, `lerCsv` lê
 * de volta igual. É a base da importação - se isto falha, o backup corrompe dado em silêncio.
 *
 *     node scripts/conferir-csv.mjs
 */
import assert from "node:assert/strict";
import { lerCsv, tabelaParaCsv, CsvMalformado } from "../src/shared/csv.ts";

let ok = 0;
function checar(nome, fn) {
  try {
    fn();
    ok += 1;
  } catch (erro) {
    console.log(`FALHA  ${nome}\n       ${erro.message}`);
    process.exitCode = 1;
  }
}

function idaEVolta(linhas) {
  const [cabecalho, ...corpo] = lerCsv(tabelaParaCsv(linhas));
  return corpo.map((celulas) => Object.fromEntries(cabecalho.map((c, i) => [c, celulas[i]])));
}

checar("campos simples", () => {
  assert.deepEqual(idaEVolta([{ id: "a", nome: "Dipirona" }]), [{ id: "a", nome: "Dipirona" }]);
});

checar("vírgula, aspas e quebra de linha dentro do campo", () => {
  const nota = 'tomar em jejum, com "bastante" água\ne repousar\r\nsem pressa';
  assert.deepEqual(idaEVolta([{ id: "a", notes: nota }])[0].notes, nota);
});

checar("null vira célula vazia, e célula vazia volta como texto vazio", () => {
  assert.deepEqual(idaEVolta([{ id: "a", deleted_at: null }]), [{ id: "a", deleted_at: "" }]);
});

checar("célula vazia no meio e no fim da linha não some", () => {
  const [cabecalho, linha] = lerCsv("a,b,c\r\n,x,\r\n");
  assert.deepEqual(cabecalho, ["a", "b", "c"]);
  assert.deepEqual(linha, ["", "x", ""]);
});

checar("aceita LF além de CRLF, e arquivo sem quebra final", () => {
  assert.deepEqual(lerCsv("a,b\n1,2"), [
    ["a", "b"],
    ["1", "2"],
  ]);
});

checar("acentos e JSON dentro de célula", () => {
  const json = '[{"nome":"Medicação","tel":"(47) 99999-0000"}]';
  assert.equal(idaEVolta([{ id: "a", emergency_contacts: json }])[0].emergency_contacts, json);
});

checar("tabela vazia vira só o aviso, sem linha de dados", () => {
  assert.equal(lerCsv(tabelaParaCsv([])).length, 1);
});

checar("aspas sem fechar é erro, e não dado truncado", () => {
  assert.throws(() => lerCsv('a,b\r\n1,"2'), CsvMalformado);
});

checar("muitas linhas", () => {
  const linhas = Array.from({ length: 5000 }, (_, i) => ({ id: String(i), v: `x,${i}` }));
  assert.equal(idaEVolta(linhas).length, 5000);
});

console.log(process.exitCode ? "Há falhas." : `OK - ${ok} verificações.`);
