(function () {
  var esc = function (value) {
    return window.MeridianUtil.esc(value);
  };

  function titleOf(spec) {
    return "<h3>" + esc(spec.title || "Diagram") + "</h3>";
  }

  function captionOf(spec) {
    if (!spec.caption) return "";
    return "<figcaption>" + esc(spec.caption) + "</figcaption>";
  }

  function flow(spec) {
    var items = (spec.nodes || [])
      .map(function (node, index) {
        return (
          "<li><span class=\"flow-index\">" +
          (index + 1) +
          "</span><strong>" +
          esc(node.label) +
          "</strong>" +
          (node.sub ? "<em>" + esc(node.sub) + "</em>" : "") +
          "</li>"
        );
      })
      .join("");
    return "<ol class=\"flow\">" + items + "</ol>";
  }

  function compare(spec) {
    var headers = spec.columns || [];
    var head =
      "<tr><th></th>" +
      headers
        .map(function (column) {
          return "<th>" + esc(column) + "</th>";
        })
        .join("") +
      "</tr>";
    var body = (spec.rows || [])
      .map(function (row) {
        return (
          "<tr><th>" +
          esc(row.label) +
          "</th>" +
          (row.cells || [])
            .map(function (cell) {
              return "<td>" + esc(cell) + "</td>";
            })
            .join("") +
          "</tr>"
        );
      })
      .join("");
    return "<div class=\"table-scroll\"><table><thead>" + head + "</thead><tbody>" + body + "</tbody></table></div>";
  }

  function split(spec) {
    function side(block, tone) {
      var points = (block.points || [])
        .map(function (point) {
          return "<li>" + esc(point) + "</li>";
        })
        .join("");
      return (
        "<div class=\"split-card " +
        tone +
        "\"><h4>" +
        esc(block.title) +
        "</h4><ul>" +
        points +
        "</ul></div>"
      );
    }
    return "<div class=\"split\">" + side(spec.left || { title: "", points: [] }, "bad") + side(spec.right || { title: "", points: [] }, "good") + "</div>";
  }

  function layers(spec) {
    var items = (spec.layers || [])
      .map(function (layer) {
        return "<li><strong>" + esc(layer.label) + "</strong><span>" + esc(layer.note || "") + "</span></li>";
      })
      .join("");
    return "<ol class=\"layers\">" + items + "</ol>";
  }

  function stack(spec) {
    var items = (spec.items || [])
      .map(function (item) {
        return "<li><strong>" + esc(item.label) + "</strong><span>" + esc(item.note || "") + "</span></li>";
      })
      .join("");
    return "<ol class=\"stack\">" + items + "</ol>";
  }

  function tokens(spec) {
    var chips = (spec.tokens || [])
      .map(function (token) {
        return "<li><span>" + esc(token.text) + "</span>" + (token.note ? "<small>" + esc(token.note) + "</small>" : "") + "</li>";
      })
      .join("");
    return "<ul class=\"token-row\">" + chips + "</ul>";
  }

  function attention(spec) {
    var words = spec.words || [];
    var grid = spec.grid || [];
    var head =
      "<tr><th></th>" +
      words
        .map(function (word) {
          return "<th>" + esc(word) + "</th>";
        })
        .join("") +
      "</tr>";
    var body = words
      .map(function (word, row) {
        var cells = words
          .map(function (_, col) {
            var value = grid[row] && typeof grid[row][col] === "number" ? grid[row][col] : 0;
            var ink = Math.round(255 - value * 175);
            var bg = "rgba(184, 67, 36, " + (0.08 + value * 0.85) + ")";
            return "<td style=\"background:" + bg + ";color:rgb(" + ink + "," + ink + "," + ink + ")\">" + value.toFixed(1) + "</td>";
          })
          .join("");
        return "<tr><th>" + esc(word) + "</th>" + cells + "</tr>";
      })
      .join("");
    return "<div class=\"table-scroll\"><table class=\"attn\"><thead>" + head + "</thead><tbody>" + body + "</tbody></table></div>";
  }

  function cycle(spec) {
    var items = (spec.steps || [])
      .map(function (step, index) {
        return "<li><span>" + (index + 1) + "</span>" + esc(step) + "</li>";
      })
      .join("");
    return "<ol class=\"cycle\">" + items + "</ol>";
  }

  function annotate(spec) {
    var parts = (spec.parts || [])
      .map(function (part) {
        return "<li><span>" + esc(part.label) + "</span><p>" + esc(part.text) + "</p></li>";
      })
      .join("");
    return "<ol class=\"annotate\">" + parts + "</ol>";
  }

  function bars(spec) {
    var items = (spec.items || [])
      .map(function (item) {
        var value = Math.max(0, Math.min(100, Number(item.value) || 0));
        return (
          "<li><div class=\"bar-label\"><strong>" +
          esc(item.label) +
          "</strong><span>" +
          esc(item.note || "") +
          "</span></div><div class=\"bar-track\"><div class=\"bar-fill\" style=\"width:" +
          value +
          "%\"></div></div></li>"
        );
      })
      .join("");
    return "<ul class=\"bars\">" + items + "</ul>";
  }

  function render(spec) {
    if (!spec || !spec.kind) return "";
    var body = "";
    if (spec.kind === "flow") body = flow(spec);
    else if (spec.kind === "compare") body = compare(spec);
    else if (spec.kind === "split") body = split(spec);
    else if (spec.kind === "layers") body = layers(spec);
    else if (spec.kind === "stack") body = stack(spec);
    else if (spec.kind === "tokens") body = tokens(spec);
    else if (spec.kind === "attention") body = attention(spec);
    else if (spec.kind === "cycle") body = cycle(spec);
    else if (spec.kind === "annotate") body = annotate(spec);
    else if (spec.kind === "bars") body = bars(spec);
    else body = "<p>This diagram type is not available.</p>";
    var note =
      spec.kind === "attention"
        ? "<p class=\"diagram-note\">The numbers are a teaching sketch, not the weights inside a real model.</p>"
        : spec.kind === "bars"
          ? "<p class=\"diagram-note\">The lengths are a judgment aid, not a measurement from a benchmark.</p>"
          : "";
    return "<figure class=\"diagram\">" + titleOf(spec) + body + note + captionOf(spec) + "</figure>";
  }

  window.MeridianDiagrams = { render: render };
})();
