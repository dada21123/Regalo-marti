
(() => {
  const startButton = document.getElementById("start-reading");
  const intro = document.getElementById("intro");
  const letter = document.getElementById("letter");
  const fixedReadingUI = document.getElementById("fixed-reading-ui");
  const progressFill = document.getElementById("progress-fill");
  const progressLabel = document.getElementById("progress-label");
  const paragraphs = [...document.querySelectorAll(".reveal")];
  let client = null;

  function getClient() {
    if (client) return client;
    const cfg = window.APP_CONFIG || {};
    if (!window.supabase || !cfg.SUPABASE_URL || cfg.SUPABASE_URL.includes("https://eufdenwggksvnwrlrqbo.supabase.co") ||
        !cfg.SUPABASE_ANON_KEY || cfg.SUPABASE_ANON_KEY.includes("sb_publishable_7-I8ER0-WH5mQAzEqEQwdA_1zrPVx3Z")) return null;
    client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    return client;
  }

  async function recordReadingStart() {
    const db = getClient();
    if (!db) {
      console.info("Supabase non configurato: evento non inviato.");
      return;
    }
    try {
      const { error } = await db.rpc("record_reading_start", {
        p_reader_id: "anonymous-aggregate",
        p_device_type: "Non raccolto",
        p_browser: "Non raccolto"
      });
      if (error) console.warn("Registrazione non riuscita:", error.message);
    } catch (e) {
      console.warn("Registrazione non riuscita.");
    }
  }

  function showLetter() {
    intro.classList.add("hidden");
    letter.classList.remove("hidden");
    fixedReadingUI.classList.remove("hidden");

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

    update();
  }

  startButton.addEventListener("click", () => {
    void recordReadingStart();
    showLetter();
  });
})();
