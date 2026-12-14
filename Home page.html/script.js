/* ===== FRETES E CONSULTA VIACEP — ENKAI SUSHI ===== */
(function initFreteModule() {
  var FRETES_FALLBACK = [
    { bairro: "Centro", valor_entrega: 8.0, tempo_estimado: "30-45 min", pedido_minimo: 35.0 },
    { bairro: "Vila Oliveira", valor_entrega: 9.0, tempo_estimado: "35-45 min", pedido_minimo: 40.0 },
    { bairro: "Alto do Ipiranga", valor_entrega: 8.0, tempo_estimado: "30-45 min", pedido_minimo: 35.0 },
    { bairro: "Mogi Moderno", valor_entrega: 9.0, tempo_estimado: "35-50 min", pedido_minimo: 40.0 },
    { bairro: "Socorro", valor_entrega: 10.0, tempo_estimado: "35-50 min", pedido_minimo: 40.0 },
    { bairro: "Vila Mogilar", valor_entrega: 10.0, tempo_estimado: "35-50 min", pedido_minimo: 40.0 },
    { bairro: "Ponte Grande", valor_entrega: 11.0, tempo_estimado: "40-55 min", pedido_minimo: 45.0 },
    { bairro: "César de Souza", valor_entrega: 12.0, tempo_estimado: "40-60 min", pedido_minimo: 50.0 },
    { bairro: "Brás Cubas", valor_entrega: 7.0, tempo_estimado: "25-40 min", pedido_minimo: 30.0 },
    { bairro: "Jundiapeba", valor_entrega: 10.0, tempo_estimado: "35-50 min", pedido_minimo: 40.0 },
    { bairro: "Vila Industrial", valor_entrega: 10.0, tempo_estimado: "35-50 min", pedido_minimo: 40.0 },
    { bairro: "Jardim Universo", valor_entrega: 8.0, tempo_estimado: "30-45 min", pedido_minimo: 35.0 },
    { bairro: "Rodeio", valor_entrega: 12.0, tempo_estimado: "40-60 min", pedido_minimo: 50.0 },
    { bairro: "Sabaúna", valor_entrega: 18.0, tempo_estimado: "55-75 min", pedido_minimo: 70.0 },
    { bairro: "Taiaçupeba", valor_entrega: 20.0, tempo_estimado: "60-80 min", pedido_minimo: 80.0 }
  ];

  var bairrosList = FRETES_FALLBACK.slice();
  var lastFetchedCep = "";

  function normalizeText(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase();
  }

  function applyCepMask(val) {
    var digits = String(val || "").replace(/\D/g, "").slice(0, 8);
    if (digits.length > 5) {
      return digits.slice(0, 5) + "-" + digits.slice(5);
    }
    return digits;
  }

  function findBairro(nome) {
    var target = normalizeText(nome);
    if (!target) return null;
    for (var i = 0; i < bairrosList.length; i++) {
      var itemNorm = normalizeText(bairrosList[i].bairro);
      if (itemNorm === target || target.indexOf(itemNorm) !== -1 || itemNorm.indexOf(target) !== -1) {
        return bairrosList[i];
      }
    }
    return null;
  }

  function loadFretes() {
    if (typeof fetch !== "function") return;
    fetch("fretes.json")
      .then(function(res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function(data) {
        if (data && Array.isArray(data.bairros) && data.bairros.length) {
          bairrosList = data.bairros;
          populateBairroSelect();
        }
      })
      .catch(function() {
        // Mantém fallback embutido caso aberto via file://
      });
  }

  function populateBairroSelect() {
    var sel = document.getElementById("custBairro");
    if (!sel) return;
    var current = (window.checkoutState && window.checkoutState.bairro) || "";
    sel.innerHTML = '<option value="">Selecione seu bairro...</option>';
    bairrosList.forEach(function(item) {
      var opt = document.createElement("option");
      opt.value = item.bairro;
      opt.textContent = item.bairro + " — " + formatBRL(item.valor_entrega) + " (" + item.tempo_estimado + ")";
      if (normalizeText(current) === normalizeText(item.bairro)) {
        opt.selected = true;
      }
      sel.appendChild(opt);
    });
  }

  function renderFreightFeedback() {
    var box = document.getElementById("freightFeedback");
    if (!box || !window.checkoutState) return;

    var state = window.checkoutState;
    if (state.freightStatus === "loading") {
      box.className = "freight-feedback loading";
      box.innerHTML = "Consultando CEP no ViaCEP...";
      box.hidden = false;
      return;
    }

    if (state.freightStatus === "out_of_area") {
      var waText = encodeURIComponent(
        "Olá! Gostaria de verificar se vocês entregam no CEP " +
        (state.cep || "informado") +
        (state.freightMessage ? " (" + state.freightMessage + ")" : "") + "."
      );
      var waUrl = "https://wa.me/" + (window.WHATSAPP_NUMBER || "5511962993816") + "?text=" + waText;
      box.className = "freight-feedback warn";
      box.innerHTML =
        "<strong>Ops! Ainda não entregamos automaticamente nessa região.</strong>" +
        "<span>" + (state.freightMessage || "CEP fora da área cadastrada para Mogi das Cruzes.") + "</span>" +
        '<a class="freight-wa-btn" href="' + waUrl + '" target="_blank" rel="noopener noreferrer">' +
          "Chamar no WhatsApp para consultar" +
        "</a>";
      box.hidden = false;
      return;
    }

    if (state.deliveryInfo) {
      var info = state.deliveryInfo;
      box.className = "freight-feedback ok";
      box.innerHTML =
        '<div class="freight-ok-row"><span>Bairro:</span><strong>' + info.bairro + "</strong></div>" +
        '<div class="freight-ok-row"><span>Taxa de entrega:</span><strong>' + formatBRL(info.valor_entrega) + "</strong></div>" +
        '<div class="freight-ok-row"><span>Tempo estimado:</span><strong>' + info.tempo_estimado + "</strong></div>" +
        '<div class="freight-ok-row"><span>Pedido mínimo:</span><strong>' + formatBRL(info.pedido_minimo) + "</strong></div>";
      box.hidden = false;
      return;
    }

    box.hidden = true;
    box.innerHTML = "";
  }

  function updateSummaryOnly() {
    var sum = document.getElementById("drawerSummaryLines");
    if (!sum || typeof window.getCartTotals !== "function") return;
    var t = window.getCartTotals();
    var mode = window.checkoutState.mode;
    var feeText = "Selecione o bairro";
    if (mode === "Retirada") {
      feeText = "Grátis";
    } else if (window.checkoutState.deliveryInfo) {
      feeText = formatBRL(t.deliveryFee);
    }

    var totalText = "Sob consulta";
    if (t.hasPricedItems) {
      totalText = formatBRL(t.total);
    } else if (mode === "Entrega" && window.checkoutState.deliveryInfo) {
      totalText = formatBRL(t.deliveryFee) + " (frete) + itens";
    }

    var etaHtml = "";
    if (mode === "Entrega" && window.checkoutState.deliveryInfo) {
      etaHtml = '<div class="summary-line"><span>Tempo estimado</span><strong>' + window.checkoutState.deliveryInfo.tempo_estimado + "</strong></div>";
    }

    sum.innerHTML =
      '<div class="summary-line"><span>Subtotal</span><strong>' + (t.hasPricedItems ? formatBRL(t.subtotal) : "Sob consulta") + "</strong></div>" +
      '<div class="summary-line"><span>Taxa (' + mode + ")</span><strong>" + feeText + "</strong></div>" +
      etaHtml +
      '<div class="summary-total"><span>Total</span><span>' + totalText + "</span></div>";
  }

  function lookupCep(digits) {
    if (digits.length !== 8 || digits === lastFetchedCep) return;
    lastFetchedCep = digits;

    window.checkoutState.freightStatus = "loading";
    window.checkoutState.freightMessage = "";
    renderFreightFeedback();

    fetch("https://viacep.com.br/ws/" + digits + "/json/")
      .then(function(res) {
        if (!res.ok) throw new Error("Falha ao consultar ViaCEP");
        return res.json();
      })
      .then(function(data) {
        if (!data || data.erro) {
          window.checkoutState.deliveryInfo = null;
          window.checkoutState.bairro = "";
          window.checkoutState.freightStatus = "out_of_area";
          window.checkoutState.freightMessage = "CEP não encontrado. Verifique os números ou selecione o bairro manualmente.";
          populateBairroSelect();
          renderFreightFeedback();
          updateSummaryOnly();
          if (typeof window.updateCartUI === "function") window.updateCartUI();
          return;
        }

        var cityNorm = normalizeText(data.localidade);
        if (cityNorm !== "mogi das cruzes") {
          window.checkoutState.deliveryInfo = null;
          window.checkoutState.bairro = "";
          window.checkoutState.freightStatus = "out_of_area";
          window.checkoutState.freightMessage =
            "O CEP pertence a " + (data.localidade || "outra cidade") + " - " + (data.uf || "") +
            ". No momento entregamos apenas em bairros selecionados de Mogi das Cruzes.";
          populateBairroSelect();
          renderFreightFeedback();
          updateSummaryOnly();
          if (typeof window.updateCartUI === "function") window.updateCartUI();
          return;
        }

        var matched = findBairro(data.bairro);
        if (!matched) {
          window.checkoutState.deliveryInfo = null;
          window.checkoutState.bairro = "";
          window.checkoutState.freightStatus = "out_of_area";
          window.checkoutState.freightMessage =
            "O bairro \"" + (data.bairro || "não informado") + "\" em Mogi das Cruzes não está na nossa lista de entrega automática.";
          populateBairroSelect();
          renderFreightFeedback();
          updateSummaryOnly();
          if (typeof window.updateCartUI === "function") window.updateCartUI();
          return;
        }

        window.checkoutState.deliveryInfo = matched;
        window.checkoutState.bairro = matched.bairro;
        window.checkoutState.freightStatus = "ok";
        window.checkoutState.freightMessage = "";

        var addrInput = document.getElementById("custAddr");
        if (data.logradouro && (!window.checkoutState.address || !window.checkoutState.address.trim())) {
          window.checkoutState.address = data.logradouro + ", nº ";
          if (addrInput) addrInput.value = window.checkoutState.address;
        }

        populateBairroSelect();
        renderFreightFeedback();
        updateSummaryOnly();
        if (typeof window.updateCartUI === "function") window.updateCartUI();
      })
      .catch(function() {
        window.checkoutState.freightStatus = "out_of_area";
        window.checkoutState.freightMessage = "Não foi possível consultar o CEP agora. Selecione seu bairro manualmente ou chame no WhatsApp.";
        renderFreightFeedback();
      });
  }

  window.bindDeliveryControls = function() {
    populateBairroSelect();
    renderFreightFeedback();
    updateSummaryOnly();

    var cepInput = document.getElementById("custCep");
    if (cepInput) {
      cepInput.value = window.checkoutState.cep || "";
      cepInput.addEventListener("input", function(e) {
        var masked = applyCepMask(e.target.value);
        e.target.value = masked;
        window.checkoutState.cep = masked;
        var digits = masked.replace(/\D/g, "");
        if (digits.length === 8) {
          lookupCep(digits);
        } else {
          lastFetchedCep = "";
          if (window.checkoutState.freightStatus === "out_of_area" || window.checkoutState.freightStatus === "loading") {
            window.checkoutState.freightStatus = "";
            window.checkoutState.freightMessage = "";
            renderFreightFeedback();
          }
        }
      });
    }

    var bairroSel = document.getElementById("custBairro");
    if (bairroSel) {
      bairroSel.addEventListener("change", function(e) {
        var chosen = findBairro(e.target.value);
        if (chosen) {
          window.checkoutState.bairro = chosen.bairro;
          window.checkoutState.deliveryInfo = chosen;
          window.checkoutState.freightStatus = "ok";
          window.checkoutState.freightMessage = "";
        } else {
          window.checkoutState.bairro = "";
          window.checkoutState.deliveryInfo = null;
          window.checkoutState.freightStatus = "";
          window.checkoutState.freightMessage = "";
        }
        renderFreightFeedback();
        updateSummaryOnly();
        if (typeof window.updateCartUI === "function") window.updateCartUI();
      });
    }
  };

  loadFretes();
})();
