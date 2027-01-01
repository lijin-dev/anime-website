import { useEffect, useState } from 'react'
import AnimeRow from './AnimeRow'
import '../CSS/TopAiring.css'
import '../CSS/Upcoming.css'

const API_BASE = 'https://api.tenrai.org/v1'
const UPCOMING_URL = `${API_BASE}/seasons/upcoming`
const COLLAPSED_COUNT = 5
const MAX_COUNT = 10

function Upcoming(){

    const [upcoming, setUpcoming] = useState([]);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isExpanded, setIsExpanded] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        const loadUpcoming = async () => {
            try {
                const response = await fetch(UPCOMING_URL, { signal: controller.signal });
                if (!response.ok) {
                    throw new Error(`Upcoming request failed (${response.status})`);
                }

                const result = await response.json();
                if (!Array.isArray(result.data)) {
                    throw new Error('Upcoming response did not contain an anime list.');
                }

                // Upcoming lists can repeat the same anime, so keep one entry per id
                const unique = [...new Map(result.data.map((anime) => [anime.mal_id, anime])).values()];
                setUpcoming(unique.slice(0, MAX_COUNT));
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

        loadUpcoming();

        return () => controller.abort();
    }, []);

    const visible = isExpanded ? upcoming : upcoming.slice(0, COLLAPSED_COUNT);

    return(
        <aside className='topairing upcoming' aria-labelledby='upcomingtitle'>
            <h2 className='topairingtitle' id='upcomingtitle'>
                <svg className='upcomingicon' viewBox='0 0 24 24' width='22' height='22' fill='currentColor' aria-hidden='true'>
                    <path d='M3 9a2 2 0 0 1 2-2h4l8-4v16l-8-4H5a2 2 0 0 1-2-2V9z' />
                    <path d='M8 17h3l1 4H9.5L8 17z' />
                </svg>
                Upcoming
            </h2>

            {isLoading && <p className='topairingstatus' role='status'>Loading upcoming...</p>}
            {error && <p className='topairingstatus' role='alert'>{error}</p>}

            <ul className='topairinglist'>
                {visible.map((anime) => (
                    <li key={anime.mal_id}>
                        <AnimeRow anime={anime} dotColor='#ffa500' showScore={false} />
                    </li>
                ))}
            </ul>

            {upcoming.length > COLLAPSED_COUNT && (
                <button
                    className='topairingmore'
                    type='button'
                    onClick={() => setIsExpanded((value) => !value)}
                    aria-expanded={isExpanded}
                    aria-label={isExpanded ? 'Show fewer upcoming anime' : 'Show more upcoming anime'}
                >
                    <span className={`topairingchevron ${isExpanded ? 'topairingchevronopen' : ''}`} aria-hidden='true'>
                        ⌄
                    </span>
                </button>
            )}
        </aside>
    )
}

export default Upcoming