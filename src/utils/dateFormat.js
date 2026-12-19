/**
 * Centralized date formatting and datetime-local input conversion helpers.
 */

export function formatDateTime(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return 'Invalid date'
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Converts an ISO string to a `YYYY-MM-DDTHH:mm` value for `<input type="datetime-local">`.
 * @param {string} isoString
 * @returns {string}
 */
export function toDateTimeLocalValue(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  )
}

/**
 * Converts a `<input type="datetime-local">` value back to an ISO 8601 string.
 * Returns an empty string if invalid.
 * @param {string} localValue
 * @returns {string}
 */
export function fromDateTimeLocalValue(localValue) {
  if (!localValue || typeof localValue !== 'string') return ''
  const date = new Date(localValue)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString()
}

/**
 * Identifies clearly marked sample placeholder URLs so the UI never presents
 * them as real Google Drive submission destinations.
 * @param {string} url
 * @returns {boolean}
 */
export function isSampleDriveLink(url) {
  return typeof url === 'string' && url.includes('sample-only-')
}
