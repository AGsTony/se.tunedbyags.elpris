# Integritetspolicy – Elpris TunedByAGs

**Senast uppdaterad:** 2026-12-07

Elpris TunedByAGs värnar om din integritet. All bearbetning av din energidata sker lokalt på din egen Homey-enhet.

## Vilken data hanteras?
* **Mätarvärden (W och kWh):** Läses lokalt från din anslutna Tibber Pulse-enhet i Homey.
* **Tibber API-token (valfritt):** Om du anger en personlig API-token sparas den krypterat/lokalt i din Homey-enhets inställningar och används enbart för att hämta din egen förbrukningshistorik direkt från `tibber.com`.
* **Spotpriser:** Hämtas anonymt för valt elområde (SE1–SE4) från `www.elprisetjustnu.se`.

## Delning med tredje part
Ingen personlig data, mätarställning eller API-nyckel skickas någonsin till utvecklaren eller någon tredje part. All historik lagras uteslutande i din egen Homeys lokala lagringsutrymme och raderas automatiskt om du tar bort enheten eller avinstallerar appen.
