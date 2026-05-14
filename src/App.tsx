import { useState, useRef, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { UploadCloud, FileAudio, Settings2, Key, Check, Loader2, Download, Copy, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { generateSrt, SrtWord } from "@/lib/srt";

// Common languages for ElevenLabs
const LANGUAGES = [
  { value: "auto", label: "Auto-detect" },
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "it", label: "Italian" },
  { value: "pt", label: "Portuguese" },
  { value: "nl", label: "Dutch" },
  { value: "ja", label: "Japanese" },
  { value: "ko", label: "Korean" },
  { value: "zh", label: "Chinese" },
  { value: "ar", label: "Arabic" },
  { value: "ru", label: "Russian" },
  { value: "hi", label: "Hindi" },
  { value: "tr", label: "Turkish" },
  { value: "pl", label: "Polish" },
  { value: "sv", label: "Swedish" },
  { value: "no", label: "Norwegian" },
  { value: "da", label: "Danish" },
  { value: "fi", label: "Finnish" },
];

interface TranscriptionResponse {
  text: string;
  words: SrtWord[];
  language_code: string;
  language_probability: number;
}

export default function App() {
  const [apiKey, setApiKey] = useState("");
  const [isKeySaved, setIsKeySaved] = useState(false);
  const [showKey, setShowKey] = useState(false);
  
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  
  const [language, setLanguage] = useState("auto");
  const [granularity, setGranularity] = useState("word");
  const [diarize, setDiarize] = useState(false);
  const [numSpeakers, setNumSpeakers] = useState("2");

  const [isTranscribing, setIsTranscribing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  
  const [result, setResult] = useState<TranscriptionResponse | null>(null);
  const [srtContent, setSrtContent] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const progressInterval = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Add dark class to html
    document.documentElement.classList.add('dark');
    
    const savedKey = localStorage.getItem("scribeai_elevenlabs_key");
    if (savedKey) {
      setApiKey(savedKey);
      setIsKeySaved(true);
    }
  }, []);

  const handleSaveKey = () => {
    if (!apiKey.trim()) {
      toast.error("Please enter an API key");
      return;
    }
    localStorage.setItem("scribeai_elevenlabs_key", apiKey.trim());
    setIsKeySaved(true);
    toast.success("API key saved securely to local storage");
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      setFile(droppedFile);
      setResult(null);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setResult(null);
    }
  };

  const startFakeProgress = (fileSize: number) => {
    // Estimate ~1MB/s
    const estimatedSeconds = Math.max(10, Math.min(300, fileSize / (1024 * 1024)));
    let currentProgress = 0;
    
    setProgress(0);
    setProgressText("Uploading to ElevenLabs...");
    
    progressInterval.current = setInterval(() => {
      currentProgress += (100 / estimatedSeconds) / 2; // update every 500ms
      
      if (currentProgress < 30) {
        setProgressText("Uploading...");
      } else if (currentProgress < 60) {
        setProgressText("Processing audio...");
      } else if (currentProgress < 90) {
        setProgressText("Transcribing...");
      } else if (currentProgress < 99) {
        setProgressText("Finalizing...");
      }
      
      if (currentProgress >= 99) {
        currentProgress = 99;
      }
      setProgress(currentProgress);
    }, 500);
  };

  const stopFakeProgress = () => {
    if (progressInterval.current) {
      clearInterval(progressInterval.current);
    }
    setProgress(100);
    setProgressText("Done");
  };

  const handleTranscribe = async () => {
    if (!file) return;
    if (!isKeySaved || !apiKey) {
      toast.error("Please save your ElevenLabs API key first");
      return;
    }

    setIsTranscribing(true);
    setResult(null);
    startFakeProgress(file.size);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('model_id', 'scribe_v2');
      if (language !== 'auto') {
        formData.append('language_code', language);
      }
      formData.append('timestamps_granularity', granularity);
      formData.append('diarize', String(diarize));
      if (diarize) {
        formData.append('num_speakers', String(numSpeakers));
      }

      const response = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey
        },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: "Unknown error" }));
        throw new Error(errorData.detail?.message || errorData.detail || "Transcription failed");
      }

      const data: TranscriptionResponse = await response.json();
      setResult(data);
      
      const srt = generateSrt(data.words, diarize);
      setSrtContent(srt);
      
      toast.success("Transcription complete!");
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Failed to transcribe audio");
      setProgress(0);
    } finally {
      stopFakeProgress();
      setIsTranscribing(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const downloadSrt = () => {
    if (!srtContent) return;
    const blob = new Blob([srtContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${file?.name.replace(/\.[^/.]+$/, "") || "transcript"}.srt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary selection:text-primary-foreground font-sans flex flex-col">
      <header className="border-b border-border/40 bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-primary-foreground">
              <Play size={18} className="fill-current" />
            </div>
            <h1 className="font-bold text-xl tracking-tight">ScribeAI</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative group">
              <div className="flex items-center gap-2 bg-muted/50 rounded-md px-3 py-1.5 border border-border/50 transition-colors group-hover:border-border">
                <Key size={14} className="text-muted-foreground" />
                <Input 
                  type={showKey ? "text" : "password"} 
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value);
                    setIsKeySaved(false);
                  }}
                  placeholder="ElevenLabs API Key"
                  className="h-6 w-48 border-0 bg-transparent focus-visible:ring-0 px-1 py-0 text-sm"
                />
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-6 w-6 text-muted-foreground"
                  onClick={() => setShowKey(!showKey)}
                >
                  {showKey ? "Hide" : "Show"}
                </Button>
                {isKeySaved ? (
                  <Check size={14} className="text-green-500 ml-1" />
                ) : (
                  <Button size="sm" variant="secondary" className="h-6 text-xs px-2" onClick={handleSaveKey}>
                    Save
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8 max-w-5xl flex flex-col gap-8">
        
        <div className="grid md:grid-cols-3 gap-6">
          {/* Main Workspace */}
          <div className="md:col-span-2 space-y-6">
            <Card className="border-border/50 shadow-sm bg-card/50">
              <CardHeader>
                <CardTitle className="text-lg font-medium">Input Media</CardTitle>
                <CardDescription>Upload audio or video for transcription</CardDescription>
              </CardHeader>
              <CardContent>
                <div 
                  className={`border-2 border-dashed rounded-lg p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200
                    ${isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-border/80 hover:bg-muted/30'}
                    ${file ? 'border-primary/30 bg-primary/5' : ''}
                  `}
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleFileDrop}
                  onClick={() => !file && fileInputRef.current?.click()}
                >
                  <input 
                    type="file" 
                    className="hidden" 
                    ref={fileInputRef} 
                    onChange={handleFileSelect}
                    accept="audio/*,video/*"
                  />
                  
                  {file ? (
                    <div className="space-y-4 w-full max-w-md">
                      <div className="flex items-center justify-between bg-background p-4 rounded-md border border-border/50">
                        <div className="flex items-center gap-3 overflow-hidden">
                          <div className="p-2 bg-primary/10 text-primary rounded">
                            <FileAudio size={20} />
                          </div>
                          <div className="text-left overflow-hidden">
                            <p className="text-sm font-medium truncate">{file.name}</p>
                            <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setFile(null); setResult(null); }}>
                          Clear
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="p-4 bg-muted rounded-full mb-4">
                        <UploadCloud size={32} className="text-muted-foreground" />
                      </div>
                      <h3 className="font-medium text-lg mb-1">Drag and drop your file here</h3>
                      <p className="text-sm text-muted-foreground mb-4">or click to browse from your computer</p>
                      <p className="text-xs text-muted-foreground max-w-xs">
                        Supports MP3, MP4, WAV, M4A, FLAC, OGG, WebM, AVI, MOV, MKV, AAC, WMA
                      </p>
                    </>
                  )}
                </div>

                {isTranscribing && (
                  <div className="mt-6 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{progressText}</span>
                      <span className="font-medium">{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>
                )}

                <div className="mt-6">
                  <Button 
                    className="w-full h-12 text-base font-medium transition-all" 
                    disabled={!file || !isKeySaved || isTranscribing}
                    onClick={handleTranscribe}
                  >
                    {isTranscribing ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Transcribing...
                      </>
                    ) : (
                      "Transcribe Media"
                    )}
                  </Button>
                  {!isKeySaved && (
                    <p className="text-center text-xs text-destructive mt-2">API key is required</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Settings Panel */}
          <div className="space-y-6">
            <Card className="border-border/50 shadow-sm bg-card/50">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-medium flex items-center gap-2">
                  <Settings2 size={18} className="text-muted-foreground" />
                  Transcription Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="language" className="text-sm font-medium">Language</Label>
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger id="language">
                      <SelectValue placeholder="Select Language" />
                    </SelectTrigger>
                    <SelectContent>
                      {LANGUAGES.map(lang => (
                        <SelectItem key={lang.value} value={lang.value}>
                          {lang.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="granularity" className="text-sm font-medium">Timestamp Granularity</Label>
                  <Select value={granularity} onValueChange={setGranularity}>
                    <SelectTrigger id="granularity">
                      <SelectValue placeholder="Select Granularity" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="word">Word-level</SelectItem>
                      <SelectItem value="character">Character-level</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="pt-2 border-t border-border/50">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="diarize" className="text-sm font-medium">Speaker Detection</Label>
                      <p className="text-xs text-muted-foreground">Identify different speakers</p>
                    </div>
                    <Switch id="diarize" checked={diarize} onCheckedChange={setDiarize} />
                  </div>
                </div>

                {diarize && (
                  <div className="space-y-2 animate-in slide-in-from-top-2 opacity-100 fade-in duration-200">
                    <Label htmlFor="numSpeakers" className="text-sm font-medium">Number of Speakers (Max)</Label>
                    <Input 
                      id="numSpeakers" 
                      type="number" 
                      min="2" 
                      max="10" 
                      value={numSpeakers} 
                      onChange={(e) => setNumSpeakers(e.target.value)} 
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Results Section */}
        {result && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-2xl font-bold mb-4">Transcription Results</h2>
            
            <div className="flex gap-4 mb-6">
              <div className="bg-card border border-border/50 px-4 py-3 rounded-lg flex-1">
                <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-semibold">Word Count</p>
                <p className="text-2xl font-light">{result.words.filter(w => w.type === 'word').length}</p>
              </div>
              <div className="bg-card border border-border/50 px-4 py-3 rounded-lg flex-1">
                <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-semibold">Language</p>
                <p className="text-2xl font-light">{result.language_code.toUpperCase()} <span className="text-sm text-muted-foreground opacity-50">({Math.round(result.language_probability * 100)}%)</span></p>
              </div>
              {diarize && (
                <div className="bg-card border border-border/50 px-4 py-3 rounded-lg flex-1">
                  <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-semibold">Speakers Detected</p>
                  <p className="text-2xl font-light">{new Set(result.words.map(w => w.speaker_id).filter(Boolean)).size}</p>
                </div>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Transcript */}
              <Card className="border-border/50 shadow-sm bg-card/50 flex flex-col">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-lg font-medium">Raw Transcript</CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => copyToClipboard(result.text)} className="h-8">
                    <Copy size={14} className="mr-2" />
                    Copy
                  </Button>
                </CardHeader>
                <CardContent className="flex-1 p-0 relative">
                  <div className="absolute inset-0 p-6 overflow-auto">
                    <div className="prose prose-invert max-w-none">
                      {diarize ? (
                        <div className="space-y-4">
                          {(() => {
                            let blocks = [];
                            let currentSpeaker = result.words[0]?.speaker_id;
                            let currentText = "";
                            
                            result.words.forEach(w => {
                              if (w.type !== 'word') return;
                              if (w.speaker_id !== currentSpeaker && currentText) {
                                blocks.push({ speaker: currentSpeaker, text: currentText.trim() });
                                currentSpeaker = w.speaker_id;
                                currentText = "";
                              }
                              currentText += " " + w.text;
                            });
                            if (currentText) blocks.push({ speaker: currentSpeaker, text: currentText.trim() });
                            
                            return blocks.map((b, i) => (
                              <div key={i} className="text-sm">
                                <span className="font-semibold text-primary block mb-1">[{b.speaker || 'Unknown Speaker'}]</span>
                                <span className="text-foreground/90 leading-relaxed">{b.text}</span>
                              </div>
                            ));
                          })()}
                        </div>
                      ) : (
                        <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">{result.text}</p>
                      )}
                    </div>
                  </div>
                  <div className="h-[400px]"></div>
                </CardContent>
              </Card>

              {/* SRT */}
              <Card className="border-border/50 shadow-sm bg-card/50 flex flex-col">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-lg font-medium">SRT Output</CardTitle>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => copyToClipboard(srtContent)} className="h-8">
                      <Copy size={14} />
                    </Button>
                    <Button variant="secondary" size="sm" onClick={downloadSrt} className="h-8">
                      <Download size={14} className="mr-2" />
                      Save .srt
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 p-0 relative">
                  <div className="absolute inset-0 p-6 overflow-auto bg-black/40">
                    <pre className="text-xs font-mono text-muted-foreground whitespace-pre-wrap">
                      {srtContent}
                    </pre>
                  </div>
                  <div className="h-[400px]"></div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
