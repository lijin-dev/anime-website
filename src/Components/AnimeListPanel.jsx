import { useEffect, useId, useState } from 'react'
import AnimeRow from './AnimeRow'
import '../CSS/TopAiring.css'

function AnimeListPanel({ title, url, dotColor = '#38bdf8', collapsedCount = 5, maxCount = 10 }){

    const titleId = useId();
    const [items, setItems] = useState([]);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isExpanded, setIsExpanded] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        const loadItems = async () => {
            setIsLoading(true);
            setError('');

            try {
                const response = await fetch(url, { signal: controller.signal });
                if (!response.ok) {
                    throw new Error(`${title} request failed (${response.status})`);
                }

                const result = await response.json();
                if (!Array.isArray(result.data)) {
                    throw new Error(`${title} response did not contain an anime list.`);
                }

                // Keep one entry per anime id
                const unique = [...new Map(result.data.map((anime) => [anime.mal_id, anime])).values()];
                setItems(unique.slice(0, maxCount));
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

        loadItems();

        return () => controller.abort();
    }, [url, title, maxCount]);

    const visible = isExpanded ? items : items.slice(0, collapsedCount);

    return(
        <aside className='topairing' aria-labelledby={titleId}>
            <h2 className='topairingtitle' id={titleId}>
                <span className='topairingarrow' aria-hidden='true'>›</span> {title}
            </h2>

            {isLoading && <p className='topairingstatus' role='status'>Loading {title.toLowerCase()}...</p>}
            {error && <p className='topairingstatus' role='alert'>{error}</p>}

            <ul className='topairinglist'>
                {visible.map((anime) => (
                    <li key={anime.mal_id}>
                        <AnimeRow anime={anime} dotColor={dotColor} />
                    </li>
                ))}
            </ul>

            {items.length > collapsedCount && (
                <button
                    className='topairingmore'
                    type='button'
                    onClick={() => setIsExpanded((value) => !value)}
                    aria-expanded={isExpanded}
                    aria-label={isExpanded ? `Show fewer: ${title}` : `Show more: ${title}`}
                >
                    <span className={`topairingchevron ${isExpanded ? 'topairingchevronopen' : ''}`} aria-hidden='true'>
                        ⌄
                    </span>
                </button>
            )}
        </aside>
    )
}

export default AnimeListPanel