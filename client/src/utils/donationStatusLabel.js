export function humanDonationStatus(status) {
  return status
    ?.replaceAll('_', ' ')
    .toLowerCase()
    .replace(/(^| )([a-z])/g, (_, space, letter) => `${space}${letter.toUpperCase()}`)
}
