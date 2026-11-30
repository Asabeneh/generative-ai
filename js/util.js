(function () {
  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function inline(escaped) {
    return escaped
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  }

  function rich(text) {
    if (!text) return "";
    return String(text)
      .trim()
      .split(/\n\n+/)
      .map(function (block) {
        var lines = block.split("\n");
        if (lines.length && lines.every(function (line) { return line.indexOf("- ") === 0; })) {
          return (
            "<ul>" +
            lines
              .map(function (line) {
                return "<li>" + inline(esc(line.slice(2))) + "</li>";
              })
              .join("") +
            "</ul>"
          );
        }
        return "<p>" + inline(esc(lines.join("\n"))).replace(/\n/g, "<br>") + "</p>";
      })
      .join("");
  }

  window.MeridianUtil = { esc: esc, rich: rich };
})();
