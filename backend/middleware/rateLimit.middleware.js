import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

const getRetryAfter = (req) => {
    if (!req.rateLimit?.resetTime) return undefined;
    return Math.max(1, Math.ceil((req.rateLimit.resetTime.getTime() - Date.now()) / 1000));
};

const createHandler = (message) => (req, res, _next, options) => {
    const retryAfter = getRetryAfter(req);
    res.status(options.statusCode).json({
        success: false,
        message,
        retryAfter,
    });
};

const keyGenerator = (req) => ipKeyGenerator(req.ip);

const createLimiter = ({
    windowMs,
    max,
    message,
    ...options
}) => rateLimit({
    windowMs,
    max,
    keyGenerator,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: createHandler(message),
    ...options,
});

export const generalLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: (req) => ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ? 300 : 100,
    message: 'Too many requests. Please wait before trying again.',
    skip: (req) => req.path === '/health',
});

export const authLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: 'Too many authentication attempts. Please try again later.',
    skipSuccessfulRequests: true,
});

export const forgotPasswordLimiter = createLimiter({
    windowMs: 60 * 60 * 1000,
    max: 3,
    message: 'Too many password reset requests. Please try again after one hour.',
});

export const resetPasswordLimiter = createLimiter({
    windowMs: 60 * 60 * 1000,
    max: 5,
    message: 'Too many password reset attempts. Please try again later.',
});

export const contactFormLimiter = createLimiter({
    windowMs: 60 * 60 * 1000,
    max: 5,
    message: 'Too many contact submissions. Please try again later.',
});

export const feedbackLimiter = createLimiter({
    windowMs: 60 * 60 * 1000,
    max: 10,
    message: 'Too many feedback submissions. Please try again later.',
});

export const reviewLimiter = createLimiter({
    windowMs: 60 * 60 * 1000,
    max: 10,
    message: 'Too many review submissions. Please try again later.',
});

export const reservationLimiter = createLimiter({
    windowMs: 60 * 60 * 1000,
    max: 5,
    message: 'Too many reservation requests. Please try again later.',
});

export const orderLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: 'Too many order requests. Please try again later.',
});
