export function playPronunciation(word: string) {
  if ('speechSynthesis' in window) {
    // Cancel any ongoing speech
    speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'en-US';
    utterance.rate = 0.8;
    utterance.volume = 0.8;
    
    // Try to use a native English voice if available
    const voices = speechSynthesis.getVoices();
    const englishVoice = voices.find(voice => 
      voice.lang.startsWith('en-') && voice.default
    );
    
    if (englishVoice) {
      utterance.voice = englishVoice;
    }
    
    speechSynthesis.speak(utterance);
  } else {
    console.warn('Speech synthesis not supported in this browser');
  }
}

// Initialize voices (some browsers need this)
if ('speechSynthesis' in window) {
  speechSynthesis.getVoices(); // This triggers voice loading in some browsers
  
  // Some browsers require user interaction before voices are loaded
  window.speechSynthesis.onvoiceschanged = () => {
    speechSynthesis.getVoices();
  };
}
