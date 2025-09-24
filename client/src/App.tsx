import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/lib/protected-route";
import AuthPage from "@/pages/auth-page";
import Home from "@/pages/home";
import StudySets from "@/pages/study-sets";
import FlashcardStudy from "@/pages/flashcard-study";
import Review from "@/pages/review";
import Admin from "@/pages/admin";
import Progress from "@/pages/progress";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <ProtectedRoute path="/" component={Home} />
      <ProtectedRoute path="/study-sets" component={StudySets} />
      <ProtectedRoute path="/study-sets/:groupId" component={StudySets} />
      <ProtectedRoute path="/flashcard-study/:groupId/:setNumber" component={FlashcardStudy} />
      <ProtectedRoute path="/review" component={Review} />
      <ProtectedRoute path="/admin" component={Admin} />
      <ProtectedRoute path="/progress" component={Progress} />
      <Route path="/auth" component={AuthPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
