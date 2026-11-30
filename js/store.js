(function () {
  var KEY = "meridian-course-v1";

  function blank() {
    return {
      pathId: null,
      threshold: 0.8,
      onboarded: false,
      results: {},
      exercises: {},
      projects: {},
      drafts: {},
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      var parsed = JSON.parse(raw);
      var next = blank();
      next.pathId = parsed.pathId || null;
      next.threshold = typeof parsed.threshold === "number" ? parsed.threshold : 0.8;
      next.onboarded = !!parsed.onboarded;
      next.results = parsed.results || {};
      next.exercises = parsed.exercises || {};
      next.projects = parsed.projects || {};
      next.drafts = parsed.drafts && typeof parsed.drafts === "object" ? parsed.drafts : {};
      return next;
    } catch (err) {
      return blank();
    }
  }

  var state = load();

  function save() {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function ratio(score, total) {
    if (!total) return 0;
    return score / total;
  }

  window.MeridianStore = {
    get: function () {
      return state;
    },
    update: function (patch) {
      Object.keys(patch).forEach(function (key) {
        state[key] = patch[key];
      });
      save();
    },
    passed: function (id) {
      var row = state.results[id];
      if (!row) return false;
      return ratio(row.score, row.total) >= state.threshold - 1e-9;
    },
    record: function (id, score, total) {
      var prev = state.results[id];
      var prevRatio = prev ? ratio(prev.score, prev.total) : -1;
      var keep = prev && prevRatio >= ratio(score, total);
      state.results[id] = {
        score: keep ? prev.score : score,
        total: keep ? prev.total : total,
        lastScore: score,
        lastTotal: total,
        attempts: (prev && prev.attempts ? prev.attempts : 0) + 1,
        updated: new Date().toISOString(),
      };
      save();
      return state.results[id];
    },
    setExercise: function (id, done) {
      state.exercises[id] = !!done;
      save();
    },
    setProjectCheck: function (id, index, checked) {
      var current = state.projects[id] || { checks: {} };
      current.checks[index] = !!checked;
      state.projects[id] = current;
      save();
      return current;
    },
    getDraft: function (id) {
      var draft = state.drafts[id];
      if (!draft || typeof draft !== "object") return null;
      var picks = {};
      var locked = {};
      Object.keys(draft.picks || {}).forEach(function (key) {
        if (!/^q\d+$/.test(key)) return;
        var value = Number(draft.picks[key]);
        if (value === 0 || value === 1 || value === 2 || value === 3) picks[key] = value;
      });
      Object.keys(draft.locked || {}).forEach(function (key) {
        if (/^q\d+$/.test(key) && draft.locked[key]) locked[key] = true;
      });
      return {
        picks: picks,
        locked: locked,
        finished: !!draft.finished,
        score: typeof draft.score === "number" ? draft.score : null,
      };
    },
    setDraft: function (id, session, extra) {
      var picks = {};
      var locked = {};
      Object.keys((session && session.picks) || {}).forEach(function (key) {
        picks[key] = session.picks[key];
      });
      Object.keys((session && session.locked) || {}).forEach(function (key) {
        locked[key] = !!session.locked[key];
      });
      state.drafts[id] = {
        picks: picks,
        locked: locked,
        finished: !!(extra && extra.finished),
        score: extra && typeof extra.score === "number" ? extra.score : null,
        updated: new Date().toISOString(),
      };
      save();
    },
    clearDraft: function (id) {
      if (!state.drafts[id]) return;
      delete state.drafts[id];
      save();
    },
    dropIfTotalMismatch: function (id, total) {
      var row = state.results[id];
      if (!row || row.total === total) return;
      delete state.results[id];
      if (state.drafts[id]) delete state.drafts[id];
      save();
    },
    reset: function () {
      state = blank();
      save();
    },
  };
})();
