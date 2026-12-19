# Regalo Martina

Sito statico pronto per GitHub Pages, con backend Supabase opzionale per contare gli inizi di lettura e dashboard privata.

## Cosa fa
- La schermata iniziale mostra il testo concordato.
- Il conteggio è aggregato: viene aggiornato soltanto quando si preme “Inizia la lettura”; non vengono creati identificativi individuali del browser né raccolti tipo di dispositivo o browser.
- Il conteggio parte **solo quando viene premuto “Inizia la lettura”**; non viene registrata la semplice visita alla pagina.
- Ogni pressione successiva viene conteggiata, anche dallo stesso browser.
- La dashboard consente di vedere i browser registrati, il numero di inizi e di assegnare un nome personalizzato.
- Le tabelle sono protette da RLS; la chiave `service_role` non deve mai essere inserita nel sito.

## Configurazione Supabase
1. Crea un progetto Supabase.
2. Apri **SQL Editor**, incolla `schema.sql` ed eseguilo.
3. In **Authentication → Users**, crea il tuo utente amministratore. Disattiva la registrazione pubblica degli utenti nelle impostazioni Auth.
4. Copia Project URL e publishable/anon key nelle due proprietà di `config.js`.
5. Verifica le policy RLS e prova la dashboard con l'utente amministratore.

> Importante: le policy mostrate permettono la lettura e la rinomina a qualsiasi utente autenticato. Per un progetto con più utenti, limita le policy a un elenco di amministratori verificato (ad esempio tabella `admins` con policy dedicate). Non condividere l'account amministratore.

## Pubblicazione su GitHub Pages
1. Crea un repository GitHub chiamato `Regalo-Martina`.
2. Carica tutti i file di questa cartella nella root del repository.
3. Vai in **Settings → Pages**.
4. Seleziona **Deploy from a branch**, branch `main`, cartella `/ (root)`, quindi salva.
5. Attendi il link GitHub Pages mostrato nella stessa schermata.

## Limiti e trasparenza
- Il conteggio riguarda gli inizi di lettura, non tutte le visite.
- Un browser è identificato tramite un ID casuale in `localStorage`, non tramite fingerprinting.
- Un dispositivo che usa browser diversi può apparire più volte; cancellare i dati del sito può generare un nuovo ID.
- Il rilevamento del tipo dispositivo/browser è indicativo e basato su user-agent.
- Prima della pubblicazione, completa l'informativa privacy con il titolare del trattamento e un recapito, e valuta gli obblighi applicabili al tuo caso.
- Senza Supabase configurato, la lettera funziona comunque, ma gli eventi non vengono salvati.
