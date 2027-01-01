import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import Header from './Header'
import Recommendations from './Recommendations'
import '../CSS/AnimeDetails.css'

const API_BASE = 'https://api.tenrai.org/v1'

function getPoster(anime){
    return (
        anime.images?.webp?.large_image_url ??
        anime.images?.jpg?.large_image_url ??
        anime.images?.jpg?.image_url
    );
}

// Wide trailer frame for the backdrop when available, otherwise the poster
function getBackdrop(anime){
    return (
        anime.trailer?.images?.maximum_image_url ??
        anime.trailer?.images?.large_image_url ??
        getPoster(anime)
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

function namesOf(list){
    const names = (list ?? []).map((item) => item.name).filter(Boolean);
    return names.length ? names.join(', ') : null;
}

function formatNumber(value){
    return typeof value === 'number' ? value.toLocaleString() : null;
}

function AnimeDetails(){

    const { id } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const passedAnime = location.state?.anime;

    const [anime, setAnime] = useState(null);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [id]);

    // Use the anime passed from the card if it matches, otherwise fetch the details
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

    const searchFromDetails = (query) => {
        navigate('/', query ? { state: { query } } : undefined);
    };

    const genres = anime?.genres?.map((genre) => genre.name).filter(Boolean) ?? [];
    const year = anime?.year ?? (anime?.aired?.from ? new Date(anime.aired.from).getFullYear() : null);

    const informationFacts = anime ? [
        ['Format', anime.type],
        ['Status', anime.status],
        ['Episodes', anime.episodes],
        ['Duration', anime.duration],
        ['Rating', anime.rating],
        ['Season', formatSeason(anime)],
        ['Aired', anime.aired?.string ?? formatDate(anime.aired?.from)],
        ['Broadcast', anime.broadcast?.string],
        ['Source', anime.source],
        ['Studios', namesOf(anime.studios)],
        ['Producers', namesOf(anime.producers)],
        ['Licensors', namesOf(anime.licensors)],
    ].filter(([, value]) => value) : [];

    const statisticsFacts = anime ? [
        ['Score', anime.score],
        ['Scored by', formatNumber(anime.scored_by)],
        ['Rank', anime.rank ? `#${anime.rank}` : null],
        ['Popularity', anime.popularity ? `#${anime.popularity}` : null],
        ['Members', formatNumber(anime.members)],
        ['Favorites', formatNumber(anime.favorites)],
    ].filter(([, value]) => value) : [];

    return(
        <>
        <Header onSearch={searchFromDetails} activeQuery='' />
        <main className='detailpage'>
            {isLoading && !anime && <p role='status'>Loading details...</p>}
            {error && <p role='alert'>{error}</p>}

            {anime && (
                <>
                <section
                    className='detailhero'
                    style={{ '--backdrop': getBackdrop(anime) ? `url("${getBackdrop(anime)}")` : 'none' }}
                >
                    <div className='detailheroinner'>
                        {getPoster(anime) && (
                            <div className='detailposter'>
                                <img src={getPoster(anime)} alt={anime.title} />
                            </div>
                        )}

                        <div className='detailinfo'>
                            <h1 className='detailtitle'>{anime.title}</h1>
                            {anime.title_english && anime.title_english !== anime.title && (
                                <p className='detailalt'>{anime.title_english}</p>
                            )}
                            {anime.title_japanese && (
                                <p className='detailalt'>{anime.title_japanese}</p>
                            )}

                            <div className='detailbadges'>
                                {anime.type && <span className='detailpill'>{anime.type}</span>}
                                {year && <span className='detailpill'>{year}</span>}
                                {anime.episodes && <span className='detailpill'>{anime.episodes} eps</span>}
                                {anime.score && <span className='detailpill'>★ {anime.score}</span>}
                                {anime.status && <span className='detailpill'>{anime.status}</span>}
                            </div>

                            {genres.length > 0 && (
                                <div className='detailgenres'>
                                    {genres.map((genre) => (
                                        <span className='detailgenre' key={genre}>{genre}</span>
                                    ))}
                                </div>
                            )}

                            <div className='detailactions'>
                                <Link
                                    className='detailbutton detailbuttonprimary'
                                    to={`/watch/${anime.mal_id}`}
                                    state={{ anime }}
                                >
                                    ▶ Watch Now
                                </Link>
                                {anime.url && (
                                    <a
                                        className='detailbutton'
                                        href={anime.url}
                                        target='_blank'
                                        rel='noopener noreferrer'
                                    >
                                        MAL
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                <div className='detailbody'>
                    <div className='detailmain'>
                        <section className='detailblock' aria-labelledby='detailsynopsis'>
                            <h2 id='detailsynopsis' className='detailheading'>Synopsis</h2>
                            <p className='detailtext'>{anime.synopsis ?? 'No synopsis available.'}</p>
                        </section>

                        {anime.background && (
                            <section className='detailblock' aria-labelledby='detailbackground'>
                                <h2 id='detailbackground' className='detailheading'>Background</h2>
                                <p className='detailtext'>{anime.background}</p>
                            </section>
                        )}

                        {informationFacts.length > 0 && (
                            <section className='detailblock' aria-labelledby='detailinfo'>
                                <h2 id='detailinfo' className='detailheading'>Information</h2>
                                <dl className='detailfacts'>
                                    {informationFacts.map(([label, value]) => (
                                        <div className='detailfact' key={label}>
                                            <dt>{label}</dt>
                                            <dd>{value}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </section>
                        )}

                        {statisticsFacts.length > 0 && (
                            <section className='detailblock' aria-labelledby='detailstats'>
                                <h2 id='detailstats' className='detailheading'>Statistics</h2>
                                <dl className='detailfacts'>
                                    {statisticsFacts.map(([label, value]) => (
                                        <div className='detailfact' key={label}>
                                            <dt>{label}</dt>
                                            <dd>{value}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </section>
                        )}
                    </div>

                    <aside className='detailside'>
                        <Recommendations animeId={anime.mal_id} genres={anime.genres} />
                    </aside>
                </div>
                </>
            )}
        </main>
        </>
    );
}

export default AnimeDetails