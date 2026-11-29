// Gera o site estático manobrotherhood.com a partir de shared/mano-legal.ts (mesmo texto do app).
// Uso: node gerar-site.mjs <mano-legal.ts> <pasta-de-saida> <logo.png>
import { mkdirSync, writeFileSync, copyFileSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

const [legalPath, out, logo] = process.argv.slice(2)
const legal = await import(pathToFileURL(legalPath).href)
const { MANO_LEGAL_DOCUMENTS: docs, MANO_LEGAL_VERSION: version, MANO_SUPPORT_EMAIL: email, MANO_DELETION_EMAIL: deletionMail, MANO_CONTROLLER: controller } = legal

const esc = text => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const dataBr = version.split("-").reverse().join("/")


// Menu único do site. A página atual fica marcada (aria-current) em vez de sumir, para o menu não mudar de lugar.
// "Painel" só aparece no navegador onde um superadministrador já entrou no painel (marca guardada pelo painel.js);
// é só um atalho: o acesso continua conferido no servidor a cada consulta.
const links = [["/", "Início"], ["/privacidade/", "Privacidade"], ["/termos/", "Termos"], ["/excluir-conta/", "Excluir conta"]]
const nav = atual => `<nav aria-label="Site">${links.map(([href, nome]) => `<a href="${href}"${href === atual ? ' aria-current="page"' : ""}>${nome}</a>`).join("")}<a id="link-painel" href="/painel-mano/" hidden>Painel</a></nav>
<script>try{if(localStorage.getItem("mano-painel")==="1")document.getElementById("link-painel").hidden=false}catch(e){}</script>`
// Topo pequeno (brasão + nome + slogan) nas páginas internas. No início o brasão aparece grande dentro da página.
const marca = `<a class="marca" href="/"><img src="/mano.png" alt="" width="56" height="56"><span><strong>MANO</strong><span>Viaje sozinho. Nunca desacompanhado.</span></span></a>`
const page = (title, description, body, atual = "", inicio = false) => `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" href="/mano.png">
<link rel="stylesheet" href="/base.css?v=20261127">
<link rel="stylesheet" href="/estilo.css?v=20261128">
</head>
<body>
<header class="site">
${inicio ? "" : marca + "\n"}${nav(atual)}
</header>
<main>
${body}
</main>
<footer class="site">Responsável: ${esc(controller)} · Contato: <a href="mailto:${esc(email)}">${esc(email)}</a></footer>
</body>
</html>
`
const docBody = (doc, extra = "") => `<h1>${esc(doc.title)}</h1>
<p class="version">Versão de ${esc(dataBr)}</p>
${extra}
${doc.sections.map(section => `<section><h2>${esc(section.title)}</h2>
${section.paragraphs.map(paragraph => `<p>${esc(paragraph)}</p>`).join("\n")}
</section>`).join("\n")}`

mkdirSync(out, { recursive: true })
// base.css e estilo.css são mantidos à mão no site (padrão visual, 27/11/2026); o gerador só escreve as páginas.
copyFileSync(logo, join(out, "mano.png"))
// Página inicial: brasão grande, slogan uma vez só e o que o app faz. Os documentos ficam só no menu.
const recursos = [
  ["Navegação feita para moto", "Radares, lombadas e limite da via avisados em voz, e a rota se refaz na hora se você sair do caminho."],
  ["Comboio", "Encontro marcado, todos no mesmo mapa até a chegada, e quem se atrasou é guiado até alcançar o grupo."],
  ["Quem fica em casa acompanha", "Um link mostra a viagem ao vivo para a família, inclusive em caso de alerta de queda."],
  ["Ajuda na estrada", "Peça ajuda aos motociclistas perto de você. Quem ajuda ganha o reconhecimento no colete."],
  ["Saúde da moto", "Manutenção, gastos e consumo num lugar só, com gráficos e previsão da próxima troca."],
  ["Colete e motoclube", "Quilômetros, conquistas e patches no seu colete. O clube tem colete próprio, organograma e mural."],
  ["Planeje com a IA", "Conecte o MANO à sua IA, monte a viagem conversando e o trajeto já aparece no app."],
]
writeFileSync(join(out, "index.html"), page("MANO — viagens de moto", "O app de quem viaja de moto: navegação com radares, comboio, acompanhamento ao vivo, ajuda na estrada, saúde da moto e motoclubes.", `<div class="abertura">
<img class="brasao" src="/brasao-mano.webp" width="480" height="572" alt="Brasão MANO Brotherhood">
<h1>Viaje sozinho. Nunca desacompanhado.</h1>
<p class="lead">O app de quem viaja de moto. Ele cuida da estrada, do grupo e da moto, para você só pilotar.</p>
</div>
<div class="card"><p><strong>Em breve no Google Play.</strong> Estamos em fase de testes.</p></div>
<h2>O que o MANO faz</h2>
<ul class="recursos">
${recursos.map(([titulo, texto]) => `<li><strong>${esc(titulo)}</strong><span>${esc(texto)}</span></li>`).join("\n")}
</ul>`, "/", true))
const docsDir = { privacy: "privacidade", terms: "termos", deletion: "excluir-conta" }
for (const [key, dir] of Object.entries(docsDir)) {
  const doc = docs[key]
  const extra = key === "deletion" ? `<a class="action" href="${esc(deletionMail)}">Enviar pedido por e-mail</a>` : ""
  mkdirSync(join(out, dir), { recursive: true })
  writeFileSync(join(out, dir, "index.html"), page(`MANO — ${doc.title}`, doc.sections[0].paragraphs[0].slice(0, 155), docBody(doc, extra), `/${dir}/`))
}
writeFileSync(join(out, "404.html"), page("MANO — página não encontrada", "Página não encontrada.", `<h1>Página não encontrada</h1><p>Confira o endereço ou volte para o <a href="/">início</a>.</p>`))
// _redirects e _headers são mantidos à mão no site (têm /baixar, /mcp e regras por pasta); o gerador não os escreve mais.
console.log("site gerado em", out)
