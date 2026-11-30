import { useEffect, useState } from "react";

function usePageScrolling() {
    const [isScrolling, setIsScrolling] = useState(false);

    useEffect(() => {
        let timeout: number;
        const handleScroll = () => {
            setIsScrolling(true);
            window.clearTimeout(timeout);
            timeout = window.setTimeout(() => setIsScrolling(false), 150);
        };

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => {
            window.removeEventListener("scroll", handleScroll);
            window.clearTimeout(timeout);
        };
    }, []);

    return isScrolling;
}

export default usePageScrolling;
