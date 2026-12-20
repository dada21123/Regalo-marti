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
  const START_TIME = 41000;

  let client = null;
  let spotifyAPI = null;
  let spotifyController = null;
  let spotifyCreated = false;
  let spotifyPlaying = false;

  /* SUPABASE */

  function getClient() {
    if (client) return client;

    const cfg = window.APP_CONFIG || {};

    if (
      !window.supabase ||
      !cfg.SUPABASE_URL ||
      cfg.SUPABASE_URL.includes("INSERISCI") ||
      !cfg.SUPABASE_ANON_KEY ||
      cfg.SUPABASE_ANON_KEY.includes("INSERISCI")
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

    if (!db) {
      console.info("Supabase non configurato.");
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

  /* SPOTIFY */

  function setSpotifyStatus(message) {
    spotifyStatus.textContent = message;
  }

  function updateSpotifyButton() {
    spotifyButton.textContent = spotifyPlaying
      ? "Ⅱ Pausa"
      : "▶ Riproduci";
  }

  function loadSpotifyAPI() {
    if (window.SpotifyIframeApi) return;

    window.onSpotifyIframeApiReady = (IFrameAPI) => {
      spotifyAPI = IFrameAPI;

      setSpotifyStatus(
        "Player pronto. Premi play se la musica non parte automaticamente."
      );

      if (letter.classList.contains("hidden") === false) {
        createSpotifyPlayer();
      }
    };

    const script = document.createElement("script");

    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    script.async = true;

    script.onerror = () => {
      setSpotifyStatus(
        "Non riesco a caricare Spotify. Ricarica la pagina e riprova."
      );
    };

    document.body.appendChild(script);
  }

  function createSpotifyPlayer() {
    if (!spotifyAPI || spotifyCreated) return;

    spotifyCreated = true;

    setSpotifyStatus("Caricamento della canzone...");

    spotifyAPI.createController(
      spotifyContainer,
      {
        uri: SPOTIFY_URI,
        width: "100%",
        height: 152
      },
      (controller) => {
        spotifyController = controller;

        spotifyButton.disabled = false;

        controller.addListener("playback_update", event => {
          spotifyPlaying = !event.data.isPaused;
          updateSpotifyButton();
        });

        setSpotifyStatus(
          "La canzone è pronta. Se non parte, premi Riproduci."
        );

        // Posiziona la canzone a 00:41 e prova ad avviare.
        try {
          controller.seek(START_TIME);
          controller.play();

          setSpotifyStatus(
            "La musica dovrebbe partire da 00:41. Se il browser blocca l'avvio, premi Riproduci."
          );
        } catch (error) {
          setSpotifyStatus(
            "Player pronto: premi Riproduci per ascoltare la canzone."
          );
        }
      }
    );
  }

  function startSpotify() {
    spotifyButton.disabled = true;

    setSpotifyStatus("Sto preparando Spotify...");

    if (spotifyAPI) {
      createSpotifyPlayer();
    } else {
      loadSpotifyAPI();
    }
  }

  spotifyButton.addEventListener("click", () => {
    if (!spotifyController) return;

    try {
      if (spotifyPlaying) {
        spotifyController.pause();
      } else {
        spotifyController.seek(START_TIME);
        spotifyController.play();
      }
    } catch (error) {
      setSpotifyStatus(
        "Usa i controlli del player Spotify per avviare la musica."
      );
    }
  });

  /* BOTTONE INIZIA LA LETTURA */

  startButton.addEventListener("click", () => {
    void recordReadingStart();

    showLetter();

    startSpotify();
  });

  // Carica l'API in anticipo, così è più probabile
  // che sia pronta quando viene premuto il pulsante.
  loadSpotifyAPI();

})();