// Gera o site estático manobrotherhood.com a partir de shared/mano-legal.ts e shared/mano-legal-es.ts (mesmo texto do app).
// Uso: node gerar-site.mjs <mano-legal.ts> <pasta-de-saida> <logo.png>   (mano-legal-es.ts é lido da mesma pasta)
// Português na raiz (/), espanhol em /es/ (decisão 467 do app: espanhol e Cone Sul primeiro).
import { mkdirSync, writeFileSync, copyFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { pathToFileURL } from "node:url"

const [legalPath, out, logo] = process.argv.slice(2)
const legal = await import(pathToFileURL(legalPath).href)
const legalEs = await import(pathToFileURL(join(dirname(legalPath), "mano-legal-es.ts")).href)
const { MANO_LEGAL_VERSION: version, MANO_SUPPORT_EMAIL: email, MANO_CONTROLLER: controller } = legal

const esc = text => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const dataBr = version.split("-").reverse().join("/")

// Tudo o que muda por idioma. As chaves de "paginas" são as mesmas nas duas línguas, para a troca de idioma
// levar à página equivalente.
const idiomas = {
  pt: {
    lang: "pt-BR", raiz: "/", nome: "Português",
    slogan: "Viaje sozinho. Nunca desacompanhado.",
    docs: legal.MANO_LEGAL_DOCUMENTS, pedidoExclusao: legal.MANO_DELETION_EMAIL, aviso: "",
    paginas: { inicio: "", privacy: "privacidade/", terms: "termos/", deletion: "excluir-conta/" },
    menu: { inicio: "Início", privacy: "Privacidade", terms: "Termos", deletion: "Excluir conta" }, painel: "Painel",
    responsavel: "Responsável", contato: "Contato", versao: "Versão de", enviarPedido: "Enviar pedido por e-mail",
    inicio: {
      titulo: "MANO — viagens de moto",
      descricao: "O app de quem viaja de moto: navegação com radares, comboio, acompanhamento ao vivo, ajuda na estrada, saúde da moto e motoclubes.",
      brasao: "Brasão MANO Brotherhood",
      lead: "O app de quem viaja de moto. Ele cuida da estrada, do grupo e da moto, para você só pilotar.",
      play: "Baixar na Google Play", playNota: "Por enquanto só para Android.",
      oQueFaz: "O que o MANO faz",
      recursos: [
        ["Navegação feita para moto", "Radares, lombadas e limite da via avisados em voz, e a rota se refaz na hora se você sair do caminho."],
        ["Comboio", "Encontro marcado, todos no mesmo mapa até a chegada, e quem se atrasou é guiado até alcançar o grupo."],
        ["Quem fica em casa acompanha", "Um link mostra a viagem ao vivo para a família, inclusive em caso de alerta de queda."],
        ["Ajuda na estrada", "Peça ajuda aos motociclistas perto de você. Quem ajuda ganha o reconhecimento no colete."],
        ["Saúde da moto", "Manutenção, gastos e consumo num lugar só, com gráficos e previsão da próxima troca."],
        ["Colete e motoclube", "Quilômetros, conquistas e patches no seu colete. O clube tem colete próprio, organograma e mural."],
        ["Planeje com a IA", "Conecte o MANO à sua IA, monte a viagem conversando e o trajeto já aparece no app."],
      ],
    },
  },
  es: {
    lang: "es", raiz: "/es/", nome: "Español",
    slogan: "Viaja solo. Nunca sin compañía.",
    docs: legalEs.MANO_LEGAL_DOCUMENTS_ES, pedidoExclusao: legalEs.MANO_DELETION_EMAIL_ES, aviso: legalEs.MANO_LEGAL_TRANSLATION_NOTICE_ES,
    paginas: { inicio: "", privacy: "privacidad/", terms: "terminos/", deletion: "eliminar-cuenta/" },
    menu: { inicio: "Inicio", privacy: "Privacidad", terms: "Términos", deletion: "Eliminar cuenta" }, painel: "Panel",
    responsavel: "Responsable", contato: "Contacto", versao: "Versión del", enviarPedido: "Enviar solicitud por correo",
    inicio: {
      titulo: "MANO — viajes en moto",
      descricao: "La app de quien viaja en moto: navegación con radares, caravana, seguimiento en vivo, ayuda en la ruta, salud de la moto y motoclubes.",
      brasao: "Escudo MANO Brotherhood",
      lead: "La app de quien viaja en moto. Cuida de la ruta, del grupo y de la moto, para que solo tengas que manejar.",
      play: "Descargar en Google Play", playNota: "Por ahora solo para Android.",
      oQueFaz: "Qué hace MANO",
      recursos: [
        ["Navegación hecha para moto", "Radares, lomos de burro y límite de la vía avisados por voz, y la ruta se rehace al instante si te sales del camino."],
        ["Caravana", "Punto de encuentro, todos en el mismo mapa hasta la llegada, y quien se atrasó es guiado hasta alcanzar al grupo."],
        ["Quien se queda en casa acompaña", "Un enlace muestra el viaje en vivo a la familia, incluso en caso de alerta de caída."],
        ["Ayuda en la ruta", "Pide ayuda a los motociclistas cerca de ti. Quien ayuda recibe el reconocimiento en el chaleco."],
        ["Salud de la moto", "Mantenimiento, gastos y consumo en un solo lugar, con gráficos y previsión del próximo cambio."],
        ["Chaleco y motoclub", "Kilómetros, logros y parches en tu chaleco. El club tiene chaleco propio, organigrama y muro."],
        ["Planifica con la IA", "Conecta MANO a tu IA, arma el viaje conversando y el trayecto aparece en la app."],
      ],
    },
  },
}
const outro = codigo => (codigo === "pt" ? "es" : "pt")
const endereco = (codigo, pagina) => idiomas[codigo].raiz + idiomas[codigo].paginas[pagina]

// Menu único do site. A página atual fica marcada (aria-current) em vez de sumir, para o menu não mudar de lugar.
// A troca de idioma leva à mesma página na outra língua.
// "Painel" só aparece no navegador onde um superadministrador já entrou no painel (marca guardada pelo painel.js);
// é só um atalho: o acesso continua conferido no servidor a cada consulta.
const nav = (codigo, atual) => {
  const i = idiomas[codigo], o = idiomas[outro(codigo)]
  const links = Object.keys(i.menu).map(pagina => `<a href="${endereco(codigo, pagina)}"${pagina === atual ? ' aria-current="page"' : ""}>${i.menu[pagina]}</a>`).join("")
  return `<nav aria-label="${codigo === "es" ? "Sitio" : "Site"}">${links}<a href="${endereco(outro(codigo), atual || "inicio")}" lang="${o.lang}" hreflang="${o.lang}">${o.nome}</a><a id="link-painel" href="/painel-mano/" hidden>${i.painel}</a></nav>
<script>try{if(localStorage.getItem("mano-painel")==="1")document.getElementById("link-painel").hidden=false}catch(e){}</script>`
}
// Topo pequeno (brasão + nome + slogan) nas páginas internas. No início o brasão aparece grande dentro da página.
const marca = codigo => `<a class="marca" href="${idiomas[codigo].raiz}"><img src="/mano.png" alt="" width="56" height="56"><span><strong>MANO</strong><span>${idiomas[codigo].slogan}</span></span></a>`
const alternativas = pagina => pagina ? Object.keys(idiomas).map(codigo => `<link rel="alternate" hreflang="${idiomas[codigo].lang}" href="https://manobrotherhood.com${endereco(codigo, pagina)}">`).join("\n") + `\n<link rel="alternate" hreflang="x-default" href="https://manobrotherhood.com${endereco("pt", pagina)}">\n` : ""
const page = ({ codigo, titulo, descricao, corpo, atual = "", inicio = false, extraRodape = "" }) => `<!doctype html>
<html lang="${idiomas[codigo].lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
${alternativas(atual)}<link rel="icon" href="/mano.png">
<link rel="stylesheet" href="/base.css?v=20261127">
<link rel="stylesheet" href="/estilo.css?v=20261218">
</head>
<body>
<header class="site">
${inicio ? "" : marca(codigo) + "\n"}${nav(codigo, atual)}
</header>
<main>
${corpo}
</main>
<footer class="site">${idiomas[codigo].responsavel}: ${esc(controller)} · ${idiomas[codigo].contato}: <a href="mailto:${esc(email)}">${esc(email)}</a>${extraRodape}</footer>
</body>
</html>
`
const docBody = (codigo, doc, extra = "") => `<h1>${esc(doc.title)}</h1>
<p class="version">${idiomas[codigo].versao} ${esc(dataBr)}</p>
${idiomas[codigo].aviso ? `<p class="aviso-traducao">${esc(idiomas[codigo].aviso)}</p>\n` : ""}${extra}
${doc.sections.map(section => `<section><h2>${esc(section.title)}</h2>
${section.paragraphs.map(paragraph => `<p>${esc(paragraph)}</p>`).join("\n")}
</section>`).join("\n")}`

mkdirSync(out, { recursive: true })
// base.css e estilo.css são mantidos à mão no site (padrão visual, 27/11/2026); o gerador só escreve as páginas.
copyFileSync(logo, join(out, "mano.png"))
for (const codigo of Object.keys(idiomas)) {
  const i = idiomas[codigo]
  const pasta = join(out, i.raiz)
  mkdirSync(pasta, { recursive: true })
  // Página inicial: brasão grande, slogan uma vez só e o que o app faz. Os documentos ficam só no menu.
  writeFileSync(join(pasta, "index.html"), page({ codigo, titulo: i.inicio.titulo, descricao: i.inicio.descricao, atual: "inicio", inicio: true, corpo: `<div class="abertura">
<img class="brasao" src="/brasao-mano.webp" width="480" height="572" alt="${esc(i.inicio.brasao)}">
<h1>${esc(i.slogan)}</h1>
<p class="lead">${esc(i.inicio.lead)}</p>
</div>
<p class="baixar"><a class="action" href="https://play.google.com/store/apps/details?id=com.manobrotherhood.app">${esc(i.inicio.play)}</a><small>${esc(i.inicio.playNota)}</small></p>
<h2>${esc(i.inicio.oQueFaz)}</h2>
<ul class="recursos">
${i.inicio.recursos.map(([titulo, texto]) => `<li><strong>${esc(titulo)}</strong><span>${esc(texto)}</span></li>`).join("\n")}
</ul>` }))
  for (const key of ["privacy", "terms", "deletion"]) {
    const doc = i.docs[key]
    const extra = key === "deletion" ? `<a class="action" href="${esc(i.pedidoExclusao)}">${i.enviarPedido}</a>` : ""
    mkdirSync(join(pasta, i.paginas[key]), { recursive: true })
    writeFileSync(join(pasta, i.paginas[key], "index.html"), page({ codigo, titulo: `MANO — ${doc.title}`, descricao: doc.sections[0].paragraphs[0].slice(0, 155), corpo: docBody(codigo, doc, extra), atual: key }))
  }
}
// Uma 404 só para o site todo (o Cloudflare serve a da raiz): português com a frase em espanhol logo abaixo.
writeFileSync(join(out, "404.html"), page({ codigo: "pt", titulo: "MANO — página não encontrada", descricao: "Página não encontrada.", corpo: `<h1>Página não encontrada</h1><p>Confira o endereço ou volte para o <a href="/">início</a>.</p>
<p lang="es">Página no encontrada. Revisa la dirección o vuelve al <a href="/es/">inicio</a>.</p>` }))
// _redirects e _headers são mantidos à mão no site (têm /baixar, /mcp e regras por pasta); o gerador não os escreve mais.
console.log("site gerado em", out)
