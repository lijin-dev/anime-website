const STORAGE_KEY = 'mirruro-watch-history';
const EVENT_NAME = 'watchhistorychange';
const LIMIT = 50;

export function getWatchHistorySnapshot(){
    return localStorage.getItem(STORAGE_KEY) ?? '';
}

export function parseWatchHistory(raw){
    try {
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list)
            ? list.filter((item) => item && item.mal_id && item.title)
            : [];
    } catch {
        return [];
    }
}

export function subscribeWatchHistory(callback){
    window.addEventListener(EVENT_NAME, callback);
    window.addEventListener('storage', callback);

    return () => {
        window.removeEventListener(EVENT_NAME, callback);
        window.removeEventListener('storage', callback);
    };
}

function writeWatchHistory(list){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(EVENT_NAME));
}

export function addToWatchHistory(anime){
    const list = parseWatchHistory(getWatchHistorySnapshot());
    const existing = list.find((item) => String(item.mal_id) === String(anime.mal_id));

    const entry = {
        mal_id: anime.mal_id,
        title: anime.title,
        image:
            anime.images?.webp?.large_image_url ??
            anime.images?.jpg?.large_image_url ??
            anime.images?.jpg?.image_url ??
            null,
        episode: existing?.episode ?? 1,
        progress: existing?.progress ?? 0,
        watchedAt: Date.now(),
    };

    // Newest first, without duplicates
    const next = [entry, ...list.filter((item) => String(item.mal_id) !== String(anime.mal_id))];
    writeWatchHistory(next.slice(0, LIMIT));
}

export function removeFromWatchHistory(malId){
    const list = parseWatchHistory(getWatchHistorySnapshot());
    writeWatchHistory(list.filter((item) => String(item.mal_id) !== String(malId)));
}