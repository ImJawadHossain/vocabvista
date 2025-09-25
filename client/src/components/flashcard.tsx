import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface FlashcardProps {
  word: {
    id: string;
    english: string;
    bangla: string;
    definition: string;
  };
  isFlipped: boolean;
  onFlip: () => void;
  onPronunciation: () => void;
}

export default function Flashcard({ word, isFlipped, onFlip, onPronunciation }: FlashcardProps) {
  return (
    <div className="flip-card w-full max-w-lg" data-testid="flashcard">
      <div className={`flip-card-inner ${isFlipped ? 'flipped' : ''}`}>
        {/* Front of Card */}
        <Card className="flip-card-front shadow-xl cursor-pointer" onClick={onFlip}>
          <CardContent className="p-8 text-center h-full flex flex-col justify-center">
            <div className="mb-4">
              <span className="text-sm text-muted-foreground">English Word</span>
            </div>
            <h1 className="text-4xl font-bold text-foreground mb-6" data-testid="text-word-english">
              {word.english}
            </h1>
            <Button 
              variant="secondary" 
              onClick={(e) => {
                e.stopPropagation(); // Prevent card flip when clicking pronunciation
                onPronunciation();
              }}
              data-testid="button-pronunciation"
            >
              <i className="fas fa-volume-up mr-2"></i>
              Pronunciation
            </Button>
          </CardContent>
        </Card>

        {/* Back of Card */}
        <Card className="flip-card-back shadow-xl cursor-pointer" onClick={onFlip}>
          <CardContent className="p-8 text-center h-full flex flex-col justify-center">
            <div className="mb-4">
              <span className="text-sm text-muted-foreground">Bangla Meaning</span>
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-4" data-testid="text-word-bangla">
              {word.bangla}
            </h2>
            <div className="text-muted-foreground text-sm mb-6" data-testid="text-word-definition">
              <strong>Definition:</strong> {word.definition}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
