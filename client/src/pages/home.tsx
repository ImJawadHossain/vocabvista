import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import Navbar from "@/components/navbar";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { DashboardData, AuthUser } from "@shared/schema";
import { useEffect } from "react";

export default function Home() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  const { data: dashboardData, isLoading, error } = useQuery({
    queryKey: ["/api/dashboard"],
    enabled: !!user,
    retry: false,
  });

  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [error, toast]);

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          <div className="space-y-4">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-16 w-16 rounded-lg mb-4" />
                  <Skeleton className="h-6 w-16 mb-2" />
                  <Skeleton className="h-4 w-24" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">No dashboard data available</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const { stats, groupProgress, wordsForReview } = dashboardData as DashboardData;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-welcome">
            Welcome back, {(user as AuthUser)?.firstName || "Student"}! 👋
          </h1>
          <p className="text-muted-foreground">Ready to expand your vocabulary today?</p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">Words Learned</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-words-learned">
                    {stats.totalWordsLearned}
                  </p>
                </div>
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <i className="fas fa-check text-primary text-xl"></i>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">Due for Review</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-due-review">
                    {wordsForReview}
                  </p>
                </div>
                <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                  <i className="fas fa-clock text-accent text-xl"></i>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">Study Streak</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-study-streak">
                    {stats.currentStreak} days
                  </p>
                </div>
                <div className="w-12 h-12 bg-destructive/10 rounded-lg flex items-center justify-center">
                  <i className="fas fa-fire text-destructive text-xl"></i>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">Accuracy</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-accuracy">
                    {Math.round(stats.averageAccuracy || 0)}%
                  </p>
                </div>
                <div className="w-12 h-12 bg-secondary/50 rounded-lg flex items-center justify-center">
                  <i className="fas fa-chart-line text-secondary-foreground text-xl"></i>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Daily Review Section */}
        {wordsForReview > 0 && (
          <div className="bg-gradient-to-r from-accent/10 to-primary/10 border border-border rounded-xl p-6 mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-foreground mb-2">Daily Review Ready!</h2>
                <p className="text-muted-foreground">
                  You have {wordsForReview} words due for review today
                </p>
              </div>
              <Link href="/review">
                <Button data-testid="button-start-review">
                  Start Review
                  <i className="fas fa-arrow-right ml-2"></i>
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Vocabulary Groups */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold text-foreground">Vocabulary Groups</h2>
            <Link href="/admin">
              <Button variant="secondary" data-testid="button-admin-panel">
                <i className="fas fa-cog mr-2"></i>
                Admin Panel
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {groupProgress?.map((group) => (
              <Link href={`/study-sets/${group.id}`} key={group.id}>
                <Card className="hover:shadow-lg transition-all cursor-pointer" data-testid={`card-group-${group.id}`}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                        <i className="fas fa-graduation-cap text-primary text-xl"></i>
                      </div>
                      <span className="bg-accent/10 text-accent-foreground px-2 py-1 rounded-full text-xs font-medium">
                        {group.totalWords} words
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2" data-testid={`text-group-name-${group.id}`}>
                      {group.name}
                    </h3>
                    <p className="text-muted-foreground text-sm mb-4" data-testid={`text-group-description-${group.id}`}>
                      {group.description || "Vocabulary collection"}
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 flex-1">
                        <div className="w-full bg-secondary rounded-full h-2">
                          <div 
                            className="bg-primary h-2 rounded-full" 
                            style={{ width: `${group.progress}%` }}
                          ></div>
                        </div>
                        <span className="text-xs text-muted-foreground" data-testid={`text-group-progress-${group.id}`}>
                          {group.progress}%
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <Card>
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold text-foreground mb-4">Recent Activity</h2>
            <div className="space-y-4">
              {stats.lastStudyDate ? (
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                    <i className="fas fa-check text-primary text-sm"></i>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-foreground">
                      Studied vocabulary words
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(stats.lastStudyDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No recent activity. Start studying to see your progress!</p>
                  <Link href="/study-sets" className="text-primary hover:text-primary/80 text-sm font-medium mt-2 inline-block">
                    Browse vocabulary groups →
                  </Link>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
