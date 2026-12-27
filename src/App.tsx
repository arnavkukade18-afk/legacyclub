import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './contexts/AuthContext';
import { SiteDataProvider } from './contexts/SiteDataContext';
import { Layout } from './components/Layout';
import { Button } from './components/ui/button';
import { HomePage } from './pages/HomePage';
import { TiersPage } from './pages/TiersPage';
import { HackathonsPage } from './pages/HackathonsPage';
import { HackathonDetailPage } from './pages/HackathonDetailPage';
import { GuidePage } from './pages/GuidePage';
import { HacksPage } from './pages/HacksPage';
import { ShowcasePage } from './pages/ShowcasePage';
import { ShowcaseDetailPage } from './pages/ShowcaseDetailPage';
import { SponsorsPage } from './pages/SponsorsPage';
import { SupportPage } from './pages/SupportPage';
import { ContactPage } from './pages/ContactPage';
import { LegalPage } from './pages/LegalPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { PaymentPage } from './pages/PaymentPage';
import { VerifyCertificatePage } from './pages/VerifyCertificatePage';
import { AdminPage } from './pages/AdminPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { CoursesPage } from './pages/CoursesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { VibeCodingPage } from './pages/VibeCodingPage';
import { GamePage } from './pages/GamePage';
import { LevelTestPage } from './pages/LevelTestPage';
import { CommandPalette } from './components/CommandPalette';
import { AiAssistantProvider } from './contexts/AiAssistantContext';
import { AiAssistantWidget } from './components/AiAssistantWidget';

function NotFoundPage() {
  return (
    <div className="max-w-[720px] mx-auto px-5 sm:px-8 py-28 text-center">
      <div className="font-mono text-sm text-[#A3E635] mb-3">404</div>
      <h1 className="text-3xl sm:text-4xl font-semibold text-white">Page not found</h1>
      <p className="mt-3 text-[#94A0B4]">
        The page you requested does not exist on Legacy Club.
      </p>
      <Link to="/" className="inline-block mt-7">
        <Button>Return Home</Button>
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SiteDataProvider>
          <AiAssistantProvider>
            <BrowserRouter>
              <CommandPalette />
              <AiAssistantWidget />
              <Layout>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/tiers" element={<TiersPage />} />
                  <Route path="/hackathons" element={<HackathonsPage />} />
                  <Route path="/hackathons/:slug" element={<HackathonDetailPage />} />
                  <Route path="/leaderboard" element={<LeaderboardPage />} />
                  <Route path="/courses" element={<CoursesPage />} />
                  <Route path="/courses/:slug" element={<CourseDetailPage />} />
                  <Route path="/vibe-coding" element={<VibeCodingPage />} />
                  <Route path="/level-test" element={<LevelTestPage />} />
                  <Route path="/game" element={<GamePage />} />
                  <Route path="/guide" element={<GuidePage />} />
                  <Route path="/hacks" element={<HacksPage />} />
                  <Route path="/showcase" element={<ShowcasePage />} />
                  <Route path="/showcase/:slug" element={<ShowcaseDetailPage />} />
                  <Route path="/sponsors" element={<SponsorsPage />} />
                  <Route path="/support" element={<SupportPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/legal/terms" element={<LegalPage doc="terms" />} />
                  <Route path="/legal/privacy" element={<LegalPage doc="privacy" />} />
                  <Route path="/legal/refund" element={<LegalPage doc="refund" />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/payments/:registrationId" element={<PaymentPage />} />
                  <Route path="/verify" element={<VerifyCertificatePage />} />
                  <Route path="/verify/:code" element={<VerifyCertificatePage />} />
                  <Route path="/admin" element={<AdminPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Layout>
            </BrowserRouter>
          </AiAssistantProvider>
        </SiteDataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
