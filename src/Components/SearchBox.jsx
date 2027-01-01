import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../CSS/SearchBox.css'

const API_BASE = 'https://api.tenrai.org/v1'
const MIN_CHARS = 2
const MAX_RESULTS = 5
const DEBOUNCE_MS = 300
const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)

function getYear(anime){
    if (anime.year) {
        return anime.year;
    }

    return anime.aired?.from ? new Date(anime.aired.from).getFullYear() : null;
}

function getThumbnail(anime){
    return (
        anime.images?.webp?.image_url ??
        anime.images?.jpg?.image_url ??
        anime.images?.webp?.large_image_url ??
        anime.images?.jpg?.large_image_url
    )
}

function SearchIcon(){
    return(
        <svg viewBox='0 0 24 24' width='20' height='20' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <circle cx='11' cy='11' r='7' />
            <line x1='21' y1='21' x2='16.65' y2='16.65' />
        </svg>
    )
}

function SearchBox({ onSearch, activeQuery, children }){

    const navigate = useNavigate();
    const listboxId = useId();
    const rootRef = useRef(null);
    const inputRef = useRef(null);

    const [term, setTerm] = useState('');
    const [results, setResults] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [activeIndex, setActiveIndex] = useState(-1);

    const trimmed = term.trim();
    const showDropdown = isOpen && trimmed.length >= MIN_CHARS;

    // Fetch suggestions after the user stops typing
    useEffect(() => {
        if (trimmed.length < MIN_CHARS) {
            setResults([]);
            setIsLoading(false);
            setError('');
            return;
        }

        const controller = new AbortController();
        setIsLoading(true);
        setError('');

        const timer = setTimeout(async () => {
            try {
                const url = new URL(`${API_BASE}/anime`);
                url.searchParams.set('q', trimmed);
                url.searchParams.set('limit', MAX_RESULTS);

                const response = await fetch(url, { signal: controller.signal });
                if (!response.ok) {
                    throw new Error(`Search failed (${response.status})`);
                }

                const result = await response.json();
                if (!Array.isArray(result.data)) {
                    throw new Error('Search response did not contain an anime list.');
                }

                setResults(result.data.slice(0, MAX_RESULTS));
                setActiveIndex(-1);
            } catch (error) {
                if (error.name === 'AbortError') {
                    return;
                }
                setResults([]);
                setError(error.message);
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        }, DEBOUNCE_MS);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [trimmed]);

    // Close the dropdown when clicking outside the search box
    useEffect(() => {
        const handlePointerDown = (event) => {
            if (rootRef.current && !rootRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('pointerdown', handlePointerDown);
        return () => document.removeEventListener('pointerdown', handlePointerDown);
    }, []);

    // Ctrl+K (or ⌘K) focuses the search box from anywhere on the page
    useEffect(() => {
        const handleShortcut = (event) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                inputRef.current?.focus();
                inputRef.current?.select();
            }
        };

        document.addEventListener('keydown', handleShortcut);
        return () => document.removeEventListener('keydown', handleShortcut);
    }, []);

    const openAnime = (anime) => {
        setIsOpen(false);
        navigate(`/watch/${anime.mal_id}`, { state: { anime } });
    };

    const viewAll = () => {
        setIsOpen(false);

        // An empty search only matters if there is a search to clear
        if (!trimmed && !activeQuery) {
            return;
        }
        onSearch(trimmed);
    };

    // The search icon opens the advanced search page with whatever is typed
    const openAdvancedSearch = () => {
        setIsOpen(false);
        navigate('/search', { state: { query: trimmed } });
    };

    const clearSearch = () => {
        setTerm('');
        setResults([]);
        setIsOpen(false);
        setActiveIndex(-1);
        inputRef.current?.focus();

        if (activeQuery) {
            onSearch('');
        }
    };

    const handleKeyDown = (event) => {
        const hasResults = showDropdown && results.length > 0;

        if (event.key === 'ArrowDown') {
            if (!hasResults) {
                setIsOpen(true);
                return;
            }
            event.preventDefault();
            setActiveIndex((index) => (index + 1) % results.length);
        } else if (event.key === 'ArrowUp') {
            if (!hasResults) {
                return;
            }
            event.preventDefault();
            setActiveIndex((index) => (index <= 0 ? results.length - 1 : index - 1));
        } else if (event.key === 'Enter') {
            event.preventDefault();
            if (hasResults && results[activeIndex]) {
                openAnime(results[activeIndex]);
            } else {
                viewAll();
            }
        } else if (event.key === 'Escape') {
            setIsOpen(false);
            setActiveIndex(-1);
        }
    };

    return(
        <div className='searchbox' ref={rootRef}>
            <div className='searchcombo'>
                <div className='searchfield'>
                    <span className='searchicon'><SearchIcon /></span>
                    <input
                        ref={inputRef}
                        className='searchinput'
                        type='text'
                        role='combobox'
                        value={term}
                        onChange={(event) => {
                            setTerm(event.target.value);
                            setIsOpen(true);
                        }}
                        onFocus={() => setIsOpen(true)}
                        onKeyDown={handleKeyDown}
                        placeholder='Search Anime'
                        aria-label='Search anime'
                        aria-expanded={showDropdown}
                        aria-controls={listboxId}
                        aria-autocomplete='list'
                        aria-activedescendant={activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined}
                        autoComplete='off'
                        enterKeyHint='search'
                    />
                    {term ? (
                        <button className='searchclear' type='button' onClick={clearSearch} aria-label='Clear search'>
                            ✕
                        </button>
                    ) : (
                        <span
                            className='searchshortcut'
                            aria-hidden='true'
                            title={IS_MAC ? 'Press ⌘K to search' : 'Press Ctrl+K to search'}
                        >
                            {IS_MAC ? '⌘' : 'Ctrl K'}
                        </span>
                    )}
                </div>

                {showDropdown && (
                    <div className='searchdropdown' onMouseDown={(event) => event.preventDefault()}>
                        {isLoading && results.length === 0 && (
                            <p className='searchstatus' role='status'>Searching...</p>
                        )}
                        {error && <p className='searchstatus' role='alert'>{error}</p>}
                        {!isLoading && !error && results.length === 0 && (
                            <p className='searchstatus'>No results for “{trimmed}”.</p>
                        )}

                        {results.length > 0 && (
                            <>
                            <ul className='searchlist' role='listbox' id={listboxId} aria-label='Search suggestions'>
                                {results.map((anime, index) => {
                                    const year = getYear(anime);
                                    const isActive = index === activeIndex;

                                    return(
                                        <li
                                            key={anime.mal_id}
                                            id={`${listboxId}-${index}`}
                                            className={`searchoption ${isActive ? 'searchoptionactive' : ''}`}
                                            role='option'
                                            aria-selected={isActive}
                                            onMouseEnter={() => setActiveIndex(index)}
                                            onClick={() => openAnime(anime)}
                                        >
                                            <img
                                                className='searchthumb'
                                                src={getThumbnail(anime)}
                                                alt=''
                                                loading='lazy'
                                            />
                                            <div className='searchbody'>
                                                <p className='searchtitle' title={anime.title}>{anime.title}</p>
                                                <div className='searchbadges'>
                                                    {year && <span className='searchpill'>{year}</span>}
                                                    {anime.type && <span className='searchpill'>{anime.type}</span>}
                                                    {anime.episodes && <span className='searchpill'>{anime.episodes} eps</span>}
                                                    {anime.score && <span className='searchpill'>★ {anime.score}</span>}
                                                </div>
                                            </div>
                                        </li>
                                    )
                                })}
                            </ul>
                            <div className='searchfooter'>
                                <div className='searchhints' aria-hidden='true'>
                                    <span>↑↓ to navigate</span>
                                    <span>↵ to select</span>
                                    <span>Esc to exit</span>
                                </div>
                                <button className='searchviewall' type='button' onClick={viewAll}>
                                    VIEW ALL ↪
                                </button>
                            </div>
                            </>
                        )}
                    </div>
                )}
            </div>

            <button
                className='searchsubmit'
                type='button'
                onClick={openAdvancedSearch}
                aria-label='Advanced search'
                title='Advanced search'
            >
                <SearchIcon />
            </button>

            {children}
        </div>
    )
}

export default SearchBox