// Take turns with the rabbit. Either player may answer. A wrong action
// repeats only this cue. After a successful song, try a longer one.
export class GrottoSong {
  size = 3;
  progress = 0;
  shown = -10;
  hop = false;
  private next = 0;
  private ready = false;
  get won() {
    return this.progress === this.size;
  }
  tick(time: number, inside: boolean) {
    if (!inside || time < this.next) return;
    if (this.won) {
      this.progress = 0;
      this.size = this.size === 3 ? 5 : 3;
    }
    this.hop = (this.size === 3 ? [true, false, true] : [false, true, true, false, true])[this.progress];
    this.shown = time;
    this.next = time + 3.2;
    this.ready = true;
    return this.hop ? 'jump' : 'call';
  }
  reply(hop: boolean, time: number) {
    if (!this.ready || this.won || time < this.shown + 0.14) return false;
    this.ready = false;
    const ok = hop === this.hop;
    if (ok) this.progress++;
    this.next = time + (this.won ? 5 : ok ? 0.77 : 0.38);
    return ok;
  }
}
