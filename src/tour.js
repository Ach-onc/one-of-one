// How it works, in seven sentences.
const hands = ['hourHand', 'minuteHand', 'secondsHand'], open = ['bezel', 'dial', 'gauge', ...hands];
export const TOUR = [
  { text: 'It starts with a coiled spring that badly wants to unwind.', cam: { x: 5.7, y: 5.2, d: .36, yaw: .25, pitch: -.3 }, away: [...open, 'ratchet', 'crownW', 'click', 'barrelBridge', 'hourW', 'minuteW', 'cannon'], lit: ['barrel'] },
  { text: 'It pushes four wheels, each spinning faster than the one before.', cam: { x: -3, y: -.6, d: .46, yaw: -.2, pitch: -.25 }, away: [...open, 'ratchet', 'crownW', 'click', 'barrelBridge', 'trainBridge', 'escapeBridge', 'hourW', 'minuteW', 'cannon'], lit: ['centre', 'third', 'fourth', 'escape'] },
  { text: 'With nothing in the way it would run out in minutes. So a tiny fork stops it, tooth by tooth.', cam: { x: -4.2, y: -7.9, d: .17, yaw: .1, pitch: -.2 }, speed: 1 / 16, away: [...open, 'balance', 'balanceCock', 'spring', 'palletBridge', 'escapeBridge', 'fourth', 'trainBridge', 'minuteW', 'hourW', 'cannon'], lit: ['pallet'] },
  { text: 'This wheel tells the fork when. Left, right, three times a second, always the same.', cam: { x: -.6, y: -9.6, d: .27, yaw: .2, pitch: -.3 }, speed: 1 / 8, away: [...open, 'balanceCock'], lit: ['balance', 'spring'] },
  { text: 'And each time a tooth slips past, it gives the wheel a small push back. That keeps it swinging for two days.', cam: { x: -3.4, y: -8.4, d: .15, yaw: -.1, pitch: -.12 }, speed: 1 / 32, away: [...open, 'balanceCock', 'spring', 'palletBridge', 'escapeBridge', 'fourth', 'trainBridge', 'minuteW', 'hourW', 'cannon'] },
  { text: 'So the hands are only counting swings. 21,600 of them make an hour.', cam: { yaw: -.12, pitch: .08, d: .95 } },
];
