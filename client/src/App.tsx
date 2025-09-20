import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/components/language-provider";
import { AuthProvider } from "@/hooks/use-auth";
import Landing from "@/pages/landing";
import Home from "@/pages/home";

import Category from "@/pages/category";
import Admin from "@/pages/admin";
import Profile from "@/pages/profile";
import ProfileSettings from "@/pages/profile-settings";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/category/:slug" component={Category} />

      <Route path="/profile" component={Profile} />
      <Route path="/profile/settings" component={ProfileSettings} />
      <Route path="/admin" component={Admin} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <LanguageProvider>
          <AuthProvider>
            <Toaster />
            <Router />
          </AuthProvider>
        </LanguageProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
