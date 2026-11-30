(function () {
  var U = window.MeridianUtil;
  var Store = window.MeridianStore;
  var Diagrams = window.MeridianDiagrams;
  var esc = U.esc;
  var rich = U.rich;

  var PATHS = [
    {
      id: "everyday",
      title: "Everyday AI user",
      who: "You want AI to help with life, learning, writing, and personal organization.",
      outcome: "Use generative tools confidently for daily tasks and check their work.",
      coding: "No programming.",
    },
    {
      id: "professional",
      title: "AI-powered professional",
      who: "You want better work output: writing, meetings, research, and analysis.",
      outcome: "Fold AI into a job without handing it your judgment.",
      coding: "No programming. Includes a short bridge into how models are chosen.",
    },
    {
      id: "business",
      title: "Business owner or entrepreneur",
      who: "You decide where AI should and should not enter a small organization.",
      outcome: "Spot value, set rules, and adopt tools without chasing hype.",
      coding: "No programming.",
    },
    {
      id: "automation",
      title: "Productivity and automation",
      who: "You want repeatable workflows, not one-off chats.",
      outcome: "Design automations a careful human still supervises.",
      coding: "No programming. Uses product features and clear procedures.",
    },
    {
      id: "technical",
      title: "Technical AI practitioner",
      who: "You want the mechanisms and you are willing to run small programs.",
      outcome: "Explain modern models and build a small grounded assistant.",
      coding: "Python starts in Level 6. Earlier levels stay conceptual.",
    },
    {
      id: "engineer",
      title: "Aspiring AI engineer",
      who: "You want the full map, from daily use through a complete small build.",
      outcome: "Move from literate user to someone who can design a responsible system.",
      coding: "Python is required only in Level 6.",
    },
    {
      id: "full",
      title: "Full curriculum",
      who: "You want every lesson before you decide what to specialize in.",
      outcome: "Finish every lesson, from daily use through a responsible build.",
      coding: "Python is required only in Level 6.",
    },
  ];

  var PATH_MODULES = {
    everyday: ["l1m1", "l1m2", "l1m3", "l1m4", "l2m1", "l2m2", "l2m3", "l2m4", "l4m1", "l7m1", "l7m2", "l7m3"],
    professional: ["l1m1", "l1m2", "l1m3", "l1m4", "l2m1", "l2m2", "l2m3", "l2m4", "l3m1", "l3m2", "l3m3", "l3m4", "l4m1", "l4m2", "l4m3", "l5m4", "l7m1", "l7m2", "l7m3"],
    business: ["l1m1", "l1m2", "l1m3", "l1m4", "l2m1", "l2m2", "l3m1", "l3m2", "l3m3", "l3m4", "l4m1", "l4m2", "l4m3", "l5m4", "l7m1", "l7m2", "l7m3"],
    automation: ["l1m1", "l1m2", "l1m3", "l1m4", "l2m1", "l2m2", "l2m3", "l2m4", "l3m2", "l3m4", "l4m1", "l4m2", "l4m3", "l7m1", "l7m2", "l7m3"],
    technical: ["l1m1", "l1m2", "l1m3", "l1m4", "l2m2", "l3m2", "l4m1", "l4m2", "l4m3", "l5m1", "l5m2", "l5m3", "l5m4", "l6m1", "l6m2", "l6m3", "l7m1", "l7m2", "l7m3"],
  };

  var quizSession = null;
  var copies = {};
  var recommend = { q1: "", q2: "", q3: "" };
  var lab = { role: "", task: "", context: "", constraints: "", format: "", example: "" };
  var tokenText = "Tokenizers split text into pieces. Those pieces are not always whole words.";

  function levels() {
    return window.Meridian.levels.slice().sort(function (a, b) { return a.number - b.number; });
  }

  function conceptsOf(mod) {
    return mod.lessons.reduce(function (list, lesson) { return list.concat(lesson.concepts); }, []);
  }

  function everyConcept() {
    return levels().reduce(function (list, level) {
      return level.modules.reduce(function (inner, mod) { return inner.concat(conceptsOf(mod)); }, list);
    }, []);
  }

  function findConcept(id) {
    return everyConcept().filter(function (concept) { return concept.id === id; })[0] || null;
  }

  function findModule(id) {
    var found = null;
    levels().forEach(function (level) {
      level.modules.forEach(function (mod) {
        if (mod.id === id) found = mod;
      });
    });
    return found;
  }

  function findLevel(id) {
    return levels().filter(function (level) { return level.id === id; })[0] || null;
  }

  function pathById(id) {
    return PATHS.filter(function (path) { return path.id === id; })[0] || null;
  }

  function moduleOnPath(mod, pathId) {
    if (!pathId) return mod.levelNumber === 1;
    if (pathId === "full" || pathId === "engineer") return true;
    var list = PATH_MODULES[pathId] || [];
    return list.indexOf(mod.id) !== -1;
  }

  function conceptOnPath(concept, pathId) {
    var mod = findModule(concept.moduleId);
    return mod ? moduleOnPath(mod, pathId) : false;
  }

  function levelComplete(level, pathId) {
    return level.modules.every(function (mod) { return moduleOnPath(mod, pathId); });
  }

  function itemsFor(pathId) {
    var items = [];
    levels().forEach(function (level) {
      level.modules.forEach(function (mod) {
        var on = moduleOnPath(mod, pathId);
        conceptsOf(mod).forEach(function (concept) {
          items.push({
            kind: "concept",
            id: "concept:" + concept.id,
            title: concept.title,
            onPath: on,
            concept: concept,
            levelNumber: level.number,
          });
        });
        items.push({
          kind: "module",
          id: "module:" + mod.id,
          title: mod.title + " assessment",
          onPath: on,
          module: mod,
          levelNumber: level.number,
        });
      });
      items.push({
        kind: "milestone",
        id: "milestone:" + level.id,
        title: level.title + " milestone",
        onPath: !!pathId && levelComplete(level, pathId),
        level: level,
        levelNumber: level.number,
      });
    });
    return items;
  }

  function hrefFor(item) {
    if (!item) return "#/";
    if (item.kind === "path") return "#/paths";
    if (item.kind === "concept") return "#/concept/" + item.concept.id;
    if (item.kind === "module") return "#/assess/" + item.module.id;
    if (item.kind === "milestone") return "#/milestone/" + item.level.id;
    if (item.kind === "final") return "#/final";
    return "#/";
  }

  function blocker(itemId) {
    var pathId = Store.get().pathId;
    var items = itemsFor(pathId);
    var item = items.filter(function (entry) { return entry.id === itemId; })[0];
    if (!item) return { kind: "missing", title: "This page" };
    if (!pathId && item.levelNumber > 1) return { kind: "path", title: "Choose a learning path" };
    for (var i = 0; i < items.length; i += 1) {
      if (items[i].id === itemId) break;
      if (items[i].onPath && !Store.passed(items[i].id)) return items[i];
    }
    return null;
  }

  function finalBlocker() {
    var pathId = Store.get().pathId;
    if (!pathId) return { kind: "path", title: "Choose a learning path" };
    var pending = itemsFor(pathId).filter(function (item) { return item.onPath && !Store.passed(item.id); })[0];
    return pending || null;
  }

  function needed(total) {
    var threshold = Store.get().threshold;
    for (var score = 0; score <= total; score += 1) {
      if (score / total >= threshold - 1e-9) return score;
    }
    return total;
  }

  function pathItems() {
    return itemsFor(Store.get().pathId).filter(function (item) { return item.onPath; });
  }

  function progressStats() {
    var items = pathItems();
    var done = items.filter(function (item) { return Store.passed(item.id); }).length;
    return { done: done, total: items.length, pct: items.length ? done / items.length : 0 };
  }

  function nextItem() {
    return pathItems().filter(function (item) { return !Store.passed(item.id); })[0] || null;
  }

  function statusOf(item) {
    if (Store.passed(item.id)) return "done";
    if (!blocker(item.id)) return item.onPath ? "ready" : "optional";
    return "locked";
  }

  function pill(status) {
    var label = { done: "Mastered", ready: "Ready", locked: "Locked", optional: "Optional" }[status] || status;
    return "<span class=\"pill pill-" + status + "\">" + label + "</span>";
  }

  function progressDetail(id, compact) {
    var row = Store.get().results[id];
    if (row) {
      if (compact) return "Best " + row.score + "/" + row.total;
      var when = "";
      if (row.updated) {
        var parsed = new Date(row.updated);
        if (!isNaN(parsed.getTime())) when = " · " + parsed.toLocaleDateString();
      }
      return "Best " + row.score + "/" + row.total + " · last " + row.lastScore + "/" + row.lastTotal + when;
    }
    var draft = Store.getDraft(id);
    var checked = draft ? Object.keys(draft.locked).length : 0;
    var picked = draft ? Object.keys(draft.picks).length : 0;
    if (checked) return checked + (compact ? " saved" : " answers saved");
    if (picked) return compact ? "Picked" : "Answer picked, not checked yet";
    return compact ? "" : "Not started";
  }

  function scoreBit(id) {
    var text = progressDetail(id, true);
    return text ? " · " + esc(text) : "";
  }

  function remember(text) {
    var id = "c" + Object.keys(copies).length;
    copies[id] = text;
    return id;
  }

  function parseRoute() {
    var parts = (location.hash.replace(/^#/, "") || "/").split("/").filter(Boolean);
    var id = parts[1] || "";
    if (id && !/^[a-z0-9-]+$/.test(id)) id = "";
    return { name: parts[0] || "home", id: id };
  }

  function examLengthOk(list) {
    return !!(list && list.length >= 5 && list.length <= 10);
  }

  function curriculumIssues() {
    var issues = [];
    var concepts = everyConcept();
    var seen = {};
    concepts.forEach(function (concept, index) {
      if (seen[concept.id]) issues.push("Duplicate id " + concept.id);
      seen[concept.id] = true;
      if (concept.num !== index + 1) issues.push(concept.id + " is out of order");
      ["objective", "why", "introduction"].forEach(function (key) {
        if (!concept[key]) issues.push(concept.id + " missing " + key);
      });
      if (!concept.analogy || !concept.analogy.body) issues.push(concept.id + " missing analogy");
      if (!concept.example || !concept.example.walkthrough) issues.push(concept.id + " missing example");
      if (!concept.visual) issues.push(concept.id + " missing visual");
      if (!concept.how || concept.how.length < 3) issues.push(concept.id + " needs 3 steps");
      if (!concept.technical || !concept.technical.summary) issues.push(concept.id + " missing technical");
      if (!concept.application || !concept.application.body) issues.push(concept.id + " missing application");
      if (!concept.myths || concept.myths.length < 2) issues.push(concept.id + " needs myths");
      if (!concept.takeaways || concept.takeaways.length < 3) issues.push(concept.id + " needs takeaways");
      if (!concept.quiz || concept.quiz.length !== 5) issues.push(concept.id + " needs 5 questions");
      (concept.quiz || []).forEach(function (question, qi) {
        if (!question.options || question.options.length !== 4 || question.correct < 0 || question.correct > 3) {
          issues.push(concept.id + " question " + (qi + 1) + " is malformed");
        }
      });
    });
    levels().forEach(function (level) {
      if (!examLengthOk(level.milestone)) issues.push(level.id + " milestone needs 5 to 10 questions");
      level.modules.forEach(function (mod) {
        if (!examLengthOk(mod.assessment)) issues.push(mod.id + " assessment needs 5 to 10 questions");
        if (!mod.exercise || !mod.exercise.steps) issues.push(mod.id + " exercise");
      });
    });
    Object.keys(PATH_MODULES).forEach(function (pathId) {
      PATH_MODULES[pathId].forEach(function (modId) {
        if (!findModule(modId)) issues.push(pathId + " missing module " + modId);
      });
    });
    return issues;
  }

  function shell(route, content) {
    var stats = progressStats();
    var path = pathById(Store.get().pathId);
    var pct = Math.round(stats.pct * 100);
    var links = [
      ["home", "Home", "#/"],
      ["guide", "How to study", "#/guide"],
      ["roadmap", "Roadmap", "#/roadmap"],
      ["progress", "Your progress", "#/progress"],
      ["paths", "Learning paths", "#/paths"],
      ["review", "Review notes", "#/review"],
      ["glossary", "Glossary", "#/glossary"],
      ["projects", "Projects", "#/projects"],
      ["lab", "Prompt lab", "#/lab"],
      ["tokens", "Token lab", "#/tokens"],
      ["final", "Final assessment", "#/final"],
      ["references", "Further reading", "#/references"],
      ["settings", "Settings", "#/settings"],
    ];
    var nav = links
      .map(function (link) {
        var active = route.name === link[0] ? " class=\"active\"" : "";
        return "<a" + active + " href=\"" + link[2] + "\">" + link[1] + "</a>";
      })
      .join("");
    return (
      "<a class=\"skip\" href=\"#main\">Skip to content</a>" +
      "<div class=\"overlay\" data-action=\"menu\"></div>" +
      "<div class=\"layout\">" +
      "<aside class=\"sidebar\">" +
      "<a class=\"brand\" href=\"#/\">" +
      "<svg class=\"brand-mark\" viewBox=\"0 0 48 48\" aria-hidden=\"true\"><circle cx=\"24\" cy=\"24\" r=\"16\" fill=\"none\" stroke=\"#f4efe6\" stroke-width=\"2\"/><path d=\"M8 30c6-12 26-12 32 0\" fill=\"none\" stroke=\"#e7a18a\" stroke-width=\"2.4\"/><circle cx=\"24\" cy=\"16\" r=\"2.5\" fill=\"#e7a18a\"/></svg>" +
      "<div><strong>GenAI Mastery</strong><span>Generative AI, one idea at a time</span></div></a>" +
      "<div class=\"side-path\"><p>Learning path</p><strong>" + esc(path ? path.title : "Foundations first") + "</strong></div>" +
      "<a class=\"side-progress\" href=\"#/progress\"><p>Path progress</p><strong>" + stats.done + " / " + stats.total + " checks</strong><div class=\"prog\"><span style=\"width:" + pct + "%\"></span></div><p>See saved progress</p></a>" +
      "<nav class=\"nav\">" + nav + "</nav>" +
      "<p class=\"side-note\">Progress stays in this browser. Nothing is sent to a server.</p>" +
      "</aside>" +
      "<div class=\"main-wrap\">" +
      "<header class=\"mobile-bar\"><strong>GenAI Mastery</strong><button class=\"btn-small\" type=\"button\" data-action=\"menu\">Menu</button></header>" +
      "<main id=\"main\">" + content + "</main></div></div>"
    );
  }

  function pageHome() {
    var path = pathById(Store.get().pathId);
    var stats = progressStats();
    var upcoming = nextItem();
    var issues = curriculumIssues();
    var issueBox = issues.length ? "<div class=\"issue\"><strong>Course file check</strong><ul>" + issues.slice(0, 12).map(function (issue) { return "<li>" + esc(issue) + "</li>"; }).join("") + "</ul></div>" : "";
    var continueLink = upcoming
      ? "<a class=\"btn-primary\" href=\"" + hrefFor(upcoming) + "\">Continue: " + esc(upcoming.title) + "</a>"
      : "<a class=\"btn-primary\" href=\"#/record\">View your learning record</a>";
    var cards = levels()
      .map(function (level) {
        var items = itemsFor(Store.get().pathId).filter(function (item) {
          return item.levelNumber === level.number && item.onPath;
        });
        var done = items.filter(function (item) { return Store.passed(item.id); }).length;
        var meta = items.length ? done + " / " + items.length + " path checks" : "Not on this path";
        return (
          "<a class=\"card-link\" href=\"#/roadmap\"><p class=\"kicker\">Level " + level.number + "</p><h3>" + esc(level.title) + "</h3><p>" + esc(level.summary) + "</p><p class=\"meta\">" + meta + "</p></a>"
        );
      })
      .join("");
    return (
      "<section class=\"page\">" + issueBox +
      "<div class=\"hero-grid\"><div><p class=\"kicker\">A complete course</p><h1>Learn generative AI by using it, then by understanding it.</h1><p class=\"lead\">GenAI Mastery is for beginners, working professionals, and people who later want to build. You study one concept, try it, and pass a short check before the next idea opens.</p><div class=\"row\">" +
      continueLink +
      "<a class=\"btn\" href=\"#/paths\">" + (path ? "Change path" : "Choose a path") + "</a><a class=\"btn\" href=\"#/guide\">How the course works</a></div></div>" +
      pathMeter(stats) + "</div>" +
      "<div class=\"grid-3\" style=\"margin-top:22px\">" +
      stat(String(everyConcept().length), "Concepts") +
      stat(String(levels().length), "Levels") +
      stat(Math.round(Store.get().threshold * 100) + "%", "Mastery mark") +
      "</div><h2 style=\"margin-top:28px\">The map</h2><div class=\"grid-2\">" + cards + "</div>" +
      "<p class=\"fineprint\">Programming is part of Level 6 only. Every other level can be completed without code. Tool names change; the lessons teach the job a tool does.</p></section>"
    );
  }

  function stat(value, label) {
    return "<article class=\"card stat\"><strong>" + esc(value) + "</strong><span>" + esc(label) + "</span></article>";
  }

  function pathMeter(stats, showLink) {
    var pct = Math.round(stats.pct * 100);
    var checks = stats.total ? stats.done + " of " + stats.total + " checks" : "Choose a path to begin";
    var detail = esc(checks);
    if (showLink !== false && stats.total) detail += " · <a href=\"#/progress\">See saved progress</a>";
    return (
      "<aside class=\"card path-card\" aria-label=\"" + pct + " percent of your path, " + esc(checks) + "\">" +
      "<div class=\"path-ring\">" + ring(stats.pct) + "<strong>" + pct + "%</strong></div>" +
      "<div class=\"path-copy\"><p class=\"path-caption\">of your path</p>" +
      "<div class=\"meter\"><span style=\"width:" + pct + "%\"></span></div>" +
      "<p class=\"meta\">" + detail + "</p></div></aside>"
    );
  }

  function ring(pct) {
    var radius = 42;
    var circ = 2 * Math.PI * radius;
    var offset = circ * (1 - pct);
    var cap = pct > 0 && pct < 1 ? " round" : "";
    return "<svg class=\"ring\" viewBox=\"0 0 100 100\" aria-hidden=\"true\"><circle class=\"ring-track\" cx=\"50\" cy=\"50\" r=\"" + radius + "\"></circle><circle class=\"ring-value" + cap + "\" cx=\"50\" cy=\"50\" r=\"" + radius + "\" stroke-dasharray=\"" + circ + "\" stroke-dashoffset=\"" + offset + "\"></circle></svg>";
  }

  function pageGuide() {
    return (
      "<section class=\"page narrow\"><p class=\"kicker\">Orientation</p><h1>How to study GenAI Mastery</h1>" +
      rich("Each concept is one idea. The page always follows the same path: what you will learn, why it matters, a plain explanation, a familiar comparison, a worked example, a diagram, the mechanism, the precise terms, a real use, common mistakes, a short recap, and a knowledge check.\n\nYou need " + Math.round(Store.get().threshold * 100) + "% on a check to open the next required step. On a 5-question knowledge check that is " + needed(5) + " correct. On an 8-question module assessment or level milestone it is " + needed(8) + " correct. A wrong answer shows the reason immediately. Your first locked answer is the one that counts. If you miss the mark, retake the check.\n\nFoundations are required on every path. After that, your path decides which modules are mandatory. Other modules stay available as optional exploration once the earlier required work is done. Optional work never lets you skip a required check.\n\nYou do not need a particular AI product. Examples name categories, and sometimes well-known products as examples. Prices, model names, and screen layouts change. The method is what you are here to keep.\n\nLevels 1 through 5 and Level 7 do not ask you to program. Level 6 introduces Python slowly, with setup, a full example, and what to try when it fails. Skip that level by choosing a path that does not include it.\n\nNothing in a lesson depends on a link outside this course. Further reading is optional. This is not legal, medical, or financial advice. High-stakes decisions stay with a qualified person.\n\nEvery score, checked answer, practice mark, and project check is stored in this browser. Your progress page lists them. A different device, a private window, or cleared site data starts you over.") +
      "<div class=\"row\"><a class=\"btn-primary\" href=\"#/concept/c01\">Start the first concept</a><a class=\"btn\" href=\"#/paths\">Choose a path</a><a class=\"btn\" href=\"#/progress\">Your progress</a></div></section>"
    );
  }

  function pagePaths() {
    var suggestion = suggestPath();
    var currentId = Store.get().pathId;
    var cards = PATHS.map(function (path) {
      var mods = modulesFor(path.id);
      var count = mods.reduce(function (sum, mod) { return sum + conceptsOf(mod).length; }, 0);
      var match = suggestion === path.id;
      var current = currentId === path.id;
      var cls = "card" + (match || (!suggestion && current) ? " card-selected" : "");
      var badge = match
        ? " <span class=\"pill pill-done\">Selected</span>"
        : (current ? " <span class=\"pill pill-done\">Current</span>" : "");
      return (
        "<article class=\"" + cls + "\" id=\"path-" + path.id + "\"><h2>" + esc(path.title) + badge + "</h2><p>" + esc(path.who) + "</p><p><strong>You will be able to:</strong> " + esc(path.outcome) + "</p><p class=\"meta\">" + esc(path.coding) + " · " + count + " concepts · " + mods.length + " modules</p><button class=\"btn-primary\" type=\"button\" data-action=\"set-path\" data-path=\"" + path.id + "\">" + (current ? "You're on this path" : "Follow this path") + "</button></article>"
      );
    }).join("");
    var questions = [
      ["q1", "What do you most want from the next stretch of study?", [["life", "Help with everyday life"], ["job", "Better work in a job"], ["business", "Better decisions in a business"], ["automate", "Repeatable workflows"], ["build", "Build AI systems"]]],
      ["q2", "Are you willing to write and run small Python programs?", [["no", "No"], ["later", "Not yet"], ["yes", "Yes"]]],
      ["q3", "How far do you want to see under the hood?", [["use", "Using tools well is enough"], ["judge", "I want to judge models and vendors"], ["internals", "I want the mechanisms"], ["api", "I want to call models from code"]]],
    ];
    var form = questions.map(function (question) {
      var buttons = question[2].map(function (option) {
        var pressed = recommend[question[0]] === option[0] ? " btn-primary" : "";
        return "<button type=\"button\" class=\"btn-small" + pressed + "\" data-action=\"recommend\" data-q=\"" + question[0] + "\" data-v=\"" + option[0] + "\">" + esc(option[1]) + "</button>";
      }).join("");
      return "<div class=\"block\"><h3>" + esc(question[1]) + "</h3><div class=\"row\">" + buttons + "</div></div>";
    }).join("");
    var suggested = suggestion ? pathById(suggestion) : null;
    var banner = suggested
      ? "<div class=\"score-banner good\"><strong>A good fit: " + esc(suggested.title) + "</strong><p>" + esc(suggested.who) + "</p><button class=\"btn-primary\" type=\"button\" data-action=\"set-path\" data-path=\"" + suggested.id + "\">Use this recommendation</button></div>"
      : "<p class=\"meta\">Answer the three questions for a recommendation. You can change paths later without losing checks you have already passed.</p>";
    return "<section class=\"page\"><p class=\"kicker\">Paths</p><h1>Pick a route. Keep the foundations.</h1><p class=\"lead\">Every path starts with AI literacy. Programming is never required unless the path includes Level 6.</p>" + banner + form + "<div class=\"grid-2\" style=\"margin-top:18px\">" + cards + "</div></section>";
  }

  function suggestPath() {
    if (!recommend.q1 || !recommend.q2 || !recommend.q3) return null;
    if (recommend.q1 === "build" || recommend.q3 === "api") return "engineer";
    if (recommend.q3 === "internals" && recommend.q2 === "yes") return "technical";
    if (recommend.q3 === "internals") return "full";
    if (recommend.q1 === "business") return "business";
    if (recommend.q1 === "automate") return "automation";
    if (recommend.q1 === "job" || recommend.q3 === "judge") return "professional";
    return "everyday";
  }

  function modulesFor(pathId) {
    return levels().reduce(function (list, level) {
      return list.concat(level.modules.filter(function (mod) { return moduleOnPath(mod, pathId); }));
    }, []);
  }

  function pageRoadmap() {
    var pathId = Store.get().pathId;
    var blocks = levels().map(function (level) {
      var mods = level.modules.map(function (mod) {
        var concepts = conceptsOf(mod).map(function (concept) {
          var item = { kind: "concept", id: "concept:" + concept.id, concept: concept, onPath: conceptOnPath(concept, pathId), levelNumber: level.number, title: concept.title };
          return "<a class=\"concept-link\" href=\"#/concept/" + concept.id + "\">" + pill(statusOf(item)) + "<span><strong>" + esc(concept.title) + "</strong><br><span class=\"meta\">" + esc(concept.lessonTitle) + " · " + concept.minutes + " min" + scoreBit(item.id) + "</span></span><span class=\"meta\">" + concept.num + "</span></a>";
        }).join("");
        var quizItem = { kind: "module", id: "module:" + mod.id, module: mod, onPath: moduleOnPath(mod, pathId), levelNumber: level.number, title: mod.title };
        var mode = mod.mode === "coding" ? "<span class=\"pill pill-code\">Programming</span>" : mod.mode === "technical" ? "<span class=\"pill pill-optional\">Technical, no code</span>" : "";
        return "<section class=\"card\"><div class=\"row\"><h3 style=\"margin:0\">" + esc(mod.title) + "</h3>" + mode + pill(statusOf(quizItem)) + scoreBit(quizItem.id) + "</div><p>" + esc(mod.summary) + "</p><div class=\"module-list\">" + concepts + "</div><div class=\"row\"><a class=\"btn-small\" href=\"#/module/" + mod.id + "\">Module overview</a><a class=\"btn-small\" href=\"#/exercise/" + mod.id + "\">Practice</a><a class=\"btn-small\" href=\"#/assess/" + mod.id + "\">Assessment · 8 questions</a></div></section>";
      }).join("");
      var mile = { kind: "milestone", id: "milestone:" + level.id, level: level, onPath: !!pathId && levelComplete(level, pathId), levelNumber: level.number, title: level.title };
      return "<section class=\"block\"><p class=\"kicker\">Level " + level.number + "</p><h2>" + esc(level.title) + "</h2><p>" + esc(level.prerequisite) + "</p>" + mods + "<p style=\"margin-top:10px\"><a href=\"#/milestone/" + level.id + "\">Level milestone · 8 questions</a> " + pill(statusOf(mile)) + scoreBit(mile.id) + "</p></section>";
    }).join("");
    return "<section class=\"page\"><p class=\"kicker\">Roadmap</p><h1>Where you are, and what opens next</h1><p class=\"lead\">A locked concept opens when every earlier required check on your path is passed. Optional concepts can be read once those earlier checks are done. They do not replace them.</p>" + blocks + "</section>";
  }

  function pageModule(id) {
    var mod = findModule(id);
    if (!mod) return notFound();
    var concepts = conceptsOf(mod);
    var list = concepts.map(function (concept) {
      var item = { kind: "concept", id: "concept:" + concept.id, concept: concept, onPath: conceptOnPath(concept, Store.get().pathId), levelNumber: mod.levelNumber, title: concept.title };
      return "<a class=\"concept-link\" href=\"#/concept/" + concept.id + "\">" + pill(statusOf(item)) + "<span>" + esc(concept.title) + "</span><span class=\"meta\">" + concept.minutes + " min</span></a>";
    }).join("");
    var notes = concepts.map(function (concept) {
      if (!Store.passed("concept:" + concept.id)) return "";
      return "<h3>" + esc(concept.title) + "</h3><ul>" + concept.takeaways.map(function (item) { return "<li>" + esc(item) + "</li>"; }).join("") + "</ul>";
    }).join("");
    return "<section class=\"page\"><p class=\"crumb\"><a href=\"#/roadmap\">Roadmap</a> · Level " + mod.levelNumber + "</p><p class=\"kicker\">" + esc(mod.levelTitle) + "</p><h1>" + esc(mod.title) + "</h1><p class=\"lead\">" + esc(mod.summary) + "</p><p><strong>Outcome.</strong> " + esc(mod.outcome) + "</p><div class=\"module-list\">" + list + "</div><div class=\"row\"><a class=\"btn\" href=\"#/exercise/" + mod.id + "\">Guided practice</a><a class=\"btn-primary\" href=\"#/assess/" + mod.id + "\">Module assessment</a></div>" + (notes ? "<section class=\"block\"><h2>Revision notes so far</h2>" + notes + "</section>" : "") + "</section>";
  }

  function lockView(block, title) {
    if (block.kind === "path") {
      return "<section class=\"page narrow\"><div class=\"lock\"><p class=\"kicker\">Locked</p><h1>Choose a path before leaving the foundations</h1><p>" + esc(title) + " is outside the shared starting level.</p><a class=\"btn-primary\" href=\"#/paths\">See learning paths</a></div></section>";
    }
    return "<section class=\"page narrow\"><div class=\"lock\"><p class=\"kicker\">Locked</p><h1>Master the previous step first</h1><p><strong>" + esc(title) + "</strong> opens after you pass <a href=\"" + hrefFor(block) + "\">" + esc(block.title) + "</a>.</p><a class=\"btn-primary\" href=\"" + hrefFor(block) + "\">Go to that step</a></div></section>";
  }

  function pageConcept(id) {
    var concept = findConcept(id);
    if (!concept) return notFound();
    var itemId = "concept:" + concept.id;
    var block = blocker(itemId);
    if (block) return lockView(block, concept.title);
    var onPath = conceptOnPath(concept, Store.get().pathId);
    var exampleBits = "";
    if (concept.example.weak || concept.example.good) {
      exampleBits =
        "<div class=\"example-grid\">" +
        (concept.example.weak ? "<div class=\"bad\"><h3>Weaker</h3>" + rich(concept.example.weak) + "</div>" : "") +
        (concept.example.good ? "<div class=\"good\"><h3>Stronger</h3>" + rich(concept.example.good) + "</div>" : "") +
        "</div>";
    }
    var code = "";
    if (concept.example.code) {
      var sample = concept.example.code;
      code =
        "<h3>" + esc(sample.filename || "Example") + "</h3><pre><code>" + esc(sample.source) + "</code></pre>" +
        (sample.expected ? "<p><strong>What you should see.</strong> " + esc(sample.expected) + "</p>" : "") +
        (sample.notes ? "<ul>" + sample.notes.map(function (note) { return "<li><strong>" + esc(note.mark) + ".</strong> " + esc(note.text) + "</li>"; }).join("") + "</ul>" : "") +
        (sample.trouble ? "<h3>If it fails</h3><ul>" + sample.trouble.map(function (item) { return "<li><strong>" + esc(item.problem) + ".</strong> " + esc(item.fix) + "</li>"; }).join("") + "</ul>" : "");
      code += "<button class=\"btn-small\" type=\"button\" data-action=\"copy\" data-copy-id=\"" + remember(sample.source) + "\">Copy code</button>";
    }
    var how = "<ol class=\"steps\">" + concept.how.map(function (step) { return "<li><strong>" + esc(step.step) + ".</strong> " + esc(step.detail) + "</li>"; }).join("") + "</ol>";
    var myths = "<dl class=\"myth\">" + concept.myths.map(function (myth) { return "<div><dt>Myth</dt><dd>" + esc(myth.myth) + "</dd></div><div><dt>Clearer</dt><dd>" + esc(myth.reality) + "</dd></div>"; }).join("") + "</dl>";
    var domains = (concept.application.domains || []).map(function (domain) { return "<span class=\"pill\">" + esc(domain) + "</span>"; }).join("");
    var deeper = concept.technical.deeper ? "<details><summary>Go further</summary>" + rich(concept.technical.deeper) + "</details>" : "";
    var callout = concept.callout ? "<div class=\"callout " + (concept.callout.tone === "caution" ? "callout-caution" : "") + "\"><strong>" + esc(concept.callout.title) + "</strong>" + rich(concept.callout.body) + "</div>" : "";
    var mods = conceptsOf(findModule(concept.moduleId));
    var index = mods.findIndex(function (item) { return item.id === concept.id; });
    var prev = index > 0 ? mods[index - 1] : null;
    var next = index < mods.length - 1 ? mods[index + 1] : null;
    return (
      "<article class=\"page\"><p class=\"crumb\"><a href=\"#/roadmap\">Roadmap</a> · <a href=\"#/module/" + concept.moduleId + "\">" + esc(concept.moduleTitle) + "</a></p>" +
      "<p class=\"kicker\">Level " + concept.levelNumber + " · Concept " + concept.num + (onPath ? "" : " · Optional for your path") + "</p>" +
      "<h1>" + esc(concept.title) + "</h1><p class=\"meta\">" + concept.minutes + " minutes · " + esc(concept.lessonTitle) + "</p>" +
      "<p><strong>Builds on.</strong> " + esc(concept.connects || "The previous concepts in this course.") + "</p>" +
      section("You will learn", rich(concept.objective)) +
      section("Why it matters", rich(concept.why)) +
      section("In plain language", rich(concept.introduction)) +
      "<section class=\"block analogy\"><h2>A familiar comparison</h2><h3>" + esc(concept.analogy.title) + "</h3>" + rich(concept.analogy.body) + "</section>" +
      section("See it in action", "<h3>" + esc(concept.example.title) + "</h3>" + rich(concept.example.context || "") + exampleBits + code + rich(concept.example.walkthrough)) +
      "<section class=\"block\"><h2>Picture it</h2>" + Diagrams.render(concept.visual) + "</section>" +
      section("How it works", how) +
      section("The precise version", rich(concept.technical.summary) + deeper) +
      section("Where people use it", "<h3>" + esc(concept.application.title) + "</h3>" + rich(concept.application.body) + "<div class=\"domains\">" + domains + "</div>") +
      (callout ? "<section class=\"block\">" + callout + "</section>" : "") +
      section("Easy to get wrong", myths) +
      "<section class=\"block takeaways\"><h2>Remember this</h2><ul>" + concept.takeaways.map(function (item) { return "<li>" + esc(item) + "</li>"; }).join("") + "</ul></section>" +
      "<section class=\"block\"><h2>Knowledge check</h2><p>Five questions. You need " + needed(concept.quiz.length) + " of " + concept.quiz.length + ". Checked answers and the score are saved in this browser.</p>" + quizHtml(itemId, concept.quiz) + "</section>" +
      "<nav class=\"pager\">" +
      (prev ? "<a class=\"btn\" href=\"#/concept/" + prev.id + "\">Previous</a>" : "<span></span>") +
      (next ? "<a class=\"btn\" href=\"#/concept/" + next.id + "\">Next concept</a>" : "<a class=\"btn\" href=\"#/assess/" + concept.moduleId + "\">Module assessment</a>") +
      "</nav></article>"
    );
  }

  function section(title, body) {
    return "<section class=\"block\"><h2>" + title + "</h2>" + body + "</section>";
  }

  function quizHtml(itemId, questions) {
    var passed = Store.passed(itemId);
    if (passed && (!quizSession || quizSession.itemId !== itemId)) {
      var row = Store.get().results[itemId];
      return "<div class=\"score-banner good\"><strong>Mastered.</strong><p>Best score " + row.score + " / " + row.total + ". Last attempt " + row.lastScore + " / " + row.lastTotal + ".</p><button class=\"btn\" type=\"button\" data-action=\"retake\" data-id=\"" + esc(itemId) + "\">Retake</button> " + nextLink(itemId) + "</div>";
    }
    var session = liveSession(itemId);
    var html = questions.map(function (question, index) {
      var key = "q" + index;
      var locked = !!session.locked[key];
      var options = optionOrder(question).map(function (oi) {
        var option = question.options[oi];
        var cls = "opt";
        if (!locked && session.picks[key] === oi) cls += " picked";
        if (locked && oi === question.correct) cls += " right";
        if (locked && session.picks[key] === oi && oi !== question.correct) cls += " wrong";
        return "<button type=\"button\" class=\"" + cls + "\" data-action=\"pick\" data-q=\"" + key + "\" data-i=\"" + oi + "\"" + (locked ? " disabled" : "") + ">" + esc(option) + "</button>";
      }).join("");
      var feedback = "";
      if (locked) {
        var good = session.picks[key] === question.correct;
        feedback = "<div class=\"feedback\"><strong>" + (good ? "Yes." : "Not quite.") + "</strong> " + esc(question.explanation) + "</div>";
      }
      var check = !locked ? "<button class=\"btn-small\" type=\"button\" data-action=\"check-q\" data-q=\"" + key + "\"" + (session.picks[key] == null ? " disabled" : "") + ">Check answer</button>" : "";
      return "<article class=\"q-card\"><h3>Question " + (index + 1) + "</h3><p>" + esc(question.prompt) + "</p>" + options + check + feedback + "</article>";
    }).join("");
    var answered = questions.every(function (_, index) { return session.locked["q" + index]; });
    if (!answered) {
      var left = questions.filter(function (_, index) { return !session.locked["q" + index]; }).length;
      return "<div class=\"quiz\">" + html + "<p class=\"meta\">" + left + " still open. The first answer you check is the one that counts. Checked answers stay in this browser if you refresh.</p></div>";
    }
    var score = questions.reduce(function (sum, question, index) {
      return sum + (session.picks["q" + index] === question.correct ? 1 : 0);
    }, 0);
    if (session.recordedKey !== itemId + ":" + score) {
      Store.record(itemId, score, questions.length);
      session.recordedKey = itemId + ":" + score;
    }
    var ok = Store.passed(itemId);
    if (ok) Store.clearDraft(itemId);
    else Store.setDraft(itemId, session, { finished: true, score: score });
    var ok = Store.passed(itemId);
    var banner = ok
      ? "<div class=\"score-banner good\"><strong>You passed this check.</strong><p>This attempt: " + score + " / " + questions.length + ".</p>" + nextLink(itemId) + "</div>"
      : "<div class=\"score-banner bad\"><strong>Not yet.</strong><p>This attempt: " + score + " / " + questions.length + ". You need " + needed(questions.length) + ". Reread the parts that felt fuzzy, then try the check again.</p><button class=\"btn-primary\" type=\"button\" data-action=\"retake\" data-id=\"" + esc(itemId) + "\">Try again</button></div>";
    return "<div class=\"quiz\">" + html + banner + "</div>";
  }

  function optionOrder(question) {
    var order = question.options.map(function (_, index) { return index; });
    var hash = 2166136261;
    var salt = question.prompt + "\n" + question.explanation;
    for (var i = 0; i < salt.length; i += 1) {
      hash ^= salt.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    for (var n = order.length - 1; n > 0; n -= 1) {
      hash = Math.imul(hash, 1664525) + 1013904223;
      var swap = (hash >>> 0) % (n + 1);
      var held = order[n];
      order[n] = order[swap];
      order[swap] = held;
    }
    return order;
  }

  function liveSession(itemId) {
    if (!quizSession || quizSession.itemId !== itemId) {
      var draft = Store.getDraft(itemId);
      var recorded = "";
      if (draft && draft.finished && draft.score != null) recorded = itemId + ":" + draft.score;
      quizSession = {
        itemId: itemId,
        picks: draft ? Object.assign({}, draft.picks) : {},
        locked: draft ? Object.assign({}, draft.locked) : {},
        recordedKey: recorded,
      };
    }
    return quizSession;
  }

  function rememberQuiz(session) {
    if (session && session.itemId) Store.setDraft(session.itemId, session);
  }

  function nextLink(itemId) {
    var items = pathItems();
    var index = items.findIndex(function (item) { return item.id === itemId; });
    if (index === -1) return "<a class=\"btn\" href=\"#/roadmap\">Back to the roadmap</a>";
    var next = items[index + 1];
    if (!next) return "<a class=\"btn-primary\" href=\"#/final\">Final assessment</a>";
    return "<a class=\"btn-primary\" href=\"" + hrefFor(next) + "\">Next: " + esc(next.title) + "</a>";
  }

  function pageQuiz(kind, id) {
    var questions, title, intro, itemId, blurb;
    if (kind === "module") {
      var mod = findModule(id);
      if (!mod) return notFound();
      questions = mod.assessment;
      title = mod.title + " assessment";
      intro = "This exam uses ideas from the whole module. It has " + questions.length + " questions and opens after the module's concepts are mastered.";
      itemId = "module:" + mod.id;
      blurb = mod.summary;
    } else {
      var level = findLevel(id);
      if (!level) return notFound();
      questions = level.milestone;
      title = level.title + " milestone";
      intro = "This milestone samples the whole level with " + questions.length + " questions. It is required only when your path includes every module in the level. Take it without the lesson pages open beside you.";
      itemId = "milestone:" + level.id;
      blurb = level.summary;
    }
    var block = blocker(itemId);
    if (block) return lockView(block, title);
    return "<section class=\"page narrow\"><p class=\"kicker\">Assessment</p><h1>" + esc(title) + "</h1><p class=\"lead\">" + esc(intro) + "</p><p>" + esc(blurb) + "</p><p>You need " + needed(questions.length) + " of " + questions.length + ". Your score is saved in this browser.</p>" + quizHtml(itemId, questions) + "</section>";
  }

  function pageExercise(id) {
    var mod = findModule(id);
    if (!mod) return notFound();
    var block = blocker("module:" + mod.id);
    if (block && block.kind !== "module") {
      var conceptPending = conceptsOf(mod).some(function (concept) {
        return conceptOnPath(concept, Store.get().pathId) && !Store.passed("concept:" + concept.id);
      });
      if (!Store.get().pathId && mod.levelNumber > 1) return lockView({ kind: "path" }, mod.exercise.title);
      if (conceptPending) return lockView(block, mod.exercise.title);
    }
    var exercise = mod.exercise;
    var done = !!Store.get().exercises[mod.id];
    var prompt = exercise.prompt ? "<h2>A prompt you can adapt</h2><pre><code>" + esc(exercise.prompt) + "</code></pre><button class=\"btn-small\" type=\"button\" data-action=\"copy\" data-copy-id=\"" + remember(exercise.prompt) + "\">Copy prompt</button>" : "";
    return "<section class=\"page narrow\"><p class=\"crumb\"><a href=\"#/module/" + mod.id + "\">" + esc(mod.title) + "</a></p><p class=\"kicker\">Guided practice · " + esc(exercise.audience || "Everyone") + "</p><h1>" + esc(exercise.title) + "</h1><p>" + esc(exercise.goal) + "</p><p class=\"meta\">About " + (exercise.minutes || 20) + " minutes. " + (done ? "Marked complete on this device." : "Not marked complete yet.") + "</p><h2>Steps</h2><ol class=\"steps\">" + exercise.steps.map(function (step) { return "<li>" + esc(step) + "</li>"; }).join("") + "</ol>" + prompt + "<h2>Deliverable</h2>" + rich(exercise.deliverable) + "<h2>A strong result looks like</h2>" + rich(exercise.model) + "<h2>Check yourself</h2><ul>" + exercise.check.map(function (item) { return "<li>" + esc(item) + "</li>"; }).join("") + "</ul><button class=\"btn-primary\" type=\"button\" data-action=\"exercise\" data-id=\"" + mod.id + "\">" + (done ? "Completed" : "Mark this practice complete") + "</button><p class=\"fineprint\">This records practice. It is not the mastery check.</p></section>";
  }

  function pageProjects() {
    var cards = window.Meridian.projects.map(function (project) {
      var state = Store.get().projects[project.id] || { checks: {} };
      var done = project.rubric.filter(function (_, index) { return state.checks[index]; }).length;
      return "<a class=\"card-link\" href=\"#/project/" + project.id + "\"><p class=\"kicker\">" + esc(project.kind) + "</p><h3>" + esc(project.title) + "</h3><p>" + esc(project.summary) + "</p><p class=\"meta\">" + done + " / " + project.rubric.length + " checks · " + esc(project.audience) + "</p></a>";
    }).join("");
    return "<section class=\"page\"><p class=\"kicker\">Practice</p><h1>Projects</h1><p class=\"lead\">Projects combine several lessons. The capstone is part of a complete learning record. Mini-projects are strongly recommended and tracked on this device.</p><div class=\"grid-2\">" + cards + "</div></section>";
  }

  function pageProject(id) {
    var project = window.Meridian.projects.filter(function (item) { return item.id === id; })[0];
    if (!project) return notFound();
    var state = Store.get().projects[project.id] || { checks: {} };
    var steps = "<ol class=\"steps\">" + project.steps.map(function (step) { return "<li>" + esc(step) + "</li>"; }).join("") + "</ol>";
    var rubric = project.rubric.map(function (item, index) {
      var checked = state.checks[index] ? " checked" : "";
      return "<label class=\"card\"><input type=\"checkbox\" data-project-check=\"" + project.id + "\" data-i=\"" + index + "\"" + checked + "> " + esc(item) + "</label>";
    }).join("");
    return "<section class=\"page narrow\"><p class=\"crumb\"><a href=\"#/projects\">Projects</a></p><p class=\"kicker\">" + esc(project.kind) + " · " + esc(project.audience) + "</p><h1>" + esc(project.title) + "</h1>" + rich(project.summary) + "<p><strong>When to do it.</strong> " + esc(project.when) + "</p><h2>Steps</h2>" + steps + "<h2>Deliverable</h2>" + rich(project.deliverable) + "<h2 id=\"project-status\">Self-check</h2><div class=\"grid-2\">" + rubric + "</div></section>";
  }

  function pageGlossary() {
    var query = (document.getElementById("finder") && document.getElementById("finder").value) || window.MeridianGlossaryQuery || "";
    var terms = window.Meridian.glossary.filter(function (term) {
      var hay = (term.term + " " + term.plain + " " + term.why).toLowerCase();
      return hay.indexOf(query.toLowerCase()) !== -1;
    });
    var list = terms.map(function (term) {
      var link = term.concept ? " · <a href=\"#/concept/" + term.concept + "\">Taught in context</a>" : "";
      return "<article class=\"card glossary-item\"><h2>" + esc(term.term) + "</h2><p>" + esc(term.plain) + "</p><p><strong>Why you care.</strong> " + esc(term.why) + link + "</p></article>";
    }).join("");
    return "<section class=\"page\"><p class=\"kicker\">Glossary</p><h1>Words this course actually uses</h1><p class=\"lead\">Definitions here are enough for the lessons. A link means the idea also has a full concept page.</p><input class=\"search\" id=\"finder\" type=\"search\" placeholder=\"Search terms\" value=\"" + esc(query) + "\"><div style=\"margin-top:14px\">" + (list || "<p>No term matches that search.</p>") + "</div></section>";
  }

  function pageReview() {
    var concepts = everyConcept().filter(function (concept) { return Store.passed("concept:" + concept.id); });
    if (!concepts.length) {
      return "<section class=\"page narrow\"><h1>Review notes</h1><p>Notes appear here after you master a concept. They are the takeaways, gathered in one place.</p><a class=\"btn-primary\" href=\"#/concept/c01\">Start with the first concept</a></section>";
    }
    var html = concepts.map(function (concept) {
      var row = Store.get().results["concept:" + concept.id];
      var shaky = row && row.score < row.total;
      return "<article class=\"card\"><p class=\"kicker\">Level " + concept.levelNumber + (shaky ? " · Worth another look" : "") + "</p><h2><a href=\"#/concept/" + concept.id + "\">" + esc(concept.title) + "</a></h2><ul>" + concept.takeaways.map(function (item) { return "<li>" + esc(item) + "</li>"; }).join("") + "</ul></article>";
    }).join("");
    return "<section class=\"page\"><p class=\"kicker\">Revision</p><h1>What you have already mastered</h1><div class=\"grid-2\">" + html + "</div></section>";
  }

  function finalQuestions() {
    var pathId = Store.get().pathId;
    var pools = window.Meridian.finalPools || { core: [] };
    var extraKey = pathId === "full" || pathId === "engineer" ? "complete" : pathId;
    return (pools.core || []).concat((pools[extraKey] || []));
  }

  function pageFinal() {
    var block = finalBlocker();
    if (block) return lockView(block, "Final assessment");
    var questions = finalQuestions();
    if (questions.length < 5) return "<section class=\"page\"><h1>Final assessment</h1><p>The final question pool did not load.</p></section>";
    return "<section class=\"page narrow\"><p class=\"kicker\">Milestone</p><h1>Final assessment</h1><p class=\"lead\">These questions sample your whole path, so this exam is longer than a module assessment. You need " + needed(questions.length) + " of " + questions.length + ". The score is saved in this browser.</p>" + quizHtml("final", questions) + "</section>";
  }

  function pageRecord() {
    var path = pathById(Store.get().pathId);
    var stats = progressStats();
    var finalRow = Store.get().results.final;
    var capstone = window.Meridian.projects.filter(function (project) { return project.id === "capstone"; })[0];
    var checks = (Store.get().projects.capstone || { checks: {} }).checks;
    var capstoneDone = capstone && capstone.rubric.every(function (_, index) { return checks[index]; });
    var complete = path && stats.done === stats.total && Store.passed("final") && capstoneDone;
    return "<section class=\"page narrow\"><p class=\"kicker\">Local record</p><h1>" + (complete ? "Path complete" : "Learning record") + "</h1><div class=\"record\"><p>This is a personal study record stored in this browser. It is not an accredited certificate.</p><p><strong>Path.</strong> " + esc(path ? path.title : "Not chosen") + "</p><p><strong>Required checks.</strong> " + stats.done + " / " + stats.total + "</p><p><strong>Final.</strong> " + (finalRow ? finalRow.score + " / " + finalRow.total : "Not passed") + "</p><p><strong>Capstone self-check.</strong> " + (capstoneDone ? "Complete" : "Still open") + "</p><p><strong>Date.</strong> " + esc(new Date().toLocaleDateString()) + "</p></div><div class=\"row\"><a class=\"btn\" href=\"#/projects\">Projects</a><a class=\"btn\" href=\"#/roadmap\">Roadmap</a></div></section>";
  }

  function pageLab() {
    var prompt = assembleLab();
    return "<section class=\"page\"><p class=\"kicker\">Practice</p><h1>Prompt lab</h1><p class=\"lead\">Assemble a prompt from parts. This page does not call a model. Paste the result into whichever assistant you use, then judge the answer with the evaluation lesson.</p><div class=\"lab-grid\"><div>" +
      field("role", "Role", "Who should the assistant be?") +
      field("task", "Task", "What should it produce?") +
      field("context", "Context", "What does it need to know?") +
      field("constraints", "Constraints", "What should it avoid or respect?") +
      field("format", "Format", "What shape should the answer take?") +
      field("example", "Example", "Optional: a small sample of the quality you want") +
      "</div><div><h2>Assembled prompt</h2><div class=\"preview\" id=\"lab-preview\">" + esc(prompt) + "</div><div class=\"row\"><button class=\"btn-primary\" type=\"button\" data-action=\"copy\" data-copy-id=\"" + remember(prompt) + "\">Copy prompt</button></div><ul class=\"checks\" id=\"lab-checks\">" + labChecks() + "</ul></div></div></section>";
  }

  function field(key, label, help) {
    return "<label class=\"block\"><strong>" + label + "</strong><br><span class=\"meta\">" + help + "</span><textarea data-lab=\"" + key + "\">" + esc(lab[key]) + "</textarea></label>";
  }

  function assembleLab() {
    var lines = [];
    if (lab.role) lines.push("Role: " + lab.role.trim());
    if (lab.task) lines.push("Task: " + lab.task.trim());
    if (lab.context) lines.push("Context: " + lab.context.trim());
    if (lab.constraints) lines.push("Constraints: " + lab.constraints.trim());
    if (lab.format) lines.push("Output format: " + lab.format.trim());
    if (lab.example) lines.push("Example of the quality I want:\n" + lab.example.trim());
    return lines.join("\n\n") || "Fill in the task first. The other parts make the answer easier to use.";
  }

  function labChecks() {
    var rows = [
      [!!lab.task.trim(), "Names a concrete task"],
      [!!lab.context.trim(), "Gives context the model cannot know"],
      [!!lab.constraints.trim(), "States a limit or a thing to avoid"],
      [!!lab.format.trim(), "Says what shape the answer should take"],
    ];
    return rows.map(function (row) { return "<li class=\"" + (row[0] ? "ok" : "") + "\">" + (row[0] ? "Yes. " : "Add. ") + row[1] + "</li>"; }).join("");
  }

  function pageTokens() {
    var pieces = approximateTokens(tokenText);
    var chips = pieces.map(function (piece) { return "<li><span>" + esc(piece) + "</span></li>"; }).join("");
    return "<section class=\"page narrow\"><p class=\"kicker\">Practice</p><h1>Token lab</h1><div class=\"callout-caution callout\"><strong>This is an approximation.</strong><p>Real products use a trained tokenizer, often a byte-pair encoding. Counts here will not match a vendor's bill. The point is to see that models receive pieces, and that pieces are not always dictionary words.</p></div><textarea id=\"token-box\">" + esc(tokenText) + "</textarea><p class=\"meta\" id=\"token-count\">" + pieces.length + " approximate pieces</p><ul class=\"token-row\" id=\"token-chips\">" + chips + "</ul></section>";
  }

  function approximateTokens(text) {
    var rough = String(text).match(/[A-Za-z]+|[0-9]+|[^\sA-Za-z0-9]/g) || [];
    var pieces = [];
    rough.forEach(function (part) {
      if (part.length <= 6) pieces.push(part);
      else {
        for (var i = 0; i < part.length; i += 4) pieces.push(part.slice(i, i + 4));
      }
    });
    return pieces;
  }

  function pageReferences() {
    var groups = {};
    window.Meridian.references.forEach(function (item) {
      groups[item.group] = groups[item.group] || [];
      groups[item.group].push(item);
    });
    var html = Object.keys(groups).map(function (group) {
      var items = groups[group].map(function (item) {
        return "<li><strong>" + esc(item.title) + ".</strong> " + esc(item.note) + "</li>";
      }).join("");
      return "<section class=\"block\"><h2>" + esc(group) + "</h2><ul>" + items + "</ul></section>";
    }).join("");
    return "<section class=\"page narrow\"><p class=\"kicker\">Optional</p><h1>Further reading</h1><p class=\"lead\">You can finish every lesson without opening these. They are here when you want a primary source. Vendor documentation goes out of date; read the current page for any product you depend on.</p>" + html + "</section>";
  }

  function pageSettings() {
    var threshold = Store.get().threshold;
    var options = [0.6, 0.8, 1].map(function (value) {
      return "<option value=\"" + value + "\"" + (value === threshold ? " selected" : "") + ">" + Math.round(value * 100) + "%</option>";
    }).join("");
    return "<section class=\"page narrow\"><p class=\"kicker\">Settings</p><h1>Mastery and saved progress</h1><p>The mastery mark decides which saved scores still count. 80% means at least 4 of 5. Raising the mark can lock a step you previously passed.</p><label><strong>Mastery mark</strong><select id=\"threshold\">" + options + "</select></label><div class=\"row\"><button class=\"btn-primary\" type=\"button\" data-action=\"save-threshold\">Save</button><button class=\"btn\" type=\"button\" data-action=\"reset\">Erase progress on this device</button></div><p class=\"fineprint\">Erasing cannot be undone. It only affects this browser.</p></section>";
  }

  function notFound() {
    return "<section class=\"page narrow\"><h1>That page is not in the course</h1><p><a href=\"#/\">Return home</a></p></section>";
  }

  function finalStatus() {
    if (Store.passed("final")) return "done";
    if (!Store.get().pathId || finalBlocker()) return "locked";
    return "ready";
  }

  function progressRow(item) {
    var status = item.kind === "final" ? finalStatus() : statusOf(item);
    var kind = {
      concept: "Knowledge check · 5 questions",
      module: "Module assessment · 8 questions",
      milestone: "Level milestone · 8 questions",
      final: "Final assessment",
    }[item.kind] || "Check";
    var pathNote = item.onPath ? "" : " · Not required on this path";
    return "<a class=\"concept-link\" href=\"" + hrefFor(item) + "\">" + pill(status) + "<span><strong>" + esc(item.title) + "</strong><br><span class=\"meta\">" + kind + pathNote + "</span></span><span class=\"meta\">" + esc(progressDetail(item.id)) + "</span></a>";
  }

  function pageProgress() {
    var path = pathById(Store.get().pathId);
    var stats = progressStats();
    var blocks = levels().map(function (level) {
      var items = itemsFor(Store.get().pathId).filter(function (item) {
        return item.levelNumber === level.number;
      });
      return "<section class=\"block\"><p class=\"kicker\">Level " + level.number + "</p><h2>" + esc(level.title) + "</h2><div class=\"module-list\">" + items.map(progressRow).join("") + "</div></section>";
    }).join("");
    var practice = "";
    levels().forEach(function (level) {
      level.modules.forEach(function (mod) {
        if (!Store.get().exercises[mod.id]) return;
        practice += "<li><a href=\"#/exercise/" + mod.id + "\">" + esc(mod.title) + "</a> practice marked complete</li>";
      });
    });
    var projects = window.Meridian.projects.map(function (project) {
      var saved = Store.get().projects[project.id] || { checks: {} };
      var done = project.rubric.filter(function (_, index) { return saved.checks[index]; }).length;
      if (!done) return "";
      return "<li><a href=\"#/project/" + project.id + "\">" + esc(project.title) + "</a> · " + done + " / " + project.rubric.length + " checks</li>";
    }).join("");
    var extra = practice || projects ? "<section class=\"block\"><h2>Practice and projects saved here</h2><ul>" + practice + projects + "</ul></section>" : "";
    var finalItem = { kind: "final", id: "final", title: "Final assessment", onPath: !!path };
    return (
      "<section class=\"page\"><p class=\"kicker\">This browser</p><h1>Your progress</h1><p class=\"lead\">" +
      esc(path ? path.title : "Foundations first") +
      ". Every score below is saved in this browser. Refreshing keeps it. A different browser, a private window, or cleared site data starts you over.</p>" +
      pathMeter(stats, false) +
      "<p class=\"meta\" style=\"margin-top:14px\">" + stats.done + " of " + stats.total + " required checks. Mastery mark " + Math.round(Store.get().threshold * 100) + "%.</p>" +
      blocks +
      "<section class=\"block\"><h2>Finish</h2><div class=\"module-list\">" + progressRow(finalItem) + "</div><p><a href=\"#/record\">Learning record</a></p></section>" +
      extra +
      "</section>"
    );
  }

  function view(route) {
    if (route.name === "home") return pageHome();
    if (route.name === "guide") return pageGuide();
    if (route.name === "paths") return pagePaths();
    if (route.name === "roadmap") return pageRoadmap();
    if (route.name === "progress") return pageProgress();
    if (route.name === "module") return pageModule(route.id);
    if (route.name === "concept") return pageConcept(route.id);
    if (route.name === "assess") return pageQuiz("module", route.id);
    if (route.name === "milestone") return pageQuiz("milestone", route.id);
    if (route.name === "exercise") return pageExercise(route.id);
    if (route.name === "projects") return pageProjects();
    if (route.name === "project") return pageProject(route.id);
    if (route.name === "glossary") return pageGlossary();
    if (route.name === "review") return pageReview();
    if (route.name === "final") return pageFinal();
    if (route.name === "record") return pageRecord();
    if (route.name === "lab") return pageLab();
    if (route.name === "tokens") return pageTokens();
    if (route.name === "references") return pageReferences();
    if (route.name === "settings") return pageSettings();
    return notFound();
  }

  function render(options) {
    copies = {};
    var route = parseRoute();
    var titles = {
      home: "Home",
      guide: "How to study",
      paths: "Paths",
      roadmap: "Roadmap",
      progress: "Your progress",
      concept: "Concept",
      final: "Final assessment",
    };
    var pageTitle = titles[route.name];
    document.title = pageTitle ? pageTitle + " · GenAI Mastery" : "GenAI Mastery";
    var y = window.scrollY;
    try {
      document.getElementById("app").innerHTML = shell(route, view(route));
    } catch (err) {
      document.getElementById("app").innerHTML = "<main class=\"page\"><h1>This page could not be drawn</h1><p>" + esc(err.message) + "</p></main>";
      console.error(err);
    }
    if (options && options.keepScroll) window.scrollTo(0, y);
    else window.scrollTo(0, 0);
  }

  function onClick(event) {
    var link = event.target.closest(".nav a, .side-progress");
    if (link) document.body.classList.remove("nav-open");
    var btn = event.target.closest("[data-action]");
    if (!btn) return;
    var action = btn.dataset.action;
    if (action === "menu") {
      document.body.classList.toggle("nav-open");
      return;
    }
    if (action === "set-path") {
      Store.update({ pathId: btn.dataset.path, onboarded: true });
      location.hash = "#/";
      render();
      return;
    }
    if (action === "recommend") {
      recommend[btn.dataset.q] = btn.dataset.v;
      render({ keepScroll: true });
      var picked = suggestPath() && document.getElementById("path-" + suggestPath());
      if (picked) picked.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (action === "pick") {
      var session = liveSession(quizSession ? quizSession.itemId : "");
      if (!session || !session.itemId || session.locked[btn.dataset.q]) return;
      session.picks[btn.dataset.q] = Number(btn.dataset.i);
      rememberQuiz(session);
      render({ keepScroll: true });
      return;
    }
    if (action === "check-q") {
      var current = quizSession;
      if (!current || current.picks[btn.dataset.q] == null) return;
      current.locked[btn.dataset.q] = true;
      rememberQuiz(current);
      render({ keepScroll: true });
      return;
    }
    if (action === "retake") {
      Store.clearDraft(btn.dataset.id);
      quizSession = { itemId: btn.dataset.id, picks: {}, locked: {}, recordedKey: "" };
      render({ keepScroll: true });
      return;
    }
    if (action === "copy") {
      var text = copies[btn.dataset.copyId] || "";
      copyText(text, btn);
      return;
    }
    if (action === "exercise") {
      Store.setExercise(btn.dataset.id, true);
      render({ keepScroll: true });
      return;
    }
    if (action === "save-threshold") {
      var select = document.getElementById("threshold");
      Store.update({ threshold: Number(select.value) });
      render();
      return;
    }
    if (action === "reset") {
      if (window.confirm("Erase all GenAI Mastery progress saved in this browser?")) {
        Store.reset();
        quizSession = null;
        location.hash = "#/";
        render();
      }
    }
  }

  function onInput(event) {
    var target = event.target;
    if (target.id === "finder") {
      window.MeridianGlossaryQuery = target.value;
      render({ keepScroll: true });
      var box = document.getElementById("finder");
      if (box) {
        box.focus();
        var pos = box.value.length;
        box.setSelectionRange(pos, pos);
      }
      return;
    }
    if (target.dataset.lab) {
      lab[target.dataset.lab] = target.value;
      var preview = document.getElementById("lab-preview");
      var checks = document.getElementById("lab-checks");
      var copy = document.querySelector("[data-copy-id]");
      var text = assembleLab();
      if (preview) preview.textContent = text;
      if (checks) checks.innerHTML = labChecks();
      if (copy && copies[copy.dataset.copyId] != null) copies[copy.dataset.copyId] = text;
      return;
    }
    if (target.id === "token-box") {
      tokenText = target.value;
      var pieces = approximateTokens(tokenText);
      var count = document.getElementById("token-count");
      var chips = document.getElementById("token-chips");
      if (count) count.textContent = pieces.length + " approximate pieces";
      if (chips) chips.innerHTML = pieces.map(function (piece) { return "<li><span>" + esc(piece) + "</span></li>"; }).join("");
    }
  }

  function onChange(event) {
    var target = event.target;
    if (target.dataset.projectCheck) {
      Store.setProjectCheck(target.dataset.projectCheck, target.dataset.i, target.checked);
    }
  }

  function copyText(text, btn) {
    function done() { btn.textContent = "Copied"; }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(text); done(); });
      return;
    }
    fallback(text);
    done();
  }

  function fallback(text) {
    var area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    try { document.execCommand("copy"); } catch (err) { /* ignore */ }
    area.remove();
  }

  function reconcileExamLengths() {
    levels().forEach(function (level) {
      Store.dropIfTotalMismatch("milestone:" + level.id, level.milestone.length);
      level.modules.forEach(function (mod) {
        Store.dropIfTotalMismatch("module:" + mod.id, mod.assessment.length);
        conceptsOf(mod).forEach(function (concept) {
          Store.dropIfTotalMismatch("concept:" + concept.id, concept.quiz.length);
        });
      });
    });
    var finalLength = finalQuestions().length;
    if (finalLength) Store.dropIfTotalMismatch("final", finalLength);
  }

  document.body.addEventListener("click", onClick);
  document.body.addEventListener("input", onInput);
  document.body.addEventListener("change", onChange);
  window.addEventListener("hashchange", function () { render(); });
  reconcileExamLengths();
  render();
})();
