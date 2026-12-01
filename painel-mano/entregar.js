// Entregar um clube (decisão 542 do app, 01/12/2026). A lista de motoclubes do Brasil fica só aqui, no painel; o clube
// só nasce no MANO quando quem recebeu o link aceita, já como responsável no app (não precisa ser o presidente). Link de 30 dias e um aceite.
window.painelEntregar = function (ajuda) {
  var $ = function (id) { return document.getElementById(id) }
  var esc = ajuda.esc, num = ajuda.num, rpc = ajuda.rpc, janela = ajuda.janela
  var UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split(" ")
  var TIPOS = { motoclube: "Motoclube", motogrupo: "Motogrupo", motocoletivo: "Motocoletivo" }
  var pagina = 1, porId = {}, temporizador = null

  $("uf-entrega").insertAdjacentHTML("beforeend", UFS.map(function (u) { return '<option value="' + u + '">' + u + "</option>" }).join(""))

  // O link abre a página do site, que leva ao app; o APK de testes (HML) usa outro endereço.
  function link(token) {
    var base = /manobrotherhood\.com$/.test(location.hostname) ? location.origin : "https://manobrotherhood.com"
    return base + "/clube/entrar/?convite=" + encodeURIComponent(token) + (ajuda.testes ? "&app=testes" : "")
  }
  function ate(valor) { return new Date(valor).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) }
  function mensagem(nome, token, vence) {
    return "Convite para administrar o " + nome + " no MANO. Toque no link, entre com a sua conta e aceite; você fica responsável pelo clube no app e monta os cargos do clube. Vale até " + ate(vence) + ".\n" + link(token)
  }
  function lugar(k) { return [k.city, k.uf].filter(Boolean).join(" - ") }
  // Primeiro celular do clube (DDD + 9 dígitos), do WhatsApp indicado ou dos telefones publicados. Telefone publicado
  // pode não ser WhatsApp: por isso o botão mostra o número e há "Outro contato".
  function celular(k) {
    var textos = [k.whatsapp, k.phones].filter(Boolean).join(" / ").split(/[\/;,|]| ou /)
    for (var i = 0; i < textos.length; i++) {
      var d = textos[i].replace(/\D/g, "").replace(/^55(?=\d{11}$)/, "").replace(/^0(?=\d{11}$)/, "")
      if (/^\d{2}9\d{8}$/.test(d)) return d
    }
    return null
  }
  function mostraCelular(d) { return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7) }
  function enderecoWeb(texto) { var t = String(texto || "").split(/\s+/)[0]; return /^https?:\/\//.test(t) ? t : null }
  // Contatos públicos do clube (decisão 542): não confirmados pelo clube e sem nome de pessoa.
  function contatos(k) {
    var partes = []
    if (k.phones) partes.push("Tel.: " + esc(k.phones))
    if (k.emails) partes.push(esc(k.emails))
    ;[["Site", k.sites], ["Instagram", k.instagram], ["Facebook", k.facebook], ["Fonte", k.sourceUrl]].forEach(function (par) {
      var url = enderecoWeb(par[1])
      if (url) partes.push('<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + par[0] + "</a>")
    })
    return partes.length ? '<br><span class="fraco">' + partes.join(" · ") + " · contatos não confirmados pelo clube</span>" : ""
  }
  function botoesEnvio(chave, k) {
    var d = celular(k)
    return (d ? '<button class="botao" data-whats="' + chave + '" title="Pode não ser WhatsApp">WhatsApp ' + mostraCelular(d) + "</button>" : "") +
      '<button class="botao' + (d ? " claro" : "") + '" data-outro="' + chave + '">' + (d ? "Outro contato" : "WhatsApp") + "</button>" +
      '<button class="botao claro" data-copiar="' + chave + '">Copiar link</button>'
  }

  async function carregar(doZero) {
    if (doZero) { pagina = 1; porId = {} }
    try {
      var r = await rpc("mobile_platform_club_catalog_page", { target_query: $("busca-entrega").value, target_filter: $("filtro-entrega").value, target_uf: $("uf-entrega").value, target_page: pagina, target_page_size: 30 })
      $("total-entrega").textContent = num(r.total) + " clube(s)"
      var html = r.items.map(function (k) {
        porId[k.id] = k
        var selo, acoes
        if (k.status === "delivered") {
          selo = '<span class="selo ok">No MANO</span>'
          acoes = ""
        } else if (k.status === "invited") {
          selo = '<span class="selo alerta">Convidado · vale até ' + ate(k.expiresAt) + "</span>"
          acoes = botoesEnvio(k.id, k) + '<button class="botao claro" data-cancelar="' + k.id + '">Cancelar</button>'
        } else {
          selo = ""
          acoes = '<button class="botao" data-gerar="' + k.id + '">Gerar link</button><button class="botao claro" data-ligar="' + k.id + '">Já está no MANO</button>'
        }
        if (k.pendingRequests) selo = (selo ? selo + " " : "") + '<span class="selo alerta">' + num(k.pendingRequests) + " pedido(s) para administrar</span>"
        return '<div class="item"><div class="texto"><b>' + esc(k.name) + "</b>" + esc(lugar(k)) + (k.code ? ' · <span class="fraco">' + esc(k.code) + "</span>" : "") + (selo ? "<br>" + selo : "") + (k.clubName && k.clubName !== k.name ? '<br><span class="fraco">No app: ' + esc(k.clubName) + "</span>" : "") + (k.status === "delivered" ? "" : contatos(k)) + '</div><div class="acoes">' + acoes + "</div></div>"
      }).join("")
      if (doZero) $("lista-entrega").innerHTML = html || '<p class="fraco">Nenhum clube com esse filtro.</p>'
      else $("lista-entrega").insertAdjacentHTML("beforeend", html)
      $("mais-entrega").hidden = pagina * 30 >= r.total
    } catch (e) { $("lista-entrega").innerHTML = '<p class="erro">' + esc(e.message || e) + "</p>" }
  }

  function formulario(k) {
    var tipos = Object.keys(TIPOS).map(function (t) { return '<option value="' + t + '">' + TIPOS[t] + "</option>" }).join("")
    return '<label>Nome<input id="e-nome" value="' + esc(k ? k.name : "") + '" required minlength="2" maxlength="120"></label>' +
      '<label>Cidade<input id="e-cidade" value="' + esc(k ? lugar(k) : "") + '" maxlength="120"></label>' +
      '<label>Tipo<select id="e-tipo">' + tipos + "</select></label>" +
      '<label>Mensalidade<select id="e-cobranca"><option value="free">Gratuito</option><option value="paid">Assinatura da Play</option></select></label>'
  }
  function gerar(k) {
    janela(k ? "Entregar " + k.name : "Clube fora da lista", formulario(k), async function (motivo) {
      var nome = $("e-nome").value.trim()
      if (nome.length < 2) throw new Error("Escreva o nome do clube.")
      var r = await rpc("mobile_platform_create_club_invite", { target_catalog_id: k ? k.id : null, target_name: nome, target_group_type: $("e-tipo").value, target_city: $("e-cidade").value.trim(), target_motto: "", target_billing_mode: $("e-cobranca").value, target_reason: motivo })
      porId.novo = Object.assign({}, k || {}, { name: r.name, token: r.token, expiresAt: r.expiresAt })
      $("pronto-entrega").innerHTML = '<div class="item"><div class="texto"><b>Link pronto: ' + esc(r.name) + "</b>Vale até " + ate(r.expiresAt) + '. Mande agora; ele também fica em Convidados.</div><div class="acoes">' + botoesEnvio("novo", porId.novo) + "</div></div>"
      carregar(true)
    })
    $("janela-ok").textContent = "Gerar link"
  }
  // Abre o WhatsApp com a mensagem pronta: no celular do clube ou, sem número, para escolher o contato lá.
  function compartilhar(k, numero) {
    window.open("https://wa.me/" + (numero ? "55" + numero : "") + "?text=" + encodeURIComponent(mensagem(k.name, k.token, k.expiresAt)), "_blank", "noopener")
  }

  $("lista-entrega").onclick = $("pronto-entrega").onclick = async function (ev) {
    var b = ev.target.closest("button")
    if (!b) return
    var k = porId[b.dataset.gerar || b.dataset.whats || b.dataset.outro || b.dataset.copiar || b.dataset.cancelar || b.dataset.ligar]
    if (!k) return
    if (b.dataset.gerar) gerar(k)
    if (b.dataset.ligar) ligar(k)
    if (b.dataset.whats) compartilhar(k, celular(k))
    if (b.dataset.outro) compartilhar(k, null)
    if (b.dataset.copiar) {
      try { await navigator.clipboard.writeText(mensagem(k.name, k.token, k.expiresAt)); b.textContent = "Copiado" } catch (e) { window.prompt("Copie o link:", link(k.token)) }
    }
    if (b.dataset.cancelar) {
      janela("Cancelar o link de " + k.name, "<p>O link para de valer e o clube volta a Disponível.</p>", async function (motivo) {
        await rpc("mobile_platform_cancel_club_invite", { target_invite_id: k.inviteId, target_reason: motivo }); carregar(true)
      })
      $("janela-ok").textContent = "Cancelar link"
    }
  }
  // Clube que já está no MANO: liga o cadastro ao grupo (nada é copiado). Quem achar o clube no app pede para entrar.
  function ligar(k) {
    janela("Ligar " + k.name + " a um grupo do MANO", '<label>Nome do grupo no MANO<input id="e-grupo" value="' + esc(k.name) + '"></label><p class="fraco">Links e pedidos abertos para este cadastro param. Quem achar o clube no app vai pedir para entrar no grupo.</p>', async function (motivo) {
      var nome = $("e-grupo").value.trim()
      var r = await rpc("mobile_platform_admin_page", { target_section: "groups", target_query: nome, target_filter: "all", target_page: 1, target_page_size: 10 })
      var exatos = r.items.filter(function (g) { return g.name.trim().toLowerCase() === nome.toLowerCase() })
      var escolhido = exatos.length === 1 ? exatos[0] : r.items.length === 1 ? r.items[0] : null
      if (!escolhido) throw new Error(r.items.length ? "Mais de um grupo: " + r.items.map(function (g) { return g.name }).join(", ") + ". Escreva o nome inteiro." : "Nenhum grupo com esse nome no MANO.")
      await rpc("mobile_platform_link_catalog_club", { target_catalog_id: k.id, target_club_id: escolhido.id, target_reason: motivo })
      carregar(true)
    })
    $("janela-ok").textContent = "Ligar"
  }

  // Pedidos para administrar (decisão 542, pacote GTM): a pessoa achou o rascunho no app e pediu. Pedido aberto não dá
  // poder; pedidos ao mesmo clube aparecem juntos. Aprovar cria o clube com ela de responsável e fecha os outros.
  var pedidos = {}
  async function carregarPedidos() {
    try {
      var r = await rpc("mobile_platform_club_admin_requests", { target_page: 1, target_page_size: 50 })
      var f = r.funnel
      $("funil-entrega").textContent = "Na campanha: " + num(f.localizados) + " cadastro(s) aberto(s) no app · " + num(f.pedidos) + " com pedido · " + num(f.aprovados) + " aprovado(s)."
      pedidos = {}
      $("pedidos-administrar").innerHTML = r.items.length ? r.items.map(function (p) {
        pedidos[p.id] = p
        var k = p.catalog
        var mudou = p.name !== k.name ? '<br><span class="fraco">No cadastro: ' + esc(k.name) + "</span>" : ""
        return '<div class="item"><div class="texto"><b>' + esc(p.name) + "</b>" + esc(p.city || lugar(k)) + " · " + esc(TIPOS[p.groupType] || p.groupType) + " · " + esc(k.code || "") + mudou +
          "<br>Pediu: " + esc(p.requester || "—") + " (" + esc(p.requesterEmail || "sem e-mail") + "), " + esc(p.role) + " · " + new Date(p.createdAt).toLocaleDateString("pt-BR") +
          (p.competing ? '<br><span class="selo alerta">Mais ' + num(p.competing) + " pedido(s) para este clube</span>" : "") + contatos(k) +
          '</div><div class="acoes"><button class="botao" data-aprovar="' + p.id + '">Aprovar</button><button class="botao claro" data-recusar="' + p.id + '">Recusar</button></div></div>'
      }).join("") : '<p class="fraco">Nenhum pedido aguardando.</p>'
    } catch (e) { $("pedidos-administrar").innerHTML = '<p class="erro">' + esc(e.message || e) + "</p>" }
  }
  $("pedidos-administrar").onclick = function (ev) {
    var b = ev.target.closest("button")
    if (!b) return
    var p = pedidos[b.dataset.aprovar || b.dataset.recusar]
    if (!p) return
    var aprovar = Boolean(b.dataset.aprovar)
    janela((aprovar ? "Aprovar " : "Recusar ") + p.requester + " para " + p.name,
      aprovar ? "<p>O clube aparece no app com " + esc(p.requester) + " de responsável. Os outros pedidos para este clube são recusados.</p>" : "<p>A pessoa vê o motivo no app e pode pedir de novo.</p>",
      async function (motivo) {
        await rpc("mobile_platform_decide_club_admin_request", { target_request_id: p.id, target_decision: aprovar ? "approved" : "rejected", target_reason: motivo })
        carregarPedidos(); carregar(true)
      })
    $("janela-ok").textContent = aprovar ? "Aprovar" : "Recusar"
  }

  $("clube-fora").onclick = function () { gerar(null) }
  $("mais-entrega").onclick = function () { pagina++; carregar(false) }
  $("busca-entrega").oninput = function () { clearTimeout(temporizador); temporizador = setTimeout(function () { carregar(true) }, 300) }
  $("uf-entrega").onchange = $("filtro-entrega").onchange = function () { carregar(true) }

  // Importar: CSV com cabeçalho (clube/nome, cidade, uf), separado por ; ou vírgula. Repetidos são ignorados no servidor.
  function lerCsv(texto) {
    var linhas = texto.replace(/^﻿/, "").split(/\r?\n/).filter(function (l) { return l.trim() })
    if (!linhas.length) return []
    var sep = (linhas[0].match(/;/g) || []).length >= (linhas[0].match(/,/g) || []).length ? ";" : ","
    function campos(l) {
      var saida = [], atual = "", aspas = false
      for (var i = 0; i < l.length; i++) {
        var c = l[i]
        if (c === '"') { if (aspas && l[i + 1] === '"') { atual += '"'; i++ } else aspas = !aspas }
        else if (c === sep && !aspas) { saida.push(atual); atual = "" }
        else atual += c
      }
      saida.push(atual)
      return saida.map(function (x) { return x.trim() })
    }
    var cab = campos(linhas[0]).map(function (x) { return x.toLowerCase() })
    var iNome = cab.findIndex(function (x) { return /clube|nome|grupo/.test(x) }), iCidade = cab.indexOf("cidade"), iUf = cab.findIndex(function (x) { return x === "uf" || x === "estado" })
    var col = function (re) { return cab.findIndex(function (x) { return re.test(x) }) }
    var extras = { externalId: col(/^id/), phones: col(/telefone/), emails: col(/e-?mail/), whatsapp: col(/whatsapp/), sites: col(/^site/), instagram: col(/instagram/), facebook: col(/facebook/), sourceUrl: col(/fonte|cat[aá]logo/) }
    if (iNome < 0) throw new Error("O arquivo precisa de uma coluna com o nome do clube (Motoclube ou Nome).")
    return linhas.slice(1).map(campos).map(function (c) {
      var linha = { name: (c[iNome] || "").replace(/[´`]/g, "'"), city: iCidade >= 0 ? c[iCidade] || "" : "", uf: iUf >= 0 ? c[iUf] || "" : "" }
      Object.keys(extras).forEach(function (chave) { if (extras[chave] >= 0 && c[extras[chave]]) linha[chave] = c[extras[chave]] })
      return linha
    }).filter(function (x) { return x.name.length >= 2 })
  }
  $("arquivo-entrega").onchange = async function () {
    var arquivo = this.files[0]
    this.value = ""
    if (!arquivo) return
    var aviso = $("total-entrega")
    try {
      var linhas = lerCsv(await arquivo.text()), novos = 0, atualizados = 0
      for (var i = 0; i < linhas.length; i += 1000) {
        aviso.textContent = "Importando " + num(Math.min(i + 1000, linhas.length)) + " de " + num(linhas.length) + "…"
        var lote = await rpc("mobile_platform_import_club_catalog", { target_rows: linhas.slice(i, i + 1000) })
        novos += lote.novos; atualizados += lote.atualizados
      }
      window.alert(num(novos) + " clube(s) novo(s) e " + num(atualizados) + " atualizado(s) na lista. " + num(linhas.length - novos - atualizados) + " já estavam ou foram ignorados.")
      carregar(true)
    } catch (e) { aviso.textContent = ""; window.alert("Não foi possível importar: " + (e.message || e)) }
  }

  return { abrir: function () { carregar(true); carregarPedidos() } }
}
