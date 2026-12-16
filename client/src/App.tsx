import { Switch, Route, Router } from "wouter";
import ChefPage from "./pages/chef";
import { useHashLocation } from "wouter/use-hash-location";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/Layout";
import Home from "@/pages/home";
import ActivitesPage from "@/pages/activites";
import AnnoncesPage from "@/pages/annonces";
import SuggestionsPage from "@/pages/suggestions";
import AProposPage from "@/pages/apropos";
import ParticiperPage from "@/pages/participer";
import ParticiperActivitePage from "@/pages/participer-activite";
import ParticiperAnnoncePage from "@/pages/participer-annonce";
import MesBilletsPage from "@/pages/mes-billets";
import OuvrierPage from "@/pages/ouvrier";
import AdminLoginPage from "@/pages/admin-login";
import ScanPage from "@/pages/scan";
import { lazy, Suspense, useState } from "react";
const AdminPage = lazy(() => import("@/pages/admin"));
import NotFound from "@/pages/not-found";
import AddToHomeScreen from "@/components/AddToHomeScreen";
import SplashScreen from "@/components/SplashScreen";

function PublicRoutes() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/activites" component={ActivitesPage} />
        <Route path="/annonces" component={AnnoncesPage} />
        <Route path="/suggestions" component={SuggestionsPage} />
        <Route path="/a-propos" component={AProposPage} />
        <Route path="/participer" component={ParticiperPage} />
        <Route path="/participer-activite/:id" component={ParticiperActivitePage} />
        <Route path="/participer-annonce/:id" component={ParticiperAnnoncePage} />
        <Route path="/mes-billets" component={MesBilletsPage} />
        <Route path="/ouvrier" component={OuvrierPage} />
        <Route path="/scan" component={ScanPage} />
        <Route path="/chef" component={ChefPage} />
        <Route path="/admin-login" component={AdminLoginPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  const [showSplash, setShowSplash] = useState(
    () => !sessionStorage.getItem("envol_splash_vu")
  );

  function fermerSplash() {
    sessionStorage.setItem("envol_splash_vu", "1");
    setShowSplash(false);
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        {showSplash && <SplashScreen onDone={fermerSplash} />}
        <AddToHomeScreen />
        <Router hook={useHashLocation}>
          <Switch>
            <Route path="/admin">{() => <Suspense fallback={<div className="min-h-screen bg-nuit" />}><AdminPage /></Suspense>}</Route>
            <Route component={PublicRoutes} />
          </Switch>
        </Router>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
