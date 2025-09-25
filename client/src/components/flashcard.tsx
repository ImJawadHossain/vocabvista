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
  reverseMode?: boolean;
  onFlip: () => void;
  onPronunciation: () => void;
}

export default function Flashcard({ word, isFlipped, reverseMode = false, onFlip, onPronunciation }: FlashcardProps) {
  // Determine what to show on front and back based on reverse mode
  const frontContent = reverseMode 
    ? { text: word.bangla, label: "Bangla Meaning", testId: "text-word-bangla" }
    : { text: word.english, label: "English Word", testId: "text-word-english" };
    
  const backContent = reverseMode
    ? { text: word.english, label: "English Word", testId: "text-word-english", definition: word.definition }
    : { text: word.bangla, label: "Bangla Meaning", testId: "text-word-bangla", definition: word.definition };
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
              <span className="text-sm text-muted-foreground">{frontContent.label}</span>
            </div>
            <h1 className="text-4xl font-bold text-foreground mb-6" data-testid={frontContent.testId}>
              {frontContent.text}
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
              <span className="text-sm text-muted-foreground">{backContent.label}</span>
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-4" data-testid={backContent.testId}>
              {backContent.text}
            </h2>
            <div className="text-muted-foreground text-sm mb-6" data-testid="text-word-definition">
              <strong>Definition:</strong> {backContent.definition}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
