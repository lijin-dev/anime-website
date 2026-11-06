import { useEffect, useState } from 'react'
import AnimeRow from './AnimeRow'
import '../CSS/TopAiring.css'

const API_BASE = 'https://api.tenrai.org/v1'
const TOP_AIRING_URL = `${API_BASE}/top/anime?filter=airing`
const COLLAPSED_COUNT = 5
const MAX_COUNT = 10

function TopAiring(){

    const [airing, setAiring] = useState([]);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isExpanded, setIsExpanded] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        const loadAiring = async () => {
            try {
                const response = await fetch(TOP_AIRING_URL, { signal: controller.signal });
                if (!response.ok) {
                    throw new Error(`Top airing request failed (${response.status})`);
                }

                const result = await response.json();
                if (!Array.isArray(result.data)) {
                    throw new Error('Top airing response did not contain an anime list.');
                }

                setAiring(result.data.slice(0, MAX_COUNT));
            } catch (error) {
                if (error.name === 'AbortError') {
                    return;
                }
                setError(error.message);
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        };

        loadAiring();

        return () => controller.abort();
    }, []);

    const visible = isExpanded ? airing : airing.slice(0, COLLAPSED_COUNT);

    return(
        <aside className='topairing' aria-labelledby='topairingtitle'>
            <h2 className='topairingtitle' id='topairingtitle'>
                <span className='topairingarrow' aria-hidden='true'>›</span> Top Airing
            </h2>

            {isLoading && <p className='topairingstatus' role='status'>Loading top airing...</p>}
            {error && <p className='topairingstatus' role='alert'>{error}</p>}

            <ul className='topairinglist'>
                {visible.map((anime) => (
                    <li key={anime.mal_id}>
                        <AnimeRow anime={anime} />
                    </li>
                ))}
            </ul>

            {airing.length > COLLAPSED_COUNT && (
                <button
                    className='topairingmore'
                    type='button'
                    onClick={() => setIsExpanded((value) => !value)}
                    aria-expanded={isExpanded}
                    aria-label={isExpanded ? 'Show fewer top airing anime' : 'Show more top airing anime'}
                >
                    <span className={`topairingchevron ${isExpanded ? 'topairingchevronopen' : ''}`} aria-hidden='true'>
                        ⌄
                    </span>
                </button>
            )}
        </aside>
    )
}

export default TopAiring