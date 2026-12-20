
(() => {
  const startButton = document.getElementById("start-reading");
  const intro = document.getElementById("intro");
  const letter = document.getElementById("letter");
  const progressFill = document.getElementById("progress-fill");
  const progressLabel = document.getElementById("progress-label");
  const spotifyStatus = document.getElementById("spotify-status");

  const paragraphs = [...document.querySelectorAll(".reveal")];

  const SPOTIFY_TRACK =
    "spotify:track:0NzZc6vQW14qI9qMTpEkpb";

  const SPOTIFY_START = 41;

  let client = null;
  let spotifyController = null;
  let spotifyReady = false;
  let startRequested = false;

  // SUPABASE

  function getClient() {
    if (client) return client;

    const cfg = window.APP_CONFIG || {};

    if (
      !window.supabase ||
      !cfg.SUPABASE_URL ||
      cfg.SUPABASE_URL.includes("INSERISCI") ||
      !cfg.SUPABASE_ANON_KEY ||
      cfg.SUPABASE_ANON_KEY.includes("INSERISCI")
    ) return null;

    client = window.supabase.createClient(
      cfg.SUPABASE_URL,
      cfg.SUPABASE_ANON_KEY
    );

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

      if (error) {
        console.warn("Registrazione non riuscita:", error.message);
      }

    } catch (e) {
      console.warn("Registrazione non riuscita.");
    }
  }

  // MOSTRA LA LETTERA

  function showLetter() {
    intro.classList.add("hidden");
    letter.classList.remove("hidden");

    document.body.classList.add("reading-active");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

    setupReveal();
    updateProgress();
  }

  // ANIMAZIONE DEI PARAGRAFI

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
    }, {
      threshold: 0.12,
      rootMargin: "0px 0px -35px 0px"
    });

    paragraphs.forEach(p => observer.observe(p));
  }

  // BARRA DI AVANZAMENTO

  function updateProgress() {
    const update = () => {
      const max =
        document.documentElement.scrollHeight - window.innerHeight;

      const pct = max <= 0
        ? 100
        : Math.min(
            100,
            Math.round((window.scrollY / max) * 100)
          );

      progressFill.style.width = pct + "%";
      progressLabel.textContent = pct + "%";
    };

    window.addEventListener("scroll", update, {
      passive: true
    });

    window.addEventListener("resize", update);

    update();
  }

  // SPOTIFY

  function startSpotify() {
    if (!spotifyController || !spotifyReady) {
      spotifyStatus.textContent =
        "Il player si sta ancora caricando. Puoi avviare la musica dai suoi controlli appena compare.";

      return;
    }

    try {
      spotifyController.play();

      spotifyStatus.textContent =
        "La nostra canzone, dal minuto 00:41 ♡";

    } catch (error) {
      spotifyStatus.textContent =
        "Premi Play nel player Spotify per ascoltare la canzone.";
    }
  }

  window.onSpotifyIframeApiReady = IFrameAPI => {
    const element = document.getElementById("spotify-embed");

    if (!element) return;

    IFrameAPI.createController(
      element,
      {
        width: "100%",
        height: 152,
        uri: SPOTIFY_TRACK
      },
      controller => {
        spotifyController = controller;

        controller.addListener("ready", () => {
          controller.loadEntity(
            SPOTIFY_TRACK,
            false,
            SPOTIFY_START
          );

          spotifyReady = true;

          if (startRequested) {
            startSpotify();
          }
        });
      }
    );
  };

  // CARICA L'API SPOTIFY

  const spotifyScript = document.createElement("script");

  spotifyScript.src =
    "https://open.spotify.com/embed/iframe-api/v1";

  spotifyScript.async = true;

  document.body.appendChild(spotifyScript);

  // PULSANTE INIZIA LA LETTURA

  startButton.addEventListener("click", () => {
    void recordReadingStart();

    startRequested = true;

    showLetter();

    startSpotify();
  });

})();
