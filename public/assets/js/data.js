(function (global) {
  'use strict';

  var STORAGE_KEY = 'parrainage2026_voter_state';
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

  function splitInfo(info) {
    var text = String(info || '').trim();
    if (!text) return { major: '', level: '' };
    var parts = text.split(/\s*[·\-|\/]\s*/);
    if (parts.length >= 2) {
      return { major: parts[0].trim(), level: parts.slice(1).join(' · ').trim() };
    }
    return { major: text, level: '' };
  }

  function formatCandidateMeta(candidate) {
    if (!candidate) return '';
    if (candidate.major && candidate.level) {
      return candidate.major + ' · ' + candidate.level;
    }
    return candidate.major || candidate.level || candidate.info || '';
  }

  function readVoterState() {
    var empty = { userVotes: {}, favorites: [] };
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return empty;
      var parsed = JSON.parse(raw);
      return {
        userVotes: parsed && typeof parsed.userVotes === 'object' && parsed.userVotes ? parsed.userVotes : {},
        favorites: parsed && Array.isArray(parsed.favorites) ? parsed.favorites : [],
      };
    } catch (error) {
      return empty;
    }
  }

  function saveVoterState(voterState) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        userVotes: voterState.userVotes || {},
        favorites: voterState.favorites || [],
      }));
    } catch (error) {
      // Ignore storage quota errors
    }
  }

  function mapDatabasePayload(payload) {
    var totalVotes = Number(payload.total_votes) || 0;
    var globalIndex = 0;

    var categories = (payload.categories || []).map(function (cat) {
      var catId = Number(cat.id_categorie);
      var rawCandidates = Array.isArray(cat.candidats) ? cat.candidats : [];
      var candidates = rawCandidates.map(function (item, idx) {
        var theme = THEMES[globalIndex % THEMES.length];
        var fallback = FALLBACKS[globalIndex % FALLBACKS.length];
        var parsedInfo = splitInfo(item.info_complementaire);
        globalIndex += 1;

        return {
          id: Number(item.id_candidat),
          categoryId: catId,
          number: String(idx + 1).padStart(2, '0'),
          name: item.nom_affiche,
          info: item.info_complementaire || '',
          major: parsedInfo.major,
          level: parsedInfo.level,
          themeClass: theme[0],
          accentHex: theme[1],
          imageUrl: resolvePhotoUrl(item.photo_url, globalIndex - 1),
          fallbackImageUrl: fallback,
          imageAlt: 'Portrait de ' + item.nom_affiche,
          votes: item.nb_votes === null || item.nb_votes === undefined ? null : Number(item.nb_votes),
        };
      });

      return {
        id: catId,
        title: cat.nom_categorie,
        votesOpen: Boolean(cat.votes_ouverts),
        candidates: candidates,
      };
    });

    return {
      totalVotes: totalVotes,
      categories: categories,
    };
  }

  function fetchDatabaseData() {
    return global.fetch('../api/candidat.php', { cache: 'no-store' })
      .then(function (response) {
        return response.json().then(function (payload) {
          if (!response.ok || !payload || !payload.success) {
            throw new Error((payload && payload.message) || 'Impossible de charger les concours.');
          }
          return mapDatabasePayload(payload);
        });
      });
  }

  function submitVote(idCategorie, idCandidat) {
    return global.fetch('../api/soumettre.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        votes: [
          {
            id_categorie: Number(idCategorie),
            id_candidat: Number(idCandidat),
          },
        ],
      }),
    }).then(function (response) {
      return response.json().then(function (payload) {
        if (!response.ok || !payload || !payload.success) {
          throw new Error((payload && payload.message) || 'Erreur lors de l’envoi du vote.');
        }
        return payload;
      });
    });
  }

  function getCategoryResults(category) {
    var rows = (category.candidates || []).map(function (item) {
      return Object.assign({}, item, { votes: Number(item.votes) || 0 });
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

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  global.ParrainageStore = {
    resolvePhotoUrl: resolvePhotoUrl,
    formatCandidateMeta: formatCandidateMeta,
    readVoterState: readVoterState,
    saveVoterState: saveVoterState,
    fetchDatabaseData: fetchDatabaseData,
    submitVote: submitVote,
    getCategoryResults: getCategoryResults,
    escapeHtml: escapeHtml,
  };
})(window);
