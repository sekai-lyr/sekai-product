import { scheduleVisual, onMotionCancel } from "./duel-motion.js";

export const STATUS_SLOT_MS = 2200;
export const STATUS_VISIBLE_MS = 1800;

// 同一卡牌的命中演出串行，不同卡牌仍可独立播放。
export function createStatusVisualQueue(schedule, changed = () => {}) {
    const busy = new Set();
    const pending = [];
    let generation = 0;
    function drain() {
        const waiting = new Set();
        for (let i = 0; i < pending.length;) {
            const job = pending[i];
            if (job.keys.some(key => busy.has(key) || waiting.has(key))) {
                job.keys.forEach(key => waiting.add(key)); i++; continue;
            }
            pending.splice(i, 1);
            job.keys.forEach(key => busy.add(key));
            changed([...busy]);
            const epoch = generation;
            job.play();
            schedule(() => {
                if (epoch !== generation) return;
                job.keys.forEach(key => busy.delete(key));
                changed([...busy]);
                drain();
            }, STATUS_VISIBLE_MS);
        }
    }
    return {
        enqueue(keys, play) {
            pending.push({ keys: [...new Set(keys)], play });
            drain();
        },
        clear() { generation++; pending.length = 0; busy.clear(); changed([]); },
    };
}

let mask;
export const statusVisualQueue = createStatusVisualQueue(scheduleVisual, keys => {
    if (typeof document === "undefined") return;
    if (!mask?.isConnected && keys.length) {
        mask = document.createElement("style");
        mask.dataset.statusVisualMask = "true";
        document.head.appendChild(mask);
    }
    if (mask) mask.textContent = keys.map(key => `[data-instance-id=${JSON.stringify(key)}] .card-status-aura{visibility:hidden!important}`).join("\n");
    if (!keys.length) { mask?.remove(); mask = null; }
});
onMotionCancel(() => statusVisualQueue.clear());
