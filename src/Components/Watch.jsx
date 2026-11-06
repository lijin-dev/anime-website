import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import Header from './Header'
import Recommendations from './Recommendations'
import '../CSS/Watch.css'
import { addToWatchHistory } from '../utils/watchHistory'

const API_BASE = 'https://api.tenrai.org/v1'
const MAX_SIMILAR = 6

function getTrailerUrl(anime){
    const youtubeId = anime?.trailer?.youtube_id;

    if (youtubeId) {
        return `https://www.youtube-nocookie.com/embed/${youtubeId}`;
    }

    return anime?.trailer?.embed_url ?? null;
}

// Similar = shares the first two genres; falls back to the top list if genres are missing
function buildSimilarUrl(anime){
    const genreIds = (anime.genres ?? [])
        .map((genre) => genre.mal_id)
        .filter(Boolean)
        .slice(0, 2);

    if (genreIds.length === 0) {
        return `${API_BASE}/top/anime`;
    }

    const url = new URL(`${API_BASE}/anime`);
    url.searchParams.set('genres', genreIds.join(','));
    url.searchParams.set('order_by', 'score');
    url.searchParams.set('sort', 'desc');
    return url.toString();
}

function getPoster(anime){
    return (
        anime.images?.webp?.large_image_url ??
        anime.images?.jpg?.large_image_url ??
        anime.images?.jpg?.image_url
    );
}

function formatDate(value){
    if (!value) {
        return null;
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatSeason(anime){
    if (!anime.season) {
        return null;
    }

    const season = anime.season.charAt(0).toUpperCase() + anime.season.slice(1);
    return anime.year ? `${season} ${anime.year}` : season;
}

function Watch(){

    const { id } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const passedAnime = location.state?.anime;

    const [anime, setAnime] = useState(null);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [similar, setSimilar] = useState([]);
    const [similarIndex, setSimilarIndex] = useState(0);
    const [isSimilarLoading, setIsSimilarLoading] = useState(false);

    // Searching from this page opens the home page with the results
    const searchFromWatch = useCallback((query) => {
        if (!query) {
            navigate('/');
            return;
        }
        navigate('/', { state: { query } });
    }, [navigate]);

    // Start at the top when moving to another anime
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [id]);

    // Load the anime: use the data passed from the link if it matches, otherwise fetch it
    useEffect(() => {
        if (passedAnime && String(passedAnime.mal_id) === id) {
            setAnime(passedAnime);
            setError('');
            setIsLoading(false);
            return;
        }

        if (anime && String(anime.mal_id) === id) {
            setIsLoading(false);
            return;
        }

        const controller = new AbortController();

        const loadAnime = async () => {
            setAnime(null);
            setIsLoading(true);
            setError('');

            try {
                const response = await fetch(
                    `${API_BASE}/anime/${encodeURIComponent(id)}`,
                    { signal: controller.signal }
                );
                if (!response.ok) {
                    throw new Error(`Anime request failed (${response.status})`);
                }

                const result = await response.json();
                if (!result.data || Array.isArray(result.data)) {
                    throw new Error('Anime response did not contain anime details.');
                }

                setAnime(result.data);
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
    }, [id, anime, passedAnime]);

    const trailerUrl = getTrailerUrl(anime);
    const hasTrailer = Boolean(trailerUrl);

    // Remember every anime the user opens
    useEffect(() => {
        if (anime) {
            addToWatchHistory(anime);
        }
    }, [anime]);

    // No trailer: look for similar anime that do have one
    useEffect(() => {
        setSimilar([]);
        setSimilarIndex(0);

        if (!anime || hasTrailer) {
            setIsSimilarLoading(false);
            return;
        }

        const controller = new AbortController();

        const loadSimilar = async () => {
            setIsSimilarLoading(true);

            try {
                const response = await fetch(buildSimilarUrl(anime), { signal: controller.signal });
                if (!response.ok) {
                    throw new Error(`Similar anime request failed (${response.status})`);
                }

                const result = await response.json();
                const list = Array.isArray(result.data) ? result.data : [];
                const withTrailers = list.filter(
                    (item) => String(item.mal_id) !== String(anime.mal_id) && getTrailerUrl(item)
                );

                setSimilar(withTrailers.slice(0, MAX_SIMILAR));
            } catch (error) {
                if (error.name === 'AbortError') {
                    return;
                }
                // Stay quiet: the "No trailer available" message is shown instead
                setSimilar([]);
            } finally {
                if (!controller.signal.aborted) {
                    setIsSimilarLoading(false);
                }
            }
        };

        loadSimilar();

        return () => controller.abort();
    }, [anime, hasTrailer]);

    const similarAnime = similar[similarIndex] ?? null;
    const activeUrl = trailerUrl ?? getTrailerUrl(similarAnime);
    const isFallback = !hasTrailer && Boolean(similarAnime);
    const playerTitle = isFallback ? similarAnime.title : anime?.title;

    const scrollToPlayer = () => {
        document.getElementById('player')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const genres = anime?.genres?.map((genre) => genre.name).filter(Boolean) ?? [];
    const studios = anime?.studios?.map((studio) => studio.name).filter(Boolean).join(', ');

    const facts = anime ? [
        ['Format', anime.type],
        ['Status', anime.status],
        ['Episodes', anime.episodes],
        ['Duration', anime.duration],
        ['Rating', anime.score ? `★ ${anime.score}` : null],
        ['Season', formatSeason(anime)],
        ['Start date', formatDate(anime.aired?.from)],
        ['End date', formatDate(anime.aired?.to)],
        ['Source', anime.source],
        ['Studios', studios],
    ].filter(([, value]) => value) : [];

    return(
        <>
        <Header onSearch={searchFromWatch} activeQuery='' />
        <main className='watchcontain'>
            {isLoading && <p role='status'>Loading anime...</p>}
            {error && <p role='alert'>{error}</p>}

            {anime && (
                <div className='watchlayout'>
                    <div className='watchmain'>
                        {isFallback && (
                            <div className='watchnotice' role='status'>
                                <p>
                                    No trailer is available for <strong>{anime.title}</strong>.
                                    Showing a trailer from a similar anime: <strong>{similarAnime.title}</strong>.
                                </p>
                                {similar.length > 1 && (
                                    <button
                                        className='watchnext'
                                        type='button'
                                        onClick={() => setSimilarIndex((index) => (index + 1) % similar.length)}
                                    >
                                        Try another
                                    </button>
                                )}
                            </div>
                        )}

                        <div className='watchplayer' id='player'>
                            {activeUrl ? (
                                <iframe
                                    key={activeUrl}
                                    src={activeUrl}
                                    title={`${playerTitle} trailer`}
                                    allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
                                    referrerPolicy='strict-origin-when-cross-origin'
                                    allowFullScreen
                                ></iframe>
                            ) : (
                                <p className='watchnotrailer'>
                                    {isSimilarLoading
                                        ? 'Looking for a similar video...'
                                        : 'No trailer available for this anime.'}
                                </p>
                            )}
                        </div>

                        <section className='watchdetails' aria-label='Anime details'>
                            <div className='watchposterwrap'>
                                {getPoster(anime) && (
                                    <img className='watchposter' src={getPoster(anime)} alt={anime.title} />
                                )}
                                <div className='watchactions'>
                                    <button className='watchaction' type='button' onClick={scrollToPlayer}>
                                        ▶ Trailer
                                    </button>
                                    {anime.url && (
                                        <a
                                            className='watchaction watchactionsmall'
                                            href={anime.url}
                                            target='_blank'
                                            rel='noopener noreferrer'
                                        >
                                            MAL
                                        </a>
                                    )}
                                </div>
                            </div>

                            <div className='watchmeta'>
                                <h2 className='watchtitle'>{anime.title}</h2>
                                {anime.title_english && anime.title_english !== anime.title && (
                                    <p className='watchalttitle'>{anime.title_english}</p>
                                )}
                                {anime.title_japanese && (
                                    <p className='watchalttitle'>{anime.title_japanese}</p>
                                )}

                                {genres.length > 0 && (
                                    <div className='watchgenres'>
                                        {genres.map((genre) => (
                                            <span className='watchgenre' key={genre}>{genre}</span>
                                        ))}
                                    </div>
                                )}

                                <div className='watchsynopsis'>
                                    <p>{anime.synopsis ?? 'No synopsis available.'}</p>
                                </div>

                                {facts.length > 0 && (
                                    <dl className='watchfacts'>
                                        {facts.map(([label, value]) => (
                                            <div className='watchfact' key={label}>
                                                <dt>{label}</dt>
                                                <dd>{value}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                )}
                            </div>
                        </section>
                    </div>

                    <div className='watchside'>
                        <Recommendations animeId={anime.mal_id} genres={anime.genres} />
                    </div>
                </div>
            )}
        </main>
        </>
    )
}

export default Watch