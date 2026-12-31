import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { UpdateGate } from "@/components/UpdateGate";
import { WhatsNewLoader } from "@/components/WhatsNewLoader";
import WhatsNewAdminPage from "./pages/WhatsNewAdminPage.tsx";
import { TooltipProvider } from "@/components/ui/tooltip";

import { usePresence } from "@/hooks/usePresence";
import { useEffect } from "react";
import { FootballBackground } from "@/components/FootballBackground";
import { SeasonalTheme } from "@/components/SeasonalTheme";
import { RouteMetadata } from "@/components/RouteMetadata";
import { AskBen } from "@/components/AskBen";

import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { RoleGate } from "@/components/RoleGate";
import Index from "./pages/Index.tsx";
import ShopPage from "./pages/Shop.tsx";
import ShopCheckoutPage from "./pages/ShopCheckoutPage.tsx";
import ShopCompletePage from "./pages/ShopCompletePage.tsx";
import NicuChristmasPage from "./pages/NicuChristmasPage";
import TeamsPage from "./pages/TeamsPage.tsx";
import WhatsOnPage from "./pages/WhatsOnPage.tsx";
import NewsPage from "./pages/NewsPage.tsx";
import NewsArticlePage from "./pages/NewsArticlePage.tsx";
import NewsEditorPage from "./pages/NewsEditorPage.tsx";
import EventsPage from "./pages/EventsPage.tsx";
import GalleryPage from "./pages/GalleryPage.tsx";
import GalleryAdminPage from "./pages/GalleryAdminPage.tsx";
import ClubDocumentsPage from "./pages/ClubDocumentsPage.tsx";
import SponsorsPage from "./pages/SponsorsPage.tsx";
import ClubInfoPage from "./pages/ClubInfoPage.tsx";
import ContactPage from "./pages/ContactPage.tsx";
import SafeguardingPage from "./pages/SafeguardingPage.tsx";
import PlayerRegistrationPage from "./pages/PlayerRegistrationPage.tsx";
import RafflePage from "./pages/RafflePage.tsx";
import RaffleAdminPage from "./pages/RaffleAdminPage.tsx";
import TournamentPage from "./pages/TournamentPage.tsx";
import TournamentAdminPage from "./pages/TournamentAdminPage.tsx";
import TeamProfilePage from "./pages/TeamProfilePage.tsx";
import TournamentTeamSheetPage from "./pages/TournamentTeamSheetPage.tsx";

import POTMPage from "./pages/POTMPage.tsx";
import CalendarPage from "./pages/CalendarPage.tsx";
import PlayerHubPage from "./pages/PlayerHubPage.tsx";
import CoachPanelPage from "./pages/CoachPanelPage.tsx";
import AuthPage from "./pages/AuthPage.tsx";
import ResultsPage from "./pages/ResultsPage.tsx";
import POTMDemoPage from "./pages/POTMDemoPage.tsx";
import HubPage from "./pages/HubPage.tsx";
import InstallPage from "./pages/InstallPage.tsx";
import DashboardPage from "./pages/DashboardPage.tsx";
import AdminPlayerProfilePage from "./pages/AdminPlayerProfilePage.tsx";
import MyProfilePage from "./pages/MyProfilePage.tsx";
import KitPage from "./pages/KitPage.tsx";
import ParentHomePage from "./pages/ParentHomePage.tsx";
import BulkDocumentUploadPage from "./pages/BulkDocumentUploadPage.tsx";
import SafeguardingReportsPage from "./pages/SafeguardingReportsPage.tsx";
import PafcTvPage from "./pages/PafcTvPage.tsx";
import ResetPasswordPage from "./pages/ResetPasswordPage.tsx";
import MeetingsPage from "./pages/MeetingsPage.tsx";
import PlayerShowcaseDemo from "./pages/PlayerShowcaseDemo.tsx";
import WildcatsPage from "./pages/WildcatsPage.tsx";
import PresentationPage from "./pages/PresentationPage.tsx";
import PresentationAdminPage from "./pages/PresentationAdminPage.tsx";
import PlayerRegistrationAdminPage from "./pages/PlayerRegistrationAdminPage.tsx";
import PresentationAwardsAdminPage from "./pages/PresentationAwardsAdminPage.tsx";

import PhotoClaimPage from "./pages/PhotoClaimPage.tsx";
import PitchBookingsPage from "./pages/PitchBookingsPage.tsx";
import PitchBookingsAdminPage from "./pages/PitchBookingsAdminPage.tsx";
import LineupRevealPage from "./pages/LineupRevealPage.tsx";
import TacticsRevealPage from "./pages/TacticsRevealPage.tsx";
import NotFound from "./pages/NotFound.tsx";
import ScenarioHomeworkPage from "./pages/ScenarioHomeworkPage";

const queryClient = new QueryClient();

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PlayerHubRedirect() {
  return <Navigate to="/hub?tab=player" replace />;
}

/** Keeps query params (e.g. ?section=orders) when redirecting legacy routes. */
function RedirectWithQuery({ to }: { to: string }) {
  const { search } = useLocation();
  const normalised = search.replace(/([?&])tab=/, "$1section=");
  return <Navigate to={`${to}${normalised}`} replace />;
}

function ForcePasswordChangeGate() {
  const { mustChangePassword, user } = useAuth();
  const location = useLocation();
  if (user && mustChangePassword && location.pathname !== "/reset-password") {
    return <Navigate to="/reset-password?forced=1" replace />;
  }
  return null;
}

function AppContent() {
  usePresence();
  return (
    <BrowserRouter>
      <RouteMetadata />
      <ScrollToTop />
      <ForcePasswordChangeGate />
      
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/shop" element={<ShopPage />} />
        <Route path="/shop/checkout" element={<ShopCheckoutPage />} />
        <Route path="/shop/complete" element={<ShopCompletePage />} />
        <Route path="/nicu-christmas" element={<NicuChristmasPage />} />
        <Route path="/teams" element={<TeamsPage />} />
        <Route path="/teams/:teamSlug" element={<TeamsPage />} />
        <Route path="/whats-on" element={<WhatsOnPage />} />
        <Route path="/news" element={<NewsPage />} />
        <Route path="/news/editor" element={<RoleGate requiredRole="news_editor"><NewsEditorPage /></RoleGate>} />
        <Route path="/news/editor/:id" element={<RoleGate requiredRole="news_editor"><NewsEditorPage /></RoleGate>} />
        <Route path="/news/:slug" element={<NewsArticlePage />} />
        <Route path="/events" element={<CalendarPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/gallery-admin" element={<GalleryAdminPage />} />
        <Route path="/club-documents" element={<RoleGate requiredRole="player"><ClubDocumentsPage /></RoleGate>} />
        <Route path="/sponsors" element={<SponsorsPage />} />
        <Route path="/club-info" element={<ClubInfoPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/safeguarding" element={<SafeguardingPage />} />
        <Route path="/register" element={<PlayerRegistrationPage />} />
        <Route path="/player-hub" element={<PlayerHubRedirect />} />
        <Route path="/raffle" element={<RafflePage />} />
        <Route path="/raffle-admin" element={<RoleGate requiredRole="admin"><RaffleAdminPage /></RoleGate>} />

        <Route path="/pafc-tv" element={<PafcTvPage />} />
        <Route path="/tournament" element={<TournamentPage />} />
        <Route path="/tournament-admin" element={<TournamentAdminPage />} />
        <Route path="/tournament/team-sheet" element={<TournamentTeamSheetPage />} />
        <Route path="/tournament/team/:teamId" element={<TeamProfilePage />} />
        <Route path="/photos/claim" element={<PhotoClaimPage />} />
        
        <Route path="/player-of-the-match" element={<POTMPage />} />
        <Route path="/calendar" element={<RedirectWithQuery to="/events" />} />
        <Route path="/coach-panel" element={<RedirectWithQuery to="/dashboard" />} />
        <Route path="/results" element={<ResultsPage />} />
        <Route path="/potm-demo" element={<POTMDemoPage />} />
        <Route path="/hub" element={<HubPage />} />
        <Route path="/homework/scenarios" element={<RoleGate requiredRole="authenticated"><ScenarioHomeworkPage /></RoleGate>} />
        <Route path="/install" element={<InstallPage />} />
        <Route path="/dashboard" element={<RoleGate requiredRole="coach"><DashboardPage /></RoleGate>} />
        <Route path="/admin" element={<RedirectWithQuery to="/dashboard" />} />
        <Route path="/admin/player/:userId" element={<RoleGate requiredRole="admin"><AdminPlayerProfilePage /></RoleGate>} />
        <Route path="/admin/bulk-documents" element={<RoleGate requiredRole="admin"><BulkDocumentUploadPage /></RoleGate>} />
        <Route path="/admin/safeguarding-reports" element={<SafeguardingReportsPage />} />
        <Route path="/my-profile" element={<RoleGate requiredRole="authenticated"><MyProfilePage /></RoleGate>} />
        <Route path="/kit" element={<RoleGate requiredRole="authenticated"><KitPage /></RoleGate>} />
        <Route path="/parent-home" element={<RoleGate requiredRole="authenticated"><ParentHomePage /></RoleGate>} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/meetings" element={<RoleGate requiredRole="player"><MeetingsPage /></RoleGate>} />
        <Route path="/player-showcase-demo" element={<PlayerShowcaseDemo />} />
        <Route path="/wildcats" element={<WildcatsPage />} />
        <Route path="/presentation" element={<PresentationPage />} />
        <Route path="/presentation-admin" element={<PresentationAdminPage />} />
        <Route path="/admin/player-registrations" element={<RoleGate requiredRole="admin"><PlayerRegistrationAdminPage /></RoleGate>} />
        <Route path="/presentation-awards-admin" element={<RoleGate requiredRole="admin"><PresentationAwardsAdminPage /></RoleGate>} />
        <Route path="/whats-new-admin" element={<RoleGate requiredRole="admin"><WhatsNewAdminPage /></RoleGate>} />
        <Route path="/pitch-bookings" element={<PitchBookingsPage />} />
        <Route path="/pitch-bookings-admin" element={<PitchBookingsAdminPage />} />
        <Route path="/lineup-reveal/:id" element={<RoleGate requiredRole="authenticated"><LineupRevealPage /></RoleGate>} />
        <Route path="/tactics-reveal/:id" element={<RoleGate requiredRole="coach"><TacticsRevealPage /></RoleGate>} />
        <Route path="*" element={<NotFound />} />

      </Routes>
      <AskBen />
    </BrowserRouter>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <FootballBackground />
        <SeasonalTheme />
        <Toaster />
        <Sonner />
        <AppContent />
        <UpdateGate />
        <WhatsNewLoader />
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
