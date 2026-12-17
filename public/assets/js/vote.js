(function () {
  'use strict';

  var Store = window.ParrainageStore;
  var esc = Store.escapeHtml;

  var voterState = Store.readVoterState();
  var dbData = { totalVotes: 0, categories: [] };
  var selectedCategoryId = null;
  var activeNav = 'explorer';
  var isLoading = true;
  var loadError = '';
  var submittingCategoryId = null;
  var toastTimer = null;

  function showToast(message) {
    var toast = document.getElementById('toast-banner');
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.hidden = true;
    }, 3000);
  }

  function currentCategory() {
    if (!dbData.categories.length) return null;
    var found = dbData.categories.find(function (cat) {
      return cat.id === selectedCategoryId;
    });
    if (!found) {
      found = dbData.categories[0];
      selectedCategoryId = found.id;
    }
    return found;
  }

  function votedCount() {
    return dbData.categories.filter(function (cat) {
      return Boolean(voterState.userVotes[String(cat.id)]);
    }).length;
  }

  function remainingOpenCount() {
    return dbData.categories.filter(function (cat) {
      return cat.votesOpen && !voterState.userVotes[String(cat.id)];
    }).length;
  }

  function renderTabs() {
    var progress = document.getElementById('game-progress');
    var tabs = document.getElementById('category-tabs');
    if (!progress || !tabs) return;

    if (!dbData.categories.length) {
      progress.innerHTML = '';
      tabs.innerHTML = '';
      return;
    }

    var openCount = dbData.categories.filter(function (c) { return c.votesOpen; }).length;
    progress.innerHTML =
      '<p class="game-progress-caption">' +
      votedCount() + ' / ' + dbData.categories.length + ' concours votés · ' +
      openCount + ' ouvert' + (openCount > 1 ? 's' : '') +
      '</p>';

    tabs.innerHTML = dbData.categories.map(function (cat, index) {
      var isSelected = cat.id === selectedCategoryId;
      var hasVoted = Boolean(voterState.userVotes[String(cat.id)]);
      var className = 'game-tab-btn';
      if (isSelected) className += ' is-selected';
      if (cat.votesOpen) className += ' is-current';
      if (hasVoted) className += ' is-complete';
      var icon = !cat.votesOpen
        ? '<span class="material-symbols-outlined" aria-hidden="true">lock</span>'
        : hasVoted
          ? '<span class="material-symbols-outlined" aria-hidden="true">check_circle</span>'
          : '';
      return (
        '<button type="button" class="' + className + '" data-category-id="' + cat.id + '">' +
        '<span class="game-tab-number">' + (index + 1) + '</span>' +
        '<span>' + esc(cat.title) + '</span>' + icon + '</button>'
      );
    }).join('');
  }

  function renderCandidateCard(candidate, category) {
    var votedId = voterState.userVotes[String(category.id)];
    var isSelected = Number(votedId) === candidate.id;
    var alreadyVoted = Boolean(votedId);
    var isBusy = submittingCategoryId === category.id;
    var disabled = !category.votesOpen || alreadyVoted || isBusy;

    var cardClass = 'candidate-card ' + esc(candidate.themeClass || 'card-theme-orange');
    if (disabled && category.votesOpen && !isSelected) {
      cardClass += ' candidate-card-dimmed';
    }
    if (!category.votesOpen) {
      cardClass += ' candidate-card-locked';
    }

    var buttonLabel = 'Voter maintenant';
    if (!category.votesOpen) {
      buttonLabel = 'Vote fermé';
    } else if (isBusy) {
      buttonLabel = 'Enregistrement…';
    } else if (isSelected) {
      buttonLabel = 'Ton vote ✓';
    } else if (alreadyVoted) {
      buttonLabel = 'Vote enregistré';
    }

    var metaText = Store.formatCandidateMeta(candidate);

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
      (isSelected ? '<span class="vote-mark">Ton vote</span>' : '') +
      (!category.votesOpen && candidate.votes !== null
        ? '<span class="candidate-votes">' + candidate.votes.toLocaleString('fr-FR') + ' votes</span>'
        : '<span class="candidate-rank">N° ' + esc(candidate.number) + '</span>') +
      '</div><span class="material-symbols-outlined candidate-badge-icon" aria-hidden="true">' +
      (isSelected ? 'how_to_vote' : 'person') + '</span></header>' +
      '<div class="candidate-card-footer"><div>' +
      '<h2 class="candidate-title">' + esc(candidate.name) + '</h2>' +
      (metaText ? '<p class="candidate-major">' + esc(metaText) + '</p>' : '') +
      '</div><footer>' +
      '<button type="button" data-vote-category="' + category.id + '" data-vote-id="' +
      candidate.id + '" class="vote-btn' + (isSelected ? ' is-voted' : '') + '"' +
      (disabled ? ' disabled' : '') + '>' + esc(buttonLabel) + '</button>' +
      '</footer></div></article>'
    );
  }

  function renderPodiumCategory(category) {
    var result = Store.getCategoryResults(category);
    var topThree = result.rows.slice(0, 3);
    if (!topThree.length) return '';

    var podium = topThree.map(function (candidate, rank) {
      var position = rank + 1;
      var meta = Store.formatCandidateMeta(candidate);
      return '<article class="result-podium-card result-rank-' + position + '">' +
        '<div class="result-photo-wrap"><img src="' + esc(candidate.imageUrl) + '" alt="' +
        esc(candidate.name) + '" referrerpolicy="no-referrer" data-fallback="' +
        esc(candidate.fallbackImageUrl || '') + '" class="js-db-img" /><span class="result-rank-badge">#' + position + '</span>' +
        (position === 1 ? '<span class="material-symbols-outlined result-crown">workspace_premium</span>' : '') +
        '</div><h3>' + esc(candidate.name) + '</h3>' +
        (meta ? '<p>' + esc(meta) + '</p>' : '') +
        '<strong>' + candidate.votes.toLocaleString('fr-FR') +
        ' votes · ' + candidate.percentage + '%</strong></article>';
    }).join('');

    var rows = result.rows.map(function (candidate) {
      var meta = Store.formatCandidateMeta(candidate);
      return '<div class="result-row"><span class="result-row-rank">#' + candidate.rank + '</span>' +
        '<span class="result-row-name">' + esc(candidate.name) +
        (meta ? '<small>' + esc(meta) + '</small>' : '') +
        '</span><span class="result-row-score">' +
        candidate.votes.toLocaleString('fr-FR') + ' · ' + candidate.percentage + '%</span>' +
        '<span class="result-bar"><i style="width:' + candidate.percentage + '%"></i></span></div>';
    }).join('');

    return '<section class="results-category"><h2>' + esc(category.title) + '</h2>' +
      '<div class="result-podium">' + podium + '</div>' +
      '<div class="results-ranking"><h3>Classement complet</h3>' + rows + '</div></section>';
  }

  function renderStatusMessage(title, text, icon) {
    return '<section class="game-status-panel"><span class="material-symbols-outlined">' +
      icon + '</span><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p></section>';
  }

  function renderExplorer() {
    if (isLoading) {
      return renderStatusMessage('Chargement des concours…', 'Récupération des candidats depuis la base de données.', 'hourglass_top');
    }
    if (loadError) {
      return renderStatusMessage('Connexion au serveur requise', loadError, 'cloud_off');
    }
    var category = currentCategory();
    if (!category) {
      return renderStatusMessage('Aucun concours disponible', 'Aucune catégorie n’a été trouvée en base de données.', 'info');
    }

    var banner = '';
    if (votedCount() > 0) {
      var remaining = remainingOpenCount();
      banner = '<div class="vote-countdown-panel">' +
        '<span class="material-symbols-outlined">verified</span>' +
        '<div><span>Participation enregistrée</span><strong>' + votedCount() + ' vote' + (votedCount() > 1 ? 's' : '') + ' validé' + (votedCount() > 1 ? 's' : '') + '</strong></div>' +
        '<p>' + (remaining > 0 ? 'Il reste ' + remaining + ' concours ouvert(s) — ' : 'Tous les votes ouverts sont complétés · ') +
        '<a href="./merci.html" style="color: inherit; font-weight: 700; text-decoration: underline;">Voir la confirmation</a></p></div>';
    }

    if (!category.votesOpen && category.candidates.some(function (c) { return c.votes !== null; })) {
      return banner + '<div class="game-results"><div class="game-results-heading">' +
        '<span class="material-symbols-outlined">emoji_events</span><div><p>Concours clôturé · Résultats officiels</p>' +
        '<h2>' + esc(category.title) + '</h2></div></div>' +
        '<div class="results-categories">' + renderPodiumCategory(category) + '</div></div>';
    }

    if (!category.candidates.length) {
      return banner + renderStatusMessage(
        'Aucun candidat pour le moment',
        'Les organisateurs n’ont pas encore activé de candidat dans « ' + category.title + ' ».',
        'person_search'
      );
    }

    var cards = category.candidates.map(function (candidate) {
      return renderCandidateCard(candidate, category);
    }).join('');

    return banner +
      '<div class="candidate-groups"><section class="candidate-group"><div class="candidate-group-heading">' +
      '<h2 class="panel-title">' + esc(category.title) + '</h2>' +
      '<span class="panel-subtitle">' + category.candidates.length + ' candidat' + (category.candidates.length > 1 ? 's' : '') + '</span></div>' +
      '<div class="cards-grid">' + cards + '</div></section></div>';
  }

  function renderLeaderboard() {
    if (isLoading) {
      return renderStatusMessage('Chargement du classement…', 'Veuillez patienter.', 'hourglass_top');
    }
    var closedWithResults = dbData.categories.filter(function (cat) {
      return !cat.votesOpen && cat.candidates.length > 0;
    });

    if (!closedWithResults.length) {
      return renderStatusMessage(
        'Les résultats arrivent à la clôture',
        'Tant qu’un concours est ouvert, les scores détaillés restent masqués pour préserver l’équité du vote.',
        'leaderboard'
      );
    }

    return closedWithResults.map(function (cat) {
      var results = Store.getCategoryResults(cat);
      return '<section class="leaderboard-game"><h2>' + esc(cat.title) + '</h2>' +
        '<div class="leaderboard-category">' +
        results.rows.map(function (candidate) {
          return '<div class="leaderboard-result"><span>#' + candidate.rank + '</span>' +
            '<strong>' + esc(candidate.name) + '</strong><span>' +
            candidate.votes.toLocaleString('fr-FR') + ' votes · ' + candidate.percentage +
            '%</span></div>';
        }).join('') + '</div></section>';
    }).join('');
  }

  function renderLiveOverview() {
    if (!dbData.categories.length) {
      return renderStatusMessage('En direct', 'Aucun concours disponible.', 'notifications');
    }
    return '<div class="leaderboard-game"><h2>État des 5 concours en direct</h2><div class="leaderboard-category">' +
      dbData.categories.map(function (cat, idx) {
        return '<div class="leaderboard-result"><span>#' + (idx + 1) + '</span>' +
          '<strong>' + esc(cat.title) + '</strong><span>' +
          (cat.votesOpen ? 'Vote ouvert' : 'Vote clôturé') + ' · ' + cat.candidates.length + ' candidats</span></div>';
      }).join('') + '</div></div>';
  }

  function renderMyVotes() {
    var list = [];
    dbData.categories.forEach(function (cat) {
      var votedId = voterState.userVotes[String(cat.id)];
      if (!votedId) return;
      var cand = cat.candidates.find(function (c) { return c.id === Number(votedId); });
      if (cand) {
        list.push({ category: cat, candidate: cand });
      }
    });

    if (!list.length) {
      return renderStatusMessage('Aucun vote enregistré ici', 'Sélectionnez un candidat dans « Explorer » pour voter.', 'favorite');
    }

    return '<div class="leaderboard-game"><h2>Vos choix sur cet appareil</h2><div class="leaderboard-category">' +
      list.map(function (item) {
        return '<div class="leaderboard-result"><span>✓</span>' +
          '<strong>' + esc(item.candidate.name) + '</strong><span>' + esc(item.category.title) + '</span></div>';
      }).join('') + '</div></div>';
  }

  function renderSecondaryPage() {
    if (activeNav === 'classement') return renderLeaderboard();
    if (activeNav === 'direct') return renderLiveOverview();
    if (activeNav === 'favoris') return renderMyVotes();
    return renderStatusMessage(
      'Votre participation',
      votedCount() + ' concours voté(s) sur ' + dbData.categories.length + ' depuis cet appareil.',
      'person'
    );
  }

  function render() {
    var totalStr = dbData.totalVotes.toLocaleString('fr-FR');
    var desktopTotal = document.getElementById('desktop-total-votes');
    var mobileTotal = document.getElementById('mobile-total-votes');
    if (desktopTotal) desktopTotal.textContent = totalStr + ' vote' + (dbData.totalVotes > 1 ? 's' : '');
    if (mobileTotal) mobileTotal.textContent = totalStr;

    var closedBanner = document.getElementById('voting-closed-banner');
    if (closedBanner) {
      var allClosed = dbData.categories.length > 0 && dbData.categories.every(function (cat) { return !cat.votesOpen; });
      closedBanner.hidden = !allClosed;
    }

    var title = document.getElementById('desktop-section-title');
    var subtitle = document.getElementById('desktop-section-subtitle');
    var mobileTitle = document.getElementById('mobile-section-title');
    if (activeNav === 'classement') {
      if (title) title.innerHTML = 'Classement<br />des concours';
      if (subtitle) subtitle.textContent = 'Résultats officiels des concours clôturés.';
      if (mobileTitle) mobileTitle.innerHTML = 'Classement<br />des concours';
    } else {
      if (title) title.innerHTML = 'Soirée de<br />Parrainage';
      if (subtitle) subtitle.textContent = 'Choisissez votre candidat favori pour chacun des 5 concours de la soirée.';
      if (mobileTitle) mobileTitle.innerHTML = 'Soirée de<br />Parrainage';
    }

    renderTabs();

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

  function refreshData() {
    return Store.fetchDatabaseData()
      .then(function (data) {
        dbData = data;
        isLoading = false;
        loadError = '';
        render();
      })
      .catch(function (err) {
        isLoading = false;
        loadError = err && err.message ? err.message : 'Impossible de contacter le serveur PHP.';
        render();
      });
  }

  function handleVoteClick(categoryId, candidateId) {
    var catId = Number(categoryId);
    var candId = Number(candidateId);
    var category = dbData.categories.find(function (c) { return c.id === catId; });
    if (!category || !category.votesOpen) {
      showToast('Les votes sont fermés pour cette catégorie.');
      return;
    }
    if (voterState.userVotes[String(catId)]) {
      showToast('Vous avez déjà voté dans cette catégorie.');
      return;
    }
    if (submittingCategoryId !== null) return;

    submittingCategoryId = catId;
    render();

    Store.submitVote(catId, candId)
      .then(function (payload) {
        voterState.userVotes[String(catId)] = candId;
        Store.saveVoterState(voterState);
        submittingCategoryId = null;
        showToast(payload.message || 'Vote enregistré avec succès.');
        return refreshData().then(function () {
          if (remainingOpenCount() === 0 && payload.redirect) {
            window.setTimeout(function () {
              window.location.href = payload.redirect;
            }, 900);
          }
        });
      })
      .catch(function (err) {
        submittingCategoryId = null;
        showToast(err && err.message ? err.message : 'Impossible d’enregistrer le vote.');
        render();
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
      var button = event.target.closest('[data-category-id]');
      if (!button) return;
      selectedCategoryId = Number(button.getAttribute('data-category-id'));
      activeNav = 'explorer';
      render();
    });
    document.getElementById('main-content').addEventListener('click', function (event) {
      var button = event.target.closest('[data-vote-id]');
      if (!button || button.disabled) return;
      handleVoteClick(button.getAttribute('data-vote-category'), button.getAttribute('data-vote-id'));
    });

    render();
    refreshData();
    window.setInterval(refreshData, 10000);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
