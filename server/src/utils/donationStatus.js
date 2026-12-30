export function getDonationStatus(donation) {
  if (donation.cancelledAt) return 'CANCELLED'

  const deliveredClaim = (donation.claims || []).some((claim) =>
    claim.delivery?.status === 'DELIVERED',
  )
  if (deliveredClaim) return 'COMPLETED'

  if (new Date(donation.pickupDeadline).getTime() <= Date.now()) return 'EXPIRED'
  if (donation.availableQuantity === 0) return 'FULLY_CLAIMED'

  const claimedQuantity = (donation.claims || []).reduce((total, claim) => {
    if (claim.status === 'CANCELLED') return total
    return total + claim.quantity
  }, 0)
  return claimedQuantity > 0 ? 'PARTIALLY_CLAIMED' : 'OPEN'
}

export function getOverdueUncollectedQuantity(donation) {
  if (
    donation.cancelledAt ||
    new Date(donation.pickupDeadline).getTime() > Date.now()
  ) {
    return 0
  }

  const activeClaims = (donation.claims || []).filter(
    (claim) => claim.status !== 'CANCELLED',
  )

  const deliveredQuantity = activeClaims.reduce((total, claim) => {
    if (claim.delivery?.status === 'DELIVERED') return total + claim.quantity
    return total
  }, 0)
  const pickedUpQuantity = activeClaims.reduce((total, claim) => {
    if (claim.delivery?.status === 'PICKED_UP') return total + claim.quantity
    return total
  }, 0)
  const claimedQuantity = activeClaims.reduce(
    (total, claim) => total + claim.quantity,
    0,
  )

  return Math.max(0, claimedQuantity - deliveredQuantity - pickedUpQuantity)
}
