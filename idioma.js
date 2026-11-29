// Idioma das páginas abertas pelos links do app (convite, trajeto, local, conta confirmada, acompanhamento, IA).
// Vale o idioma do navegador de quem abre, não o de quem mandou: espanhol se o primeiro idioma for "es", senão
// português (decisão 467 do app). ?idioma=es ou ?idioma=pt força um deles (usado para testar).
// O texto em espanhol do HTML fica em data-es (conteúdo) e data-es-label (aria-label); o título da aba, em
// <meta name="titulo-es">. Carregar depois do conteúdo e antes dos scripts da página.
(function () {
  var pedido = new URLSearchParams(location.search).get("idioma")
  var lista = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]
  var es = pedido === "es" || (pedido !== "pt" && /^es(-|$)/i.test(lista[0] || ""))
  window.ManoIdioma = { es: es, local: es ? "es" : "pt-BR", tr: function (pt, esp) { return es ? esp : pt } }
  if (!es) return
  document.documentElement.lang = "es"
  var titulo = document.querySelector('meta[name="titulo-es"]')
  if (titulo) document.title = titulo.content
  document.querySelectorAll("[data-es]").forEach(function (el) { el.innerHTML = el.getAttribute("data-es") })
  document.querySelectorAll("[data-es-label]").forEach(function (el) { el.setAttribute("aria-label", el.getAttribute("data-es-label")) })
})()
