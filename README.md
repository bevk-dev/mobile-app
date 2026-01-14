## mobile-app

Kratek opis
- React Native / Expo mobilna aplikacija, ki komunicira z `gateway-service`.
- Omogoča prijavo preko Auth0 in upravljanje nakupovalnih seznamov ter receptov.

Namestitev in zagon (dev)

```bash
# v mapi mobile-app
npm install

# zagon Metro/Expo bundlerja
npm start

# opcijsko neposredno na napravo/emulator
npm run android
npm run ios
```

Env spremenljivke / konfiguracija
- `BASE_URL` — osnovni URL za API klice na `gateway-service` (npr. `http://10.0.2.2:8080/api` za Android emulator ali `http://localhost:8080/api`).
- Auth0 nastavitve (domena, clientId) so nastavljene v `App.js` preko `Auth0Provider`.

Testiranje in debug
- Uporabite Metro/Expo bundler in emulator/napravo.
- Poskrbite, da `BASE_URL` kaže na pravilen naslov `gateway-service` glede na okolje (emulator, fizična naprava, LAN).

Konfiguracija
- `App.js` za Auth0 in navigacijo.
- `src/services/api.js` za API klice in konfiguracijo endpointov (`BASE_URL`).

Centralna dokumentacija sistema
- Za arhitekturo celotnega sistema in pregled vseh storitev glej `shopsync-infra/DOCUMENTATION.md`.
