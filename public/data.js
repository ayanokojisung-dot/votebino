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
  var PORTRAITS = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=85',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=85',
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=85',
    'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=800&q=85',
    'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=800&q=85',
  ];
  var THEMES = [
    ['card-theme-orange', '#6E1020'],
    ['card-theme-violet', '#4B0B17'],
    ['card-theme-gold', '#B68932'],
    ['card-theme-crimson', '#8D1B2A'],
    ['card-theme-navy', '#2A1216'],
  ];

  function candidate(id, number, name, major, level, photo, theme) {
    var selectedTheme = THEMES[theme % THEMES.length];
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
      imageUrl: PORTRAITS[photo % PORTRAITS.length],
      fallbackImageUrl: FALLBACKS[theme % FALLBACKS.length],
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
      return stored;
    } catch (error) {
      return reset();
    }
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
  };
})(window);
