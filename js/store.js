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
    reset: function () {
      state = blank();
      save();
    },
  };
})();
