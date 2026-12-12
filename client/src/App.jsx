import { Routes, Route } from "react-router-dom";
import "./App.css";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail";
import Dashboard from "./pages/Dashboard";
import Inbox from "./pages/Inbox";
import Settings from "./pages/Settings";
import PublicPortfolio from "./pages/PublicPortfolio";
import ResumePage from "./pages/ResumePage";
import SiteLayout from "./site/SiteLayout";
import TemplatesPage from "./site/TemplatesPage";
import ExplorePage from "./site/ExplorePage";
import ContactPage from "./site/ContactPage";
import Admin from "./pages/Admin";
import {
  FeaturesPage,
  AboutPage,
  FaqPage,
  PrivacyPage,
  TermsPage,
  NotFoundPage,
} from "./site/StaticPages";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/signup" element={<Auth mode="signup" />} />
      <Route path="/login" element={<Auth mode="login" />} />
      <Route path="/forgot" element={<ForgotPassword />} />
      <Route path="/reset" element={<ResetPassword />} />
      <Route path="/verify" element={<VerifyEmail />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/inbox" element={<Inbox />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="/preview" element={<PublicPortfolio preview />} />
      <Route path="/preview/resume" element={<ResumePage preview />} />
      <Route path="/p/:slug" element={<PublicPortfolio />} />
      <Route path="/p/:slug/resume" element={<ResumePage />} />

      <Route element={<SiteLayout />}>
        <Route path="/templates" element={<TemplatesPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;