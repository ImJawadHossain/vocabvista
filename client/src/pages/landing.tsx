import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-accent/5 flex items-center justify-center px-4">
      <Card className="max-w-md w-full">
        <CardContent className="pt-8 pb-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-book text-primary-foreground text-2xl"></i>
            </div>
            <h1 className="text-3xl font-bold text-foreground">VocabBuilder</h1>
            <p className="text-muted-foreground mt-2">Build your English vocabulary with Bangla support</p>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4">
              <div className="flex items-center space-x-3 p-4 bg-primary/5 rounded-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <i className="fas fa-graduation-cap text-primary text-sm"></i>
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Interactive Flashcards</p>
                  <p className="text-xs text-muted-foreground">Learn with English-Bangla flashcards</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 p-4 bg-accent/5 rounded-lg">
                <div className="w-8 h-8 bg-accent/10 rounded-full flex items-center justify-center">
                  <i className="fas fa-clock text-accent text-sm"></i>
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Spaced Repetition</p>
                  <p className="text-xs text-muted-foreground">Scientific review intervals</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 p-4 bg-secondary/20 rounded-lg">
                <div className="w-8 h-8 bg-secondary/30 rounded-full flex items-center justify-center">
                  <i className="fas fa-volume-up text-secondary-foreground text-sm"></i>
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Pronunciation</p>
                  <p className="text-xs text-muted-foreground">Audio pronunciation for every word</p>
                </div>
              </div>
            </div>

            <Button 
              className="w-full" 
              onClick={() => window.location.href = "/api/login"}
              data-testid="button-login"
            >
              Get Started
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
