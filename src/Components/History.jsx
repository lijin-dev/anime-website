import { useMemo, useSyncExternalStore } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Header from './Header'
import {
    getWatchHistorySnapshot,
    parseWatchHistory,
    removeFromWatchHistory,
    subscribeWatchHistory,
} from '../utils/watchHistory'
import '../CSS/History.css'

function startOfDay(date){
    const copy = new Date(date);
    copy.setHours(0, 0, 0, 0);
    return copy;
}

function getGroupLabel(watchedAt){
    if (!watchedAt) {
        return 'Earlier';
    }

    const date = new Date(watchedAt);
    const days = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86400000);

    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';

    return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

// Items are already newest first, so the groups keep that order
function groupHistory(items){
    const groups = new Map();

    items.forEach((item) => {
        const label = getGroupLabel(item.watchedAt);
        if (!groups.has(label)) {
            groups.set(label, []);
        }
        groups.get(label).push(item);
    });

    return [...groups.entries()];
}

function History(){

    const navigate = useNavigate();
    const raw = useSyncExternalStore(subscribeWatchHistory, getWatchHistorySnapshot);
    const items = useMemo(() => parseWatchHistory(raw), [raw]);
    const groups = useMemo(() => groupHistory(items), [items]);

    const searchFromHistory = (query) => {
        navigate('/', query ? { state: { query } } : undefined);
    };

    return(
        <>
        <Header onSearch={searchFromHistory} activeQuery='' />
        <main className='histpage'>
            {items.length === 0 && (
                <p className='histempty'>Nothing watched yet. Open an anime and it will show up here.</p>
            )}

            {groups.map(([label, list]) => (
                <section className='histgroup' key={label} aria-label={label}>
                    <h2 className='histheading'>
                        <span>{label}</span>
                        <span className='histcount'>{list.length}</span>
                    </h2>

                    <ul className='histgrid'>
                        {list.map((item) => (
                            <li className='histcard' key={item.mal_id}>
                                <Link
                                    className='histposter'
                                    to={`/watch/${item.mal_id}`}
                                    state={{ anime: { mal_id: item.mal_id, title: item.title, images: { webp: { large_image_url: item.image } } } }}
                                    aria-label={`Continue watching ${item.title}`}
                                >
                                    {item.image && <img src={item.image} alt='' loading='lazy' />}
                                    <span className='histep'>EP {item.episode}</span>
                                    {item.progress > 0 && (
                                        <span className='histbar' aria-hidden='true'>
                                            <span style={{ width: `${Math.min(item.progress, 100)}%` }}></span>
                                        </span>
                                    )}
                                </Link>

                                <button
                                    type='button'
                                    className='histremove'
                                    onClick={() => removeFromWatchHistory(item.mal_id)}
                                    aria-label={`Remove ${item.title} from history`}
                                >
                                    ✕
                                </button>

                                <Link className='histtitle' to={`/watch/${item.mal_id}`} title={item.title}>
                                    {item.title}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </main>
        </>
    )
}

export default History