(() => {
  const startButton = document.getElementById("start-reading");
  const intro = document.getElementById("intro");
  const letter = document.getElementById("letter");
  const dialog = document.getElementById("consent-dialog");
  const accept = document.getElementById("accept-consent");
  const decline = document.getElementById("decline-consent");
  const progressFill = document.getElementById("progress-fill");
  const progressLabel = document.getElementById("progress-label");
  const paragraphs = [...document.querySelectorAll(".reveal")];
  const CONSENT_KEY = "martina_reading_consent";
  const DEVICE_KEY = "martina_reader_id";

  let consent = localStorage.getItem(CONSENT_KEY);
  let client = null;

  function getClient() {
    if (client) return client;
    const cfg = window.APP_CONFIG || {};
    if (!window.supabase || !cfg.SUPABASE_URL || cfg.SUPABASE_URL.includes("INSERISCI") ||
        !cfg.SUPABASE_ANON_KEY || cfg.SUPABASE_ANON_KEY.includes("INSERISCI")) return null;
    client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    return client;
  }

  function getReaderId() {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = (crypto.randomUUID ? crypto.randomUUID() : "r-" + Date.now() + "-" + Math.random().toString(16).slice(2));
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  }

  function getDeviceType() {
    const ua = navigator.userAgent;
    if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return "Tablet";
    if (/Mobi|Android|iPhone|iPod/i.test(ua)) return "Mobile";
    return "Desktop";
  }

  function getBrowser() {
    const ua = navigator.userAgent;
    if (/Edg\//.test(ua)) return "Edge";
    if (/Firefox\//.test(ua)) return "Firefox";
    if (/CriOS|Chrome\//.test(ua)) return "Chrome";
    if (/Safari\//.test(ua)) return "Safari";
    return "Altro";
  }

  async function recordReadingStart() {
    if (consent !== "yes") return;
    const db = getClient();
    if (!db) {
      console.info("Supabase non configurato: evento non inviato.");
      return;
    }
    try {
      const { error } = await db.rpc("record_reading_start", {
        p_reader_id: getReaderId(),
        p_device_type: getDeviceType(),
        p_browser: getBrowser()
      });
      if (error) console.warn("Registrazione non riuscita:", error.message);
    } catch (e) {
      console.warn("Registrazione non riuscita.");
    }
  }

  function showLetter() {
    intro.classList.add("hidden");
    letter.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
    setupReveal();
    updateProgress();
  }

  function setupReveal() {
    if (!("IntersectionObserver" in window)) {
      paragraphs.forEach(p => p.classList.add("visible"));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    paragraphs.forEach(p => observer.observe(p));
  }

  function updateProgress() {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max <= 0 ? 100 : Math.min(100, Math.round((window.scrollY / max) * 100));
      progressFill.style.width = pct + "%";
      progressLabel.textContent = pct + "%";
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
  }

  startButton.addEventListener("click", async () => {
    // L'evento viene registrato soltanto qui: mai al caricamento della pagina.
    if (consent === null) {
      dialog.showModal();
      return;
    }
    if (consent === "yes") await recordReadingStart();
    showLetter();
  });

  accept.addEventListener("click", async () => {
    consent = "yes";
    localStorage.setItem(CONSENT_KEY, "yes");
    dialog.close();
    await recordReadingStart();
    showLetter();
  });

  decline.addEventListener("click", () => {
    consent = "no";
    localStorage.setItem(CONSENT_KEY, "no");
    dialog.close();
    showLetter();
  });
})();
