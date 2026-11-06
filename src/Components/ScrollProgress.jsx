import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import '../CSS/ScrollProgress.css'

function ScrollProgress(){

    const barRef = useRef(null);
    const location = useLocation();

    useEffect(() => {
        const bar = barRef.current;
        if (!bar) {
            return;
        }

        let frame = null;

        // Set the transform directly so scrolling doesn't re-render React
        const update = () => {
            frame = null;

            const doc = document.documentElement;
            const maxScroll = doc.scrollHeight - doc.clientHeight;
            const progress = maxScroll > 0
                ? Math.min(Math.max(window.scrollY / maxScroll, 0), 1)
                : 0;

            bar.style.transform = `scaleX(${progress})`;
        };

        const requestUpdate = () => {
            if (frame === null) {
                frame = requestAnimationFrame(update);
            }
        };

        update();
        window.addEventListener('scroll', requestUpdate, { passive: true });
        window.addEventListener('resize', requestUpdate);

        // Page height changes when content loads, so watch the body size too
        const observer = new ResizeObserver(requestUpdate);
        observer.observe(document.body);

        return () => {
            window.removeEventListener('scroll', requestUpdate);
            window.removeEventListener('resize', requestUpdate);
            observer.disconnect();
            if (frame !== null) {
                cancelAnimationFrame(frame);
            }
        };
    }, [location.pathname]);

    return(
        <div className='scrollprogress' aria-hidden='true'>
            <div className='scrollprogressbar' ref={barRef}></div>
        </div>
    )
}

export default ScrollProgress