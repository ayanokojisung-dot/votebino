(function (global) {
  'use strict';

  var VOTE_DURATION_SECONDS = 60;
  var STORAGE_KEY = 'parrainage2026_evening_state';
  var FALLBACKS = [
    './assets/images/duo_orange_fallback_1797385810862.jpg',
    './assets/images/duo_violet_fallback_1797385811864.jpg',
    './assets/images/duo_gold_fallback_1797385814065.jpg',
    './assets/images/duo_crimson_fallback_1797385812822.jpg',
  ];
  var THEMES = [
    ['card-theme-orange', '#6E1020'],
    ['card-theme-violet', '#4B0B17'],
    ['card-theme-gold', '#B68932'],
    ['card-theme-crimson', '#8D1B2A'],
    ['card-theme-navy', '#2A1216'],
  ];

  function resolvePhotoUrl(photoUrl, fallbackIndex) {
    var index = Number(fallbackIndex) || 0;
    var fallback = FALLBACKS[Math.abs(index) % FALLBACKS.length];
    if (typeof photoUrl !== 'string') return fallback;
    var trimmed = photoUrl.trim();
    if (!trimmed) return fallback;
    if (/^(https?:\/\/|data:|blob:|\/|\.\.?\/)/i.test(trimmed)) {
      return trimmed;
    }
    if (/^public\//i.test(trimmed)) {
      return './' + trimmed.replace(/^public\//i, '');
    }
    return './' + trimmed;
  }

  function candidate(id, number, name, major, level, photo, theme) {
    var selectedTheme = THEMES[theme % THEMES.length];
    var fallback = FALLBACKS[theme % FALLBACKS.length];
    return {
      id: id,
      number: String(number).padStart(2, '0'),
      name: name,
      title: name,
      major: major,
      level: level,
      rankBadge: level,
      themeClass: selectedTheme[0],
      accentHex: selectedTheme[1],
      icon: 'person',
      imageUrl: FALLBACKS[photo % FALLBACKS.length],
      fallbackImageUrl: fallback,
      imageAlt: 'Portrait de ' + name,
    };
  }

  var GAMES = [
    {
      id: 'roi-reine',
      title: 'Roi et Reine de niveau',
      categories: [
        {
          id: 'roi',
          label: 'Roi',
          candidates: [
            candidate('roi-01', 1, 'Yao Kouassi', 'Génie logiciel', 'L3', 1, 0),
            candidate('roi-02', 2, 'Koffi N’Guessan', 'Réseaux et télécoms', 'L2', 2, 1),
            candidate('roi-03', 3, 'Ismaël Konan', 'Informatique', 'L1', 0, 2),
            candidate('roi-04', 4, 'Serge Bamba', 'Gestion', 'M1', 4, 3),
            candidate('roi-05', 5, 'Armand Traoré', 'Mathématiques', 'L3', 3, 4),
          ],
        },
        {
          id: 'reine',
          label: 'Reine',
          candidates: [
            candidate('reine-01', 6, 'Aya Kouamé', 'Communication', 'L2', 3, 2),
            candidate('reine-02', 7, 'Aïssata Diabaté', 'Génie logiciel', 'L3', 0, 0),
            candidate('reine-03', 8, 'Mariam Koffi', 'Réseaux et télécoms', 'L1', 4, 1),
            candidate('reine-04', 9, 'Joëlle Yao', 'Marketing', 'M2', 1, 3),
            candidate('reine-05', 10, 'Nadia Touré', 'Droit', 'L2', 2, 4),
          ],
        },
      ],
    },
    {
      id: 'miss-igl',
      title: 'Miss IGL',
      categories: [
        {
          id: 'miss-igl',
          label: 'Miss IGL',
          candidates: [
            candidate('miss-01', 11, 'Mariam N’Dri', 'Génie logiciel', 'L3', 3, 0),
            candidate('miss-02', 12, 'Prisca Gnahoré', 'Génie logiciel', 'L2', 0, 1),
            candidate('miss-03', 13, 'Estelle Kouassi', 'Génie logiciel', 'L1', 4, 2),
            candidate('miss-04', 14, 'Carine Yao', 'Génie logiciel', 'M1', 1, 3),
            candidate('miss-05', 15, 'Ruth Koffi', 'Génie logiciel', 'L3', 2, 4),
          ],
        },
      ],
    },
    {
      id: 'plus-stylee',
      title: 'Personne la plus stylée',
      categories: [
        {
          id: 'stylee',
          label: 'Plus stylé(e)',
          candidates: [
            candidate('style-01', 16, 'Kevin Bédi', 'Design numérique', 'L2', 1, 4),
            candidate('style-02', 17, 'Fanta Diomandé', 'Communication', 'L3', 2, 0),
            candidate('style-03', 18, 'Landry Aka', 'Génie civil', 'L1', 0, 1),
            candidate('style-04', 19, 'Grâce Yapo', 'Marketing', 'M1', 3, 2),
            candidate('style-05', 20, 'Mohamed Cissé', 'Informatique', 'L2', 4, 3),
          ],
        },
      ],
    },
    {
      id: 'plus-populaire',
      title: 'Personne la plus populaire',
      categories: [
        {
          id: 'populaire',
          label: 'Plus populaire',
          candidates: [
            candidate('pop-01', 21, 'Aminata Koné', 'Sciences économiques', 'L3', 0, 0),
            candidate('pop-02', 22, 'Jean-Marc N’Guessan', 'Informatique', 'L2', 1, 1),
            candidate('pop-03', 23, 'Fatou Soro', 'Biologie', 'L1', 3, 2),
            candidate('pop-04', 24, 'Patrick Kouadio', 'Gestion', 'M1', 2, 3),
            candidate('pop-05', 25, 'Djeneba Fofana', 'Droit', 'L2', 4, 4),
          ],
        },
      ],
    },
    {
      id: 'meilleur-danseur',
      title: 'Meilleur(e) danseur / danseuse',
      categories: [
        {
          id: 'danseur',
          label: 'Danseur / danseuse',
          candidates: [
            candidate('danse-01', 26, 'Éric Kacou', 'Génie logiciel', 'L2', 2, 0),
            candidate('danse-02', 27, 'Sandrine Bamba', 'Communication', 'L3', 3, 1),
            candidate('danse-03', 28, 'Prince Yapi', 'Réseaux et télécoms', 'L1', 1, 2),
            candidate('danse-04', 29, 'Léa N’Guessan', 'Marketing', 'M1', 0, 3),
            candidate('danse-05', 30, 'David Kouamé', 'Mathématiques', 'L2', 4, 4),
          ],
        },
      ],
    },
  ];

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function createInitialState() {
    var candidates = {};
    var games = GAMES.map(function (game) {
      var votes = {};
      var userVotes = {};
      game.categories.forEach(function (category) {
        candidates[category.id] = clone(category.candidates);
        votes[category.id] = {};
        userVotes[category.id] = null;
      });
      return {
        status: 'waiting',
        endsAt: null,
        revealedAt: null,
        votes: votes,
        userVotes: userVotes,
      };
    });
    return {
      currentGameIndex: 0,
      finished: false,
      totalBase: 1482,
      candidates: candidates,
      games: games,
    };
  }

  function normalizeText(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function sanitizeStoredImages(state) {
    if (!state || !state.candidates) return state;
    Object.keys(state.candidates).forEach(function (catId) {
      var list = state.candidates[catId];
      if (!Array.isArray(list)) return;
      list.forEach(function (item, index) {
        if (item && typeof item.imageUrl === 'string' && item.imageUrl.indexOf('images.unsplash.com') !== -1) {
          item.imageUrl = item.fallbackImageUrl || FALLBACKS[index % FALLBACKS.length];
        }
      });
    });
    return state;
  }

  function readState() {
    var raw = global.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      var initialState = createInitialState();
      saveState(initialState);
      return initialState;
    }
    try {
      var stored = JSON.parse(raw);
      if (!stored || !Array.isArray(stored.games) || !stored.candidates) {
        return reset();
      }
      return sanitizeStoredImages(stored);
    } catch (error) {
      return reset();
    }
  }

  function mapDbCategoryIds(dbCategory) {
    var id = Number(dbCategory.id_categorie);
    var name = normalizeText(dbCategory.nom_categorie);
    if (id === 1 || name.indexOf('roi') !== -1 || name.indexOf('reine') !== -1) {
      return ['roi', 'reine'];
    }
    if (id === 2 || name.indexOf('miss') !== -1) return ['miss-igl'];
    if (id === 3 || name.indexOf('style') !== -1) return ['stylee'];
    if (id === 4 || name.indexOf('populaire') !== -1) return ['populaire'];
    if (id === 5 || name.indexOf('danse') !== -1) return ['danseur'];
    return [];
  }

  function splitInfoComplementaire(info) {
    var text = String(info || '').trim();
    if (!text) return { major: '', level: '' };
    var parts = text.split(/\s*[·\-|\/]\s*/);
    if (parts.length >= 2) {
      return { major: parts[0].trim(), level: parts.slice(1).join(' · ').trim() };
    }
    return { major: text, level: '' };
  }

  function buildDbCandidate(item, index) {
    var selectedTheme = THEMES[index % THEMES.length];
    var fallback = FALLBACKS[index % FALLBACKS.length];
    var parsed = splitInfoComplementaire(item.info_complementaire);
    return {
      id: 'db-' + item.id_candidat,
      dbId: Number(item.id_candidat),
      number: String(index + 1).padStart(2, '0'),
      name: item.nom_affiche,
      title: item.nom_affiche,
      major: parsed.major,
      level: parsed.level,
      rankBadge: item.info_complementaire || parsed.major,
      themeClass: selectedTheme[0],
      accentHex: selectedTheme[1],
      icon: 'person',
      imageUrl: resolvePhotoUrl(item.photo_url, index),
      fallbackImageUrl: fallback,
      imageAlt: 'Portrait de ' + item.nom_affiche,
      fromDatabase: true,
    };
  }

  function syncFromDatabase(state) {
    if (typeof global.fetch !== 'function') {
      return Promise.resolve(null);
    }
    return global.fetch('../api/candidat.php', { cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function (payload) {
        if (!payload || !payload.success || !Array.isArray(payload.categories)) {
          return null;
        }
        var currentState = state || readState();
        var hasAnyDbCandidates = payload.categories.some(function (cat) {
          return Array.isArray(cat.candidats) && cat.candidats.length > 0;
        });
        if (!hasAnyDbCandidates) {
          return null;
        }

        var counter = 0;
        payload.categories.forEach(function (dbCat) {
          var targetIds = mapDbCategoryIds(dbCat);
          if (!targetIds.length) return;
          var dbList = Array.isArray(dbCat.candidats) ? dbCat.candidats : [];
          if (!dbList.length) return;

          if (targetIds.length === 2) {
            var buckets = { roi: [], reine: [] };
            dbList.forEach(function (item) {
              counter += 1;
              var built = buildDbCandidate(item, counter - 1);
              var label = normalizeText((item.info_complementaire || '') + ' ' + (item.nom_affiche || ''));
              if (label.indexOf('reine') !== -1) {
                buckets.reine.push(built);
              } else {
                buckets.roi.push(built);
              }
            });
            currentState.candidates.roi = buckets.roi;
            currentState.candidates.reine = buckets.reine;
          } else {
            var catId = targetIds[0];
            currentState.candidates[catId] = dbList.map(function (item) {
              counter += 1;
              return buildDbCandidate(item, counter - 1);
            });
          }
        });

        saveState(currentState);
        return currentState;
      })
      .catch(function () {
        return null;
      });
  }

  function formatCandidateMeta(candidate) {
    if (!candidate) return '';
    if (candidate.major && candidate.level) {
      return candidate.major + ' · ' + candidate.level;
    }
    return candidate.major || candidate.level || candidate.rankBadge || '';
  }

  function saveState(state) {
    global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function getCandidate(state, categoryId, candidateId) {
    var list = state.candidates[categoryId] || [];
    return list.find(function (item) {
      return item.id === candidateId;
    }) || null;
  }

  function getGameTotal(game, gameDefinition) {
    return gameDefinition.categories.reduce(function (total, category) {
      var counts = game.votes[category.id] || {};
      return total + Object.keys(counts).reduce(function (sum, id) {
        return sum + (Number(counts[id]) || 0);
      }, 0);
    }, 0);
  }

  function getTotalVotes(state) {
    return Number(state.totalBase || 0) + GAMES.reduce(function (total, definition, index) {
      return total + getGameTotal(state.games[index], definition);
    }, 0);
  }

  function getCategoryResults(state, gameIndex, category) {
    var game = state.games[gameIndex];
    var counts = game.votes[category.id] || {};
    var rows = (state.candidates[category.id] || []).map(function (item) {
      return Object.assign({}, item, { votes: Number(counts[item.id]) || 0 });
    });
    rows.sort(function (a, b) {
      return b.votes - a.votes || a.number.localeCompare(b.number);
    });
    var total = rows.reduce(function (sum, item) {
      return sum + item.votes;
    }, 0);
    rows.forEach(function (item, index) {
      item.rank = index + 1;
      item.percentage = total ? Math.round((item.votes / total) * 1000) / 10 : 0;
    });
    return { rows: rows, total: total };
  }

  function reset() {
    var state = createInitialState();
    saveState(state);
    return state;
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  global.ParrainageStore = {
    STORAGE_KEY: STORAGE_KEY,
    VOTE_DURATION_SECONDS: VOTE_DURATION_SECONDS,
    GAMES: GAMES.map(function (game) {
      return {
        id: game.id,
        title: game.title,
        categories: game.categories.map(function (category) {
          return { id: category.id, label: category.label };
        }),
      };
    }),
    clone: clone,
    createInitialState: createInitialState,
    readState: readState,
    saveState: saveState,
    getCandidate: getCandidate,
    getGameTotal: getGameTotal,
    getTotalVotes: getTotalVotes,
    getCategoryResults: getCategoryResults,
    reset: reset,
    escapeHtml: escapeHtml,
    resolvePhotoUrl: resolvePhotoUrl,
    syncFromDatabase: syncFromDatabase,
    formatCandidateMeta: formatCandidateMeta,
  };
})(window);
