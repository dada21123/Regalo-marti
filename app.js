
(() => {
  const startButton = document.getElementById("start-reading");
  const intro = document.getElementById("intro");
  const letter = document.getElementById("letter");

  const progressFill = document.getElementById("progress-fill");
  const progressLabel = document.getElementById("progress-label");

  const spotifyContainer = document.getElementById("spotify-embed");
  const spotifyButton = document.getElementById("spotify-toggle");
  const spotifyStatus = document.getElementById("spotify-status");

  const paragraphs = [...document.querySelectorAll(".reveal")];

  const SPOTIFY_URI = "spotify:track:0NzZc6vQW14qI9qMTpEkpb";
  const START_SECONDS = 41;

  let client = null;
  let spotifyAPI = null;
  let spotifyController = null;

  let spotifyScriptStarted = false;
  let spotifyPlayerCreated = false;
  let spotifyPlayerReady = false;
  let spotifyPlaying = false;

  let progressInitialized = false;

  /* SUPABASE */

  function getClient() {
    if (client) return client;

    const cfg = window.APP_CONFIG || {};

    if (
      !window.supabase ||
      !cfg.SUPABASE_URL ||
      !cfg.SUPABASE_ANON_KEY
    ) {
      return null;
    }

    client = window.supabase.createClient(
      cfg.SUPABASE_URL,
      cfg.SUPABASE_ANON_KEY
    );

    return client;
  }

  async function recordReadingStart() {
    const db = getClient();

    if (!db) return;

    try {
      const { error } = await db.rpc("record_reading_start", {
        p_reader_id: "anonymous-aggregate",
        p_device_type: "Non raccolto",
        p_browser: "Non raccolto"
      });

      if (error) {
        console.warn("Registrazione non riuscita:", error.message);
      }
    } catch (error) {
      console.warn("Registrazione non riuscita.");
    }
  }

  /* APERTURA LETTERA */

  function showLetter() {
    intro.classList.add("hidden");
    letter.classList.remove("hidden");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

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
    }, {
      threshold: 0.12,
      rootMargin: "0px 0px -35px 0px"
    });

    paragraphs.forEach(p => observer.observe(p));
  }

  function updateProgress() {
    if (progressInitialized) return;
    progressInitialized = true;

    function update() {
      const max =
        document.documentElement.scrollHeight - window.innerHeight;

      const percentage = max <= 0
        ? 100
        : Math.min(100, Math.round((window.scrollY / max) * 100));

      progressFill.style.width = percentage + "%";
      progressLabel.textContent = percentage + "%";
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    update();
  }

  /* SPOTIFY */

  function spotifyMessage(message) {
    spotifyStatus.textContent = message;
  }

  function updateSpotifyButton() {
    spotifyButton.textContent = spotifyPlaying
      ? "Ⅱ Pausa"
      : "▶ Riproduci";
  }

  function createSpotifyPlayer() {
    if (!spotifyAPI || spotifyPlayerCreated) return;

    spotifyPlayerCreated = true;

    spotifyMessage("Sto caricando la canzone...");

    spotifyAPI.createController(
      spotifyContainer,
      {
        uri: SPOTIFY_URI,
        width: "100%",
        height: 152
      },
      controller => {
        spotifyController = controller;

        controller.addListener("ready", () => {
          // Carica la traccia impostando il punto iniziale a 00:41.
          controller.loadEntity(
            SPOTIFY_URI,
            false,
            START_SECONDS
          );

          spotifyPlayerReady = true;
          spotifyButton.disabled = false;

          spotifyMessage(
            "Canzone pronta dal minuto 00:41. Premi Riproduci."
          );
        });

        controller.addListener("playback_started", () => {
          spotifyPlaying = true;
          updateSpotifyButton();

          spotifyMessage("La musica è in riproduzione ♡");
        });

        controller.addListener("playback_update", event => {
          spotifyPlaying = !event.data.isPaused;
          updateSpotifyButton();
        });
      }
    );
  }

  function loadSpotifyAPI() {
    // Evita di inserire più volte lo script Spotify.
    if (spotifyAPI) {
      createSpotifyPlayer();
      return;
    }

    if (spotifyScriptStarted) return;

    spotifyScriptStarted = true;

    window.onSpotifyIframeApiReady = API => {
      spotifyAPI = API;
      createSpotifyPlayer();
    };

    const script = document.createElement("script");

    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    script.async = true;

    script.onerror = () => {
      spotifyScriptStarted = false;

      spotifyMessage(
        "Spotify non è riuscito a caricarsi. Ricarica la pagina."
      );
    };

    document.body.appendChild(script);
  }

  /* PLAY / PAUSA */

  spotifyButton.addEventListener("click", () => {
    if (!spotifyController || !spotifyPlayerReady) return;

    try {
      if (spotifyPlaying) {
        spotifyController.pause();
      } else {
        spotifyController.play();
        spotifyMessage("Avvio della musica...");
      }
    } catch (error) {
      spotifyMessage(
        "Non riesco ad avviare Spotify. Prova dai controlli del player."
      );
    }
  });

  /* INIZIA LA LETTURA */

  startButton.addEventListener("click", () => {
    void recordReadingStart();

    showLetter();

    loadSpotifyAPI();
  });

})();
