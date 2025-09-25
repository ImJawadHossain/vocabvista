import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useParams, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import Flashcard from "@/components/flashcard";
import { playPronunciation } from "@/lib/speechSynthesis";
import type { VocabularyWord } from "@shared/schema";
import Navbar from "@/components/navbar";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Settings } from "lucide-react";

export default function FlashcardStudy() {
  const { groupId, setNumber } = useParams<{ groupId: string; setNumber: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [learnedWords, setLearnedWords] = useState<Set<string>>(new Set());
  const [reverseMode, setReverseMode] = useState(false);
  const [showExample, setShowExample] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  const { data: words, isLoading, error } = useQuery({
    queryKey: [`/api/vocabulary-groups/${groupId}/sets/${setNumber}`],
    enabled: !!groupId && !!setNumber && !!user,
    retry: false,
  });

  const markAsLearnedMutation = useMutation({
    mutationFn: async (wordId: string) => {
      await apiRequest("POST", `/api/user/learn/${wordId}`);
    },
    onSuccess: (_, wordId) => {
      setLearnedWords(prev => new Set(Array.from(prev).concat(wordId)));
      toast({
        title: "Word Learned!",
        description: "Word removed from this study set",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      
      // Move to next word or go back if this was the last word
      const filteredWords = (words as VocabularyWord[])?.filter(w => !learnedWords.has(w.id) && w.id !== wordId) || [];
      if (filteredWords.length === 0) {
        // No more words in this set
        toast({
          title: "Study Set Complete!",
          description: "All words in this set have been learned.",
        });
        setLocation(`/study-sets/${groupId}`);
      } else if (currentWordIndex >= filteredWords.length) {
        // Current index is beyond the new filtered length, go to last word
        setCurrentWordIndex(filteredWords.length - 1);
        setIsFlipped(false);
      }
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
        description: "Failed to mark word as learned",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/auth";
      }, 500);
    }
  }, [error, toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 to-accent/5">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="text-center">
            <p className="text-muted-foreground">Loading study set...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!words || (words as VocabularyWord[])?.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 to-accent/5">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <p className="text-muted-foreground">No words found in this study set</p>
                <Button 
                  className="mt-4" 
                  onClick={() => setLocation(`/study-sets/${groupId}`)}
                  data-testid="button-back-sets"
                >
                  Back to Sets
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Filter out learned words from the current study session
  const filteredWords = (words as VocabularyWord[])?.filter(w => !learnedWords.has(w.id)) || [];
  
  // Check if all words are learned
  if (filteredWords.length === 0 && (words as VocabularyWord[])?.length > 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 to-accent/5">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <p className="text-xl font-semibold mb-4">🎉 Study Set Complete!</p>
                <p className="text-muted-foreground mb-4">You've learned all words in this set!</p>
                <Button 
                  className="mt-4" 
                  onClick={() => setLocation(`/study-sets/${groupId}`)}
                  data-testid="button-back-sets"
                >
                  Back to Sets
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const currentWord = filteredWords[currentWordIndex];
  const progress = ((currentWordIndex + 1) / (filteredWords.length || 1)) * 100;

  const handleNextWord = () => {
    if (currentWordIndex < filteredWords.length - 1) {
      setCurrentWordIndex(prev => prev + 1);
      setIsFlipped(false);
    } else {
      // Study session complete
      toast({
        title: "Study Session Complete!",
        description: `You've studied all ${filteredWords.length} words in this set.`,
      });
      setLocation(`/study-sets/${groupId}`);
    }
  };

  const handleMarkAsLearned = () => {
    if (currentWord) {
      markAsLearnedMutation.mutate(currentWord.id);
    }
  };

  const handlePrevWord = () => {
    if (currentWordIndex > 0) {
      setCurrentWordIndex(prev => prev - 1);
      setIsFlipped(false);
    }
  };

  const handleFlipCard = () => {
    setIsFlipped(!isFlipped);
  };

  const handlePronunciation = () => {
    if (currentWord) {
      playPronunciation(currentWord.english);
    }
  };

  const handleExitStudy = () => {
    setLocation(`/study-sets/${groupId}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-accent/5">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Study Header */}
        <div className="flex items-center justify-between mb-8">
          <Button 
            variant="secondary" 
            onClick={handleExitStudy}
            data-testid="button-exit-study"
          >
            Exit Study
          </Button>
          <div className="text-center">
            <h2 className="text-xl font-semibold text-foreground" data-testid="text-study-title">
              Study Set {setNumber}
            </h2>
            <p className="text-muted-foreground" data-testid="text-study-progress">
              Word {currentWordIndex + 1} of {filteredWords.length}
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSettings(!showSettings)}
              data-testid="button-settings"
            >
              <Settings size={16} />
            </Button>
            <div className="bg-card border border-border rounded-lg px-3 py-2">
              <span className="text-sm text-muted-foreground">Learned: </span>
              <span className="font-medium text-foreground" data-testid="text-learned-count">
                {learnedWords.size}
              </span>
            </div>
          </div>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between space-x-8">
                <div className="flex items-center space-x-3">
                  <Switch
                    id="reverse-mode"
                    checked={reverseMode}
                    onCheckedChange={setReverseMode}
                    data-testid="switch-reverse-mode"
                  />
                  <Label htmlFor="reverse-mode" className="text-sm font-medium">
                    Reverse Practice Mode
                  </Label>
                  <span className="text-xs text-muted-foreground">(Bangla → English)</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Switch
                    id="show-example"
                    checked={showExample}
                    onCheckedChange={setShowExample}
                    data-testid="switch-show-example"
                  />
                  <Label htmlFor="show-example" className="text-sm font-medium">
                    Show Example Sentence
                  </Label>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Progress Bar */}
        <div className="w-full bg-card/50 rounded-full h-2 mb-8">
          <div 
            className="bg-primary h-2 rounded-full transition-all duration-300" 
            style={{ width: `${progress}%` }}
            data-testid="progress-bar"
          ></div>
        </div>

        {/* Main Flashcard */}
        <div className="flex justify-center mb-6">
          <Flashcard
            word={currentWord}
            isFlipped={isFlipped}
            reverseMode={reverseMode}
            onFlip={handleFlipCard}
            onPronunciation={handlePronunciation}
          />
        </div>

        {/* Example Sentence */}
        {showExample && (
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="text-center">
                <span className="text-sm text-muted-foreground block mb-2">Example Sentence</span>
                <p 
                  className="text-lg text-foreground"
                  dangerouslySetInnerHTML={{
                    __html: currentWord.exampleSentence.replace(
                      new RegExp(`\\b${currentWord.english}\\b`, 'gi'),
                      `<strong class="text-primary">${currentWord.english}</strong>`
                    )
                  }}
                  data-testid="text-example-sentence"
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="flex justify-center space-x-4">
          <Button 
            variant="secondary" 
            onClick={handlePrevWord}
            disabled={currentWordIndex === 0}
            data-testid="button-back-word"
          >
            <i className="fas fa-arrow-left mr-2"></i>
            Back Word
          </Button>
          <Button 
            onClick={handleMarkAsLearned}
            disabled={markAsLearnedMutation.isPending || learnedWords.has(currentWord.id)}
            className="bg-accent hover:bg-accent/80 text-accent-foreground"
            data-testid="button-mark-learned"
          >
            <i className="fas fa-check mr-2"></i>
            {learnedWords.has(currentWord.id) ? "Learned!" : "Mark as Learned"}
          </Button>
          <Button 
            onClick={handleNextWord}
            data-testid="button-next-word"
          >
            {currentWordIndex < filteredWords.length - 1 ? "Next Word" : "Finish Set"}
          </Button>
        </div>
      </div>
    </div>
  );
}
