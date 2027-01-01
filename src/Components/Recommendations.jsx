import { useEffect, useState } from 'react'
import AnimeRow from './AnimeRow'
import '../CSS/TopAiring.css'

const API_BASE = 'https://api.tenrai.org/v1'
const MAX_ITEMS = 8

function buildRecommendationsUrl(genres){
    const genreIds = (genres ?? [])
        .map((genre) => genre.mal_id)
        .filter(Boolean)
        .slice(0, 2);

    if (genreIds.length === 0) {
        return `${API_BASE}/top/anime`;
    }

    const url = new URL(`${API_BASE}/anime`);
    url.searchParams.set('genres', genreIds.join(','));
    url.searchParams.set('order_by', 'score');
    url.searchParams.set('sort', 'desc');
    return url.toString();
}

function Recommendations({ animeId, genres }){

    const [items, setItems] = useState([]);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    // A stable string so the effect doesn't re-run on every render
    const genreKey = (genres ?? []).map((genre) => genre.mal_id).join(',');

    useEffect(() => {
        const controller = new AbortController();

        const loadRecommendations = async () => {
            setIsLoading(true);
            setError('');

            try {
                const response = await fetch(buildRecommendationsUrl(genres), {
                    signal: controller.signal,
                });
                if (!response.ok) {
                    throw new Error(`Recommendations request failed (${response.status})`);
                }

                const result = await response.json();
                if (!Array.isArray(result.data)) {
                    throw new Error('Recommendations response did not contain an anime list.');
                }

                // Leave out the anime being watched, and keep one entry per id
                const unique = [...new Map(
                    result.data
                        .filter((anime) => String(anime.mal_id) !== String(animeId))
                        .map((anime) => [anime.mal_id, anime])
                ).values()];

                setItems(unique.slice(0, MAX_ITEMS));
            } catch (error) {
                if (error.name === 'AbortError') {
                    return;
                }
                setItems([]);
                setError(error.message);
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        };

        loadRecommendations();

        return () => controller.abort();
    // `genres` is covered by `genreKey`
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [animeId, genreKey]);

    return(
        <aside className='topairing recommendations' aria-labelledby='recommendationstitle'>
            <h2 className='topairingtitle' id='recommendationstitle'>
                <span className='topairingarrow' aria-hidden='true'>›</span> Recommendations
            </h2>

            {isLoading && <p className='topairingstatus' role='status'>Loading recommendations...</p>}
            {error && <p className='topairingstatus' role='alert'>{error}</p>}
            {!isLoading && !error && items.length === 0 && (
                <p className='topairingstatus'>No recommendations found.</p>
            )}

            <ul className='topairinglist'>
                {items.map((anime) => (
                    <li key={anime.mal_id}>
                        <AnimeRow anime={anime} />
                    </li>
                ))}
            </ul>
        </aside>
    )
}

export default Recommendations