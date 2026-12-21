// One random id per page load. No cookies, persistent storage, recordings or automatic capture.
const enabled =
  ANALYTICS &&
  ANALYTICS.origins.includes(location.origin) &&
  navigator.doNotTrack !== '1' &&
  !navigator.globalPrivacyControl &&
  crypto.randomUUID
const visit = enabled && crypto.randomUUID()

export function capture(event, properties = {}) {
  if (!visit) return
  const body = JSON.stringify({
    api_key: ANALYTICS.key,
    event,
    properties: {
      distinct_id: visit,
      $process_person_profile: false,
      $geoip_disable: true,
      $current_url: location.origin + location.pathname,
      $pathname: location.pathname,
      $host: location.hostname,
      language: document.documentElement.lang,
      ...properties,
    },
  })
  // A text payload avoids a CORS preflight. A blocked request must never disturb the page.
  fetch(ANALYTICS.host + '/i/v0/e/', {
    method: 'POST',
    body,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
  }).catch(() => {})
}

export function pageview() {
  let source = '$direct'
  try {
    if (document.referrer) source = new URL(document.referrer).hostname
  } catch {}
  capture('$pageview', { $referring_domain: source })
}
