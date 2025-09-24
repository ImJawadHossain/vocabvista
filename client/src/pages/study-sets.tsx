import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useParams } from "wouter";
import Navbar from "@/components/navbar";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { VocabularyGroup, VocabularyWord } from "@shared/schema";
import { useEffect } from "react";

export default function StudySets() {
  const { groupId } = useParams<{ groupId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: group, isLoading: groupLoading, error: groupError } = useQuery({
    queryKey: [`/api/vocabulary-groups/${groupId}`],
    enabled: !!groupId && !!user,
    retry: false,
  });

  const { data: words, isLoading: wordsLoading, error: wordsError } = useQuery({
    queryKey: [`/api/vocabulary-groups/${groupId}/words`],
    enabled: !!groupId && !!user,
    retry: false,
  });

  useEffect(() => {
    const error = groupError || wordsError;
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
  }, [groupError, wordsError, toast]);

  if (groupLoading || wordsLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center mb-8 space-x-4">
            <Skeleton className="h-10 w-20" />
            <div className="space-y-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6 space-y-4">
                  <Skeleton className="h-6 w-16" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-2 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!group || !words) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">Group not found or no words available</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Group words by set number
  const wordsBySets = (words as VocabularyWord[])?.reduce((acc: Record<number, VocabularyWord[]>, word: VocabularyWord) => {
    if (!acc[word.setNumber]) {
      acc[word.setNumber] = [];
    }
    acc[word.setNumber].push(word);
    return acc;
  }, {});

  const sets = Object.keys(wordsBySets).map(setNum => ({
    setNumber: parseInt(setNum),
    words: wordsBySets[parseInt(setNum)],
    wordCount: wordsBySets[parseInt(setNum)].length,
  })).sort((a, b) => a.setNumber - b.setNumber);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center mb-8">
          <Link href="/">
            <Button variant="secondary" className="mr-4" data-testid="button-back-dashboard">
              <i className="fas fa-arrow-left mr-2"></i>
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-foreground" data-testid="text-group-name">
              {(group as VocabularyGroup)?.name}
            </h1>
            <p className="text-muted-foreground" data-testid="text-group-summary">
              {(words as VocabularyWord[])?.length || 0} words in {sets.length} study sets
            </p>
          </div>
        </div>

        {sets.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">No study sets available for this group.</p>
                <Link href="/admin">
                  <Button data-testid="button-add-words">
                    <i className="fas fa-plus mr-2"></i>
                    Add Words
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sets.map((set) => (
              <Link 
                href={`/flashcard-study/${groupId}/${set.setNumber}`} 
                key={set.setNumber}
              >
                <Card className="hover:shadow-lg transition-all cursor-pointer" data-testid={`card-set-${set.setNumber}`}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-foreground" data-testid={`text-set-name-${set.setNumber}`}>
                        Set {set.setNumber}
                      </h3>
                      <span className="bg-primary/10 text-primary px-2 py-1 rounded-full text-xs font-medium">
                        {set.wordCount} words
                      </span>
                    </div>
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-muted-foreground">Ready to study</span>
                        <span className="text-sm text-foreground">{set.wordCount} words</span>
                      </div>
                      <div className="w-full bg-secondary rounded-full h-2">
                        <div className="bg-primary h-2 rounded-full" style={{ width: "0%" }}></div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Click to start studying</span>
                      <i className="fas fa-arrow-right text-muted-foreground"></i>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
