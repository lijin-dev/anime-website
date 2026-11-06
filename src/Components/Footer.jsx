import { Link } from 'react-router-dom'
import '../CSS/Footer.css'

// Internal pages use `to`, external links use `href`.
// Replace the '#' placeholders with your real links.
const QUICK_LINKS = [
    { label: 'Home', to: '/' },
    { label: 'Trending', to: '/trending' },
    { label: 'Schedule', to: '/schedule' },
    { label: 'History', to: '/history' },
    { label: 'Announcements', to: '/announcements', ready: false },
]

const COMMUNITY_LINKS = [
    { label: 'Discord Server', href: '#' },
    { label: 'Request an Anime', href: '#' },
    { label: 'Report a Bug', href: '#' },
    { label: 'Send Feedback', href: '#' },
]

const SOCIALS = [
    { label: 'Discord', href: '#', icon: 'discord', tone: 'violet' },
    { label: 'YouTube', href: '#', icon: 'youtube', tone: 'crimson' },
    { label: 'X', href: '#', icon: 'x', tone: 'blue' },
]

function SocialIcon({ name }){
    if (name === 'discord') {
        return(
            <svg viewBox='0 0 24 24' width='20' height='20' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                <path d='M4 5h16v11H8l-4 4z' />
                <circle cx='9' cy='10.5' r='1' fill='currentColor' />
                <circle cx='15' cy='10.5' r='1' fill='currentColor' />
            </svg>
        )
    }

    if (name === 'youtube') {
        return(
            <svg viewBox='0 0 24 24' width='20' height='20' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinejoin='round' aria-hidden='true'>
                <rect x='2.5' y='5.5' width='19' height='13' rx='4' />
                <polygon points='10,9 15,12 10,15' fill='currentColor' />
            </svg>
        )
    }

    return(
        <svg viewBox='0 0 24 24' width='19' height='19' fill='none' stroke='currentColor' strokeWidth='1.9' strokeLinecap='round' aria-hidden='true'>
            <line x1='5' y1='5' x2='19' y2='19' />
            <line x1='19' y1='5' x2='5' y2='19' />
        </svg>
    )
}

function Footer(){
    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return(
        <footer className='sitefooter' aria-label='Site footer'>
            <div className='footglow footglowviolet' aria-hidden='true'></div>
            <div className='footglow footglowcrimson' aria-hidden='true'></div>

            <div className='footcontain'>
                <div className='footgrid'>

                    {/* Brand column */}
                    <section className='footcol footbrand'>
                        <Link to='/' className='footlogo' aria-label='LIJINtv home'>
                            {/* Logo placeholder: swap this span for an <img> of your logo */}
                            <span className='footlogomark' aria-hidden='true'>L</span>
                            <span className='footwordmark'>
                                LIJIN<small>tv</small>
                            </span>
                        </Link>

                        <p className='foottagline'>
                            Your nightly gateway to the newest, best-rated, and most talked-about anime.
                        </p>

                        <ul className='footsocials'>
                            {SOCIALS.map((social) => (
                                <li key={social.label}>
                                    <span
                                        className={`footsocial footsocial${social.tone} footsocialinert`}
                                        aria-label={social.label}
                                        title={social.label}
                                    >
                                        <SocialIcon name={social.icon} />
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>

                    {/* Quick links */}
                    <nav className='footcol' aria-label='Quick links'>
                        <h3 className='footheading'>Quick Links</h3>
                        <ul className='footlinks'>
                            {QUICK_LINKS.map((link) => (
                                <li key={link.label}>
                                    {link.ready === false ? (
                                        <span className='footlink footlinkinert'>{link.label}</span>
                                    ) : (
                                        <Link className='footlink' to={link.to}>{link.label}</Link>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </nav>

                    {/* Community */}
                    <nav className='footcol' aria-label='Community'>
                        <h3 className='footheading'>Community</h3>
                        <ul className='footlinks'>
                            {COMMUNITY_LINKS.map((link) => (
                                <li key={link.label}>
                                    <span className='footlink footlinkinert'>
                                        {link.label}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </nav>

                </div>

                <div className='footbottom'>
                    <p className='footcopy'>
                        © {new Date().getFullYear()} LIJINtv. Made with 💖 and a lot of ramen.
                    </p>

                    <button className='footbacktop' type='button' onClick={scrollToTop} aria-label='Back to top'>
                        <svg viewBox='0 0 24 24' width='18' height='18' fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                            <line x1='12' y1='19' x2='12' y2='5' />
                            <polyline points='5 12 12 5 19 12' />
                        </svg>
                        <span>Back to top</span>
                    </button>
                </div>
            </div>
        </footer>
    )
}

export default Footer