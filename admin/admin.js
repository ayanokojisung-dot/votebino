(function () {
  'use strict';

  var Store = window.ParrainageStore;
  var esc = Store.escapeHtml;
  var state = Store.readState();
  var inspectIndex = state.currentGameIndex;
  var toastTimer = null;
  var fallbackImages = [
    './assets/images/duo_orange_fallback_1797385810862.jpg',
    './assets/images/duo_violet_fallback_1797385811864.jpg',
    './assets/images/duo_gold_fallback_1797385814065.jpg',
    './assets/images/duo_crimson_fallback_1797385812822.jpg',
  ];

  function showToast(message) {
    var toast = document.getElementById('admin-toast');
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.hidden = true;
    }, 2400);
  }

  function statusLabel(status) {
    return {
      waiting: 'En attente',
      open: 'Vote ouvert',
      closed: 'Vote fermé',
      revealed: 'Résultats révélés',
    }[status] || 'À venir';
  }

  function countdown(game) {
    if (game.status !== 'open' || !game.endsAt) return '—';
    var seconds = Math.max(0, Math.ceil((game.endsAt - Date.now()) / 1000));
    return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' +
      String(seconds % 60).padStart(2, '0');
  }

  function renderProgress() {
    var currentIndex = state.currentGameIndex;
    document.getElementById('admin-progress').innerHTML = Store.GAMES.map(function (definition, index) {
      var game = state.games[index];
      var className = 'admin-game-step';
      if (game.status === 'revealed') className += ' is-complete';
      else if (index === currentIndex) className += ' is-current';
      return '<div class="' + className + '"><span>' + (index + 1) + '</span><div><strong>' +
        esc(definition.title) + '</strong><small>' + esc(statusLabel(game.status)) +
        '</small></div></div>';
    }).join('');
  }

  function renderAction(game) {
    var button = document.getElementById('admin-action');
    if (state.finished) {
      button.hidden = true;
      return;
    }
    button.hidden = false;
    var labels = {
      waiting: 'Lancer le vote',
      open: 'Clôturer maintenant',
      closed: 'Révéler les résultats',
      revealed: state.currentGameIndex === Store.GAMES.length - 1
        ? 'Terminer la soirée'
        : 'Lancer le jeu suivant',
    };
    button.textContent = labels[game.status];
  }

  function renderCandidateManagement(definition, game) {
    var section = document.getElementById('admin-candidate-management');
    var enabled = !state.finished && game.status === 'waiting';
    section.hidden = !enabled;
    if (!enabled) return;
    var select = document.getElementById('candidate-category');
    var previousValue = select.value;
    select.innerHTML = definition.categories.map(function (category) {
      return '<option value="' + esc(category.id) + '">' + esc(category.label) + '</option>';
    }).join('');
    if (definition.categories.some(function (category) { return category.id === previousValue; })) {
      select.value = previousValue;
    }
    var candidates = definition.categories.map(function (category) {
      return '<section class="admin-candidate-category"><h3>' + esc(category.label) + '</h3>' +
        (state.candidates[category.id] || []).map(function (candidate) {
          return '<div class="admin-candidate-item"><span class="admin-candidate-number">N° ' +
            esc(candidate.number) + '</span><span class="admin-candidate-name">' +
            esc(candidate.name) + '<small>' + esc(Store.formatCandidateMeta(candidate)) +
            '</small></span><button type="button" class="btn-outline-pill admin-remove-button" data-remove-category="' +
            esc(category.id) + '" data-remove-id="' + esc(candidate.id) + '">Retirer</button></div>';
        }).join('') + '</section>';
    }).join('');
    document.getElementById('admin-candidate-list').innerHTML = candidates;
  }

  function renderTables(gameIndex) {
    var definition = Store.GAMES[gameIndex];
    if (!definition) {
      document.getElementById('admin-results').innerHTML = '';
      return;
    }
    var game = state.games[gameIndex];
    document.getElementById('admin-results').innerHTML = definition.categories.map(function (category) {
      var result = Store.getCategoryResults(state, gameIndex, category);
      var rows = result.rows.map(function (candidate) {
        return '<tr><td>#' + candidate.rank + '</td><td><strong>' + esc(candidate.name) +
          '</strong><small>' + esc(Store.formatCandidateMeta(candidate)) +
          '</small></td><td class="tabular-nums">' + candidate.votes.toLocaleString('fr-FR') +
          '</td><td class="tabular-nums">' + candidate.percentage + '%</td><td><div class="admin-vote-bar"><i style="width:' +
          candidate.percentage + '%"></i></div></td></tr>';
      }).join('');
      return '<section class="admin-vote-category"><h3>' + esc(category.label) +
        '</h3><div class="admin-table-scroll"><table class="admin-vote-table"><thead><tr>' +
        '<th>Rang</th><th>Candidat</th><th>Votes</th><th>Part</th><th></th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div></section>';
    }).join('');
    if (gameIndex !== state.currentGameIndex) {
      var historyTitle = document.createElement('p');
      historyTitle.className = 'admin-history-title';
      historyTitle.textContent = Store.GAMES[gameIndex].title + ' · ' + statusLabel(game.status);
      document.getElementById('admin-results').prepend(historyTitle);
    }
  }

  function renderHistorySelect() {
    var select = document.getElementById('admin-history');
    var available = Store.GAMES.map(function (definition, index) {
      return { definition: definition, index: index, status: state.games[index].status };
    }).filter(function (item) {
      return item.status === 'revealed' || item.index === state.currentGameIndex;
    });
    select.innerHTML = available.map(function (item) {
      return '<option value="' + item.index + '">' + esc(item.definition.title) +
        (item.status === 'revealed' ? ' · Révélé' : ' · En cours') + '</option>';
    }).join('');
    if (!available.some(function (item) { return item.index === inspectIndex; })) {
      inspectIndex = state.currentGameIndex;
    }
    select.value = String(inspectIndex);
  }

  function render() {
    var index = state.currentGameIndex;
    var definition = Store.GAMES[index];
    var game = state.games[index];
    var totalVotes = Store.getTotalVotes(state);
    document.getElementById('admin-header-votes').textContent =
      totalVotes.toLocaleString('fr-FR') + ' votes';
    renderProgress();
    if (!definition || state.finished) {
      document.getElementById('admin-game-name').textContent = 'Cérémonie terminée';
      document.getElementById('admin-status').textContent = 'Terminé';
      document.getElementById('admin-remaining').textContent = '—';
      document.getElementById('admin-total').textContent = totalVotes.toLocaleString('fr-FR');
      document.getElementById('admin-game-position').textContent = '5 sur 5';
      document.getElementById('admin-candidate-management').hidden = true;
      renderAction({ status: 'revealed' });
    } else {
      document.getElementById('admin-game-name').textContent = definition.title;
      var status = document.getElementById('admin-status');
      status.textContent = statusLabel(game.status);
      status.className = 'admin-status-pill is-' + game.status;
      document.getElementById('admin-remaining').textContent = countdown(game);
      document.getElementById('admin-total').textContent =
        Store.getGameTotal(game, definition).toLocaleString('fr-FR');
      document.getElementById('admin-game-position').textContent =
        (index + 1) + ' sur ' + Store.GAMES.length;
      renderAction(game);
      renderCandidateManagement(definition, game);
    }
    renderHistorySelect();
    renderTables(inspectIndex);
  }

  function save() {
    Store.saveState(state);
    render();
  }

  function handleAction() {
    if (state.finished) return;
    var game = state.games[state.currentGameIndex];
    if (!game) return;
    if (game.status === 'waiting') {
      game.status = 'open';
      game.endsAt = Date.now() + Store.VOTE_DURATION_SECONDS * 1000;
      state.lastSimulatedAt = 0;
      showToast('Le vote est ouvert');
    } else if (game.status === 'open') {
      game.status = 'closed';
      showToast('Vote clôturé');
    } else if (game.status === 'closed') {
      game.status = 'revealed';
      game.revealedAt = Date.now();
      inspectIndex = state.currentGameIndex;
      showToast('Résultats révélés');
    } else if (game.status === 'revealed' && state.currentGameIndex < Store.GAMES.length - 1) {
      state.currentGameIndex += 1;
      inspectIndex = state.currentGameIndex;
      showToast('Jeu suivant lancé');
    } else if (game.status === 'revealed') {
      state.finished = true;
      showToast('La soirée est terminée');
    }
    save();
  }

  function addCandidate(event) {
    event.preventDefault();
    var game = state.games[state.currentGameIndex];
    if (!game || game.status !== 'waiting') return;
    var categoryId = document.getElementById('candidate-category').value;
    var candidates = state.candidates[categoryId];
    if (!candidates) return;
    var name = document.getElementById('candidate-name').value.trim();
    var number = document.getElementById('candidate-number').value.trim();
    var major = document.getElementById('candidate-major').value.trim();
    var imageUrl = document.getElementById('candidate-photo').value.trim();
    var duplicate = candidates.some(function (candidate) {
      return candidate.number === number || candidate.name.toLocaleLowerCase() === name.toLocaleLowerCase();
    });
    if (duplicate) {
      showToast('Ce numéro ou ce nom existe déjà dans cette catégorie');
      return;
    }
    var themeIndex = candidates.length % 5;
    var themeClasses = ['card-theme-orange', 'card-theme-violet', 'card-theme-gold', 'card-theme-crimson', 'card-theme-navy'];
    var accents = ['#6E1020', '#4B0B17', '#B68932', '#8D1B2A', '#2A1216'];
    candidates.push({
      id: categoryId + '-' + Date.now(),
      number: number,
      name: name,
      title: name,
      major: major,
      level: '',
      rankBadge: major,
      themeClass: themeClasses[themeIndex],
      accentHex: accents[themeIndex],
      icon: 'person',
      imageUrl: Store.resolvePhotoUrl(imageUrl, themeIndex),
      fallbackImageUrl: fallbackImages[themeIndex % fallbackImages.length],
      imageAlt: 'Portrait de ' + name,
    });
    game.votes[categoryId] = game.votes[categoryId] || {};
    game.userVotes[categoryId] = game.userVotes[categoryId] || null;
    document.getElementById('admin-candidate-form').reset();
    save();
    showToast('Candidat ajouté');
  }

  function removeCandidate(event) {
    var button = event.target.closest('[data-remove-id]');
    if (!button) return;
    var game = state.games[state.currentGameIndex];
    if (!game || game.status !== 'waiting') return;
    var categoryId = button.getAttribute('data-remove-category');
    var candidateId = button.getAttribute('data-remove-id');
    state.candidates[categoryId] = state.candidates[categoryId].filter(function (candidate) {
      return candidate.id !== candidateId;
    });
    delete game.votes[categoryId][candidateId];
    save();
    showToast('Candidat retiré');
  }

  function sync() {
    state = Store.readState();
    if (state.currentGameIndex !== inspectIndex && state.currentGameIndex > inspectIndex) {
      inspectIndex = state.currentGameIndex;
    }
    var game = state.games[state.currentGameIndex];
    if (game && game.status === 'open') {
      var now = Date.now();
      if (game.endsAt && now >= game.endsAt) {
        game.status = 'closed';
        Store.saveState(state);
      } else if (now - Number(state.lastSimulatedAt || 0) >= 2000) {
        var definition = Store.GAMES[state.currentGameIndex];
        var category = definition.categories[Math.floor(Math.random() * definition.categories.length)];
        var candidates = state.candidates[category.id] || [];
        if (candidates.length) {
          var candidate = candidates[Math.floor(Math.random() * candidates.length)];
          game.votes[category.id][candidate.id] = (Number(game.votes[category.id][candidate.id]) || 0) + 1;
          state.lastSimulatedAt = now;
          Store.saveState(state);
        }
      }
    }
    render();
  }

  function refreshFromDatabase() {
    Store.syncFromDatabase(state).then(function (updatedState) {
      if (updatedState) {
        state = updatedState;
        render();
      }
    });
  }

  function init() {
    document.getElementById('admin-action').addEventListener('click', handleAction);
    document.getElementById('admin-reset').addEventListener('click', function () {
      state = Store.reset();
      inspectIndex = 0;
      refreshFromDatabase();
      showToast('Démo réinitialisée');
      render();
    });
    document.getElementById('admin-history').addEventListener('change', function (event) {
      inspectIndex = Number(event.target.value);
      render();
    });
    document.getElementById('admin-candidate-form').addEventListener('submit', addCandidate);
    document.getElementById('admin-candidate-list').addEventListener('click', removeCandidate);
    window.addEventListener('storage', function (event) {
      if (!event.key || event.key === Store.STORAGE_KEY) sync();
    });
    window.setInterval(sync, 1000);
    window.setInterval(refreshFromDatabase, 15000);
    render();
    refreshFromDatabase();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
