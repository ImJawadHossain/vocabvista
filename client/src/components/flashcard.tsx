import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Volume2 } from "lucide-react";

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
    <div className={`flip-card w-full max-w-lg ${isFlipped ? 'flipped' : ''}`} data-testid="flashcard">
      <div className="flip-card-inner">
        {/* Front of Card */}
        <Card className="flip-card-front shadow-xl cursor-pointer relative" onClick={onFlip}>
          {/* Mic icon at top right */}
          <div 
            className="absolute top-4 right-4 w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center cursor-pointer hover:bg-primary/20 transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              onPronunciation();
            }}
            data-testid="button-pronunciation"
          >
            <Volume2 size={16} className="text-primary" />
          </div>
          <CardContent className="p-8 text-center h-full flex flex-col justify-center">
            <div className="mb-4">
              <span className="text-sm text-muted-foreground">English Word</span>
            </div>
            <h1 className="text-4xl font-bold text-foreground mb-6" data-testid="text-word-english">
              {word.english}
            </h1>
          </CardContent>
        </Card>

        {/* Back of Card */}
        <Card className="flip-card-back shadow-xl cursor-pointer relative" onClick={onFlip}>
          {/* Mic icon at top right */}
          <div 
            className="absolute top-4 right-4 w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center cursor-pointer hover:bg-primary/20 transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              onPronunciation();
            }}
            data-testid="button-pronunciation"
          >
            <Volume2 size={16} className="text-primary" />
          </div>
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
