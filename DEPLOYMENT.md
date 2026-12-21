# Deployment pz-solutions.pl na Cloudflare Pages

Strona jest statyczna: `npm run build` zapisuje ją w katalogu `dist`, który trafia do istniejącego projektu Cloudflare Pages `pz-solutions`. Produkcyjna gałąź projektu Pages to `main`. Działające adresy: https://pz-solutions.pl, https://www.pz-solutions.pl oraz https://pz-solutions.pages.dev. DNS obsługuje repo `infra`; deployment strony nie wymaga zmian DNS.

## Konfiguracja aplikacji

Build wymaga Node.js 24 i npm; opis budowania i testów jest w [README](README.md). Wynik musi zawierać `dist/index.html` oraz angielską wersję `dist/en/index.html`. Plik `dist/_headers` ustawia nagłówki bezpieczeństwa i cache dla Cloudflare Pages.

Pliki `.exe` w `public/` są przechowywane w Git LFS. Przed budowaniem pobierz je przez `git lfs pull`; bez tego na stronę trafią kilkuset­bajtowe wskaźniki zamiast instalatorów.

Analityka wysyła zdarzenia bezpośrednio do `https://eu.i.posthog.com`, bez biblioteki PostHog i bez proxy. Ten adres jest dopisywany do `connect-src` w nagłówku Content-Security-Policy podczas budowania.

Polityka prywatności (`src/content/privacy.mjs`) obiecuje, że PostHog nie zapisuje adresów IP, a zdarzenia są przechowywane 12 miesięcy. Projekt PostHog tej strony („pz-solutions.pl”, id 411007, organizacja „PZ Solutions”, chmura EU) musi mieć więc włączone **Discard client IP data** oraz okres przechowywania zdarzeń **1 rok** (Settings → Project → Product analytics → Events retention). Przy zmianie projektu, dostawcy lub wysyłanych danych zaktualizuj politykę.

## Dane dostępowe

- Konto Cloudflare: `cf2d00ad00340e758a5bc656c5479868`.
- Projekt Pages: `pz-solutions` (istniejący Direct Upload).
- Token: `CLOUDFLARE_PAGES_API_TOKEN` w projekcie Infisical `infra`, środowisko `prod`, folder `/terraform`.
- Przy uruchamianiu Wrangler ten token musi trafić do zmiennej `CLOUDFLARE_API_TOKEN`.
- `CLOUDFLARE_ACCOUNT_ID` jest zapisany obok tokenu w Infisical.
- Build produkcyjny wymaga zmiennej `POSTHOG_KEY` z publicznym kluczem projektu PostHog „pz-solutions.pl”. Klucz jest wbudowywany w pliki przeglądarki; nie zastępuj go prywatnym kluczem API PostHog. W GitHub Actions jego wartość pochodzi ze zmiennej repo `NEXT_PUBLIC_POSTHOG_KEY`, która zachowała nazwę z poprzedniej wersji strony.
- Token Cloudflare ma uprawnienie Account → Cloudflare Pages → Edit ograniczone do właściwego konta. Nie potrzebuje praw do DNS.

Nie zapisuj tokenu w repo ani w komendzie przekazywanej jako argument. Użyj Infisical albo sekretów CI.

## Publikacja ręczna

```bash
git lfs pull
npm ci
npx playwright install chromium
npm test
npm run build
```

`npm test` buduje stronę z testowym kluczem analityki, dlatego `npm run build` uruchom po testach. Podczas budowania musi być dostępna zmienna `POSTHOG_KEY`, np. z ignorowanego `.env.local` albo ze środowiska CI.

Następnie, mając w środowisku `CLOUDFLARE_API_TOKEN` i `CLOUDFLARE_ACCOUNT_ID`, opublikuj:

```bash
npx --yes wrangler@4.151.1 pages deploy dist \
  --project-name pz-solutions \
  --branch main
```

Wrangler przesyła już zbudowane pliki. Nie buduje strony za Ciebie. `main` wskazuje produkcję projektu Pages, niezależnie od nazwy lokalnej gałęzi Git. Próbne wdrożenie wykonaj z inną nazwą `--branch`, np. `migration-check`; nie zmieni ono produkcyjnej domeny.

Na Lemmingu (dawniej OMF) istnieje także helper w worktree repo `infra`, który sam pobiera token z Infisical:

```bash
/home/wooboo/Work/infra/scripts/deploy-pz-pages.sh /absolutna/sciezka/do/repo/dist
```

Helper jest utrzymywany w głównym checkoutcie repo `infra` na Lemmingu. Na innych komputerach używaj powyższego polecenia Wrangler z bezpiecznie dostarczonymi zmiennymi.

## GitHub Actions

Workflow [deploy-pages.yml](.github/workflows/deploy-pages.yml) publikuje produkcję po pushu do `main`. Można go również uruchomić przez Actions → Deploy to Cloudflare Pages → Run workflow, wybierając `main`; inne gałęzie pomijają deployment.

Workflow używa Node.js 24, pobiera pliki Git LFS, instaluje zależności przez `npm ci`, uruchamia `npm test`, buduje stronę z produkcyjnym kluczem analityki, sprawdza `dist/index.html`, `dist/en/index.html` i rozmiar obu instalatorów, a następnie wysyła `dist` przez Wrangler 4.151.1 do projektu `pz-solutions`, gałęzi Pages `main`. Uruchomienia produkcyjne nie przerywają trwającej publikacji. Token Cloudflare jest dostępny tylko w kroku deploymentu. Pull requesty sprawdza osobny workflow [test.yml](.github/workflows/test.yml), który niczego nie publikuje.

W Settings → Secrets and variables → Actions są skonfigurowane:

- sekret `CLOUDFLARE_API_TOKEN` (wartość tokenu Pages z Infisical),
- zmienna `CLOUDFLARE_ACCOUNT_ID` z ID powyżej,
- zmienna `NEXT_PUBLIC_POSTHOG_KEY`, przekazywana do builda jako `POSTHOG_KEY`.

Token i zmienne skonfigurowano 17 października 2026. `CLOUDFLARE_API_TOKEN` jest sekretem repo; pozostałe dwie wartości są zmiennymi repo. Workflow kończy się czytelnym błędem, jeśli którejś wartości brakuje. Projekt Pages pozostaje typu Direct Upload; integracja Git w panelu Cloudflare nie jest potrzebna. Workflow nie publikuje pull requestów.

## Sprawdzenie po publikacji

Sprawdź `/` i `/en/` pod domeną produkcyjną, przełączanie języka, link do adresu e-mail, pobieranie instalatorów `.exe` (pliki po około 20 MB) oraz wysyłanie zdarzeń do właściwego projektu PostHog. Status obu domen w Pages powinien być `active`.

Powrót do wcześniejszego wdrożenia wykonuj przez rollback w projekcie Pages. Nie przełączaj DNS z powrotem na Hostinger jako zwykłego rollbacku.

## Kopia migracyjna

Źródła poprzedniej wersji strony (Next.js), przygotowanej do Cloudflare: `nas:/chorizon/Backups/vps1-retirement-20261017/pz-solutions-cloudflare-source-20261017.tar.gz`.

SHA-256: `4b0200632d5a1b3fb1cd033dc86f29acf4361fc500fa51be8717208072f2b886`.

Źródła: [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/), [nagłówki Pages](https://developers.cloudflare.com/pages/configuration/headers/), [domeny Pages](https://developers.cloudflare.com/pages/configuration/custom-domains/).
