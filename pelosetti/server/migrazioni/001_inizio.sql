-- Chi gioca online. Nessuna email, nessuna password: solo l'impronta della chiave tenuta dal suo browser.
CREATE TABLE giocatori (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chiave bytea NOT NULL UNIQUE,
  nome text NOT NULL,
  profilo jsonb NOT NULL,
  sospeso boolean NOT NULL DEFAULT false,
  creato timestamptz NOT NULL DEFAULT now(),
  visto timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX giocatori_visto ON giocatori (visto);

-- Chi è passato da chi, per il biglietto sotto la porta.
CREATE TABLE visite (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  da uuid NOT NULL REFERENCES giocatori ON DELETE CASCADE,
  a uuid NOT NULL REFERENCES giocatori ON DELETE CASCADE,
  esito text NOT NULL CHECK (esito IN ('entrato', 'assente')),
  quando timestamptz NOT NULL DEFAULT now(),
  letta boolean NOT NULL DEFAULT false
);
CREATE INDEX visite_a ON visite (a, quando DESC);
CREATE INDEX visite_da ON visite (da);

-- Chi si blocca non si vede più, in tutti e due i sensi.
CREATE TABLE blocchi (
  chi uuid NOT NULL REFERENCES giocatori ON DELETE CASCADE,
  bloccato uuid NOT NULL REFERENCES giocatori ON DELETE CASCADE,
  PRIMARY KEY (chi, bloccato)
);
CREATE INDEX blocchi_bloccato ON blocchi (bloccato);
