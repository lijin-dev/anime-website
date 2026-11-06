import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import AiringSchedule from './AiringSchedule'
import AnimeListPanel from './AnimeListPanel'
import GenreBar from './GenreBar'
import Header from './Header'
import HeroSlider from './HeroSlider'
import TopAiring from './TopAiring'
import Upcoming from './Upcoming'
import WatchHistory from './WatchHistory'
import '../CSS/Home.css'

const API_BASE = 'https://api.tenrai.org/v1'
const JUST_FINISHED_URL = `${API_BASE}/anime?status=complete&order_by=end_date&sort=desc`
const TOP_MOVIES_URL = `${API_BASE}/top/anime?type=movie`

// Change the `path` of a filter here if your API uses different endpoints
const FILTERS = [
    { key: 'newest', label: 'Newest', path: '/anime?order_by=start_date&sort=desc&status=airing' },
    { key: 'popular', label: 'Popular', path: '/top/anime?filter=bypopularity' },
    { key: 'toprated', label: 'Top Rated', path: '/top/anime' },
]

function buildUrl(filterKey, page, query, genreId){
    if (query) {
        const searchUrl = new URL(`${API_BASE}/anime`);
        searchUrl.searchParams.set('q', query);
        searchUrl.searchParams.set('page', page);
        return searchUrl.toString();
    }

    if (genreId) {
        const genreUrl = new URL(`${API_BASE}/anime`);
        genreUrl.searchParams.set('genres', genreId);
        genreUrl.searchParams.set('order_by', 'popularity');
        genreUrl.searchParams.set('sort', 'asc');
        genreUrl.searchParams.set('page', page);
        return genreUrl.toString();
    }

    const filter = FILTERS.find((item) => item.key === filterKey) ?? FILTERS[0];
    const url = new URL(`${API_BASE}${filter.path}`);
    url.searchParams.set('page', page);
    return url.toString();
}

function getYear(anime){
    if (anime.year) {
        return anime.year;
    }

    return anime.aired?.from ? new Date(anime.aired.from).getFullYear() : null;
}

function Home(){

    const location = useLocation();

    const [poster, setPoster] = useState([]);
    const [featured, setFeatured] = useState([]);
    const [filter, setFilter] = useState('newest');
    const [genre, setGenre] = useState(null);
    const [page, setPage] = useState(1);
    const [hasNextPage, setHasNextPage] = useState(false);
    // A search started on another page (like the watch page) arrives as location state
    const [activeQuery, setActiveQuery] = useState(location.state?.query ?? '');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const controller = new AbortController();

        const loadAnime = async () => {
            setError('');
            setIsLoading(true);

            try {
                const response = await fetch(buildUrl(filter, page, activeQuery, genre?.id), {
                    signal: controller.signal,
                });
                if (!response.ok) {
                    throw new Error(`Anime request failed (${response.status})`);
                }

                const result = await response.json();
                if (!Array.isArray(result.data)) {
                    throw new Error('Anime response did not contain an anime list.');
                }

                setPoster(result.data);
                setHasNextPage(result.pagination?.has_next_page ?? result.data.length > 0);

                // The hero slider keeps the first list that loads
                if (!activeQuery) {
                    setFeatured((current) => (current.length ? current : result.data.slice(0, 10)));
                }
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

        loadAnime();

        return () => controller.abort();
    }, [filter, page, activeQuery, genre?.id]);

    const changeFilter = (key) => {
        if (key === filter) {
            return;
        }
        setFilter(key);
        setPage(1);
    };

    const changeGenre = (nextGenre) => {
        setGenre(nextGenre);
        setActiveQuery('');
        setPage(1);
    };

    const searchAnime = (query) => {
        setGenre(null);
        setActiveQuery(query);
        setPage(1);
    };

    return(
        <>
        <Header onSearch={searchAnime} activeQuery={activeQuery} />
        {!activeQuery && <HeroSlider slides={featured} />}
        {!activeQuery && <GenreBar activeId={genre?.id ?? null} onSelect={changeGenre} />}
        <div className='homelayout'>
            <div className='homemain'>
                <WatchHistory />

                <div className='gridtoolbar'>
                    {activeQuery ? (
                        <p className='resultslabel'>Results for “{activeQuery}”</p>
                    ) : genre ? (
                        <div className='genrebadge'>
                            <span>{genre.name}</span>
                            <button type='button' onClick={() => changeGenre(null)} aria-label='Clear genre'>
                                ✕
                            </button>
                        </div>
                    ) : (
                        <div className='filtertabs' role='group' aria-label='Sort anime'>
                            {FILTERS.map((item) => (
                                <button
                                    key={item.key}
                                    type='button'
                                    className={`filtertab ${filter === item.key ? 'filtertabactive' : ''}`}
                                    aria-pressed={filter === item.key}
                                    onClick={() => changeFilter(item.key)}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className='pager'>
                        <button
                            type='button'
                            className='pagerbutton'
                            onClick={() => setPage((value) => value - 1)}
                            disabled={page === 1}
                            aria-label='Previous page'
                        >
                            ‹
                        </button>
                        <span className='pagernumber' aria-live='polite'>{page}</span>
                        <button
                            type='button'
                            className='pagerbutton'
                            onClick={() => setPage((value) => value + 1)}
                            disabled={!hasNextPage}
                            aria-label='Next page'
                        >
                            ›
                        </button>
                    </div>
                </div>

                <div className='postercontain'>
                    {error && <p role="alert">{error}</p>}
                    {isLoading && <p role="status">Loading anime...</p>}
                    {!isLoading && !error && poster.length === 0 && <p>No anime found.</p>}
                    {poster.map((anime) => {
                        const year = getYear(anime);

                        return(
                            <Link
                                className='postercard'
                                key={anime.mal_id}
                                to={`/watch/${anime.mal_id}`}
                                state={{ anime }}
                            >
                                <div className='poster'>
                                    <img
                                        className='posteritself'
                                        src={anime.images?.webp?.large_image_url ?? anime.images?.jpg?.large_image_url ?? anime.images?.jpg?.image_url}
                                        alt={anime.title}
                                        loading='lazy'
                                    />
                                    <span className='posterplay' aria-hidden='true'>▶</span>
                                </div>
                                <div className='posterinfo'>
                                    <div className='postername'>
                                        <span className='posterdot' aria-hidden='true'></span>
                                        <span className='postertitle' title={anime.title}>{anime.title}</span>
                                    </div>
                                    <div className='posterbadges'>
                                        {anime.type && <span className='posterpill'>{anime.type}</span>}
                                        {year && <span className='posterpill'>{year}</span>}
                                        {anime.episodes && <span className='posterpill'>{anime.episodes} eps</span>}
                                        {anime.score && <span className='posterpill'>★ {anime.score}</span>}
                                    </div>
                                </div>
                            </Link>
                        )
                    })}
                </div>

                <div className='homebottom'>
                    <AnimeListPanel title='Just Finished' url={JUST_FINISHED_URL} />
                    <AnimeListPanel title='Top Movies' url={TOP_MOVIES_URL} />
                </div>
            </div>
            <div className='homeside'>
                <TopAiring />
                <Upcoming />
                <AiringSchedule />
            </div>
        </div>
        </>
    )
}

export default Home