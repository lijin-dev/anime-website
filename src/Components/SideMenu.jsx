import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import SettingsModal from './SettingsModal'
import '../CSS/SideMenu.css'

// Set `ready: true` once the page for that item exists (and add its route in main.jsx)
const NAV_ITEMS = [
    { label: 'Home', to: '/', icon: 'home', ready: true },
    { label: 'Trending', to: '/trending', icon: 'trending', ready: true },
    { label: 'Schedule', to: '/schedule', icon: 'schedule', ready: true },
    { label: 'History', to: '/history', icon: 'history', ready: true },
    { label: 'Announcements', to: '/announcements', icon: 'announcements', ready: false },
]

const ICONS = {
    home: (
        <>
            <path d='M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' />
            <polyline points='9 22 9 12 15 12 15 22' />
        </>
    ),
    trending: (
        <>
            <polyline points='23 6 13.5 15.5 8.5 10.5 1 18' />
            <polyline points='17 6 23 6 23 12' />
        </>
    ),
    schedule: (
        <>
            <rect x='3' y='4' width='18' height='18' rx='2' ry='2' />
            <line x1='16' y1='2' x2='16' y2='6' />
            <line x1='8' y1='2' x2='8' y2='6' />
            <line x1='3' y1='10' x2='21' y2='10' />
        </>
    ),
    history: (
        <>
            <circle cx='12' cy='12' r='10' />
            <polyline points='12 6 12 12 16 14' />
        </>
    ),
    announcements: (
        <>
            <path d='M3 9a2 2 0 0 1 2-2h4l8-4v16l-8-4H5a2 2 0 0 1-2-2V9z' />
            <path d='M8 17h3l1 4H9.5L8 17z' />
        </>
    ),
    profile: (
        <>
            <path d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2' />
            <circle cx='12' cy='7' r='4' />
        </>
    ),
    settings: (
        <>
            <circle cx='12' cy='12' r='3' />
            <path d='M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z' />
        </>
    ),
}

function Icon({ name }){
    return(
        <svg
            className='sidemenuicon'
            viewBox='0 0 24 24'
            width='22'
            height='22'
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
            strokeLinecap='round'
            strokeLinejoin='round'
            aria-hidden='true'
        >
            {ICONS[name]}
        </svg>
    )
}

function SideMenu({ isOpen, onClose }){

    const drawerRef = useRef(null);
    const closeButtonRef = useRef(null);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    const closeSettings = useCallback(() => setIsSettingsOpen(false), []);

    // Move focus into the menu when it opens
    useEffect(() => {
        if (isOpen) {
            closeButtonRef.current?.focus();
        }
    }, [isOpen]);

    // Close with the Escape key (the settings window handles Escape while it is open)
    useEffect(() => {
        if (!isOpen || isSettingsOpen) {
            return;
        }

        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [isOpen, isSettingsOpen, onClose]);

    // Stop the page behind the menu from scrolling
    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const previousOverflow = document.body.style.overflow;
        const previousPaddingRight = document.body.style.paddingRight;
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        document.body.style.overflow = 'hidden';
        if (scrollbarWidth > 0) {
            document.body.style.paddingRight = `${scrollbarWidth}px`;
        }

        return () => {
            document.body.style.overflow = previousOverflow;
            document.body.style.paddingRight = previousPaddingRight;
        };
    }, [isOpen]);

    // Keep Tab / Shift+Tab inside the menu while it is open
    const handleKeyDown = (event) => {
        if (event.key !== 'Tab' || !drawerRef.current) {
            return;
        }

        const focusable = drawerRef.current.querySelectorAll('a[href], button:not([disabled])');
        if (focusable.length === 0) {
            return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    };

    return(
        <>
        <div className={`sidemenuwrap ${isOpen ? 'sidemenuopen' : ''}`}>
            <div className='sidemenubackdrop' onClick={onClose} aria-hidden='true'></div>

            <aside
                className='sidemenu'
                id='sidemenu'
                ref={drawerRef}
                aria-label='Site menu'
                onKeyDown={handleKeyDown}
            >
                <div className='sidemenutop'>
                    <Link className='sidemenubrand' to='/' onClick={onClose} aria-label='LIJINtv home'>
                        <span>LIJIN</span>
                        <small>tv</small>
                    </Link>
                    <button
                        className='sidemenuclose'
                        type='button'
                        ref={closeButtonRef}
                        onClick={onClose}
                        aria-label='Close menu'
                    >
                        ✕
                    </button>
                </div>

                <nav className='sidemenunav' aria-label='Main menu'>
                    <ul className='sidemenulist'>
                        {NAV_ITEMS.map((item) => (
                            <li key={item.label}>
                                {item.ready ? (
                                    <NavLink
                                        className={({ isActive }) =>
                                            `sidemenuitem ${isActive ? 'sidemenuitemactive' : ''}`
                                        }
                                        to={item.to}
                                        end
                                        onClick={onClose}
                                    >
                                        <Icon name={item.icon} />
                                        <span className='sidemenulabel'>{item.label}</span>
                                    </NavLink>
                                ) : (
                                    <button className='sidemenuitem sidemenuitemsoon' type='button' disabled>
                                        <Icon name={item.icon} />
                                        <span className='sidemenulabel'>{item.label}</span>
                                        <span className='sidemenusoon'>Soon</span>
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                </nav>

                <div className='sidemenubottom'>
                    <button className='sidemenuprofile' type='button'>
                        <Icon name='profile' />
                        <span className='sidemenulabel'>Profile</span>
                    </button>
                    <button
                        className='sidemenusettings'
                        type='button'
                        aria-label='Settings'
                        onClick={() => setIsSettingsOpen(true)}
                    >
                        <Icon name='settings' />
                    </button>
                </div>
            </aside>
        </div>

        <SettingsModal isOpen={isSettingsOpen} onClose={closeSettings} />
        </>
    )
}

export default SideMenu