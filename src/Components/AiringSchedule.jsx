import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import '../CSS/AiringSchedule.css'

const API_BASE = 'https://api.tenrai.org/v1'
const MAX_PAGES = 3

function getDay(offset){
    const date = new Date();
    date.setDate(date.getDate() + offset);

    return {
        weekday: date.toLocaleDateString('en-US', { weekday: 'short' }),
        dateLabel: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        apiDay: date.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase(),
    };
}

function getTime(anime){
    const time = anime.broadcast?.time;

    return /^\d{1,2}:\d{2}$/.test(time ?? '') ? time.padStart(5, '0') : null;
}

function AiringSchedule(){

    const [offset, setOffset] = useState(0);
    const [entries, setEntries] = useState([]);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const cacheRef = useRef(new Map());

    const [previousDay, currentDay, nextDay] = [-1, 0, 1].map((delta) => getDay(offset + delta));
    const selectedDay = currentDay.apiDay;

    useEffect(() => {
        const cached = cacheRef.current.get(selectedDay);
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
                    url.searchParams.set('filter', selectedDay);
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

                const scheduled = [...new Map(collected.map((anime) => [anime.mal_id, anime])).values()]
                    .filter((anime) => getTime(anime))
                    .sort((a, b) => getTime(a).localeCompare(getTime(b)));

                cacheRef.current.set(selectedDay, scheduled);
                setEntries(scheduled);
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
    }, [selectedDay]);

    return(
        <section className='schedule' aria-labelledby='scheduletitle'>
            <p className='scheduleeyebrow'>Estimated</p>
            <h2 className='scheduletitle' id='scheduletitle'>Airing Schedule</h2>

            <div className='scheduledays'>
                <button
                    className='scheduleday'
                    type='button'
                    onClick={() => setOffset((value) => value - 1)}
                    aria-label={`Show ${previousDay.weekday}, ${previousDay.dateLabel}`}
                >
                    {previousDay.weekday}
                </button>
                <span className='scheduleslash' aria-hidden='true'>/</span>
                <div className='schedulecurrent' aria-live='polite'>
                    <span className='schedulecurrentday'>{currentDay.weekday}</span>
                    <span className='schedulecurrentdate'>{currentDay.dateLabel}</span>
                </div>
                <span className='scheduleslash' aria-hidden='true'>/</span>
                <button
                    className='scheduleday'
                    type='button'
                    onClick={() => setOffset((value) => value + 1)}
                    aria-label={`Show ${nextDay.weekday}, ${nextDay.dateLabel}`}
                >
                    {nextDay.weekday}
                </button>
            </div>

            <div className='schedulemeta'>
                <span>Times shown in JST (Japan time)</span>
                {offset !== 0 && (
                    <button className='schedulereset' type='button' onClick={() => setOffset(0)}>
                        Back to today
                    </button>
                )}
            </div>

            <div className='schedulebox'>
                {isLoading && <p className='schedulestatus' role='status'>Loading schedule...</p>}
                {error && <p className='schedulestatus' role='alert'>{error}</p>}
                {!isLoading && !error && entries.length === 0 && (
                    <p className='schedulestatus'>No scheduled anime found for this day.</p>
                )}

                <ul className='schedulelist'>
                    {entries.map((anime) => {
                        const badge = anime.episodes ? `${anime.episodes} eps` : anime.type;

                        return(
                            <li key={anime.mal_id}>
                                <Link
                                    className='scheduleitem'
                                    to={`/watch/${anime.mal_id}`}
                                    state={{ anime }}
                                >
                                    <span className='scheduletime'>{getTime(anime)}</span>
                                    <span className='scheduletext' title={anime.title}>{anime.title}</span>
                                    {badge && <span className='schedulebadge'>{badge}</span>}
                                </Link>
                            </li>
                        )
                    })}
                </ul>
            </div>
        </section>
    )
}

export default AiringSchedule