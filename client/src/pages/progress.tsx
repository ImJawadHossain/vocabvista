import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import type { DashboardData, LearnedWordData } from "@shared/schema";
import Navbar from "@/components/navbar";
import { Trash2 } from "lucide-react";

export default function Progress() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");

  const { data: dashboardData, isLoading: dashboardLoading, error: dashboardError } = useQuery({
    queryKey: ["/api/dashboard"],
    enabled: !!user,
    retry: false,
  });

  const { data: learnedWords, isLoading: learnedLoading, error: learnedError } = useQuery({
    queryKey: ["/api/user/learned"],
    enabled: !!user,
    retry: false,
  });

  const unlearnWordMutation = useMutation({
    mutationFn: async (wordId: string) => {
      await apiRequest("DELETE", `/api/user/learn/${wordId}`);
    },
    onSuccess: () => {
      toast({
        title: "Word Removed!",
        description: "Word moved back to study sets",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user/learned"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/auth";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to remove word from learned collection",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    const error = dashboardError || learnedError;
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
  }, [dashboardError, learnedError, toast]);

  if (dashboardLoading || learnedLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between mb-8">
            <div className="space-y-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-64" />
            </div>
            <Skeleton className="h-10 w-32" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6 text-center space-y-4">
                  <Skeleton className="h-16 w-16 rounded-full mx-auto" />
                  <Skeleton className="h-8 w-16 mx-auto" />
                  <Skeleton className="h-4 w-24 mx-auto" />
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
              <p className="text-center text-muted-foreground">No progress data available</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const { stats, groupProgress } = dashboardData as DashboardData;

  // Filter learned words based on search term
  const filteredLearnedWords = (learnedWords as LearnedWordData[])?.filter((wordData) =>
    wordData.english.toLowerCase().includes(searchTerm.toLowerCase()) ||
    wordData.bangla.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Your Progress</h1>
            <p className="text-muted-foreground">Track your vocabulary learning journey</p>
          </div>
          <Link href="/">
            <Button variant="secondary" data-testid="button-back-dashboard">
              <i className="fas fa-arrow-left mr-2"></i>
              Back to Dashboard
            </Button>
          </Link>
        </div>

        {/* Progress Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-trophy text-primary text-2xl"></i>
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-2" data-testid="text-total-learned">
                  {stats.totalWordsLearned}
                </h3>
                <p className="text-muted-foreground">Words Learned</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-calendar-check text-accent text-2xl"></i>
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-2" data-testid="text-study-streak">
                  {stats.currentStreak}
                </h3>
                <p className="text-muted-foreground">Day Streak</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-secondary/50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-percent text-secondary-foreground text-2xl"></i>
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-2" data-testid="text-average-accuracy">
                  {Math.round(stats.averageAccuracy || 0)}%
                </h3>
                <p className="text-muted-foreground">Average Accuracy</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Group Progress */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold text-foreground mb-6">Progress by Group</h2>
            <div className="space-y-6">
              {groupProgress?.map((group) => (
                <div key={group.id} className="border border-border rounded-lg p-4" data-testid={`progress-group-${group.id}`}>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium text-foreground" data-testid={`text-group-name-${group.id}`}>
                      {group.name}
                    </h3>
                    <span className="text-sm text-muted-foreground" data-testid={`text-group-completion-${group.id}`}>
                      {group.learnedWords}/{group.totalWords} words
                    </span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-3 mb-2">
                    <div 
                      className="bg-primary h-3 rounded-full transition-all" 
                      style={{ width: `${group.progress}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span data-testid={`text-group-progress-${group.id}`}>{group.progress}% complete</span>
                    <Link href={`/study-sets/${group.id}`} className="text-primary hover:text-primary/80">
                      Continue studying →
                    </Link>
                  </div>
                </div>
              ))}
              {groupProgress.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">No vocabulary groups found</p>
                  <Link href="/admin">
                    <Button data-testid="button-create-groups">
                      <i className="fas fa-plus mr-2"></i>
                      Create Groups
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Learned Words Collection */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-foreground">Your Learned Words</h2>
              <div className="flex items-center space-x-2">
                <Input 
                  type="text"
                  placeholder="Search learned words..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-64"
                  data-testid="input-search-words"
                />
                <Button variant="secondary" size="icon">
                  <i className="fas fa-search"></i>
                </Button>
              </div>
            </div>

            {filteredLearnedWords.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">
                  {searchTerm ? "No words match your search" : "No learned words yet"}
                </p>
                {!searchTerm && (
                  <Link href="/">
                    <Button data-testid="button-start-learning">
                      <i className="fas fa-book mr-2"></i>
                      Start Learning
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredLearnedWords.map((wordData: any) => (
                  <div 
                    key={wordData.id} 
                    className="border border-border rounded-lg p-4 hover:bg-muted/30 transition-colors"
                    data-testid={`card-learned-word-${wordData.id}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium text-foreground" data-testid={`text-word-english-${wordData.id}`}>
                        {wordData.english}
                      </h3>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                          Learned
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => unlearnWordMutation.mutate(wordData.id)}
                          disabled={unlearnWordMutation.isPending}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10 h-6 w-6 p-0"
                          data-testid={`button-remove-${wordData.id}`}
                        >
                          <Trash2 size={12} />
                        </Button>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2" data-testid={`text-word-bangla-${wordData.id}`}>
                      {wordData.bangla}
                    </p>
                    <p className="text-xs text-muted-foreground" data-testid={`text-word-learned-date-${wordData.id}`}>
                      Learned {wordData.progress.learnedAt ? 
                        new Date(wordData.progress.learnedAt).toLocaleDateString() : 
                        'recently'
                      }
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
