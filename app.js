(() => {
  const thread = document.getElementById("thread");
  const scroller = document.getElementById("messages");
  const form = document.getElementById("composer");
  const input = document.getElementById("input");
  const send = document.getElementById("send");

  const greetings = {
    en: "Where to next?",
    es: "¿A dónde vamos?",
    fr: "On part où ?",
    de: "Wohin geht's?",
    ja: "次はどこへ？",
    hi: "अगली यात्रा कहाँ?",
  };
  document.getElementById("lang").addEventListener("change", (e) => {
    document.getElementById("greeting").textContent = greetings[e.target.value];
  });

  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const subscribeNudge = (text) =>
    `<div class="locked"><span>🔒 ${text}</span><a href="subscribe.html">Subscribe</a></div>`;

  const replies = [
    {
      match: /kyoto|japan|tokyo/i,
      html: `<p>Great choice: April is cherry blossom season in Kyoto 🌸. Here's a relaxed 5-day plan:</p>
        <ul class="itinerary">
          <li><b>Day 1</b><span>Arrive, check in near Gion. Evening walk through Hanamikoji and Shirakawa canal.</span></li>
          <li><b>Day 2</b><span>Fushimi Inari at sunrise (beat the crowds), then Tofuku-ji and a sake tasting in Fushimi.</span></li>
          <li><b>Day 3</b><span>Arashiyama bamboo grove, Tenryu-ji garden, boat ride on the Hozu river.</span></li>
          <li><b>Day 4</b><span>Philosopher's Path under the blossoms, Ginkaku-ji, kaiseki dinner in Pontocho.</span></li>
          <li><b>Day 5</b><span>Day trip to Nara: deer park and Todai-ji, then depart.</span></li>
        </ul>
        ${subscribeNudge("Unlock hotel picks, live blossom forecast and an offline map")}`,
    },
    {
      match: /flight|lisbon|london|fly/i,
      html: `<p>Here are the best options from London to Lisbon for next weekend:</p>
        <div class="card-grid">
          <div class="option-card"><div><strong>TAP Air Portugal</strong><span class="tag">Best value</span><div class="meta">LHR 07:15 → LIS 09:50 · Direct · 2h 35m</div></div><div class="price">£68</div></div>
          <div class="option-card"><div><strong>British Airways</strong><div class="meta">LHR 10:40 → LIS 13:20 · Direct · 2h 40m</div></div><div class="price">£94</div></div>
          <div class="option-card"><div><strong>easyJet</strong><span class="tag">Fastest</span><div class="meta">LGW 06:05 → LIS 08:35 · Direct · 2h 30m</div></div><div class="price">£52</div></div>
        </div>
        ${subscribeNudge("Get a price-drop alert on this route")}`,
    },
    {
      match: /visa|peru|passport/i,
      html: `<p>For Indian passport holders visiting Peru 🇵🇪:</p>
        <ul class="itinerary">
          <li><b>Visa</b><span>Not required if you hold a valid US, Canada, UK, Schengen or Australia visa. Otherwise apply at a Peruvian consulate.</span></li>
          <li><b>Stay</b><span>Up to 183 days for tourism.</span></li>
          <li><b>Docs</b><span>Passport valid for 6+ months, return ticket, proof of funds.</span></li>
          <li><b>Health</b><span>Yellow fever vaccine recommended if you're visiting the Amazon.</span></li>
        </ul>
        <p style="margin-top:10px">Always confirm with the official consulate before you travel.</p>`,
    },
    {
      match: /beach|december|cheap|warm/i,
      html: `<p>Warm, affordable beach escapes for December ☀️:</p>
        <div class="card-grid">
          <div class="option-card"><div><strong>🇹🇭 Krabi, Thailand</strong><div class="meta">Dry season · 31°C · Hotels from $35/night</div></div><div class="price">★ 4.8</div></div>
          <div class="option-card"><div><strong>🇲🇽 Puerto Escondido, Mexico</strong><div class="meta">Surf &amp; sun · 30°C · Hotels from $40/night</div></div><div class="price">★ 4.7</div></div>
          <div class="option-card"><div><strong>🇱🇰 Mirissa, Sri Lanka</strong><div class="meta">Whale watching · 29°C · Hotels from $28/night</div></div><div class="price">★ 4.7</div></div>
        </div>
        <p style="margin-top:10px">Want me to build an itinerary for one of these?</p>`,
    },
  ];

  const fallback = `<p>I can help with that! Tell me where you're headed, your dates and your budget, and I'll put together options for flights, stays and things to do.</p>
    <p>Try asking: <em>"A week in Morocco in March under $1,500"</em>.</p>`;

  function addMessage(role, html) {
    const welcome = thread.querySelector(".welcome");
    if (welcome) welcome.remove();
    const el = document.createElement("div");
    el.className = `msg ${role}`;
    el.innerHTML = `<div class="avatar">${role === "bot" ? "🦙" : "You"}</div><div class="bubble">${html}</div>`;
    thread.appendChild(el);
    scroller.scrollTop = scroller.scrollHeight;
    return el;
  }

  function ask(text) {
    text = text.trim();
    if (!text) return;
    addMessage("user", `<p>${esc(text)}</p>`);
    input.value = "";
    autosize();
    const typing = addMessage("bot", `<div class="typing"><span></span><span></span><span></span></div>`);
    const reply = (replies.find((r) => r.match.test(text)) || { html: fallback }).html;
    setTimeout(() => {
      typing.querySelector(".bubble").innerHTML = reply;
      scroller.scrollTop = scroller.scrollHeight;
    }, 900 + Math.random() * 600);
  }

  function autosize() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 140) + "px";
    send.disabled = !input.value.trim();
  }

  input.addEventListener("input", autosize);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      form.requestSubmit();
    }
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    ask(input.value);
  });
  document.querySelectorAll(".chip").forEach((chip) =>
    chip.addEventListener("click", () => ask(chip.textContent.replace(/^\S+\s/, "")))
  );
  document.querySelectorAll(".trip-list button").forEach((btn) =>
    btn.addEventListener("click", () => {
      document.querySelectorAll(".trip-list button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      ask(btn.dataset.prompt);
    })
  );
  // Start a fresh, empty chat when "New trip" is clicked.
  const welcomeHTML = thread.innerHTML;
  document.getElementById("newTrip").addEventListener("click", () => {
    thread.innerHTML = welcomeHTML;
    document.getElementById("greeting").textContent = greetings[document.getElementById("lang").value];
    document.querySelectorAll(".trip-list button").forEach((b) => b.classList.remove("active"));
    input.focus();
  });

  // Seed the page with a sample conversation so it never opens blank.
  const sample = [
    ["user", "<p>Plan 5 days in Kyoto in April</p>"],
    ["bot", replies[0].html],
    ["user", "<p>Can you suggest hotels near Gion under $200 a night?</p>"],
    [
      "bot",
      `<p>Here are three well-rated stays within walking distance of Gion for your dates (Apr 12–17):</p>
        <div class="card-grid">
          <div class="option-card"><div><strong>Hotel Gion Shinmonzen</strong><span class="tag">Top pick</span><div class="meta">Boutique · 3 min to Shirakawa canal · ★ 4.8</div></div><div class="price">$185<span class="meta"> /night</span></div></div>
          <div class="option-card"><div><strong>Kyoto Hanatouro Ryokan</strong><div class="meta">Traditional ryokan · breakfast included · ★ 4.7</div></div><div class="price">$160<span class="meta"> /night</span></div></div>
          <div class="option-card"><div><strong>Sanjo Riverside Inn</strong><span class="tag">Best value</span><div class="meta">Modern · Kamo river views · ★ 4.6</div></div><div class="price">$118<span class="meta"> /night</span></div></div>
        </div>
        <p style="margin-top:10px">April is peak blossom season, so I'd book soon: prices for these dates are up 18% since last week.</p>`,
    ],
    ["user", "<p>What's the easiest way to get there from Tokyo?</p>"],
    [
      "bot",
      `<p>Take the <strong>Tokaido Shinkansen</strong> (bullet train) from Tokyo Station to Kyoto Station 🚄</p>
        <ul class="itinerary">
          <li><b>Time</b><span>About 2h 15m on the Nozomi; trains run every 10 minutes.</span></li>
          <li><b>Cost</b><span>Around ¥14,000 (≈ $95) one way for a reserved seat.</span></li>
          <li><b>Tip</b><span>Sit on the right side (seat E) heading west for a view of Mt. Fuji.</span></li>
          <li><b>Then</b><span>Taxi from Kyoto Station to Gion is 15 minutes (≈ ¥1,800).</span></li>
        </ul>
        ${subscribeNudge("Book train tickets and add them to your itinerary")}`,
    ],
  ];
  sample.forEach(([role, html]) => addMessage(role, html));
})();
