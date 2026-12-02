/* aifirstmove.com search results page.
   Reads the search from the page address (/search/?q=...), asks the site's search service,
   and shows what comes back as cards in the same style as the Blog page: articles and
   guides that match, then pages they link to, then Glossary terms.
   The search box itself is in the header and is written by assets/site.js. */
(function () {
  "use strict";
  var SERVICE = "https://search.aifirstmove.com/search";
  var list = document.getElementById("results");
  var title = document.getElementById("search-title");
  var count = document.getElementById("search-count");
  if (!list || !title || !count) return;

  var self = document.currentScript || document.querySelector('script[src*="assets/search.js"]');
  var root = self ? (self.getAttribute("src") || "").replace(/assets\/search\.js.*$/, "") : "../";
  /* Addresses come back as site paths such as /blog/some-post/. Anything else is ignored. */
  function link(path) { return typeof path === "string" && /^\/(?!\/)/.test(path) ? root + path.slice(1) : null; }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  var q = "";
  try { q = (new URLSearchParams(location.search).get("q") || "").replace(/\s+/g, " ").trim().slice(0, 100); } catch (e) {}
  if (!q) return;

  document.title = "Search: " + q + " | AI First Move";
  title.textContent = "Results for “" + q + "”";
  count.textContent = "Searching…";

  function card(item) {
    var href = link(item.url);
    if (!href || !item.title) return null;
    if (item.kind === "term") {
      var box = el("div", "post-card post-card-term");
      box.appendChild(el("span", "card-label", "Glossary"));
      var h = el("h2");
      var a = el("a", "", item.title);
      a.href = href;
      h.appendChild(a);
      box.appendChild(h);
      box.appendChild(el("p", "", item.summary || ""));
      var moreHref = item.more && link(item.more.url);
      if (moreHref && item.more.title) {
        var more = el("p", "card-more", "Learn more: ");
        var m = el("a", "", item.more.title);
        m.href = moreHref;
        more.appendChild(m);
        box.appendChild(more);
      }
      return box;
    }
    var c = el("a", "post-card");
    c.href = href;
    var img = item.kind === "post" && link(item.image);
    if (img) {
      var pic = el("img");
      pic.src = img; pic.alt = ""; pic.width = 1536; pic.height = 864; pic.loading = "lazy";
      c.appendChild(pic);
    }
    if (item.kind === "guide") c.appendChild(el("span", "card-label", "Guide"));
    else if (item.dateText) { var t = el("time", "", item.dateText); if (item.date) t.setAttribute("datetime", item.date); c.appendChild(t); }
    c.appendChild(el("h2", "", item.title));
    c.appendChild(el("p", "", item.summary || ""));
    return c;
  }

  function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }

  /* Shown when nothing is found or the search cannot be reached: other ways in. */
  function otherWays(lead) {
    count.textContent = lead;
    var box = el("div", "search-help");
    var p = el("p", "", "You could try different words, or start from one of these:");
    box.appendChild(p);
    var ul = el("ul");
    var ways = [["Browse all articles", "blog/"], ["Look up a word in the Glossary", "glossary/"], ["Tell us what you are looking for", "contact/"]];
    for (var i = 0; i < ways.length; i++) {
      var li = el("li"), a = el("a", "", ways[i][0]);
      a.href = root + ways[i][1];
      li.appendChild(a); ul.appendChild(li);
    }
    box.appendChild(ul);
    list.parentNode.insertBefore(box, list);
  }

  var done = false;
  var timer = setTimeout(function () { if (!done) { done = true; otherWays("Search is not working right now."); } }, 12000);

  fetch(SERVICE + "?q=" + encodeURIComponent(q), { headers: { "Accept": "application/json" } })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (done) return;
      done = true; clearTimeout(timer);
      if (!data || !data.ok || !Array.isArray(data.results)) { otherWays("Search is not working right now."); return; }
      var pages = 0, terms = 0;
      for (var i = 0; i < data.results.length; i++) {
        var c = card(data.results[i]);
        if (!c) continue;
        list.appendChild(c);
        if (data.results[i].kind === "term") terms++; else pages++;
      }
      if (!pages && !terms) { otherWays("Nothing found for “" + q + "”."); return; }
      var parts = [];
      if (pages) parts.push(plural(pages, "article or guide", "articles and guides"));
      if (terms) parts.push(plural(terms, "Glossary term", "Glossary terms"));
      count.textContent = parts.join(" and ") + ".";
    })
    .catch(function () {
      if (done) return;
      done = true; clearTimeout(timer);
      otherWays("Search is not working right now.");
    });
})();
