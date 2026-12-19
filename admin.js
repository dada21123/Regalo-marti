(() => {
  const cfg = window.APP_CONFIG || {};
  const configured = window.supabase && cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("INSERISCI") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("INSERISCI");
  const loginPanel = document.getElementById("login-panel");
  const dashboard = document.getElementById("dashboard");
  const message = document.getElementById("login-message");
  const db = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;

  if (!configured) message.textContent = "Configura prima config.js e applica schema.sql al progetto Supabase.";

  async function refresh() {
    const { data, error } = await db.from("reader_devices").select("id,display_name,device_type,browser,reading_starts,last_started_at").order("last_started_at", {ascending:false});
    if (error) { document.getElementById("dashboard-message").textContent = error.message; return; }
    const total = data.reduce((sum, d) => sum + d.reading_starts, 0);
    document.getElementById("total-starts").textContent = total;
    const body = document.getElementById("devices-body");
    body.replaceChildren();
    data.forEach(device => {
      const tr = document.createElement("tr");
      const nameCell = document.createElement("td");
      const input = document.createElement("input");
      input.className = "device-name"; input.value = device.display_name || "Lettore";
      input.setAttribute("aria-label", "Nome personalizzato dispositivo");
      input.addEventListener("change", async () => {
        const { error: updateError } = await db.from("reader_devices").update({display_name: input.value.trim() || "Lettore"}).eq("id", device.id);
        document.getElementById("dashboard-message").textContent = updateError ? updateError.message : "Nome aggiornato.";
      });
      nameCell.append(input);
      const values = [device.device_type || "—", device.browser || "—", device.reading_starts, device.last_started_at ? new Date(device.last_started_at).toLocaleString("it-IT") : "—"];
      tr.append(nameCell);
      values.forEach(v => { const td = document.createElement("td"); td.textContent = String(v); tr.append(td); });
      body.append(tr);
    });
  }

  document.getElementById("login-form").addEventListener("submit", async e => {
    e.preventDefault(); if (!db) return;
    const { error } = await db.auth.signInWithPassword({email: document.getElementById("email").value, password: document.getElementById("password").value});
    if (error) { message.textContent = error.message; return; }
    loginPanel.classList.add("hidden"); dashboard.classList.remove("hidden"); await refresh();
  });
  document.getElementById("logout").addEventListener("click", async () => { await db.auth.signOut(); dashboard.classList.add("hidden"); loginPanel.classList.remove("hidden"); });
  if (db) db.auth.getSession().then(async ({data}) => { if (data.session) { loginPanel.classList.add("hidden"); dashboard.classList.remove("hidden"); await refresh(); } });
})();
