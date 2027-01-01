const API_PREFIX = 'https://api.tenrai.org/';

// MyAnimeList genre IDs for Hentai and Erotica
const ADULT_GENRE_IDS = new Set([12, 49]);
const ADULT_NAMES = /^(hentai|erotica)$/i;
const ADULT_RATING = /\brx\b|hentai/i;

export function isAdultAnime(anime){
    if (!anime || typeof anime !== 'object') {
        return false;
    }

    if (anime.adult === true || ADULT_RATING.test(anime.rating ?? '')) {
        return true;
    }

    const genres = [
        ...(anime.genres ?? []),
        ...(anime.explicit_genres ?? []),
        ...(anime.themes ?? []),
    ];

    return genres.some((genre) =>
        ADULT_GENRE_IDS.has(genre?.mal_id) || ADULT_NAMES.test(genre?.name ?? '')
    );
}

let installed = false;

// Wraps fetch so every Tenrai response is cleaned before the pages see it
export function installAdultFilter(){
    if (installed || typeof window === 'undefined') {
        return;
    }
    installed = true;

    const originalFetch = window.fetch.bind(window);

    window.fetch = async (input, init) => {
        const response = await originalFetch(input, init);
        const url = String(input instanceof Request ? input.url : input);

        if (!url.startsWith(API_PREFIX) || !response.ok) {
            return response;
        }

        let body;
        try {
            body = await response.clone().json();
        } catch {
            return response;
        }

        // List responses: remove adult entries
        if (Array.isArray(body?.data)) {
            body.data = body.data.filter((anime) => !isAdultAnime(anime));
        // Single anime: answer as if it doesn't exist
        } else if (body?.data && isAdultAnime(body.data)) {
            return new Response(JSON.stringify({ error: 'Not found' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' },
            });
        } else {
            return response;
        }

        return new Response(JSON.stringify(body), {
            status: response.status,
            headers: { 'Content-Type': 'application/json' },
        });
    };
}