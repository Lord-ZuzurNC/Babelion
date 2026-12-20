export function bookHand(phone: boolean, lamp: boolean) {
  if (!phone) return 'right'
  return lamp ? null : 'left'
}
