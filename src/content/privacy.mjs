// The privacy notice (art. 13 GDPR) in both languages. Paragraphs are trusted HTML.
import { company } from '../company.mjs'

const mail = `<a class="nobr" href="mailto:${company.email}">${company.email}</a>`
const taxId = `<span class="nobr">${company.taxId}</span>`

export default {
  pl: {
    lang: 'pl',
    path: '/prywatnosc/',
    title: 'Polityka prywatności — PZ Solutions',
    description: 'Jakie dane osobowe przetwarza PZ Solutions, gdy odwiedzasz pz-solutions.pl lub piszesz e-mail, i jak wyłączyć statystyki.',
    heading: 'Polityka prywatności',
    updated: 'Obowiązuje od 21 grudnia 2026 r.',
    back: 'Wróć na stronę główną',
    sections: [
      [
        'Administrator danych',
        `Administratorem danych osobowych jest ${company.name} ${company.founder}, ul. Górczewska 224 m. 417, 01-460 Warszawa, NIP ${taxId}. W sprawach danych osobowych napisz na ${mail}.`,
      ],
      [
        'Wyświetlanie strony',
        'Stronę udostępnia Cloudflare Pages. Gdy otwierasz stronę albo pobierasz plik, przeglądarka przekazuje adres IP i standardowe informacje o żądaniu, na przykład adres pliku i rodzaj przeglądarki. Cloudflare używa ich, żeby dostarczyć stronę i chronić ją przed nadużyciami. Podstawą jest nasz prawnie uzasadniony interes w udostępnianiu bezpiecznej strony (art. 6 ust. 1 lit. f RODO). Nie korzystamy z dzienników serwera z adresami IP.',
      ],
      [
        'Statystyki odwiedzin',
        'Liczymy odwiedziny, żeby wiedzieć, które części strony są czytane, i ją poprawiać. Zdarzenia trafiają do PostHog, do centrum danych w Unii Europejskiej. Przy otwarciu strony oraz po kliknięciu adresu e-mail, linku do CV lub zmiany języka przeglądarka wysyła:',
        [
          'adres podstrony bez parametrów,',
          'język strony,',
          'domenę strony, z której nastąpiło przejście, bez pełnego adresu,',
          'nazwę klikniętego linku,',
          'losowy identyfikator, który traci ważność po zamknięciu lub przeładowaniu strony.',
        ],
        'Nie używamy plików cookie i na potrzeby statystyk nic nie zapisujemy na Twoim urządzeniu. Nie tworzymy profili, nie łączymy kolejnych wizyt i nie ustalamy lokalizacji. Adres IP dociera do PostHog razem z żądaniem, ale nie jest zapisywany. Zdarzenia przechowujemy przez 12 miesięcy. Podstawą jest nasz prawnie uzasadniony interes w ulepszaniu strony (art. 6 ust. 1 lit. f RODO).',
      ],
      [
        'Wyłączenie statystyk',
        'Statystyki nie są wysyłane, gdy przeglądarka wysyła sygnał Global Privacy Control lub Do Not Track. Możesz je też wyłączyć przyciskiem poniżej. Wybór zostaje tylko w pamięci tej przeglądarki (localStorage).',
        'choice',
      ],
      [
        'Kontakt e-mail',
        'Gdy piszesz do nas, przetwarzamy Twój adres e-mail, podpis i treść wiadomości, żeby odpowiedzieć i przygotować ewentualną współpracę. Podstawą są działania podejmowane na Twoje żądanie przed zawarciem umowy (art. 6 ust. 1 lit. b RODO) albo nasz prawnie uzasadniony interes w prowadzeniu korespondencji (art. 6 ust. 1 lit. f RODO). Podanie danych jest dobrowolne, ale bez adresu e-mail nie możemy odpowiedzieć.',
        'Wiadomości przechowujemy, dopóki są potrzebne do sprawy. Korespondencję związaną z umową przechowujemy do upływu terminu przedawnienia roszczeń i okresu przechowywania dokumentów, którego wymaga prawo podatkowe.',
      ],
      [
        'Odbiorcy danych',
        'Dane przetwarzają w naszym imieniu Cloudflare, Inc. (hosting strony i przekazywanie poczty) oraz PostHog, Inc. (statystyki), na podstawie umów powierzenia i wyłącznie według naszych poleceń. Wiadomości e-mail trafiają do naszej skrzynki w usłudze Gmail, którą świadczy Google Ireland Limited. Cloudflare i PostHog mają siedziby w USA, a Google może przetwarzać dane również tam. Jeśli dane trafiają poza Europejski Obszar Gospodarczy, chroni je decyzja Komisji Europejskiej stwierdzająca odpowiedni stopień ochrony (EU-U.S. Data Privacy Framework) albo standardowe klauzule umowne.',
      ],
      [
        'Twoje prawa',
        `Masz prawo dostępu do swoich danych, ich sprostowania, usunięcia lub ograniczenia przetwarzania, przeniesienia danych przetwarzanych na podstawie umowy oraz prawo sprzeciwu wobec przetwarzania opartego na prawnie uzasadnionym interesie. Napisz na ${mail}.`,
        'Możesz też wnieść skargę do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa, <a href="https://uodo.gov.pl/">uodo.gov.pl</a>). Nie podejmujemy decyzji w sposób zautomatyzowany i nie profilujemy.',
      ],
      ['Zmiany', 'Gdy zmienimy sposób przetwarzania danych, zaktualizujemy tę stronę i datę na górze.'],
    ],
    choice: {
      on: 'Statystyki są włączone w tej przeglądarce.',
      off: 'Statystyki są wyłączone w tej przeglądarce.',
      signalled: 'Twoja przeglądarka wysyła sygnał Global Privacy Control lub Do Not Track, więc statystyki są wyłączone.',
      failed: 'Przeglądarka nie pozwoliła zapisać wyboru. Włącz w niej Global Privacy Control, żeby wyłączyć statystyki na stałe.',
      disable: 'Wyłącz statystyki',
      enable: 'Włącz statystyki',
      noscript: 'Bez JavaScriptu strona nie wysyła statystyk.',
    },
  },
  en: {
    lang: 'en',
    path: '/en/privacy/',
    title: 'Privacy policy — PZ Solutions',
    description: 'What personal data PZ Solutions processes when you visit pz-solutions.pl or send an email, and how to turn analytics off.',
    heading: 'Privacy policy',
    updated: 'Effective from 21 December 2026.',
    back: 'Back to the home page',
    sections: [
      [
        'Data controller',
        `The controller of your personal data is ${company.name} ${company.founder}, Górczewska 224/417, 01-460 Warsaw, Poland, tax ID (NIP) ${taxId}. For anything about your personal data, write to ${mail}.`,
      ],
      [
        'Serving the site',
        'The site is served by Cloudflare Pages. When you open a page or download a file, your browser sends its IP address and standard request details, such as the file address and the browser type. Cloudflare uses them to deliver the site and protect it from abuse. The legal basis is our legitimate interest in providing a secure site (Article 6(1)(f) GDPR). We do not use server logs with IP addresses.',
      ],
      [
        'Visit statistics',
        'We count visits to learn which parts of the site people read, so we can improve it. Events go to PostHog, to a data centre in the European Union. When a page opens, and when you click the email address, the CV link or the language switch, the browser sends:',
        [
          'the page address without parameters,',
          'the page language,',
          'the domain of the referring site, without the full address,',
          'the name of the clicked link,',
          'a random identifier that expires when the page is closed or reloaded.',
        ],
        'We use no cookies and store nothing on your device for analytics. We build no profiles, do not link visits and do not determine your location. Your IP address reaches PostHog with the request but is not stored. We keep events for 12 months. The legal basis is our legitimate interest in improving the site (Article 6(1)(f) GDPR).',
      ],
      [
        'Turning statistics off',
        'No statistics are sent when your browser sends a Global Privacy Control or Do Not Track signal. You can also turn them off with the button below. Your choice stays only in this browser’s storage (localStorage).',
        'choice',
      ],
      [
        'Email',
        'When you write to us, we process your email address, signature and message to reply and to prepare any work together. The legal basis is steps taken at your request before entering into a contract (Article 6(1)(b) GDPR) or our legitimate interest in handling correspondence (Article 6(1)(f) GDPR). Providing data is voluntary, but we cannot reply without an email address.',
        'We keep messages for as long as the matter requires. We keep correspondence about a contract until claims are time-barred and for as long as tax law requires us to keep records.',
      ],
      [
        'Recipients',
        'Cloudflare, Inc. (hosting and email forwarding) and PostHog, Inc. (statistics) process data on our behalf, under data processing agreements and only on our instructions. Emails reach our mailbox in Gmail, provided by Google Ireland Limited. Cloudflare and PostHog are based in the United States, and Google may also process data there. When data leaves the European Economic Area, it is protected by a European Commission adequacy decision (EU-U.S. Data Privacy Framework) or by standard contractual clauses.',
      ],
      [
        'Your rights',
        `You have the right to access, rectify or erase your data, to restrict its processing, to receive data processed under a contract in a portable form, and to object to processing based on legitimate interest. Write to ${mail}.`,
        'You may also lodge a complaint with the Polish supervisory authority, the President of the Personal Data Protection Office (Stawki 2, 00-193 Warsaw, <a href="https://uodo.gov.pl/en">uodo.gov.pl</a>). We make no automated decisions and do no profiling.',
      ],
      ['Changes', 'If we change how we process data, we will update this page and the date at the top.'],
    ],
    choice: {
      on: 'Statistics are on in this browser.',
      off: 'Statistics are off in this browser.',
      signalled: 'Your browser sends a Global Privacy Control or Do Not Track signal, so statistics are off.',
      failed: 'Your browser did not let us save your choice. Turn on Global Privacy Control in it to switch statistics off for good.',
      disable: 'Turn statistics off',
      enable: 'Turn statistics on',
      noscript: 'Without JavaScript the site sends no statistics.',
    },
  },
}
