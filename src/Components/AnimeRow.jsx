import { Link } from 'react-router-dom'
import '../CSS/AnimeRow.css'

function getThumbnail(anime){
    return (
        anime.images?.webp?.image_url ??
        anime.images?.jpg?.image_url ??
        anime.images?.webp?.large_image_url ??
        anime.images?.jpg?.large_image_url
    )
}

// Prefer the wide trailer frame for the backdrop; fall back to the poster
function getBackdrop(anime){
    return (
        anime.trailer?.images?.large_image_url ??
        anime.trailer?.images?.maximum_image_url ??
        getThumbnail(anime)
    )
}

function getYear(anime){
    if (anime.year) {
        return anime.year;
    }

    return anime.aired?.from ? new Date(anime.aired.from).getFullYear() : null;
}

function AnimeRow({ anime, dotColor, showScore = true }){

    const backdrop = getBackdrop(anime);
    const year = getYear(anime);
    const style = backdrop ? { '--rowbg': `url("${backdrop}")` } : undefined;

    return(
        <Link
            className='topairingitem animerow'
            to={`/watch/${anime.mal_id}`}
            state={{ anime }}
            style={style}
        >
            <span className='topairingbg' aria-hidden='true'></span>
            <img
                className='topairingthumb'
                src={getThumbnail(anime)}
                alt=''
                loading='lazy'
            />
            <div className='topairingbody'>
                <div className='topairingname'>
                    <span
                        className='topairingdot'
                        style={dotColor ? { backgroundColor: dotColor } : undefined}
                        aria-hidden='true'
                    ></span>
                    <span className='topairingtext'>{anime.title}</span>
                </div>
                <div className='topairingbadges'>
                    {anime.type && <span className='topairingpill'>{anime.type}</span>}
                    {year && <span className='topairingpill'>{year}</span>}
                    {anime.episodes && <span className='topairingpill'>{anime.episodes} eps</span>}
                    {showScore && anime.score && <span className='topairingpill'>★ {anime.score}</span>}
                </div>
            </div>
        </Link>
    )
}

export default AnimeRow