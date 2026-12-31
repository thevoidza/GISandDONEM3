
/* =========================================================
   KLİNİK REFLEKS — DÖNEM 3 AKTİF HATIRLAMA MOTORU (PART 1)
========================================================= */
(() => {
  "use strict";

  const STORAGE_KEY = "klinik_refleks_state_v1";

  const FALLBACK_MANIFEST = [
    {
      id: "demo-gis",
      title: "Örnek Başlangıç Seti",
      description: "data/manifest.json eklenene kadar motoru test etmek için hazır demo seti.",
      file: null,
      cards: [
        {
          id: "demo-001",
          ders: "Örnek",
          konu: "Motor Testi (Spot)",
          tip: "spot",
          soru: "Peptik ülserde yemekten 2–3 saat sonra başlayan ve gece uykudan uyandıran ağrı tipik olarak nereyi düşündürür?",
          cevap: "Duodenum ülseri (yemekle/antiasitle hafifler).",
          kontrast: "Mide ülserinde ağrı genellikle yemekten hemen sonra artar; duodenum ülserinde ise yemek asidi tamponladığı için geçici rahatlama olur.",
          mekanizma: "Mide boşalması -> Tamponsuz asidin duodenuma geçişi -> Ağrı",
          kaynak: "Demo Seti"
        },
        {
          id: "demo-002",
          ders: "Örnek",
          konu: "Motor Testi (Vaka)",
          tip: "vaka",
          soru: "45 yaşında erkek hasta epigastrik ağrı, kusma ve sırtına vuran kuşak tarzında ağrı ile başvuruyor. Serum lipazı normalin 4 katı yüksek saptanıyor. İlk aşamada en olası tanı nedir?",
          secenekler: [
            "A) Akut kolesistit",
            "B) Akut pankreatit",
            "C) Peptik ülser perforasyonu",
            "D) Mezenter iskemi",
            "E) Akut apandisit"
          ],
          dogruIndex: 1,
          cevap: "B) Akut pankreatit",
          kontrast: "Amilaz başka durumlarda da yükselebilir; lipaz pankreas için daha özgül ve daha uzun süre yüksek kalır.",
          mekanizma: "Asiner hücre hasarı -> Enzim aktivasyonu -> Lipaz/Amilaz artışı",
          kaynak: "Demo Seti"
        }
      ]
    }
  ];

  const state = {
    decks: [],
    selectedMode: "all", // all | spot | vaka | review
    activeDeck: null,
    queue: [],
    currentIndex: 0,
    isFlipped: false,
    mcqAnswered: false,
    isAnimating: false,
    sessionStats: {
      known: 0,
      repeat: 0,
      skipped: 0
    },
    progress: {
      knownIds: [],
      repeatIds: [],
      totalSolved: 0,
      streak: 0
    },
    focusMode: false
  };

  const els = {
    body: document.body,
    btnHome: document.getElementById("btn-home"),
    statTotalSolved: document.getElementById("stat-total-solved"),
    statReviewCount: document.getElementById("stat-review-count"),
    statStreak: document.getElementById("stat-streak"),
    btnFocusMode: document.getElementById("btn-focus-mode"),
    btnShortcuts: document.getElementById("btn-shortcuts"),
    btnResetProgress: document.getElementById("btn-reset-progress"),

    viewDashboard: document.getElementById("view-dashboard"),
    viewStudy: document.getElementById("view-study"),
    viewSummary: document.getElementById("view-summary"),

    modeChips: document.querySelectorAll(".mode-chip"),
    deckGrid: document.getElementById("deck-grid"),
    inputJsonFile: document.getElementById("input-json-file"),

    btnBackDashboard: document.getElementById("btn-back-dashboard"),
    studyDeckTitle: document.getElementById("study-deck-title"),
    studyModeBadge: document.getElementById("study-mode-badge"),
    studyCounter: document.getElementById("study-counter"),
    progressTrack: document.getElementById("progress-track"),
    progressFill: document.getElementById("progress-fill"),

    cardStage: document.getElementById("card-stage"),
    flashcardScene: document.getElementById("flashcard-scene"),
    flashcard: document.getElementById("flashcard"),
    cardTopic: document.getElementById("card-topic"),
    cardType: document.getElementById("card-type"),
    cardQuestion: document.getElementById("card-question"),
    btnHintToggle: document.getElementById("btn-hint-toggle"),
    cardHintBox: document.getElementById("card-hint-box"),
    cardSourceBadge: document.getElementById("card-source-badge"),
    cardAnswer: document.getElementById("card-answer"),
    cardContrastBox: document.getElementById("card-contrast-box"),
    cardContrastText: document.getElementById("card-contrast-text"),
    cardMechanismBox: document.getElementById("card-mechanism-box"),
    cardMechanismText: document.getElementById("card-mechanism-text"),

    mcqCard: document.getElementById("mcq-card"),
    mcqTopic: document.getElementById("mcq-topic"),
    mcqQuestion: document.getElementById("mcq-question"),
    mcqOptions: document.getElementById("mcq-options"),
    mcqFeedback: document.getElementById("mcq-feedback"),
    mcqResultBanner: document.getElementById("mcq-result-banner"),
    mcqContrastBox: document.getElementById("mcq-contrast-box"),
    mcqContrastText: document.getElementById("mcq-contrast-text"),
    mcqMechanismBox: document.getElementById("mcq-mechanism-box"),
    mcqMechanismText: document.getElementById("mcq-mechanism-text"),

    btnReveal: document.getElementById("btn-reveal"),
    decisionGroup: document.getElementById("decision-group"),
    btnRepeat: document.getElementById("btn-repeat"),
    btnSkip: document.getElementById("btn-skip"),
    btnKnown: document.getElementById("btn-known"),

    summaryTitle: document.getElementById("summary-title"),
    summarySubtitle: document.getElementById("summary-subtitle"),
    sumKnown: document.getElementById("sum-known"),
    sumRepeat: document.getElementById("sum-repeat"),
    sumSkipped: document.getElementById("sum-skipped"),
    btnRetryRepeat: document.getElementById("btn-retry-repeat"),
    btnSummaryRestart: document.getElementById("btn-summary-restart"),
    btnSummaryHome: document.getElementById("btn-summary-home"),

    modalShortcuts: document.getElementById("modal-shortcuts"),
    btnCloseModal: document.getElementById("btn-close-modal"),
    toastContainer: document.getElementById("toast-container")
  };

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        state.progress = {
          knownIds: Array.isArray(parsed.knownIds) ? parsed.knownIds : [],
          repeatIds: Array.isArray(parsed.repeatIds) ? parsed.repeatIds : [],
          totalSolved: Number(parsed.totalSolved) || 0,
          streak: Number(parsed.streak) || 0
        };
      }
    } catch {
      // Bozuk yerel kayıt varsa sıfırdan devam et
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch {
      showToast("Tarayıcı hafızasına kayıt yapılamadı.", "warn");
    }
  }

  async function loadDecks() {
    try {
      const res = await fetch("data/manifest.json", { cache: "no-store" });
      if (!res.ok) throw new Error("Manifest bulunamadı");
      const manifest = await res.json();
      if (!Array.isArray(manifest) || manifest.length === 0) {
        throw new Error("Manifest boş");
      }

      const loaded = await Promise.all(
        manifest.map(async (entry) => {
          try {
            const cardRes = await fetch(entry.file, { cache: "no-store" });
            if (!cardRes.ok) throw new Error("Dosya okunamadı");
            const cards = await cardRes.json();
            return {
              ...entry,
              cards: Array.isArray(cards) ? cards : []
            };
          } catch {
            return { ...entry, cards: [] };
          }
        })
      );

      state.decks = loaded;
    } catch {
      state.decks = FALLBACK_MANIFEST;
    }
    renderDashboard();
  }

  function handleLocalJsonUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed) || parsed.length === 0) {
          throw new Error("JSON bir kart dizisi (array) olmalı.");
        }

        const customDeck = {
          id: "local-" + Date.now(),
          title: file.name.replace(/\.json$/i, ""),
          description: "Bilgisayarından anlık yüklenen özel kart seti.",
          file: null,
          cards: parsed
        };

        state.decks.unshift(customDeck);
        renderDashboard();
        showToast(`${customDeck.title} (${parsed.length} kart) yüklendi.`, "success");
      } catch (err) {
        showToast("Geçersiz JSON dosyası: " + err.message, "error");
      } finally {
        event.target.value = "";
      }
    };
    reader.readAsText(file, "UTF-8");
  }

  function switchView(target) {
    els.viewDashboard.hidden = target !== "dashboard";
    els.viewStudy.hidden = target !== "study";
    els.viewSummary.hidden = target !== "summary";
  }

  function filterCardsByMode(cards, mode) {
    const repeatSet = new Set(state.progress.repeatIds);
    if (mode === "spot") {
      return cards.filter((c) => !Array.isArray(c.secenekler) || c.secenekler.length === 0);
    }
    if (mode === "vaka") {
      return cards.filter((c) => Array.isArray(c.secenekler) && c.secenekler.length > 0);
    }
    if (mode === "review") {
      return cards.filter((c) => repeatSet.has(c.id));
    }
    return [...cards];
  }

  function renderDashboard() {
    updateStatsUI();
    els.deckGrid.innerHTML = "";

    const knownSet = new Set(state.progress.knownIds);
    const repeatSet = new Set(state.progress.repeatIds);

    state.decks.forEach((deck) => {
      const filtered = filterCardsByMode(deck.cards, state.selectedMode);
      const totalInDeck = deck.cards.length;
      const doneInDeck = deck.cards.filter((c) => knownSet.has(c.id)).length;
      const repeatInDeck = deck.cards.filter((c) => repeatSet.has(c.id)).length;

      const card = document.createElement("button");
      card.type = "button";
      card.className = "deck-card";
      card.innerHTML = `
        <div>
          <h3 class="deck-card-title">${escapeHtml(deck.title)}</h3>
          <p class="deck-card-desc">${escapeHtml(deck.description || "")}</p>
        </div>
        <div class="deck-card-meta">
          <span class="deck-card-count">${filtered.length} kart hazır</span>
          <span>${doneInDeck}/${totalInDeck} tamam · ${repeatInDeck} tekrar</span>
        </div>
      `;

      card.addEventListener("click", () => startDeck(deck));
      els.deckGrid.appendChild(card);
    });
  }

  function startDeck(deck, overrideMode = null) {
    const mode = overrideMode || state.selectedMode;
    const filtered = filterCardsByMode(deck.cards, mode);

    if (filtered.length === 0) {
      showToast("Seçili modda çalışılacak kart bulunamadı.", "warn");
      return;
    }

    // Tekrar kuyruğunda olanları öne al
    const repeatSet = new Set(state.progress.repeatIds);
    filtered.sort((a, b) => Number(repeatSet.has(b.id)) - Number(repeatSet.has(a.id)));

    state.activeDeck = deck;
    state.queue = filtered;
    state.currentIndex = 0;
    state.isFlipped = false;
    state.mcqAnswered = false;
    state.sessionStats = { known: 0, repeat: 0, skipped: 0 };

    const modeLabels = {
      all: "Karma Mod",
      spot: "Spot / Refleks",
      vaka: "5 Şıklı Vaka",
      review: "Tekrar Kuyruğu"
    };

    els.studyDeckTitle.textContent = deck.title;
    els.studyModeBadge.textContent = modeLabels[mode] || "Çalışma";

    switchView("study");
    renderCurrentCard(true);
  }

  function renderCurrentCard(isFirst = false) {
    if (state.currentIndex >= state.queue.length) {
      showSummary();
      return;
    }

    const card = state.queue[state.currentIndex];
    const total = state.queue.length;
    const currentNum = state.currentIndex + 1;

    els.studyCounter.textContent = `${currentNum} / ${total}`;
    const pct = Math.round((state.currentIndex / total) * 100);
    els.progressFill.style.width = `${pct}%`;
    els.progressTrack.setAttribute("aria-valuenow", String(pct));

    state.isFlipped = false;
    state.mcqAnswered = false;
    els.flashcard.classList.remove("is-flipped");
    els.decisionGroup.hidden = true;

    const isMcq = Array.isArray(card.secenekler) && card.secenekler.length > 0;

    if (isMcq) {
      els.flashcardScene.hidden = true;
      els.mcqCard.hidden = false;
      els.btnReveal.hidden = true;
      renderMcqCard(card);
    } else {
      els.mcqCard.hidden = true;
      els.flashcardScene.hidden = false;
      els.btnReveal.hidden = false;
      renderSpotCard(card);
    }

    els.cardStage.classList.remove(
      "is-entering",
      "is-exiting-left",
      "is-exiting-right",
      "is-exiting-up"
    );
    void els.cardStage.offsetWidth;
    els.cardStage.classList.add("is-entering");

    if (!isFirst) {
      setTimeout(() => els.cardStage.classList.remove("is-entering"), 340);
    }
  }

  function renderSpotCard(card) {
    els.cardTopic.textContent = card.konu || card.ders || "Genel";
    els.cardType.textContent = (card.tip || "SPOT").toUpperCase();
    els.cardQuestion.textContent = card.soru || "";
    els.cardAnswer.textContent = card.cevap || "";
    els.cardSourceBadge.textContent = card.kaynak || "Slayt İçi";

    if (card.mekanizma) {
      els.btnHintToggle.hidden = false;
      els.cardHintBox.hidden = true;
      els.cardHintBox.textContent = card.mekanizma;
      els.cardMechanismBox.hidden = false;
      els.cardMechanismText.textContent = card.mekanizma;
    } else {
      els.btnHintToggle.hidden = true;
      els.cardHintBox.hidden = true;
      els.cardMechanismBox.hidden = true;
    }

    if (card.kontrast) {
      els.cardContrastBox.hidden = false;
      els.cardContrastText.textContent = card.kontrast;
    } else {
      els.cardContrastBox.hidden = true;
    }
  }

  function renderMcqCard(card) {
    els.mcqTopic.textContent = card.konu || card.ders || "Vaka";
    els.mcqQuestion.textContent = card.soru || "";
    els.mcqOptions.innerHTML = "";
    els.mcqFeedback.hidden = true;

    card.secenekler.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mcq-option";
      btn.textContent = optText;
      btn.dataset.index = String(idx);
      btn.addEventListener("click", () => handleMcqChoice(idx, card));
      els.mcqOptions.appendChild(btn);
    });
  }

  function handleMcqChoice(chosenIdx, card) {
    if (state.mcqAnswered) return;
    state.mcqAnswered = true;

    const correctIdx = Number(card.dogruIndex);
    const isCorrect = chosenIdx === correctIdx;
    const optionBtns = els.mcqOptions.querySelectorAll(".mcq-option");

    optionBtns.forEach((btn, idx) => {
      btn.classList.add("is-disabled");
      if (idx === correctIdx) btn.classList.add("is-correct");
      else if (idx === chosenIdx && !isCorrect) btn.classList.add("is-wrong");
    });

    els.mcqResultBanner.className =
      "mcq-result-banner " + (isCorrect ? "is-correct" : "is-wrong");
    els.mcqResultBanner.textContent = isCorrect
      ? "Doğru! Klinik refleks yerinde."
      : `Yanlış. Doğru cevap: ${card.cevap || card.secenekler[correctIdx] || ""}`;

    if (card.kontrast) {
      els.mcqContrastBox.hidden = false;
      els.mcqContrastText.textContent = card.kontrast;
    } else {
      els.mcqContrastBox.hidden = true;
    }

    if (card.mekanizma) {
      els.mcqMechanismBox.hidden = false;
      els.mcqMechanismText.textContent = card.mekanizma;
    } else {
      els.mcqMechanismBox.hidden = true;
    }

    els.mcqFeedback.hidden = false;
    els.decisionGroup.hidden = false;
  }

  function toggleFlip(forceBack = null) {
    const card = state.queue[state.currentIndex];
    if (!card || (Array.isArray(card.secenekler) && card.secenekler.length > 0)) {
      return;
    }
    state.isFlipped = forceBack !== null ? forceBack : !state.isFlipped;
    els.flashcard.classList.toggle("is-flipped", state.isFlipped);

    if (state.isFlipped) {
      els.btnReveal.hidden = true;
      els.decisionGroup.hidden = false;
    }
  }

  function handleDecision(action) {
    if (state.isAnimating || state.currentIndex >= state.queue.length) return;
    const card = state.queue[state.currentIndex];
    state.isAnimating = true;

    const knownSet = new Set(state.progress.knownIds);
    const repeatSet = new Set(state.progress.repeatIds);
    let exitClass = "is-exiting-up";

    if (action === "known") {
      knownSet.add(card.id);
      repeatSet.delete(card.id);
      state.progress.totalSolved += 1;
      state.progress.streak += 1;
      state.sessionStats.known += 1;
      exitClass = "is-exiting-right";
    } else if (action === "repeat") {
      repeatSet.add(card.id);
      knownSet.delete(card.id);
      state.progress.streak = 0;
      state.sessionStats.repeat += 1;
      const reinsertAt = Math.min(state.currentIndex + 3, state.queue.length);
      state.queue.splice(reinsertAt, 0, card);
      exitClass = "is-exiting-left";
    } else if (action === "skip") {
      state.sessionStats.skipped += 1;
      state.queue.push(card);
      exitClass = "is-exiting-up";
    }

    state.progress.knownIds = Array.from(knownSet);
    state.progress.repeatIds = Array.from(repeatSet);
    saveProgress();
    updateStatsUI();

    els.cardStage.classList.add(exitClass);
    setTimeout(() => {
      state.currentIndex += 1;
      state.isAnimating = false;
      renderCurrentCard();
    }, 220);
  }

  function showSummary() {
    els.progressFill.style.width = "100%";
    els.progressTrack.setAttribute("aria-valuenow", "100");

    els.summarySubtitle.textContent = `${state.activeDeck?.title || "Set"} tamamlandı.`;
    els.sumKnown.textContent = String(state.sessionStats.known);
    els.sumRepeat.textContent = String(state.sessionStats.repeat);
    els.sumSkipped.textContent = String(state.sessionStats.skipped);

    const hasRepeat = state.activeDeck?.cards.some((c) =>
      state.progress.repeatIds.includes(c.id)
    );
    els.btnRetryRepeat.hidden = !hasRepeat;

    switchView("summary");
    renderDashboard();
  }

  function updateStatsUI() {
    els.statTotalSolved.textContent = String(state.progress.totalSolved);
    els.statReviewCount.textContent = String(state.progress.repeatIds.length);
    els.statStreak.textContent = String(state.progress.streak);
  }

  function toggleFocusMode() {
    state.focusMode = !state.focusMode;
    els.body.classList.toggle("focus-mode", state.focusMode);
    els.btnFocusMode.setAttribute("aria-pressed", String(state.focusMode));
  }

  function resetProgress() {
    if (!confirm("Tüm yerel çalışma ilerlemen sıfırlansın mı?")) return;
    state.progress = { knownIds: [], repeatIds: [], totalSolved: 0, streak: 0 };
    saveProgress();
    renderDashboard();
    showToast("İlerleme sıfırlandı.", "warn");
  }

  function showToast(message, type = "info") {
    const el = document.createElement("div");
    el.className = `toast toast--${type}`;
    el.textContent = message;
    els.toastContainer.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function bindEvents() {
    els.btnHome.addEventListener("click", () => {
      renderDashboard();
      switchView("dashboard");
    });

    els.btnBackDashboard.addEventListener("click", () => {
      renderDashboard();
      switchView("dashboard");
    });

    els.btnSummaryHome.addEventListener("click", () => {
      renderDashboard();
      switchView("dashboard");
    });

    els.btnSummaryRestart.addEventListener("click", () => {
      if (state.activeDeck) startDeck(state.activeDeck);
    });

    els.btnRetryRepeat.addEventListener("click", () => {
      if (state.activeDeck) startDeck(state.activeDeck, "review");
    });

    els.modeChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        els.modeChips.forEach((c) => c.classList.remove("is-selected"));
        chip.classList.add("is-selected");
        state.selectedMode = chip.dataset.mode || "all";
        renderDashboard();
      });
    });

    els.inputJsonFile.addEventListener("change", handleLocalJsonUpload);
    els.btnFocusMode.addEventListener("click", toggleFocusMode);
    els.btnResetProgress.addEventListener("click", resetProgress);

    els.btnShortcuts.addEventListener("click", () => (els.modalShortcuts.hidden = false));
    els.btnCloseModal.addEventListener("click", () => (els.modalShortcuts.hidden = true));
    els.modalShortcuts.addEventListener("click", (e) => {
      if (e.target === els.modalShortcuts) els.modalShortcuts.hidden = true;
    });

    els.flashcard.addEventListener("click", (e) => {
      if (e.target.closest("#btn-hint-toggle")) return;
      toggleFlip();
    });

    els.btnHintToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      els.cardHintBox.hidden = !els.cardHintBox.hidden;
    });

    els.btnReveal.addEventListener("click", () => toggleFlip(true));
    els.btnRepeat.addEventListener("click", () => handleDecision("repeat"));
    els.btnSkip.addEventListener("click", () => handleDecision("skip"));
    els.btnKnown.addEventListener("click", () => handleDecision("known"));

    document.addEventListener("keydown", (e) => {
      if (!els.modalShortcuts.hidden) {
        if (e.key === "Escape") els.modalShortcuts.hidden = true;
        return;
      }

      if (e.key.toLowerCase() === "f" && !e.ctrlKey && !e.metaKey) {
        toggleFocusMode();
        return;
      }

      if (els.viewStudy.hidden) return;

      if (e.key === "Escape") {
        renderDashboard();
        switchView("dashboard");
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        toggleFlip();
        return;
      }

      if (!els.decisionGroup.hidden) {
        if (e.key === "1") handleDecision("repeat");
        else if (e.key === "2") handleDecision("skip");
        else if (e.key === "3") handleDecision("known");
      }

      if (!els.mcqCard.hidden && !state.mcqAnswered) {
        const idx = ["a", "b", "c", "d", "e"].indexOf(e.key.toLowerCase());
        const card = state.queue[state.currentIndex];
        if (idx !== -1 && card?.secenekler?.[idx]) {
          handleMcqChoice(idx, card);
        }
      }
    });
  }

  loadProgress();
  bindEvents();
  loadDecks();
})();
