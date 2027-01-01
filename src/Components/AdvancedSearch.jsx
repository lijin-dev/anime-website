import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Header from './Header'
import { GENRES } from './GenreBar'
import '../CSS/AdvancedSearch.css'

const API_BASE = 'https://api.tenrai.org/v1'
const CURRENT_YEAR = new Date().getFullYear()
const FIRST_YEAR = 1980

const FORMATS = [
    { value: '', label: 'Any Format' },
    { value: 'tv', label: 'TV' },
    { value: 'movie', label: 'Movie' },
    { value: 'ova', label: 'OVA' },
    { value: 'ona', label: 'ONA' },
    { value: 'special', label: 'Special' },
]

const STATUSES = [
    { value: '', label: 'Any Status' },
    { value: 'airing', label: 'Airing' },
    { value: 'complete', label: 'Finished' },
    { value: 'upcoming', label: 'Upcoming' },
]

const SEASONS = [
    { value: '', label: 'Any Season' },
    { value: 'winter', label: 'Winter' },
    { value: 'spring', label: 'Spring' },
    { value: 'summer', label: 'Summer' },
    { value: 'fall', label: 'Fall' },
]

const SORTS = [
    { value: 'popularity', label: 'Popularity', orderBy: 'popularity', sort: 'asc' },
    { value: 'score', label: 'Score', orderBy: 'score', sort: 'desc' },
    { value: 'newest', label: 'Newest', orderBy: 'start_date', sort: 'desc' },
    { value: 'title', label: 'Title', orderBy: 'title', sort: 'asc' },
]

const EMPTY_FILTERS = {
    query: '',
    genre: '',
    year: '',
    type: '',
    status: '',
    season: '',
    minScore: 0,
    sort: 'popularity',
}

function buildUrl(filters, page){
    const url = new URL(`${API_BASE}/anime`);
    const sort = SORTS.find((item) => item.value === filters.sort) ?? SORTS[0];

    if (filters.query) url.searchParams.set('q', filters.query);
    if (filters.genre) url.searchParams.set('genres', filters.genre);
    if (filters.year) url.searchParams.set('year', filters.year);
    if (filters.type) url.searchParams.set('type', filters.type);
    if (filters.status) url.searchParams.set('status', filters.status);
    if (filters.season) url.searchParams.set('season', filters.season);
    if (filters.minScore > 0) url.searchParams.set('min_score', filters.minScore);

    url.searchParams.set('order_by', sort.orderBy);
    url.searchParams.set('sort', sort.sort);
    url.searchParams.set('page', page);

    return url.toString();
}

// Adds incoming anime to the list, skipping any id that is already shown
function mergeUnique(list, incoming){
    const map = new Map(list.map((anime) => [anime.mal_id, anime]));

    incoming.forEach((anime) => {
        if (!map.has(anime.mal_id)) {
            map.set(anime.mal_id, anime);
        }
    });

    return [...map.values()];
}

function getThumbnail(anime){
    return (
        anime.images?.webp?.large_image_url ??
        anime.images?.jpg?.large_image_url ??
        anime.images?.jpg?.image_url
    );
}

function getYear(anime){
    if (anime.year) {
        return anime.year;
    }

    return anime.aired?.from ? new Date(anime.aired.from).getFullYear() : null;
}

function Field({ label, children }){
    return(
        <label className='advfield'>
            <span className='advlabel'>{label}</span>
            {children}
        </label>
    );
}

function AdvancedSearch(){

    const location = useLocation();
    const sentinelRef = useRef(null);

    const [draft, setDraft] = useState(EMPTY_FILTERS);
    const [applied, setApplied] = useState(EMPTY_FILTERS);
    const [page, setPage] = useState(1);
    const [showMore, setShowMore] = useState(false);
    const [items, setItems] = useState([]);
    const [hasNextPage, setHasNextPage] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    // A query sent from the search box arrives as location state
    useEffect(() => {
        if (!location.state || !('query' in location.state)) {
            return;
        }

        const query = location.state.query ?? '';
        setDraft((current) => ({ ...current, query }));
        setApplied((current) => ({ ...current, query }));
        setPage(1);
    }, [location.key, location.state]);

    // Loads one page at a time; page 1 replaces the list, later pages add to it
    useEffect(() => {
        const controller = new AbortController();
        const isFirstPage = page === 1;

        const loadResults = async () => {
            setIsLoading(true);
            setError('');

            try {
                const response = await fetch(buildUrl(applied, page), { signal: controller.signal });
                if (!response.ok) {
                    throw new Error(`Search failed (${response.status})`);
                }

                const result = await response.json();
                if (!Array.isArray(result.data)) {
                    throw new Error('Search response did not contain an anime list.');
                }

                setItems((current) => (
                    isFirstPage ? mergeUnique([], result.data) : mergeUnique(current, result.data)
                ));
                setHasNextPage(result.pagination?.has_next_page ?? result.data.length > 0);
            } catch (error) {
                if (error.name === 'AbortError') {
                    return;
                }
                if (isFirstPage) {
                    setItems([]);
                }
                setHasNextPage(false);
                setError(error.message);
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        };

        loadResults();

        return () => controller.abort();
    }, [applied, page]);

    // When the bottom of the list scrolls into view, load the next page
    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel || !hasNextPage || isLoading || error) {
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    setPage((value) => value + 1);
                }
            },
            { rootMargin: '400px 0px' }
        );

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [hasNextPage, isLoading, error, items.length]);

    const updateDraft = (key, value) => {
        setDraft((current) => ({ ...current, [key]: value }));
    };

    const applyFilters = () => {
        setApplied(draft);
        setPage(1);
    };

    const resetFilters = () => {
        setDraft(EMPTY_FILTERS);
        setApplied(EMPTY_FILTERS);
        setPage(1);
    };

    // Searching from the header box updates the query on this page too
    const searchFromHeader = (query) => {
        setDraft((current) => ({ ...current, query }));
        setApplied((current) => ({ ...current, query }));
        setPage(1);
    };

    const years = [];
    for (let year = CURRENT_YEAR; year >= FIRST_YEAR; year -= 1) {
        years.push(year);
    }

    return(
        <>
        <Header onSearch={searchFromHeader} activeQuery={applied.query} />
        <main className='adv'>
            <section className='advpanel' aria-label='Search filters'>
                <div className='advgrid'>
                    <Field label='Genres'>
                        <select value={draft.genre} onChange={(e) => updateDraft('genre', e.target.value)}>
                            <option value=''>Select Genre</option>
                            {GENRES.map((genre) => (
                                <option key={genre.id} value={genre.id}>{genre.name}</option>
                            ))}
                        </select>
                    </Field>

                    <Field label='Year'>
                        <select value={draft.year} onChange={(e) => updateDraft('year', e.target.value)}>
                            <option value=''>Any Year</option>
                            {years.map((year) => (
                                <option key={year} value={year}>{year}</option>
                            ))}
                        </select>
                    </Field>

                    <Field label='Status'>
                        <select value={draft.status} onChange={(e) => updateDraft('status', e.target.value)}>
                            {STATUSES.map((item) => (
                                <option key={item.value} value={item.value}>{item.label}</option>
                            ))}
                        </select>
                    </Field>

                    <Field label='Format'>
                        <select value={draft.type} onChange={(e) => updateDraft('type', e.target.value)}>
                            {FORMATS.map((item) => (
                                <option key={item.value} value={item.value}>{item.label}</option>
                            ))}
                        </select>
                    </Field>

                    <Field label='Average Score'>
                        <div className='advrange'>
                            <input
                                type='range'
                                min='0'
                                max='10'
                                step='0.5'
                                value={draft.minScore}
                                onChange={(e) => updateDraft('minScore', Number(e.target.value))}
                            />
                            <span className='advrangevalue'>Min {draft.minScore}</span>
                        </div>
                    </Field>

                    {showMore && (
                        <>
                        <Field label='Season'>
                            <select value={draft.season} onChange={(e) => updateDraft('season', e.target.value)}>
                                {SEASONS.map((item) => (
                                    <option key={item.value} value={item.value}>{item.label}</option>
                                ))}
                            </select>
                        </Field>

                        <Field label='Sort By'>
                            <select value={draft.sort} onChange={(e) => updateDraft('sort', e.target.value)}>
                                {SORTS.map((item) => (
                                    <option key={item.value} value={item.value}>{item.label}</option>
                                ))}
                            </select>
                        </Field>
                        </>
                    )}
                </div>
            </section>

            <div className='advactions'>
                <button type='button' className='advactionbutton' onClick={applyFilters}>
                    <span className='advactionlabel'>Apply</span>
                    <span className='advactionicon' aria-hidden='true'>⏷</span>
                </button>
                <button type='button' className='advactionbutton' onClick={resetFilters}>
                    <span className='advactionlabel'>Reset</span>
                    <span className='advactionicon' aria-hidden='true'>↻</span>
                </button>
                <button
                    type='button'
                    className='advactionbutton'
                    onClick={() => setShowMore((value) => !value)}
                    aria-expanded={showMore}
                >
                    <span className='advactionlabel'>{showMore ? 'Collapse' : 'Expand'}</span>
                    <span className='advactionicon' aria-hidden='true'>{showMore ? '⌃' : '⌄'}</span>
                </button>
            </div>

            {applied.query && (
                <p className='advquery'>Results for “{applied.query}”</p>
            )}

            {error && <p role='alert' className='advstatus'>{error}</p>}
            {isLoading && page === 1 && <p role='status' className='advstatus'>Loading results...</p>}
            {!isLoading && !error && items.length === 0 && (
                <p className='advstatus'>No anime matches these filters.</p>
            )}

            <ul className='advresults'>
                {items.map((anime) => {
                    const year = getYear(anime);

                    return(
                        <li key={anime.mal_id}>
                            <Link className='advcard' to={`/watch/${anime.mal_id}`} state={{ anime }}>
                                <div className='advposter'>
                                    <img src={getThumbnail(anime)} alt={anime.title} loading='lazy' />
                                </div>
                                <div className='advinfo'>
                                    <p className='advtitle'>
                                        <span className='advdot' aria-hidden='true'></span>
                                        <span title={anime.title}>{anime.title}</span>
                                    </p>
                                    <div className='advbadges'>
                                        {anime.type && <span className='advpill'>{anime.type}</span>}
                                        {year && <span className='advpill'>{year}</span>}
                                        {anime.episodes && <span className='advpill'>{anime.episodes} eps</span>}
                                        {anime.score && <span className='advpill'>★ {anime.score}</span>}
                                    </div>
                                </div>
                            </Link>
                        </li>
                    );
                })}
            </ul>

            {isLoading && page > 1 && (
                <p role='status' className='advstatus'>Loading more...</p>
            )}

            <div ref={sentinelRef} className='advsentinel' aria-hidden='true'></div>
        </main>
        </>
    );
}

export default AdvancedSearch