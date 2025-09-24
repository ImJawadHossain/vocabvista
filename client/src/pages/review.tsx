import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { playPronunciation } from "@/lib/speechSynthesis";
import { calculateNextReviewDate } from "@/lib/srs";
import type { ReviewWordData } from "@shared/schema";
import Navbar from "@/components/navbar";

export default function Review() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [correctAnswers, setCorrectAnswers] = useState(0);

  const { data: reviewWords, isLoading, error } = useQuery({
    queryKey: ["/api/user/review"],
    enabled: !!user,
    retry: false,
  });

  const updateProgressMutation = useMutation({
    mutationFn: async (data: { wordId: string; correct: boolean }) => {
      const nextReviewDate = calculateNextReviewDate(data.correct, 1); // Start with level 1
      
      await apiRequest("POST", "/api/user/progress", {
        wordId: data.wordId,
        reviewLevel: data.correct ? 1 : 0,
        nextReviewDate: nextReviewDate.toISOString(),
        correctAnswers: data.correct ? 1 : 0,
        incorrectAnswers: data.correct ? 0 : 1,
        lastReviewedAt: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/review"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update progress",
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
        window.location.href = "/api/login";
      }, 500);
    }
  }, [error, toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-accent/5 to-primary/5">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="text-center">
            <p className="text-muted-foreground">Loading review words...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!reviewWords || (reviewWords as ReviewWordData[])?.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-accent/5 to-primary/5">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-check text-primary text-2xl"></i>
                </div>
                <h2 className="text-xl font-semibold text-foreground mb-2">All caught up!</h2>
                <p className="text-muted-foreground mb-4">No words are due for review right now.</p>
                <Button onClick={() => setLocation("/")} data-testid="button-back-home">
                  Back to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const currentWord = (reviewWords as ReviewWordData[])[currentWordIndex];
  const progress = ((currentWordIndex + 1) / ((reviewWords as ReviewWordData[])?.length || 1)) * 100;

  // Generate answer options (current word + 3 random incorrect options)
  const generateOptions = () => {
    const correctAnswer = currentWord.bangla;
    const incorrectOptions = [
      "ভয়ানক, খারাপ",
      "সাধারণ, স্বাভাবিক", 
      "ছোট, ক্ষুদ্র",
      "বড়, বিশাল",
      "দ্রুত, তাড়াতাড়ি",
      "ধীর, আস্তে"
    ].filter(option => option !== correctAnswer);
    
    const options = [correctAnswer, ...incorrectOptions.slice(0, 3)];
    return options.sort(() => Math.random() - 0.5); // Shuffle
  };

  const options = generateOptions();

  const handleAnswerSelect = (answer: string) => {
    setSelectedAnswer(answer);
  };

  const handleSubmitAnswer = () => {
    if (!selectedAnswer) return;
    
    const isCorrect = selectedAnswer === currentWord.bangla;
    setShowResult(true);
    
    if (isCorrect) {
      setCorrectAnswers(prev => prev + 1);
    }

    updateProgressMutation.mutate({
      wordId: currentWord.id,
      correct: isCorrect,
    });

    // Auto advance after 2 seconds
    setTimeout(() => {
      handleNextWord();
    }, 2000);
  };

  const handleNextWord = () => {
    if (currentWordIndex < ((reviewWords as ReviewWordData[])?.length || 1) - 1) {
      setCurrentWordIndex(prev => prev + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    } else {
      // Review session complete
      const accuracy = Math.round((correctAnswers / ((reviewWords as ReviewWordData[])?.length || 1)) * 100);
      toast({
        title: "Review Complete!",
        description: `You completed ${(reviewWords as ReviewWordData[])?.length || 0} words with ${accuracy}% accuracy.`,
      });
      setLocation("/");
    }
  };

  const handleExitReview = () => {
    setLocation("/");
  };

  const handlePlayPronunciation = () => {
    playPronunciation(currentWord.english);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-accent/5 to-primary/5">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Review Header */}
        <div className="flex items-center justify-between mb-8">
          <Button 
            variant="secondary" 
            onClick={handleExitReview}
            data-testid="button-exit-review"
          >
            <i className="fas fa-times mr-2"></i>
            Exit Review
          </Button>
          <div className="text-center">
            <h2 className="text-xl font-semibold text-foreground">Daily Review Session</h2>
            <p className="text-muted-foreground" data-testid="text-review-progress">
              Word {currentWordIndex + 1} of {(reviewWords as ReviewWordData[])?.length || 0}
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="bg-card border border-border rounded-lg px-3 py-2">
              <span className="text-sm text-muted-foreground">Accuracy: </span>
              <span className="font-medium text-foreground" data-testid="text-review-accuracy">
                {currentWordIndex > 0 ? Math.round((correctAnswers / currentWordIndex) * 100) : 0}%
              </span>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-card/50 rounded-full h-2 mb-8">
          <div 
            className="bg-accent h-2 rounded-full transition-all duration-300" 
            style={{ width: `${progress}%` }}
            data-testid="progress-bar"
          ></div>
        </div>

        {/* Review Question */}
        <Card className="mb-6">
          <CardContent className="p-8 text-center">
            <div className="mb-4">
              <span className="text-sm text-muted-foreground">What does this word mean?</span>
            </div>
            <h1 className="text-4xl font-bold text-foreground mb-6" data-testid="text-review-word">
              {currentWord.english}
            </h1>
            <Button 
              variant="secondary" 
              onClick={handlePlayPronunciation}
              className="mb-6"
              data-testid="button-pronunciation"
            >
              <i className="fas fa-volume-up mr-2"></i>
              Listen
            </Button>
          </CardContent>
        </Card>

        {/* Answer Options */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {options.map((option, index) => {
            const isSelected = selectedAnswer === option;
            const isCorrect = option === currentWord.bangla;
            const isIncorrect = showResult && isSelected && !isCorrect;
            const shouldHighlight = showResult && isCorrect;
            
            return (
              <Button
                key={index}
                variant="outline"
                className={`p-6 h-auto text-left justify-between transition-all ${
                  isSelected && !showResult ? 'bg-primary/20 border-primary' : ''
                } ${shouldHighlight ? 'bg-primary/20 border-primary' : ''} ${
                  isIncorrect ? 'bg-destructive/20 border-destructive' : ''
                }`}
                onClick={() => !showResult && handleAnswerSelect(option)}
                disabled={showResult}
                data-testid={`button-answer-${index}`}
              >
                <span className="text-lg text-foreground">{option}</span>
                <span className="text-muted-foreground text-sm">
                  {String.fromCharCode(65 + index)}
                </span>
              </Button>
            );
          })}
        </div>

        {/* Review Actions */}
        <div className="flex justify-center space-x-4">
          {!showResult ? (
            <Button 
              onClick={handleSubmitAnswer}
              disabled={!selectedAnswer || updateProgressMutation.isPending}
              data-testid="button-submit-answer"
            >
              Submit Answer
              <i className="fas fa-arrow-right ml-2"></i>
            </Button>
          ) : (
            <div className="text-center">
              <p className={`text-lg font-medium mb-4 ${
                selectedAnswer === currentWord.bangla ? 'text-primary' : 'text-destructive'
              }`}>
                {selectedAnswer === currentWord.bangla ? '✓ Correct!' : '✗ Incorrect'}
              </p>
              {selectedAnswer !== currentWord.bangla && (
                <p className="text-sm text-muted-foreground mb-4">
                  Correct answer: {currentWord.bangla}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
