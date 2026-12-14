import { lazy, Suspense, useLayoutEffect, type ReactNode } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import Navbar from '../components/global/navbar'
import Footer from '../components/global/footer'
import { CartProvider } from './contexts/CartContext';
import CartPopup from '../components/global/CartPopup';
import { ConfirmationProvider } from './contexts/ConfirmationContext';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './contexts/useAuth';
import Loader from '../components/global/loader';
import Home from '../pages/Home';

const About = lazy(() => import('../pages/About'));
const Menu = lazy(() => import('../pages/Menu'));
const AllItems = lazy(() => import('../pages/AllItems'));
const Reservation = lazy(() => import('../pages/Reservation'));
const Contact = lazy(() => import('../pages/Contact'));
const Signup = lazy(() => import('../pages/Signup'));
const Login = lazy(() => import('../pages/Login'));
const ForgotPassword = lazy(() => import('../components/global/forgot-password'));
const ResetPassword = lazy(() => import('../components/global/resetPassword'));
const OrderConfirmation = lazy(() => import('../components/global/orderConfirmation'));
const BookingConfirmation = lazy(() => import('../components/global/bookingConfirmation'));
const FeedbackConfirmation = lazy(() => import('../components/global/feedbackConfirmation'));
const ErrorPage = lazy(() => import('../pages/errorPage'));
const Dashboard = lazy(() => import('../pages/Dashboard'));
const RevenueDashboard = lazy(() => import('../components/dashboard/RevenueDashboard'));
const CashierDashboard = lazy(() => import('../pages/CashierDashboard'));
const HeadChefDashboard = lazy(() => import('../pages/HeadChefDashboard'));
const ManageItems = lazy(() => import('../components/dashboard/manageItems'));
const Profile = lazy(() => import('../components/user/profile'));
const GetReservationByUserToken = lazy(() => import('../components/user/reservation'));
const ReservationDetails = lazy(() => import('../components/user/reservationDetails'));
const GetOrderByUserId = lazy(() => import('../components/user/order'));
const ManageOrders = lazy(() => import('../components/dashboard/manageOrders'));
const Users = lazy(() => import('../components/dashboard/manageUsers'));
const ManageReservation = lazy(() => import('../components/dashboard/manageReservation'));
const ManageCommunications = lazy(() => import('../components/dashboard/ManageCommunications'));
const ConfirmationModal = lazy(() => import('../components/global/ConfirmationModal'));

function RequireAuth({ children }: { children: ReactNode }) {
    const { isAuthenticated, loading } = useAuth();

    if (loading) {
        return <Loader fullPage message="Checking access..." />;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
}

function ScrollToTop() {
    const location = useLocation();

    useLayoutEffect(() => {
        window.history.scrollRestoration = "manual";
    }, []);

    useLayoutEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }, [location.key]);

    return null;
}

function App() {
    return (
        <BrowserRouter>
            <ScrollToTop />
            <AuthProvider>
                <ConfirmationProvider>
                    <CartProvider>
                        <Navbar />
                        <CartPopup />
                        <ConfirmationModal />
                        <main className="w-full overflow-x-clip">
                            <Suspense fallback={<Loader fullPage message="Preparing your experience..." />}>
                                <Routes>
                                    <Route path="/" element={<Home />} />
                                    <Route path="/about" element={<About />} />
                                    <Route path="/menu" element={<Menu />} />
                                    <Route path="/our-menu" element={<AllItems />} />
                                    <Route path="/reservation" element={<Reservation />} />
                                    <Route path="/contact" element={<Contact />} />
                                    <Route path="/signup" element={<Signup />} />
                                    <Route path="/login" element={<Login />} />
                                    <Route path="/forgot-password" element={<ForgotPassword />} />
                                    <Route path="/reset-password/:token" element={<ResetPassword />} />
                                    <Route path="/order-confirmation" element={<OrderConfirmation />} />
                                    <Route path="/booking-confirmation" element={<BookingConfirmation />} />
                                    <Route path="/feedback-confirmation" element={<FeedbackConfirmation />} />
                                    <Route path="/*" element={<ErrorPage />} />
                                    <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
                                    <Route path="/revenue-dashboard" element={<RequireAuth><RevenueDashboard /></RequireAuth>} />
                                    <Route path="/manage-items" element={<RequireAuth><ManageItems /></RequireAuth>} />
                                    <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
                                    <Route path="/reservations" element={<RequireAuth><GetReservationByUserToken /></RequireAuth>} />
                                    <Route path="/reservations/:id" element={<RequireAuth><ReservationDetails /></RequireAuth>} />
                                    <Route path="/orders" element={<RequireAuth><GetOrderByUserId /></RequireAuth>} />
                                    <Route path="/manage-orders" element={<RequireAuth><ManageOrders /></RequireAuth>} />
                                    <Route path="/cashier-dashboard" element={<RequireAuth><CashierDashboard /></RequireAuth>} />
                                    <Route path="/headchef-dashboard" element={<RequireAuth><HeadChefDashboard /></RequireAuth>} />
                                    <Route path="/users" element={<RequireAuth><Users /></RequireAuth>} />
                                    <Route path="/manage-reservations" element={<RequireAuth><ManageReservation /></RequireAuth>} />
                                    <Route path="/manage-communications" element={<RequireAuth><ManageCommunications /></RequireAuth>} />
                                </Routes>
                            </Suspense>
                        </main>
                        <Footer />
                    </CartProvider>
                </ConfirmationProvider>
            </AuthProvider>
        </BrowserRouter>
    )
}

export default App