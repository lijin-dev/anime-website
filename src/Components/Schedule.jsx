import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Header from './Header'
import '../CSS/Schedule.css'

const API_BASE = 'https://api.tenrai.org/v1'
const MAX_PAGES = 3
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const FILTERS = [
    { key: 'all', label: 'ALL' },
    { key: 'raw', label: 'RAW' },
    { key: 'sub', label: 'CC' },
    { key: 'dub', label: 'MIC' },
]

function startOfDay(date){
    const copy = new Date(date);
    copy.setHours(0, 0, 0, 0);
    return copy;
}

function addDays(date, amount){
    const copy = new Date(date);
    copy.setDate(copy.getDate() + amount);
    return copy;
}

function startOfWeek(date){
    return addDays(startOfDay(date), -date.getDay());
}

function isSameDay(a, b){
    return a.getFullYear() === b.getFullYear()
        && a.getMonth() === b.getMonth()
        && a.getDate() === b.getDate();
}

function formatWeekRange(start){
    const end = addDays(start, 6);
    const startLabel = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const endLabel = start.getMonth() === end.getMonth()
        ? String(end.getDate())
        : end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    return `${startLabel} – ${endLabel}`;
}

// Broadcast times are in Japan time (JST), like the home page schedule
function getTime(anime){
    const time = anime.broadcast?.time;

    return /^\d{1,2}:\d{2}$/.test(time ?? '') ? time.padStart(5, '0') : null;
}

function formatTime(time){
    const [hours, minutes] = time.split(':').map(Number);
    const suffix = hours >= 12 ? 'PM' : 'AM';
    const hour12 = hours % 12 || 12;

    return `${String(hour12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

function getThumbnail(anime){
    return (
        anime.images?.webp?.image_url ??
        anime.images?.jpg?.image_url ??
        anime.images?.webp?.large_image_url ??
        anime.images?.jpg?.large_image_url
    );
}

// Keep an item unless the API explicitly says it doesn't match the filter
function matchesFilter(anime, key){
    if (key === 'all') {
        return true;
    }

    const flag = key === 'raw' ? anime.raw : key === 'sub' ? anime.subbed : anime.dubbed;
    return flag !== false;
}

function CcIcon(){
    return(
        <svg viewBox='0 0 24 24' width='14' height='14' fill='none' stroke='currentColor' strokeWidth='2' aria-hidden='true'>
            <rect x='2' y='5' width='20' height='14' rx='2' />
            <path d='M10 10.5a2 2 0 1 0 0 3M17 10.5a2 2 0 1 0 0 3' />
        </svg>
    )
}

function MicIcon(){
    return(
        <svg viewBox='0 0 24 24' width='14' height='14' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' aria-hidden='true'>
            <rect x='9' y='3' width='6' height='11' rx='3' />
            <path d='M5 11a7 7 0 0 0 14 0M12 18v3' />
        </svg>
    )
}

function Schedule(){

    const navigate = useNavigate();
    const cacheRef = useRef(new Map());

    const [selectedDate, setSelectedDate] = useState(() => startOfDay(new Date()));
    const [filter, setFilter] = useState('all');
    const [entries, setEntries] = useState([]);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    const weekStart = startOfWeek(selectedDate);
    const weekDays = DAYS.map((_, index) => addDays(weekStart, index));
    const dayKey = DAYS[selectedDate.getDay()].toLowerCase();

    useEffect(() => {
        const cached = cacheRef.current.get(dayKey);
        if (cached) {
            setEntries(cached);
            setError('');
            setIsLoading(false);
            return;
        }

        const controller = new AbortController();

        const loadSchedule = async () => {
            setIsLoading(true);
            setError('');
            setEntries([]);

            try {
                const collected = [];

                for (let pageNumber = 1; pageNumber <= MAX_PAGES; pageNumber += 1) {
                    const url = new URL(`${API_BASE}/schedules`);
                    url.searchParams.set('filter', dayKey);
                    url.searchParams.set('page', pageNumber);

                    const response = await fetch(url, { signal: controller.signal });
                    if (!response.ok) {
                        throw new Error(`Schedule request failed (${response.status})`);
                    }

                    const result = await response.json();
                    if (!Array.isArray(result.data)) {
                        throw new Error('Schedule response did not contain an anime list.');
                    }

                    collected.push(...result.data);

                    if (!result.pagination?.has_next_page) {
                        break;
                    }
                }

                const unique = [...new Map(collected.map((anime) => [anime.mal_id, anime])).values()];
                cacheRef.current.set(dayKey, unique);
                setEntries(unique);
            } catch (error) {
                if (error.name === 'AbortError') {
                    return;
                }
                setEntries([]);
                setError(error.message);
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        };

        loadSchedule();

        return () => controller.abort();
    }, [dayKey]);

    // Group the visible anime by air time; anime without a time go under "TBA"
    const groups = useMemo(() => {
        const byTime = new Map();

        entries
            .filter((anime) => matchesFilter(anime, filter))
            .forEach((anime) => {
                const key = getTime(anime) ?? 'TBA';
                if (!byTime.has(key)) {
                    byTime.set(key, []);
                }
                byTime.get(key).push(anime);
            });

        return [...byTime.entries()].sort(([a], [b]) => {
            if (a === 'TBA') return 1;
            if (b === 'TBA') return -1;
            return a.localeCompare(b);
        });
    }, [entries, filter]);

    const searchFromSchedule = (query) => {
        navigate('/', query ? { state: { query } } : undefined);
    };

    return(
        <>
        <Header onSearch={searchFromSchedule} activeQuery='' />
        <main className='schedpage'>
            <div className='schedtoolbar'>
                <div className='schedfilters' role='group' aria-label='Filter schedule'>
                    {FILTERS.map((item) => (
                        <button
                            key={item.key}
                            type='button'
                            className={`schedfilter ${filter === item.key ? 'schedfilteractive' : ''}`}
                            aria-pressed={filter === item.key}
                            onClick={() => setFilter(item.key)}
                        >
                            {item.key === 'sub' ? <CcIcon /> : item.key === 'dub' ? <MicIcon /> : item.label}
                            <span className='sronly'>{item.label}</span>
                        </button>
                    ))}
                </div>

                <div className='schedweekpager'>
                    <button
                        type='button'
                        className='schedpagerbutton'
                        onClick={() => setSelectedDate((date) => addDays(date, -7))}
                        aria-label='Previous week'
                    >
                        ‹
                    </button>
                    <span className='schedweekrange' aria-live='polite'>{formatWeekRange(weekStart)}</span>
                    <button
                        type='button'
                        className='schedpagerbutton'
                        onClick={() => setSelectedDate((date) => addDays(date, 7))}
                        aria-label='Next week'
                    >
                        ›
                    </button>
                </div>
            </div>

            <nav className='schedday-bar' aria-label='Day'>
                {weekDays.map((date, index) => {
                    const isSelected = isSameDay(date, selectedDate);

                    return(
                        <span className='schedday-item' key={DAYS[index]}>
                            <button
                                type='button'
                                className={`schedday ${isSelected ? 'scheddayactive' : ''}`}
                                aria-pressed={isSelected}
                                onClick={() => setSelectedDate(startOfDay(date))}
                            >
                                <span className='scheddayname'>{DAYS[index]}</span>
                                {isSelected && (
                                    <span className='scheddaydate'>
                                        {date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
                                    </span>
                                )}
                            </button>
                            {index < DAYS.length - 1 && <span className='schedslash' aria-hidden='true'>/</span>}
                        </span>
                    );
                })}
            </nav>

            {error && <p className='schedstatus' role='alert'>{error}</p>}
            {isLoading && <p className='schedstatus' role='status'>Loading schedule...</p>}
            {!isLoading && !error && groups.length === 0 && (
                <p className='schedstatus'>No anime scheduled for this day.</p>
            )}

            {groups.map(([time, animeList]) => (
                <section className='schedgroup' key={time} aria-label={time === 'TBA' ? 'Time to be announced' : formatTime(time)}>
                    <h2 className='schedtime'>
                        <span className='schedarrow' aria-hidden='true'>›</span>
                        {time === 'TBA' ? 'TBA' : formatTime(time)}
                    </h2>

                    <ul className='schedlist'>
                        {animeList.map((anime) => (
                            <li key={anime.mal_id}>
                                <Link className='schedcard' to={`/watch/${anime.mal_id}`} state={{ anime }}>
                                    <img
                                        className='schedthumb'
                                        src={getThumbnail(anime)}
                                        alt=''
                                        loading='lazy'
                                    />
                                    <div className='schedbody'>
                                        <p className='schedtitle' title={anime.title}>{anime.title}</p>
                                        <div className='schedbadges'>
                                            {anime.episodes && <span className='schedpill'>EP {anime.episodes}</span>}
                                            {anime.raw === true && <span className='schedpill'>RAW</span>}
                                            {anime.subbed === true && (
                                                <span className='schedicon' aria-label='Subtitled'><CcIcon /></span>
                                            )}
                                            {anime.dubbed === true && (
                                                <span className='schedicon' aria-label='Dubbed'><MicIcon /></span>
                                            )}
                                        </div>
                                    </div>
                                    {time !== 'TBA' && (
                                        <span className='schedtimepill'>{formatTime(time)}</span>
                                    )}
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

export default Schedule