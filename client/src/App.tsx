import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, Redirect } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { useFi8Auth } from "./contexts/AuthContext";
import MarketingPage from "./pages/MarketingPage";
import LoginPage from "./pages/LoginPage";
import MemberDashboard from "./pages/MemberDashboard";
import PartnerDashboard from "./pages/PartnerDashboard";
import SuperadminDeck from "./pages/SuperadminDeck";
import CampaignStudio from "./pages/CampaignStudio";
import BulkImport from "./pages/BulkImport";

// Protected route wrapper
function ProtectedRoute({ component: Component, allowedRoles }: { component: React.ComponentType; allowedRoles?: string[] }) {
  const { user } = useFi8Auth();
  if (!user) return <Redirect to="/login" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Redirect to="/login" />;
  return <Component />;
}

function Router() {
  return (
    <Switch>
      {/* Public */}
      <Route path="/" component={MarketingPage} />
      <Route path="/login" component={LoginPage} />

      {/* Member Portal */}
      <Route path="/member">
        {() => <ProtectedRoute component={MemberDashboard} allowedRoles={["member", "partner_admin", "developer"]} />}
      </Route>

      {/* Partner Admin Dashboard */}
      <Route path="/dashboard">
        {() => <ProtectedRoute component={PartnerDashboard} allowedRoles={["partner_admin", "developer"]} />}
      </Route>
      <Route path="/dashboard/:tab">
        {() => <ProtectedRoute component={PartnerDashboard} allowedRoles={["partner_admin", "developer"]} />}
      </Route>

      {/* Superadmin */}
      <Route path="/superadmin">
        {() => <ProtectedRoute component={SuperadminDeck} allowedRoles={["developer"]} />}
      </Route>

      {/* Campaign Studio */}
      <Route path="/campaigns">
        {() => <ProtectedRoute component={CampaignStudio} allowedRoles={["partner_admin", "developer"]} />}
      </Route>

      {/* Bulk Import */}
      <Route path="/bulk-import">
        {() => <ProtectedRoute component={BulkImport} allowedRoles={["partner_admin", "developer"]} />}
      </Route>

      {/* 404 */}
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster position="top-right" />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
