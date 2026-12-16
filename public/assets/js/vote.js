(function () {
  'use strict';

  var Store = window.ParrainageStore;
  var esc = Store.escapeHtml;
  var state = Store.readState();
  var viewGameIndex = state.currentGameIndex;
  var activeNav = 'explorer';
  var toastTimer = null;
  var revealTimers = {};

  function gameDefinition(index) {
    return Store.GAMES[index];
  }

  function currentGame() {
    return state.games[state.currentGameIndex] || null;
  }

  function gameStatusLabel(status) {
    return {
      waiting: 'En attente',
      open: 'Vote ouvert',
      closed: 'Vote fermé',
      revealed: 'Résultats révélés',
    }[status] || 'À venir';
  }

  function showToast(message) {
    var toast = document.getElementById('toast-banner');
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.hidden = true;
    }, 2400);
  }

  function getCountdown(endsAt) {
    var seconds = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
    var minutes = Math.floor(seconds / 60);
    return String(minutes).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  }

  function renderProgress() {
    var progress = document.getElementById('game-progress');
    var tabs = document.getElementById('category-tabs');
    var items = Store.GAMES.map(function (definition, index) {
      var game = state.games[index];
      var done = game.status === 'revealed';
      var current = index === state.currentGameIndex && game.status !== 'revealed' && !state.finished;
      var locked = !done && !current;
      var selected = index === viewGameIndex;
      var className = 'game-tab-btn';
      if (done) className += ' is-complete';
      if (current) className += ' is-current';
      if (selected) className += ' is-selected';
      if (locked) className += ' is-locked';
      var lock = locked ? '<span class="material-symbols-outlined" aria-hidden="true">lock</span>' : '';
      return (
        '<button type="button" class="' + className + '" data-game-index="' + index + '"' +
        (locked ? ' disabled aria-disabled="true"' : '') + '>' +
        '<span class="game-tab-number">' + (index + 1) + '</span>' +
        '<span>' + esc(definition.title) + '</span>' + lock + '</button>'
      );
    }).join('');
    progress.innerHTML =
      '<p class="game-progress-caption">' +
      (state.finished || state.currentGameIndex >= Store.GAMES.length
        ? 'Tous les jeux sont terminés'
        : 'Jeu ' + (state.currentGameIndex + 1) + ' sur ' + Store.GAMES.length + ' : ' +
          esc(gameDefinition(state.currentGameIndex).title)) +
      '</p>';
    tabs.innerHTML = items;
  }

  function renderCandidateCard(candidate, game, category, isLocked) {
    var selected = game.userVotes[category.id] === candidate.id;
    var alreadyVoted = Boolean(game.userVotes[category.id]);
    var disabled = isLocked || game.status !== 'open' || (alreadyVoted && !selected);
    var cardClass = 'candidate-card ' + esc(candidate.themeClass || 'card-theme-orange');
    if (game.status === 'waiting') cardClass += ' candidate-card-blurred';
    if (disabled && game.status === 'open' && !selected) cardClass += ' candidate-card-dimmed';
    if (isLocked) cardClass += ' candidate-card-locked';
    return (
      '<article class="' + cardClass + '">' +
      '<img src="' + esc(candidate.imageUrl) + '" alt="' + esc(candidate.imageAlt || candidate.name) +
      '" referrerpolicy="no-referrer" class="candidate-card-img" data-fallback="' +
      esc(candidate.fallbackImageUrl || '') + '" />' +
      '<div class="candidate-card-fallback" hidden></div>' +
      '<div class="candidate-card-tint" style="background-color:' +
      esc(candidate.accentHex || '#6E1020') + ';"></div>' +
      '<div class="candidate-card-scrim"></div>' +
      '<header class="candidate-card-header"><div class="candidate-stats">' +
      (selected ? '<span class="vote-mark">Ton vote</span>' : '') +
      (game.status === 'revealed'
        ? '<span class="candidate-votes">' + Number(candidate.votes || 0).toLocaleString('fr-FR') + ' votes</span>'
        : '<span class="candidate-rank">N° ' + esc(candidate.number) + '</span>') +
      '</div><span class="material-symbols-outlined candidate-badge-icon" aria-hidden="true">' +
      (selected ? 'how_to_vote' : 'person') + '</span></header>' +
      '<div class="candidate-card-footer"><div>' +
      '<h2 class="candidate-title">' + esc(candidate.name || candidate.title) + '</h2>' +
      '<p class="candidate-major">' + esc(Store.formatCandidateMeta(candidate)) + '</p>' +
      '</div><footer>' +
      (game.status === 'open'
        ? '<button type="button" data-vote-category="' + esc(category.id) + '" data-vote-id="' +
          esc(candidate.id) + '" class="vote-btn' + (selected ? ' is-voted' : '') + '"' +
          (disabled ? ' disabled' : '') + '>' +
          (selected ? 'Ton vote ✓' : alreadyVoted ? 'Vote enregistré' : 'Voter maintenant') + '</button>'
        : game.status === 'waiting'
          ? '<button type="button" class="vote-btn" disabled>À venir</button>'
          : '<button type="button" class="vote-btn" disabled>Vote fermé</button>') +
      '</footer></div></article>'
    );
  }

  function renderCandidateGroups(index, locked) {
    var definition = gameDefinition(index);
    var game = state.games[index];
    return '<div class="candidate-groups">' + definition.categories.map(function (category) {
      var candidates = state.candidates[category.id] || [];
      if (definition.categories.length > 1 && candidates.length === 0) return '';
      var items = candidates.map(function (candidate) {
        return renderCandidateCard(candidate, game, category, locked);
      }).join('');
      return '<section class="candidate-group"><div class="candidate-group-heading">' +
        '<h2 class="panel-title">' + esc(category.label) + '</h2>' +
        '<span class="panel-subtitle">' + candidates.length + ' candidats</span></div>' +
        '<div class="cards-grid">' + items + '</div></section>';
    }).join('') + '</div>';
  }

  function renderStatusMessage(title, text, icon) {
    return '<section class="game-status-panel"><span class="material-symbols-outlined">' +
      icon + '</span><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p></section>';
  }

  function renderSuspense(index) {
    var key = String(index);
    if (!revealTimers[key]) {
      var revealedAt = state.games[index].revealedAt || Date.now();
      var remaining = Math.max(0, 3000 - (Date.now() - revealedAt));
      revealTimers[key] = true;
      window.setTimeout(function () {
        delete revealTimers[key];
        render();
      }, remaining);
    }
    return '<section class="suspense-panel"><span class="material-symbols-outlined">hourglass_top</span>' +
      '<h2>Le suspense est à son comble…</h2><p>Les résultats arrivent dans un instant.</p>' +
      '<div class="suspense-dots"><i></i><i></i><i></i></div></section>';
  }

  function renderPodiumCategory(index, category) {
    var result = Store.getCategoryResults(state, index, category);
    var topThree = result.rows.slice(0, 3);
    var winner = topThree[0];
    if (!winner) return '';
    var podium = topThree.map(function (candidate, rank) {
      var position = rank + 1;
      return '<article class="result-podium-card result-rank-' + position + '">' +
        '<div class="result-photo-wrap"><img src="' + esc(candidate.imageUrl) + '" alt="' +
        esc(candidate.name) + '" referrerpolicy="no-referrer" data-fallback="' +
        esc(candidate.fallbackImageUrl || '') + '" class="js-db-img" /><span class="result-rank-badge">#' + position + '</span>' +
        (position === 1 ? '<span class="material-symbols-outlined result-crown">workspace_premium</span>' : '') +
        '</div><h3>' + esc(candidate.name) + '</h3><p>' + esc(Store.formatCandidateMeta(candidate)) + '</p><strong>' +
        candidate.votes.toLocaleString('fr-FR') +
        ' votes · ' + candidate.percentage + '%</strong></article>';
    }).join('');
    var rows = result.rows.map(function (candidate) {
      return '<div class="result-row"><span class="result-row-rank">#' + candidate.rank + '</span>' +
        '<span class="result-row-name">' + esc(candidate.name) + '<small>' + esc(Store.formatCandidateMeta(candidate)) +
        '</small></span><span class="result-row-score">' +
        candidate.votes.toLocaleString('fr-FR') + ' · ' + candidate.percentage + '%</span>' +
        '<span class="result-bar"><i style="width:' + candidate.percentage + '%"></i></span></div>';
    }).join('');
    return '<section class="results-category"><h2>' + esc(category.label) + '</h2>' +
      '<div class="result-podium">' + podium + '</div>' +
      '<div class="results-ranking"><h3>Classement complet</h3>' + rows + '</div></section>';
  }

  function renderGameResults(index) {
    var definition = gameDefinition(index);
    var suspense = state.games[index].revealedAt &&
      Date.now() - state.games[index].revealedAt < 3000 ? renderSuspense(index) : '';
    if (suspense) return suspense;
    return '<div class="game-results"><div class="game-results-heading">' +
      '<span class="material-symbols-outlined">emoji_events</span><div><p>Résultats révélés</p>' +
      '<h2>' + esc(definition.title) + '</h2></div></div>' +
      '<div class="results-categories' + (definition.categories.length > 1 ? ' is-dual' : '') + '">' +
      definition.categories.map(function (category) {
        return renderPodiumCategory(index, category);
      }).join('') + '</div></div>';
  }

  function renderCeremony() {
    var winners = Store.GAMES.map(function (definition, index) {
      return definition.categories.map(function (category) {
        var result = Store.getCategoryResults(state, index, category);
        var winner = result.rows[0];
        if (!winner) return '';
        return '<article class="ceremony-winner"><div class="ceremony-photo">' +
          '<img src="' + esc(winner.imageUrl) + '" alt="' + esc(winner.name) +
          '" referrerpolicy="no-referrer" data-fallback="' + esc(winner.fallbackImageUrl || '') + '" class="js-db-img" />' +
          '<span class="material-symbols-outlined">workspace_premium</span></div>' +
          '<div><span>' + esc(category.label) + '</span><h3>' + esc(winner.name) + '</h3>' +
          '<p>' + esc(definition.title) + '</p></div></article>';
      }).join('');
    }).join('');
    return '<section class="ceremony-screen"><div class="ceremony-heading">' +
      '<span class="material-symbols-outlined">celebration</span>' +
      '<p>La soirée de Parrainage 2026</p><h2>Cérémonie</h2>' +
      '<span class="ceremony-divider"></span><p>Voici les gagnants de nos cinq jeux</p></div>' +
      '<div class="ceremony-grid">' + winners + '</div></section>';
  }

  function renderExplorer() {
    if (state.finished || state.currentGameIndex >= Store.GAMES.length) {
      return renderCeremony();
    }
    var lastGameIndex = Store.GAMES.length - 1;
    var lastGame = state.games[lastGameIndex];
    if (state.currentGameIndex === lastGameIndex && lastGame.status === 'revealed') {
      if (lastGame.revealedAt && Date.now() - lastGame.revealedAt < 3000) {
        return renderSuspense(lastGameIndex);
      }
      return renderCeremony();
    }
    var index = viewGameIndex;
    if (index < 0 || !state.games[index] || state.games[index].status !== 'revealed') {
      index = state.currentGameIndex;
      viewGameIndex = index;
    }
    var definition = gameDefinition(index);
    var game = state.games[index];
    if (game.status === 'revealed') return renderGameResults(index);
    if (index !== state.currentGameIndex) {
      viewGameIndex = state.currentGameIndex;
      return renderExplorer();
    }
    var output = '';
    if (game.status === 'waiting') {
      output += renderStatusMessage('Le prochain vote arrive bientôt', definition.title, 'hourglass_empty');
    } else if (game.status === 'open') {
      output += '<div class="vote-countdown-panel"><span class="material-symbols-outlined">timer</span>' +
        '<div><span>Le vote est ouvert</span><strong id="public-countdown">' +
        getCountdown(game.endsAt) + '</strong></div><p>Choisissez votre candidat' +
        (definition.categories.length > 1 ? ' dans chaque catégorie' : '') + '</p></div>';
    } else if (game.status === 'closed') {
      output += renderStatusMessage('Vote terminé, résultats dans un instant', definition.title, 'lock');
    }
    return output + renderCandidateGroups(index, game.status !== 'open');
  }

  function renderLeaderboard() {
    var revealed = Store.GAMES.map(function (definition, index) {
      if (state.games[index].status !== 'revealed') return '';
      return '<section class="leaderboard-game"><h2>' + esc(definition.title) + '</h2>' +
        definition.categories.map(function (category) {
          var results = Store.getCategoryResults(state, index, category);
          return '<div class="leaderboard-category"><h3>' + esc(category.label) + '</h3>' +
            results.rows.map(function (candidate) {
              return '<div class="leaderboard-result"><span>#' + candidate.rank + '</span>' +
                '<strong>' + esc(candidate.name) + '</strong><span>' +
                candidate.votes.toLocaleString('fr-FR') + ' votes · ' + candidate.percentage +
                '%</span></div>';
            }).join('') + '</div>';
        }).join('') + '</section>';
    }).join('');
    return revealed || renderStatusMessage('Les résultats arrivent bientôt', 'Le classement se complète au fil de la soirée.', 'leaderboard');
  }

  function renderSecondaryPage() {
    if (activeNav === 'classement') return renderLeaderboard();
    var titles = {
      direct: ['En direct', 'Suivez le jeu actif et son compte à rebours.'],
      favoris: ['Vos votes', 'Retrouvez ici les candidats que vous avez soutenus.'],
      profil: ['Soirée de Parrainage', 'Votre participation est enregistrée sur cet appareil.'],
    };
    var copy = titles[activeNav] || titles.direct;
    return renderStatusMessage(copy[0], copy[1], activeNav === 'favoris' ? 'favorite' : 'campaign');
  }

  function render() {
    var totalVotes = Store.getTotalVotes(state).toLocaleString('fr-FR');
    var desktopTotal = document.getElementById('desktop-total-votes');
    var mobileTotal = document.getElementById('mobile-total-votes');
    if (desktopTotal) desktopTotal.textContent = totalVotes + ' votes';
    if (mobileTotal) mobileTotal.textContent = totalVotes;
    var title = document.getElementById('desktop-section-title');
    var subtitle = document.getElementById('desktop-section-subtitle');
    if (activeNav === 'explorer' && state.currentGameIndex < Store.GAMES.length &&
        state.games[state.currentGameIndex].status !== 'revealed') {
      var definition = gameDefinition(state.currentGameIndex);
      if (title) title.innerHTML = 'Soirée de<br />Parrainage';
      if (subtitle) {
        subtitle.textContent = 'Jeu ' + (state.currentGameIndex + 1) + ' sur ' +
          Store.GAMES.length + ' : ' + definition.title;
      }
    } else if (activeNav === 'explorer') {
      if (subtitle) subtitle.textContent = 'Tous les jeux sont terminés. Voici nos gagnants.';
    } else if (activeNav === 'classement') {
      if (title) title.innerHTML = 'Classement<br />des jeux';
      if (subtitle) subtitle.textContent = 'Résultats des jeux déjà révélés.';
    }
    var mobileTitle = document.getElementById('mobile-section-title');
    if (mobileTitle && activeNav === 'classement') mobileTitle.innerHTML = 'Classement<br />des jeux';
    renderProgress();
    document.querySelectorAll('[data-nav]').forEach(function (button) {
      var selected = button.getAttribute('data-nav') === activeNav;
      button.classList.toggle('is-active', selected);
      if (selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
      var icon = button.querySelector('.material-symbols-outlined');
      if (icon) icon.classList.toggle('material-symbols-filled', selected);
    });
    document.getElementById('main-content').innerHTML =
      activeNav === 'explorer' ? renderExplorer() : renderSecondaryPage();
    document.querySelectorAll('.candidate-card-img, .js-db-img').forEach(function (image) {
      image.onerror = function () {
        var fallback = image.getAttribute('data-fallback');
        if (fallback && image.src !== new URL(fallback, window.location.href).href) {
          image.src = fallback;
        } else if (image.classList.contains('candidate-card-img')) {
          image.hidden = true;
          var parent = image.parentElement;
          var fallbackDiv = parent && parent.querySelector('.candidate-card-fallback');
          if (fallbackDiv) fallbackDiv.hidden = false;
        }
      };
    });
  }

  function save() {
    Store.saveState(state);
    render();
  }

  function registerVote(categoryId, candidateId) {
    var game = currentGame();
    if (!game || game.status !== 'open' || game.userVotes[categoryId]) return;
    if (!Store.getCandidate(state, categoryId, candidateId)) return;
    game.votes[categoryId][candidateId] = (Number(game.votes[categoryId][candidateId]) || 0) + 1;
    game.userVotes[categoryId] = candidateId;
    save();
    showToast('Ton vote est enregistré');
  }

  function sync() {
    var previousIndex = state.currentGameIndex;
    state = Store.readState();
    if (viewGameIndex === previousIndex && state.currentGameIndex !== previousIndex) {
      viewGameIndex = state.currentGameIndex;
    }
    var game = currentGame();
    if (game && game.status === 'open') {
      var now = Date.now();
      if (game.endsAt && now >= game.endsAt) {
        game.status = 'closed';
        Store.saveState(state);
      } else if (now - Number(state.lastSimulatedAt || 0) >= 2000) {
        var definition = gameDefinition(state.currentGameIndex);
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
    document.querySelectorAll('[data-nav]').forEach(function (button) {
      button.addEventListener('click', function () {
        activeNav = button.getAttribute('data-nav');
        render();
      });
    });
    document.querySelectorAll('[data-nav-target]').forEach(function (button) {
      button.addEventListener('click', function () {
        activeNav = button.getAttribute('data-nav-target');
        render();
      });
    });
    document.getElementById('category-tabs').addEventListener('click', function (event) {
      var button = event.target.closest('[data-game-index]');
      if (!button || button.disabled) return;
      viewGameIndex = Number(button.getAttribute('data-game-index'));
      activeNav = 'explorer';
      render();
    });
    document.getElementById('main-content').addEventListener('click', function (event) {
      var button = event.target.closest('[data-vote-id]');
      if (!button) return;
      registerVote(button.getAttribute('data-vote-category'), button.getAttribute('data-vote-id'));
    });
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
