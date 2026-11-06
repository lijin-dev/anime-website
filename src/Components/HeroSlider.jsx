import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../CSS/HeroSlider.css'

const SLIDE_INTERVAL = 6000

function getBackdrop(anime){
    return (
        anime.trailer?.images?.maximum_image_url ??
        anime.images?.webp?.large_image_url ??
        anime.images?.jpg?.large_image_url ??
        anime.images?.jpg?.image_url
    )
}

function HeroSlider({ slides }){

    const navigate = useNavigate();
    const safeSlides = Array.isArray(slides) ? slides : [];
    const [current, setCurrent] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const total = safeSlides.length;

    useEffect(() => {
        if (isPaused || total < 2) {
            return;
        }
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        const timer = setInterval(() => {
            setCurrent((index) => (index + 1) % total);
        }, SLIDE_INTERVAL);

        // `current` is a dependency so manual navigation restarts the timer
        return () => clearInterval(timer);
    }, [isPaused, total, current]);

    if (total === 0) {
        return null;
    }

    const goTo = (index) => setCurrent((index + total) % total);

    // Full details live on their own page
    const openDetails = (anime) => {
        navigate(`/anime/${anime.mal_id}`, { state: { anime } });
    };

    const openWatchPage = (anime) => {
        navigate(`/watch/${anime.mal_id}`, { state: { anime } });
    };

    return(
        <section
            className='hero'
            aria-roledescription='carousel'
            aria-label='Featured anime'
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocus={() => setIsPaused(true)}
            onBlur={() => setIsPaused(false)}
        >
            {safeSlides.map((anime, index) => {
                const isActive = index === current;
                const tabIndex = isActive ? 0 : -1;

                return(
                    <article
                        className={`heroslide ${isActive ? 'heroslideactive' : ''}`}
                        key={anime.mal_id}
                        aria-hidden={!isActive}
                        aria-roledescription='slide'
                        aria-label={`${index + 1} of ${total}`}
                    >
                        <img
                            className='heroimage'
                            src={getBackdrop(anime)}
                            alt=''
                            loading={index === 0 ? 'eager' : 'lazy'}
                        />
                        <div className='herofade'></div>

                        {anime.status && (
                            <span className='heropill herostatus'>{anime.status}</span>
                        )}

                        <div className='herobottom'>
                            <div className='heroinfo'>
                                <div className='herobadges'>
                                    {anime.type && <span className='heropill'>{anime.type}</span>}
                                    {anime.episodes && <span className='heropill'>{anime.episodes} eps</span>}
                                    {anime.score && <span className='heropill'>★ {anime.score}</span>}
                                    {anime.duration && <span className='heropill'>{anime.duration}</span>}
                                </div>
                                <h2 className='herotitle'>{anime.title}</h2>
                                <p className='herodescription'>{anime.synopsis}</p>
                            </div>
                            <div className='heroactions'>
                                <button
                                    className='herobutton'
                                    type='button'
                                    tabIndex={tabIndex}
                                    onClick={() => openDetails(anime)}
                                >
                                    ⓘ DETAILS
                                </button>
                                <button
                                    className='herobutton'
                                    type='button'
                                    tabIndex={tabIndex}
                                    onClick={() => openWatchPage(anime)}
                                >
                                    ▶ WATCH NOW
                                </button>
                            </div>
                        </div>
                    </article>
                )
            })}

            <div className='heronav'>
                <button className='heronavbutton' type='button' onClick={() => goTo(current - 1)} aria-label='Previous slide'>
                    ‹
                </button>
                <span className='herocounter' aria-live='polite'>
                    {current + 1} / <small>{total}</small>
                </span>
                <button className='heronavbutton' type='button' onClick={() => goTo(current + 1)} aria-label='Next slide'>
                    ›
                </button>
            </div>
        </section>
    )
}

export default HeroSlider