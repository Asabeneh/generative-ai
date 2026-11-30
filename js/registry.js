(function () {
  var levels = [];

  function addLevel(level) {
    level.modules.forEach(function (mod) {
      mod.levelId = level.id;
      mod.levelNumber = level.number;
      mod.levelTitle = level.title;
      mod.lessons.forEach(function (lesson) {
        lesson.moduleId = mod.id;
        lesson.concepts.forEach(function (concept) {
          concept.levelNumber = level.number;
          concept.levelId = level.id;
          concept.levelTitle = level.title;
          concept.moduleId = mod.id;
          concept.moduleTitle = mod.title;
          concept.lessonId = lesson.id;
          concept.lessonTitle = lesson.title;
        });
      });
    });
    levels.push(level);
  }

  window.Meridian = {
    levels: levels,
    glossary: [],
    projects: [],
    finalPools: { core: [] },
    references: [],
    q: function (prompt, options, correct, explanation) {
      return { prompt: prompt, options: options, correct: correct, explanation: explanation };
    },
    addLevel: addLevel,
    setExtras: function (extras) {
      this.glossary = extras.glossary || [];
      this.projects = extras.projects || [];
      this.finalPools = extras.finalPools || { core: [] };
      this.references = extras.references || [];
    },
  };
})();
