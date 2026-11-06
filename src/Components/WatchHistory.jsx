import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import {
    getWatchHistorySnapshot,
    parseWatchHistory,
    removeFromWatchHistory,
    subscribeWatchHistory,
} from '../utils/watchHistory'
import '../CSS/WatchHistory.css'

function WatchHistory(){

    const raw = useSyncExternalStore(subscribeWatchHistory, getWatchHistorySnapshot);
    const items = useMemo(() => parseWatchHistory(raw), [raw]);

    const trackRef = useRef(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    // Decide which arrows and fade edges should show
    const updateEdges = useCallback(() => {
        const track = trackRef.current;
        if (!track) {
            return;
        }

        const maxScroll = track.scrollWidth - track.clientWidth;
        setCanScrollLeft(track.scrollLeft > 4);
        setCanScrollRight(track.scrollLeft < maxScroll - 4);
    }, []);

    // Re-check when the list changes or the window resizes
    useEffect(() => {
        updateEdges();
        window.addEventListener('resize', updateEdges);

        return () => window.removeEventListener('resize', updateEdges);
    }, [updateEdges, items.length]);

    const scrollTrack = (direction) => {
        const track = trackRef.current;
        if (!track) {
            return;
        }

        // Move by most of a screen so the next cards come into view
        track.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: 'smooth' });
    };

    // Hooks above, early return below
    if (items.length === 0) {
        return null;
    }

    const wrapClass = [
        'whwrap',
        canScrollLeft ? 'showleft' : '',
        canScrollRight ? 'showright' : '',
    ].join(' ').trim();

    return(
        <section className='wh' aria-labelledby='watchhistorytitle'>
            <div className='wh-head'>
                <div>
                    <p className='wh-eyebrow'>Your Watchlist</p>
                    <h2 className='wh-title' id='watchhistorytitle'>Watch History</h2>
                </div>

                <div className='wh-arrows'>
                    <button
                        type='button'
                        className='wh-arrow'
                        onClick={() => scrollTrack(-1)}
                        disabled={!canScrollLeft}
                        aria-label='Scroll watch history left'
                    >
                        ‹
                    </button>
                    <button
                        type='button'
                        className='wh-arrow'
                        onClick={() => scrollTrack(1)}
                        disabled={!canScrollRight}
                        aria-label='Scroll watch history right'
                    >
                        ›
                    </button>
                </div>
            </div>

            <div className={wrapClass}>
                <ul className='whtrack' ref={trackRef} onScroll={updateEdges}>
                    {items.map((item) => (
                        <li className='whcard' key={item.mal_id}>
                            <Link
                                className='whposter'
                                to={`/watch/${item.mal_id}`}
                                state={{ anime: { mal_id: item.mal_id, title: item.title, images: { webp: { large_image_url: item.image } } } }}
                                aria-label={`Continue watching ${item.title}`}
                            >
                                {item.image && <img src={item.image} alt='' loading='lazy' />}
                                <span className='whep'>EP {item.episode}</span>
                                {item.progress > 0 && (
                                    <span className='whbar' aria-hidden='true'>
                                        <span style={{ width: `${Math.min(item.progress, 100)}%` }}></span>
                                    </span>
                                )}
                            </Link>

                            <button
                                type='button'
                                className='whremove'
                                onClick={() => removeFromWatchHistory(item.mal_id)}
                                aria-label={`Remove ${item.title} from watch history`}
                            >
                                ✕
                            </button>

                            <Link className='whtitle' to={`/watch/${item.mal_id}`} title={item.title}>
                                {item.title}
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    )
}

export default WatchHistory