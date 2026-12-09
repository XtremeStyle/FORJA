const STARTING_REELS = Object.freeze(['hot', 'cool', 'cool', 'hot', 'hot', 'cool']);
const MAX_HEAT = 3;

export class FurnaceTrial {
  #reel;
  #turn = 0;
  #heat = [0, 0];
  #usesScan = false;
  #scanned = null;
  #moves = [];

  constructor(random = Math.random) {
    this.#reel = STARTING_REELS.slice();
    for (let index = this.#reel.length - 1; index > 0; index--) {
      const next = Math.floor(random() * (index + 1));
      [this.#reel[index], this.#reel[next]] = [this.#reel[next], this.#reel[index]];
    }
  }

  get outcome() {
    if (this.#reel.length && this.#heat.every(value => value < MAX_HEAT)) return null;
    const [pilot, rival] = this.#heat;
    return pilot === rival ? 'draw' : pilot < rival ? 'pilot' : 'rival';
  }

  get state() {
    const hot = this.#reel.filter(chip => chip === 'hot').length;
    return {
      heat: [...this.#heat],
      turn: this.#turn,
      hot,
      cool: this.#reel.length - hot,
      scanned: this.#scanned,
      canScan: this.#turn === 0 && !this.#usesScan && this.outcome === null,
      moves: this.#moves.slice(),
      outcome: this.outcome,
    };
  }

  scan() {
    if (!this.state.canScan) return false;
    this.#usesScan = true;
    this.#scanned = this.#reel[0];
    return true;
  }

  route(target) {
    if (this.#turn !== 0 || !['self', 'rival'].includes(target) || this.outcome !== null) return false;
    this.#send(target);
    return true;
  }

  rivalMove() {
    if (this.#turn !== 1 || this.outcome !== null) return false;
    const { hot, cool } = this.state;
    this.#send(cool > hot ? 'self' : 'rival');
    return true;
  }

  #send(target) {
    const sender = this.#turn;
    const receiver = target === 'self' ? sender : 1 - sender;
    const chip = this.#reel.shift();
    this.#scanned = null;
    this.#moves.push(Object.freeze({ sender, receiver, chip }));
    if (chip === 'hot') this.#heat[receiver]++;
    if (chip === 'hot' || target !== 'self') this.#turn = 1 - sender;
  }
}
