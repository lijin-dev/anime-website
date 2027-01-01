import { useEffect, useState } from 'react'
import '../CSS/SettingsModal.css'

const TABS = [
    { key: 'shortcuts', label: 'Shortcuts' },
    { key: 'about', label: 'About' },
]

const SHORTCUTS = [
    { keys: 'Ctrl + K', action: 'Focus the search box' },
    { keys: 'Esc', action: 'Close the menu or this window' },
]

function SettingsModal({ isOpen, onClose }){

    const [tab, setTab] = useState('shortcuts');

    // Close with Escape and stop the page behind from scrolling
    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        const previousOverflow = document.body.style.overflow;
        const previousPaddingRight = document.body.style.paddingRight;
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        document.body.style.overflow = 'hidden';
        if (scrollbarWidth > 0) {
            document.body.style.paddingRight = `${scrollbarWidth}px`;
        }
        document.addEventListener('keydown', handleEscape);

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = previousOverflow;
            document.body.style.paddingRight = previousPaddingRight;
        };
    }, [isOpen, onClose]);

    if (!isOpen) {
        return null;
    }

    const activeTab = TABS.find((item) => item.key === tab);

    return(
        <div className='settingsoverlay' onClick={onClose}>
            <div
                className='settingsmodal'
                role='dialog'
                aria-modal='true'
                aria-label='Settings'
                onClick={(event) => event.stopPropagation()}
            >
                <header className='settingshead'>
                    <h2 className='settingstitle'>
                        <span>Settings</span>
                        <span className='settingssep' aria-hidden='true'>/</span>
                        <span className='settingssub'>{activeTab.label}</span>
                    </h2>
                    <button
                        type='button'
                        className='settingsclose'
                        onClick={onClose}
                        aria-label='Close settings'
                    >
                        ✕
                    </button>
                </header>

                <div className='settingsbody'>
                    <nav className='settingsnav' aria-label='Settings sections'>
                        {TABS.map((item) => (
                            <button
                                key={item.key}
                                type='button'
                                className={`settingsnavitem ${tab === item.key ? 'settingsnavitemactive' : ''}`}
                                aria-current={tab === item.key ? 'true' : undefined}
                                onClick={() => setTab(item.key)}
                            >
                                {item.label}
                            </button>
                        ))}
                    </nav>

                    <section className='settingspanel'>
                        {tab === 'shortcuts' && (
                            <>
                            <h3 className='settingspanelheading'>Shortcuts</h3>
                            <ul className='settingsshortcuts'>
                                {SHORTCUTS.map((item) => (
                                    <li className='settingsrow' key={item.keys}>
                                        <span className='settingsdesc'>{item.action}</span>
                                        <kbd className='settingskey'>{item.keys}</kbd>
                                    </li>
                                ))}
                            </ul>
                            </>
                        )}

                        {tab === 'about' && (
                            <>
                            <h3 className='settingspanelheading'>About</h3>
                            <div className='settingsrow'>
                                <div className='settingsrowtext'>
                                    <p className='settingslabel'>LIJINtv</p>
                                    <p className='settingsdesc'>Browse seasonal, trending and scheduled anime.</p>
                                </div>
                            </div>
                            </>
                        )}
                    </section>
                </div>
            </div>
        </div>
    )
}

export default SettingsModal