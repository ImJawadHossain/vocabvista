import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import type { AuthUser } from "@shared/schema";

export default function Navbar() {
  const { user, logoutMutation } = useAuth();

  return (
    <nav className="bg-card border-b border-border sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <Link href="/">
              <div className="flex items-center space-x-2 cursor-pointer" data-testid="link-home">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <i className="fas fa-book text-primary-foreground text-lg"></i>
                </div>
                <span className="text-xl font-bold text-foreground">VocabBuilder</span>
              </div>
            </Link>
          </div>
          
          <div className="hidden md:flex items-center space-x-6">
            <Link href="/">
              <a className="text-muted-foreground hover:text-foreground transition-colors" data-testid="link-dashboard">
                Dashboard
              </a>
            </Link>
            <Link href="/review">
              <a className="text-muted-foreground hover:text-foreground transition-colors" data-testid="link-review">
                Review
              </a>
            </Link>
            <Link href="/progress">
              <a className="text-muted-foreground hover:text-foreground transition-colors" data-testid="link-progress">
                Progress
              </a>
            </Link>
            {(user as any)?.isAdmin && (
              <Link href="/admin">
                <a className="text-muted-foreground hover:text-foreground transition-colors" data-testid="link-admin">
                  Admin
                </a>
              </Link>
            )}
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-accent/10 px-3 py-1 rounded-full">
              <i className="fas fa-fire text-accent text-sm"></i>
              <span className="text-sm font-medium text-accent-foreground" data-testid="text-streak">
                Streak
              </span>
            </div>
            <Button 
              variant="secondary"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              data-testid="button-logout"
            >
              <i className="fas fa-user-circle mr-2"></i>
              <span>{(user as AuthUser)?.firstName || "User"}</span>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}
