# BrainBoard — istruzioni per Claude Code

Leggi integralmente [`README.md`](README.md) prima di intervenire: è la fonte di riferimento per architettura, infrastruttura Cloudflare/GitHub, contratti dei giochi, modello dati, test, QA e roadmap. Consulta anche [`docs/QA-v03.md`](docs/QA-v03.md) per i risultati già verificati e le verifiche pendenti.

- Lavora sullo stato effettivo del repository, non su un template o una riscrittura indiscriminata. Mantieni BrainBoard originale, gratuito, mobile-first, fluido, accessibile e personalizzabile.
- Preserva tutti i giochi esistenti, i seed delle sfide normali, gli ID e i dati locali. Se aggiungi un gioco, segui la checklist del README; aggiorna registro, cache, allowlist se necessaria e test.
- Usa branch di lavoro e commit descrittivi. Quando coordini più agenti, assegna file separati e integra/testa insieme le modifiche. Non pubblicare su `main` salvo autorizzazione del proprietario: è collegato al deploy automatico Cloudflare.
- Esegui le suite pertinenti e i test di regressione riportati nel README. Verifica UI e gioco reale ove possibile; segnala le prove mancanti.
- Nessun segreto o dato privato nel repository pubblico; non modificare infrastrutture, attivare database/servizi o sostenere costi senza autorizzazione.
- Mantieni la documentazione aggiornata e separa sempre implementato, proposto e non verificato.
