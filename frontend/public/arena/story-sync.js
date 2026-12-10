import { CAMPAIGN_STAGES } from './experience.js';

const PREFIX = 'forja.campaign.checkpoint.';
const ENDPOINT = '/api/story';
const validChapter = value => Number.isInteger(value) && value >= 0 && value <= CAMPAIGN_STAGES.length;

export class StorySync {
    #request;
    #storage;
    #saving;
    #committed = 0;
    completed = 0;
    pilot = null;
    fullReview = false;
    state = 'loading';

    constructor(request = (url, options) => fetch(url, options), storage) {
        this.#request = request;
        try {
            this.#storage = storage ?? globalThis.localStorage;
        } catch {
            this.#storage = null;
        }
    }

    #read(key) {
        try {
            const value = Number(this.#storage.getItem(PREFIX + key));
            return validChapter(value) ? value : 0;
        } catch {
            return 0;
        }
    }

    #write(key) {
        try {
            const checkpoint = Math.max(this.completed, this.#read(key));
            this.#storage.setItem(PREFIX + key, String(checkpoint));
            return true;
        } catch {
            return false;
        }
    }

    async load() {
        if (this.state !== 'loading') return this.completed;
        try {
            const response = await this.#request(ENDPOINT, {
                headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(5000)
            });
            if (response.status === 401) {
                this.state = 'guest';
                this.completed = this.#read('guest');
                return this.completed;
            }
            if (!response.ok) throw new Error('Campaign unavailable');
            const progress = await response.json();
            if (!validChapter(progress.completed) || typeof progress.pilot !== 'string' || !progress.pilot) {
                throw new Error('Invalid checkpoint');
            }
            this.pilot = progress.pilot;
            this.fullReview = progress.fullReview === true;
            this.#committed = progress.completed;
            this.completed = Math.max(this.#committed, this.#read(this.pilot));
            this.state = this.completed > this.#committed ? 'pending' : 'connected';
        } catch {
            this.state = 'unavailable';
        }
        return this.completed;
    }

    record(chapter) {
        if (!validChapter(chapter) || chapter !== this.completed + 1) return;
        this.completed = chapter;
        if (this.state === 'guest' && !this.#write('guest')) this.state = 'unavailable';
        if (this.pilot) {
            this.#write(this.pilot);
            this.state = 'pending';
        }
    }

    save() {
        if (!this.pilot || this.completed <= this.#committed) return Promise.resolve();
        this.#saving ??= this.#flush().finally(() => { this.#saving = null; });
        return this.#saving;
    }

    async #flush() {
        try {
            while (this.#committed < this.completed) {
                const chapter = this.#committed + 1;
                const response = await this.#request(ENDPOINT, {
                    method: 'POST',
                    headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Forja-Client': '1' },
                    body: JSON.stringify({ expectedPilot: this.pilot, chapter: String(chapter) }),
                    signal: AbortSignal.timeout(5000),
                });
                if (!response.ok) throw new Error('Checkpoint not saved');
                const progress = await response.json();
                if (!validChapter(progress.completed) || progress.completed < chapter || progress.pilot !== this.pilot) {
                    throw new Error('Unexpected checkpoint');
                }
                this.#committed = progress.completed;
                this.completed = Math.max(this.completed, this.#committed);
                this.#write(this.pilot);
            }
            this.state = 'connected';
        } catch {
            this.state = 'pending';
        }
    }
}
