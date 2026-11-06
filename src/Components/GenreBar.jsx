import { useCallback, useEffect, useRef, useState } from 'react'
import '../CSS/GenreBar.css'

export const GENRES = [
    { id: 1, name: 'Action' },
    { id: 2, name: 'Adventure' },
    { id: 4, name: 'Comedy' },
    { id: 8, name: 'Drama' },
    { id: 9, name: 'Ecchi' },
    { id: 10, name: 'Fantasy' },
    { id: 14, name: 'Horror' },
    { id: 16, name: 'Mahou Shoujo' },
    { id: 18, name: 'Mecha' },
    { id: 19, name: 'Music' },
    { id: 7, name: 'Mystery' },
    { id: 40, name: 'Psychological' },
    { id: 22, name: 'Romance' },
    { id: 24, name: 'Sci-Fi' },
    { id: 36, name: 'Slice of Life' },
]

function GenreBar({ activeId, onSelect }){

    const trackRef = useRef(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    // Decide which edges still have chips hidden past them
    const updateEdges = useCallback(() => {
        const track = trackRef.current;
        if (!track) {
            return;
        }

        const maxScroll = track.scrollWidth - track.clientWidth;
        setCanScrollLeft(track.scrollLeft > 4);
        setCanScrollRight(track.scrollLeft < maxScroll - 4);
    }, []);

    useEffect(() => {
        updateEdges();
        window.addEventListener('resize', updateEdges);

        return () => window.removeEventListener('resize', updateEdges);
    }, [updateEdges]);

    const scrollTrack = (direction) => {
        trackRef.current?.scrollBy({ left: direction * 400, behavior: 'smooth' });
    };

    const wrapClass = [
        'genretrackwrap',
        canScrollLeft ? 'showleft' : '',
        canScrollRight ? 'showright' : '',
    ].join(' ').trim();

    return(
        <div className='genrebar'>
            <button
                type='button'
                className='genrearrow'
                onClick={() => scrollTrack(-1)}
                disabled={!canScrollLeft}
                aria-label='Scroll genres left'
            >
                ‹
            </button>

            <div className={wrapClass}>
                <div
                    className='genretrack'
                    ref={trackRef}
                    onScroll={updateEdges}
                    role='group'
                    aria-label='Genres'
                >
                    <button
                        type='button'
                        className={`genrechip ${activeId == null ? 'genrechipactive' : ''}`}
                        aria-pressed={activeId == null}
                        onClick={() => onSelect(null)}
                    >
                        All
                    </button>
                    {GENRES.map((genre) => (
                        <button
                            key={genre.id}
                            type='button'
                            className={`genrechip ${activeId === genre.id ? 'genrechipactive' : ''}`}
                            aria-pressed={activeId === genre.id}
                            onClick={() => onSelect(genre)}
                        >
                            {genre.name}
                        </button>
                    ))}
                </div>
            </div>

            <button
                type='button'
                className='genrearrow'
                onClick={() => scrollTrack(1)}
                disabled={!canScrollRight}
                aria-label='Scroll genres right'
            >
                ›
            </button>
        </div>
    )
}

export default GenreBar