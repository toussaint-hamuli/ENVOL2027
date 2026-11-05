
import { Switch, Route, Router } from "wouter";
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
import EspaceOuvrier from "./EspaceOuvrier";

import { lazy, Suspense } from "react";

const AdminPage = lazy(() => import("@/pages/admin"));
import NotFound from "@/pages/not-found";
import ScanPage from "@/pages/scan";
import InscriptionPage from "@/pages/inscription";
import ChefPage from "@/pages/chef";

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
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />

        <Router hook={useHashLocation}>
          <Switch>
            <Route path="/admin">
              {() => (
                <Suspense
                  fallback={
                    <div className="min-h-screen bg-nuit" />
                  }
                >
                  <AdminPage />
                </Suspense>
              )}
            </Route>

            <Route
              path="/ouvrier"
              component={EspaceOuvrier}
            />

            <Route path="/scan" component={ScanPage} />
            <Route path="/inscription" component={InscriptionPage} />
            <Route path="/chef" component={ChefPage} />
            <Route component={PublicRoutes} />
          </Switch>
        </Router>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
