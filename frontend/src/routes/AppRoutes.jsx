import { Routes, Route, Navigate } from 'react-router-dom';

// 1. Layout Structural Wrappers (Persisting shells inside shared/)
import MainLayout from '../shared/layouts/MainLayout';
import TailorLayout from '../shared/layouts/TailorLayout';
import AdminLayout from '../shared/layouts/AdminLayout';

// 2. Core Authentication Feature Pages (sitting in features/auth/pages/)
import LoginPage from '../features/auth/pages/LoginPage';
import RegisterPage from '../features/auth/pages/CustomRegister';
import TailorRegister from '../features/auth/pages/TailorRegister';

// 3. Public Marketing Feature Pages (sitting in features/public/pages/)
import HomePage from '../features/public/pages/HomePage';
// import AboutPage from '../features/public/pages/AboutPage';     // (Uncomment when files are added!)
// import ContactPage from '../features/public/pages/ContactPage'; // (Uncomment when files are added!)

// 4. Authenticated Role Feature Dashboard Pages
import CustomerDashboard from '../features/customer/pages/CustomerDashboard';
import AdminDashboardPage from '../features/admin/pages/AdminDashboardPage'; // 👈 Matched with structure.txt!
import TailorDashboard from '../features/tailor/pages/TailorDashboard';   
// import TailorApprovals from '../features/admin/pages/TailorApprovals';   // (Uncomment when file is added!)

// 5. Authorization Guardians (Route Protection Bouncers)
import ProtectedRoute from './ProtectedRoute';

// 6. Tailor-Specific Feature Pages (Nested under TailorLayout for shared header/footer)
import UploadDesignPage from '../features/tailor/pages/UploadDesignPage';
import TailorProfilePage from '../features/tailor/pages/TailorProfilePage';
import StudioPortfolioPage from '../features/tailor/pages/StudioPortfolioPage';
import CustomerLayout from '../shared/layouts/CustomerLayout';
import TailorRequestsPage from '../features/tailor/pages/TailorRequestsPage';
import TailorRequestDetailPage from '../features/tailor/pages/TailorRequestDetailPage';
import TailorEarningsPage from '../features/tailor/pages/TailorEarningsPage';
import CustomerDesignFeed from '../features/designs/pages/CustomerDesignFeed';
import CustomerDesignDetail from '../features/designs/pages/CustomerDesignDetail';
import EditDesignPage from '../features/tailor/pages/EditDesignPage';
import AdminDetailPage from '../features/admin/pages/AdminDetailPage';
import RequestCustomization from '../features/designs/pages/RequestCustomization';
import CustomerCart from '../features/customer/pages/CustomerCart';
import CustomerWishlist from '../features/customer/pages/CustomerWishlist';
import CustomerDesignOrders from '../features/customer/pages/CustomerDesignOrders';
import TailorDesignOrdersPage from '../features/tailor/pages/TailorDesignOrdersPage';
import AdminDesignOrdersPage from '../features/admin/pages/AdminDesignOrdersPage';
import TailorReviewsPage from '../features/reviews/pages/TailorReviewsPage';
import AdminReviewsPage from '../features/admin/pages/AdminReviewsPage';
import AboutPage from '../features/public/pages/AboutPage';
import ContactPage from '../features/public/pages/ContactPage';
import TermsPage from '../features/public/pages/TermsPage';
import PrivacyPage from '../features/public/pages/PrivacyPage';
import ForgotPassword from '../features/auth/pages/ForgotPassword';
import ResetPassword from '../features/auth/pages/ResetPassword';
import TailorLandingPage from '../features/tailor/pages/TailorLandingPage';
import TailorPortfolio from '../features/customer/pages/TailorPortfolio';
import AdminReportsPage from '../features/admin/pages/AdminReportsPage';
import AdminMessagesPage from '../features/admin/pages/AdminMessagesPage';
import PaymentPage from '../features/payments/pages/PaymentPage';
import ReceiptPage from '../features/payments/pages/ReceiptPage';
import AdminTailorsPage from '../features/admin/pages/AdminTailorsPage';
import AdminCustomersPage from '../features/admin/pages/AdminCustomersPage';
import AdminRequestsPage from '../features/admin/pages/AdminRequestsPage';
import AdminPaymentsPage from '../features/admin/pages/AdminPaymentsPage';
import AdminDesignsPage from '../features/admin/pages/AdminDesignsPage';

import CustomerProfile from '../features/customer/pages/CustomerProfile';
import CustomerMeasurements from '../features/customer/pages/CustomerMeasurements';
import ExploreTailors from '../features/customer/pages/ExploreTailors';
import NewStitchRequest from '../features/orders/pages/NewStitchRequest';
import CustomerDashboardList from '../features/orders/pages/CustomerDashboardList';
import CustomerStitchReqDetails from '../features/orders/pages/CustomerStitchReqDetails';

export default function AppRoutes() {
    return (
        <Routes>
            
            {/* 🟢 PUBLIC & CUSTOMER WORKSPACE PORTAL SHELL */}
            <Route element={<MainLayout />}>
                {/* Guest Accessible Pages */}
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/for-tailors" element={<TailorLandingPage />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/register" element={<Navigate to="/register/customer" replace />} />
                
                {/* Guest Authentication Action Portals */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register/customer" element={<RegisterPage />} />
                <Route path="/register/tailor" element={<TailorRegister />} />
                
                
                
                {/* 💡 CUSTOMER SUB-MODULE EXPANSIONS:
                    When building additional consumer screens, nest them here to retain the main header/footer:
                    <Route path="/custom-order" element={<ProtectedRoute allowedRoles={['customer']}><OrderDressPage /></ProtectedRoute>} />
                    <Route path="/orders" element={<ProtectedRoute allowedRoles={['customer']}><CustomerOrdersPage /></ProtectedRoute>} />
                */}
            </Route>

            <Route element={<CustomerLayout />}>
                <Route 
                    path="/customer/dashboard" 
                    element={
                        <ProtectedRoute allowedRoles={['customer']}>
                            <CustomerDashboard />
                        </ProtectedRoute>
                    } 
                />
                    <Route path="/customer/measurements" element={<ProtectedRoute allowedRoles={['customer']}><CustomerMeasurements /></ProtectedRoute>} />
                    <Route path="/customer/profile" element={<ProtectedRoute allowedRoles={['customer']}><CustomerProfile /></ProtectedRoute>} />
                    <Route path="/customer/new-stitch-request" element={<ProtectedRoute allowedRoles={['customer']}><NewStitchRequest /></ProtectedRoute>} />
                    <Route path="/customer/stitch-request-details" element={<ProtectedRoute allowedRoles={['customer']}><CustomerDashboardList /></ProtectedRoute>} />
                    <Route path="/customer/stitch-request-details/:id" element={<ProtectedRoute allowedRoles={['customer']}><CustomerStitchReqDetails /></ProtectedRoute>} />
                    <Route path="/customer/designs" element={<ProtectedRoute allowedRoles={['customer']}><CustomerDesignFeed /></ProtectedRoute>} />
                    <Route path="/customer/designs/:id/customize" element={<ProtectedRoute allowedRoles={['customer']}><RequestCustomization /></ProtectedRoute>} />
                    <Route path="/customer/designs/:id" element={<ProtectedRoute allowedRoles={['customer']}><CustomerDesignDetail /></ProtectedRoute>} />
                    <Route path="/customer/cart" element={<ProtectedRoute allowedRoles={['customer']}><CustomerCart /></ProtectedRoute>} />
                    <Route path="/customer/wishlist" element={<ProtectedRoute allowedRoles={['customer']}><CustomerWishlist /></ProtectedRoute>} />
                    <Route path="/customer/design-orders" element={<ProtectedRoute allowedRoles={['customer']}><CustomerDesignOrders /></ProtectedRoute>} />
                    <Route path="/customer/pay-order/:id" element={<ProtectedRoute allowedRoles={['customer']}><PaymentPage kind="design_order" /></ProtectedRoute>} />
                    <Route path="/customer/tailors/:tailorId/reviews" element={<ProtectedRoute allowedRoles={['customer']}><TailorReviewsPage /></ProtectedRoute>} />
                    <Route path="/customer/tailors/:tailorId" element={<ProtectedRoute allowedRoles={['customer']}><TailorPortfolio /></ProtectedRoute>} />
                    <Route path="/customer/pay/:id" element={<ProtectedRoute allowedRoles={['customer']}><PaymentPage /></ProtectedRoute>} />
                    <Route path="/customer/receipt/:paymentId" element={<ProtectedRoute allowedRoles={['customer']}><ReceiptPage /></ProtectedRoute>} />
                    <Route path="/customer/explore-tailors" element={<ProtectedRoute allowedRoles={['customer']}><ExploreTailors /></ProtectedRoute>} />
            </Route>

            {/* 🔵 BUSINESS TAILOR WORKSPACE PORTAL SHELL */}
            <Route element={<TailorLayout />}>
                {/* Secured Tailor Vendor Workspace */}
                 <Route 
                    path="/tailor/dashboard" 
                    element={
                        <ProtectedRoute allowedRoles={['tailor']}>
                            <TailorDashboard />
                        </ProtectedRoute>
                    } 
                />
                
                
                
                    <Route path="/tailor/designs/:id/edit" element={<ProtectedRoute allowedRoles={['tailor']}><EditDesignPage /></ProtectedRoute>} />
                    <Route path="/tailor/upload" element={<ProtectedRoute allowedRoles={['tailor']}><UploadDesignPage /></ProtectedRoute>} />
                    <Route path="/tailor/profile" element={<ProtectedRoute allowedRoles={['tailor']}><TailorProfilePage /></ProtectedRoute>} />
                    <Route path="/tailor/portfolio" element={<ProtectedRoute allowedRoles={['tailor']}><StudioPortfolioPage /></ProtectedRoute>} />
                    <Route path="/tailor/requests" element={<ProtectedRoute allowedRoles={['tailor']}><TailorRequestsPage /></ProtectedRoute>} />
                    <Route path="/tailor/requests/:id" element={<ProtectedRoute allowedRoles={['tailor']}><TailorRequestDetailPage /></ProtectedRoute>} />
                    <Route path="/tailor/design-orders" element={<ProtectedRoute allowedRoles={['tailor']}><TailorDesignOrdersPage /></ProtectedRoute>} />
                    <Route path="/tailor/reviews" element={<ProtectedRoute allowedRoles={['tailor']}><TailorReviewsPage /></ProtectedRoute>} />
                    <Route path="/tailor/earnings" element={<ProtectedRoute allowedRoles={['tailor']}><TailorEarningsPage /></ProtectedRoute>} />
    
            </Route>


            {/* 🔴 PLATFORM CONTROL COMMAND CENTER SHELL */}
            <Route element={<AdminLayout />}>
                {/* Secured Administrative Workspace Overview */}
                <Route 
                    path="/admin/dashboard" 
                    element={
                        <ProtectedRoute allowedRoles={['admin', 'staff']}>
                            <AdminDashboardPage />
                        </ProtectedRoute>
                    } 
                />
                
                <Route path="/admin/tailors" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><AdminTailorsPage /></ProtectedRoute>} />
                <Route path="/admin/customers" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><AdminCustomersPage /></ProtectedRoute>} />
                <Route path="/admin/tailors/:id" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><AdminDetailPage kind="tailor" /></ProtectedRoute>} />
                <Route path="/admin/customers/:id" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><AdminDetailPage kind="customer" /></ProtectedRoute>} />
                <Route path="/admin/orders" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><AdminRequestsPage /></ProtectedRoute>} />
                <Route path="/admin/design-orders" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><AdminDesignOrdersPage /></ProtectedRoute>} />
                <Route path="/admin/reviews" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><AdminReviewsPage /></ProtectedRoute>} />
                <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><AdminReportsPage /></ProtectedRoute>} />
                <Route path="/admin/messages" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><AdminMessagesPage /></ProtectedRoute>} />
                <Route path="/admin/designs" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><AdminDesignsPage /></ProtectedRoute>} />
                <Route path="/admin/payments" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><AdminPaymentsPage /></ProtectedRoute>} />
                {/* Secured Vendor Verification Dashboard Table */}
                {/*
                <Route 
                    path="/admin/tailors" 
                    element={
                        <ProtectedRoute allowedRoles={['admin', 'staff']}>
                            <TailorApprovals />
                        </ProtectedRoute>
                    } 
                />
                */}
                
                {/* 💡 ADMINISTRATIVE SUB-MODULE EXPANSIONS:
                    Add global oversight metric logs or operational system configs below this line:
                    <Route path="/admin/customers" element={<ProtectedRoute allowedRoles={['admin']}><ManageCustomersPage /></ProtectedRoute>} />
                    <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><PlatformAnalytics /></ProtectedRoute>} />
                */}
            </Route>


            {/* 🟡 AUTOMATED CATCH-ALL PATTERN (Security Redirection Guard) */}
            <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
    );
}