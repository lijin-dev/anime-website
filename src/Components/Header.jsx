import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SearchBox from './SearchBox'
import SideMenu from './SideMenu'
import '../CSS/Header.css'

const API_BASE = 'https://api.tenrai.org/v1'

function Header({ onSearch, activeQuery }){

    const navigate = useNavigate();
    const menuButtonRef = useRef(null);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isRandomLoading, setIsRandomLoading] = useState(false);
    const [randomError, setRandomError] = useState('');

    const closeMenu = useCallback(() => {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
    }, []);

    // Hide the error message after a few seconds
    useEffect(() => {
        if (!randomError) {
            return;
        }

        const timer = setTimeout(() => setRandomError(''), 4000);
        return () => clearTimeout(timer);
    }, [randomError]);

    const openRandomAnime = async () => {
        setIsRandomLoading(true);
        setRandomError('');

        try {
            const response = await fetch(`${API_BASE}/random/anime`);
            if (!response.ok) {
                throw new Error(`Random anime request failed (${response.status})`);
            }

            const result = await response.json();
            const anime = result.data;
            if (!anime || Array.isArray(anime) || !anime.mal_id) {
                throw new Error('Random anime response did not contain an anime.');
            }

            navigate(`/watch/${anime.mal_id}`, { state: { anime } });
        } catch (error) {
            setRandomError(error.message);
        } finally {
            setIsRandomLoading(false);
        }
    };

    return(
        <>
        <header className='siteheader'>
            <div className='siteheaderleft'>
                <button
                    className='sitebutton'
                    type='button'
                    ref={menuButtonRef}
                    onClick={() => setIsMenuOpen(true)}
                    aria-label='Open menu'
                    aria-expanded={isMenuOpen}
                    aria-controls='sidemenu'
                >
                    <svg viewBox='0 0 24 24' width='20' height='20' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                        <line x1='3' y1='6' x2='21' y2='6' />
                        <line x1='3' y1='12' x2='21' y2='12' />
                        <line x1='3' y1='18' x2='21' y2='18' />
                    </svg>
                </button>
                <Link className='sitebrand' to='/' aria-label='LIJINtv home'>
                    <span>LIJIN</span>
                    <small>tv</small>
                </Link>
            </div>

            <div className='siteheadercenter'>
                <SearchBox onSearch={onSearch} activeQuery={activeQuery}>
                    <button
                        className='sitebutton'
                        type='button'
                        onClick={openRandomAnime}
                        disabled={isRandomLoading}
                        aria-label='Random anime'
                        title='Random anime'
                    >
                        <svg viewBox='0 0 24 24' width='20' height='20' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                            <polyline points='16 3 21 3 21 8' />
                            <line x1='4' y1='20' x2='21' y2='3' />
                            <polyline points='21 16 21 21 16 21' />
                            <line x1='15' y1='15' x2='21' y2='21' />
                            <line x1='4' y1='4' x2='9' y2='9' />
                        </svg>
                    </button>
                </SearchBox>
            </div>

            <div className='siteheaderright'>
                <button className='sitebutton' type='button' aria-label='Account'>
                    <svg viewBox='0 0 24 24' width='20' height='20' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                        <path d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2' />
                        <circle cx='12' cy='7' r='4' />
                    </svg>
                </button>
            </div>

            {randomError && <p className='siteheadererror' role='alert'>{randomError}</p>}
        </header>

        <SideMenu isOpen={isMenuOpen} onClose={closeMenu} />
        </>
    )
}

export default Header