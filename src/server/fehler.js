// Fehler mit HTTP-Status und einer Meldung, die man der Person zeigen kann.
export class HttpFehler extends Error {
  constructor(status, meldung, daten = undefined) { super(meldung); this.status = status; this.daten = daten; }
}
