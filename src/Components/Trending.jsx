import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Header from './Header'
import '../CSS/Trending.css'

const API_BASE = 'https://api.tenrai.org/v1'
const FIRST_YEAR = 2000
const SEASONS = [
    { key: 'winter', label: 'Winter' },
    { key: 'spring', label: 'Spring' },
    { key: 'summer', label: 'Summer' },
    { key: 'fall', label: 'Fall' },
]

function getCurrentSeason(){
    const now = new Date();
    const month = now.getMonth();
    const season = month < 3 ? 'winter' : month < 6 ? 'spring' : month < 9 ? 'summer' : 'fall';

    return { season, year: now.getFullYear() };
}

function getYears(){
    const currentYear = new Date().getFullYear();
    const years = [];

    for (let year = currentYear; year >= FIRST_YEAR; year -= 1) {
        years.push(year);
    }

    return years;
}

function getThumbnail(anime){
    return (
        anime.images?.webp?.large_image_url ??
        anime.images?.jpg?.large_image_url ??
        anime.images?.jpg?.image_url
    );
}

function formatCount(value){
    if (!value) {
        return null;
    }

    return value >= 1000 ? `${Math.round(value / 1000)}k` : String(value);
}

function getAniListSearchUrl(title){
    return `https://anilist.co/search/anime?search=${encodeURIComponent(title)}`;
}

function Trending(){

    const navigate = useNavigate();
    const initial = getCurrentSeason();
    const years = getYears();

    const [season, setSeason] = useState(initial.season);
    const [year, setYear] = useState(initial.year);
    const [page, setPage] = useState(1);
    const [items, setItems] = useState([]);
    const [hasNextPage, setHasNextPage] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const controller = new AbortController();

        const loadSeason = async () => {
            setIsLoading(true);
            setError('');

            try {
                const url = `${API_BASE}/seasons/${year}/${season}?page=${page}`;
                const response = await fetch(url, { signal: controller.signal });
                if (!response.ok) {
                    throw new Error(`Season request failed (${response.status})`);
                }

                const result = await response.json();
                if (!Array.isArray(result.data)) {
                    throw new Error('Season response did not contain an anime list.');
                }

                // Keep one entry per anime id
                const unique = [...new Map(result.data.map((anime) => [anime.mal_id, anime])).values()];
                setItems(unique);
                setHasNextPage(result.pagination?.has_next_page ?? false);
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

        loadSeason();

        return () => controller.abort();
    }, [season, year, page]);

    const changeSeason = (key) => {
        if (key === season) {
            return;
        }
        setSeason(key);
        setPage(1);
    };

    const changeYear = (event) => {
        setYear(Number(event.target.value));
        setPage(1);
    };

    const changePage = (delta) => {
        setPage((value) => Math.max(1, value + delta));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Searching from this page opens the home page with the results
    const searchFromTrending = (query) => {
        navigate('/', query ? { state: { query } } : undefined);
    };

    return(
        <>
        <Header onSearch={searchFromTrending} activeQuery='' />
        <main className='trending'>
            <nav className='seasonbar' aria-label='Season'>
                {SEASONS.map((item, index) => (
                    <span className='seasonitem' key={item.key}>
                        <button
                            type='button'
                            className='seasonbutton'
                            aria-pressed={season === item.key}
                            onClick={() => changeSeason(item.key)}
                        >
                            {item.label}
                        </button>
                        {index < SEASONS.length - 1 && <span className='seasonslash' aria-hidden='true'>/</span>}
                    </span>
                ))}
            </nav>

            <div className='yearrow'>
                <label className='yearselect'>
                    <span className='sronly'>Year</span>
                    <select value={year} onChange={changeYear}>
                        {years.map((option) => (
                            <option key={option} value={option}>{option}</option>
                        ))}
                    </select>
                    <svg className='yearchevron' viewBox='0 0 24 24' width='18' height='18' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                        <polyline points='6 9 12 15 18 9' />
                    </svg>
                </label>
            </div>

            {error && <p className='trendstatus' role='alert'>{error}</p>}
            {isLoading && <p className='trendstatus' role='status'>Loading season...</p>}
            {!isLoading && !error && items.length === 0 && (
                <p className='trendstatus'>No anime found for this season.</p>
            )}

            <div className='trendgrid'>
                {items.map((anime) => {
                    const isAiring = anime.status === 'Currently Airing';
                    const members = formatCount(anime.members);

                    return(
                        <article className='trendcard' key={anime.mal_id} data-status={isAiring ? 'airing' : 'other'}>
                            <div className='trendleft'>
                                <Link
                                    className='trendposter'
                                    to={`/watch/${anime.mal_id}`}
                                    state={{ anime }}
                                    aria-label={`Watch ${anime.title}`}
                                >
                                    <img src={getThumbnail(anime)} alt='' loading='lazy' />
                                </Link>
                                <div className='trendactions'>
                                    <a
                                        className='trendaction'
                                        href={getAniListSearchUrl(anime.title)}
                                        target='_blank'
                                        rel='noopener noreferrer'
                                        aria-label={`Search ${anime.title} on AniList`}
                                    >
                                        AL
                                    </a>
                                    {anime.url ? (
                                        <a
                                            className='trendaction'
                                            href={anime.url}
                                            target='_blank'
                                            rel='noopener noreferrer'
                                            aria-label={`Open ${anime.title} on MyAnimeList`}
                                        >
                                            MAL
                                        </a>
                                    ) : (
                                        <span className='trendaction trendactiondisabled'>MAL</span>
                                    )}
                                </div>
                            </div>

                            <div className='trendbody'>
                                <Link className='trendtitle' to={`/watch/${anime.mal_id}`} state={{ anime }}>
                                    {anime.title}
                                </Link>
                                {anime.title_japanese && (
                                    <p className='trendjp'>{anime.title_japanese}</p>
                                )}
                                {anime.synopsis && (
                                    <p className='trendsynopsis'>{anime.synopsis}</p>
                                )}

                                <div className='trendbadges'>
                                    <span className='trenddot' aria-hidden='true'></span>
                                    {anime.type && <span className='trendpill'>{anime.type}</span>}
                                    {(anime.year || anime.aired?.from) && (
                                        <span className='trendpill'>
                                            {anime.year ?? new Date(anime.aired.from).getFullYear()}
                                        </span>
                                    )}
                                    {members && <span className='trendpill'>👥 {members}</span>}
                                    {anime.score && <span className='trendpill'>★ {anime.score}</span>}
                                    {anime.episodes && <span className='trendpill'>{anime.episodes} eps</span>}
                                </div>
                            </div>
                        </article>
                    )
                })}
            </div>

            {(page > 1 || hasNextPage) && (
                <div className='trendpager'>
                    <button
                        type='button'
                        className='trendpagerbutton'
                        onClick={() => changePage(-1)}
                        disabled={page === 1}
                        aria-label='Previous page'
                    >
                        ‹
                    </button>
                    <span className='trendpagernumber' aria-live='polite'>{page}</span>
                    <button
                        type='button'
                        className='trendpagerbutton'
                        onClick={() => changePage(1)}
                        disabled={!hasNextPage}
                        aria-label='Next page'
                    >
                        ›
                    </button>
                </div>
            )}
        </main>
        </>
    )
}

export default Trending