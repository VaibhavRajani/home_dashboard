(function () {
  "use strict";
  var key = "", busy = false, generation = 0;
  var status = document.getElementById("smart-status");
  var list = document.getElementById("smart-devices");
  var count = document.getElementById("smart-count");
  var form = document.getElementById("smart-login");
  if (!form) return;
  function request(method, body, done) {
    var xhr = new XMLHttpRequest();
    var current = generation;
    xhr.open(method, "/api/smart-home", true);
    xhr.timeout = 30000;
    xhr.setRequestHeader("X-Smart-Home-Key", key);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.onload = function () {
      if (current !== generation) return;
      var data;
      try { data = JSON.parse(xhr.responseText); } catch (e) { data = {}; }
      done(xhr.status === 200 ? null : (data.error || "Request failed."), data);
    };
    xhr.onerror = xhr.ontimeout = function () { if (current === generation) done("Connection unavailable."); };
    xhr.send(body ? JSON.stringify(body) : null);
  }
  function element(tag, value, cls) {
    var el = document.createElement(tag);
    if (value) el.textContent = value;
    if (cls) el.className = cls;
    return el;
  }
  function render(devices) {
    list.textContent = "";
    count.textContent = String(devices.filter(function(d){return d.state === "on";}).length);
    var groups = [["light","Lights","☀"],["switch","Smart plugs & switches","⏻"],["media_player","Speakers & media","♫"]];
    groups.forEach(function(group) {
      var matches = devices.filter(function(d){return d.kind === group[0];});
      if (!matches.length) return;
      var section = element("section", "", "smart-group"), grid = element("div", "", "smart-grid");
      section.appendChild(element("h2", group[1]));
      matches.forEach(function(d) {
        var card = element("article", "", "smart-card" + (d.state === "on" ? " is-on" : ""));
        card.appendChild(element("span", group[2], "smart-icon"));
        card.appendChild(element("h3", d.name));
        card.appendChild(element("p", d.state + (d.state === "on" && typeof d.brightness === "number" ? " · " + d.brightness + "%" : "")));
        if (d.kind !== "media_player") {
          var button = element("button", d.state === "on" ? "Turn off" : "Turn on");
          button.type = "button";
          button.disabled = d.state !== "on" && d.state !== "off";
          button.setAttribute("aria-label", button.textContent + " " + d.name);
          button.onclick = function() {
            if (busy) return;
            busy = true; button.disabled = true; status.textContent = "Sending command…";
            request("POST", {id:d.id, action:d.state === "on" ? "turn_off" : "turn_on"}, function(error) {
              busy = false;
              if (error) { status.textContent = error; button.disabled = false; return; }
              refresh();
            });
          };
          card.appendChild(button);
        }
        grid.appendChild(card);
      });
      section.appendChild(grid); list.appendChild(section);
    });
    status.textContent = devices.length ? "Connected · Updated " + new Date().toLocaleTimeString() : "No compatible Alexa devices found.";
  }
  function refresh() {
    if (!key || busy) return;
    busy = true;
    request("GET", null, function(error, data) {
      busy = false;
      if (error) { list.textContent = ""; count.textContent = "—"; status.textContent = error; form.style.display = ""; return; }
      form.style.display = "none"; render(data.devices);
    });
  }
  form.onsubmit = function(event) {
    event.preventDefault(); generation++; busy = false;
    key = document.getElementById("smart-key").value;
    document.getElementById("smart-key").value = "";
    refresh();
  };
  document.getElementById("smart-refresh").onclick = refresh;
  document.getElementById("smart-lock").onclick = function() {
    generation++; key = ""; busy = false; list.textContent = ""; count.textContent = "—"; form.style.display = ""; status.textContent = "Controls locked.";
  };
  window.setInterval(refresh, 60000);
}());
