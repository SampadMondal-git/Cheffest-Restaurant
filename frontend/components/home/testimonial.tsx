import { useEffect, useState } from 'react';
import user from '../../src/assets/icons/user.png';
import { getTestimonials, type Testimonial as TestimonialRecord } from '../../api/feedback';
import usePageScrolling from './usePageScrolling';

const TESTIMONIAL_ROTATION_INTERVAL = 5250;
const TESTIMONIAL_TRANSITION_DURATION = 750;

function Testimonial() {
    const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
    const [activeIndex, setActiveIndex] = useState(0);
    const [isAdvancing, setIsAdvancing] = useState(false);
    const [isDesktop, setIsDesktop] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const isPageScrolling = usePageScrolling();

    useEffect(() => {
        const desktopQuery = window.matchMedia('(min-width: 1024px)');
        const updateDesktop = () => {
            setIsDesktop(desktopQuery.matches);
            setIsAdvancing(false);
        };

        desktopQuery.addEventListener('change', updateDesktop);
        return () => desktopQuery.removeEventListener('change', updateDesktop);
    }, []);

    useEffect(() => {
        let active = true;

        getTestimonials()
            .then((records) => {
                if (active) setTestimonials(records);
            })
            .catch((requestError) => {
                console.error('Failed to load testimonials', requestError);
                if (active) setError(true);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (
            isPageScrolling ||
            testimonials.length <= 1 ||
            (isDesktop && testimonials.length <= 3) ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            return;
        }

        let timer: number;
        const scheduleNextSwap = () => {
            timer = window.setTimeout(() => {
                setIsAdvancing(true);
                timer = window.setTimeout(() => {
                    setActiveIndex((index) => (index + 1) % testimonials.length);
                    setIsAdvancing(false);
                    scheduleNextSwap();
                }, TESTIMONIAL_TRANSITION_DURATION);
            }, TESTIMONIAL_ROTATION_INTERVAL - TESTIMONIAL_TRANSITION_DURATION);
        };

        scheduleNextSwap();
        return () => window.clearTimeout(timer);
    }, [testimonials.length, isDesktop, isPageScrolling]);

    const visibleTestimonials = Array.from(
        { length: Math.min(4, testimonials.length) },
        (_, index) => testimonials[(activeIndex + index) % testimonials.length],
    );

    return (
        <div className="testimonial-container flex justify-center items-center flex-col py-8 sm:py-10 lg:py-12 gap-3 sm:gap-4 px-4 sm:px-6 lg:px-12 text-center">
<div className="flex flex-col items-center">
    <span className="text-xs sm:text-sm uppercase tracking-[0.3rem] text-[#ff9900] font-semibold">
        Testimonial
    </span>
    <div className="flex items-center gap-3 my-1">
        <div className="w-8 h-px bg-linear-to-r from-transparent to-[#ff9900]"></div>
        <div className="w-2 h-2 bg-[#ff9900] rotate-45"></div>
        <div className="w-8 h-px bg-linear-to-l from-transparent to-[#ff9900]"></div>
    </div>
    <h2 className="font-bold text-2xl sm:text-3xl lg:text-4xl text-gray-800">
        What Our Clients Say
    </h2>
</div>
            <p className="max-w-3xl text-sm sm:text-base lg:text-lg">
                We love to hear our customers, so please leave a comment or say hello in an email.
            </p>

            {loading ? (
                <p className="my-8 text-sm text-gray-600" role="status">Loading testimonials...</p>
            ) : error ? (
                <p className="my-8 text-sm text-red-600" role="alert">Testimonials are temporarily unavailable.</p>
            ) : testimonials.length === 0 ? (
                <p className="my-8 text-sm text-gray-600">No testimonials yet. Be the first to share your feedback.</p>
            ) : (
                <div className="testimonial-viewport w-full overflow-hidden my-6 sm:my-8 lg:my-12">
                    <div
                        key={activeIndex}
                        className={`feedback-container testimonial-track flex flex-nowrap items-stretch${isAdvancing && !isPageScrolling ? ' testimonial-track-advance' : ''}`}
                        role="region"
                        aria-label="Customer testimonials"
                        aria-roledescription="carousel"
                    >
                        {visibleTestimonials.map((testimonial, index) => (
                            <article key={`${testimonial.createdAt}-${index}`} className="feedback testimonial-card shrink-0 w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1.667rem)] min-h-35 sm:min-h-45 lg:min-h-60 h-48 sm:h-auto lg:h-60 bg-[#343942] flex flex-col rounded-lg p-4 sm:p-5 lg:p-6">
                                <div className="user flex items-center gap-3 sm:gap-4 pb-4 border-b border-gray-400">
                                    <img src={user} alt="" loading="lazy" decoding="async" className="w-8 sm:w-10 lg:w-12 h-8 sm:h-10 lg:h-12" />
                                    <div className="user-details text-start">
                                        <h3 className="font-bold text-white text-base sm:text-lg lg:text-xl">{testimonial.name}</h3>
                                        {testimonial.city && (
                                            <p className="text-[#ff9900] text-sm sm:text-base">{testimonial.city}</p>
                                        )}
                                    </div>
                                </div>
                                <p className="user-feedback line-clamp-4 sm:line-clamp-none text-white text-start italic mt-3 sm:mt-4 text-sm sm:text-base">
                                    “{testimonial.message}”
                                </p>
                            </article>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export default Testimonial;