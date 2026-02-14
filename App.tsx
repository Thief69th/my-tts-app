
import React, { useState, useCallback, useRef } from 'react';
import Layout from './components/Layout';
import { Language, VoiceName, GeneratedAudio } from './types';
import { SUPPORTED_LANGUAGES, VOICE_OPTIONS } from './constants';
import { generateSpeech } from './services/geminiService';

const App: React.FC = () => {
  const [text, setText] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<Language>(Language.ENGLISH);
  const [selectedVoice, setSelectedVoice] = useState<VoiceName>(VoiceName.ZEPHYR);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<GeneratedAudio[]>([]);
  
  const audioRef = useRef<HTMLAudioElement>(null);

  const handleGenerate = async () => {
    if (!text.trim()) {
      setError('Please enter some text to generate audio.');
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const audioUrl = await generateSpeech(text, selectedLanguage, selectedVoice);
      
      const newAudio: GeneratedAudio = {
        id: crypto.randomUUID(),
        text: text.slice(0, 100) + (text.length > 100 ? '...' : ''),
        language: selectedLanguage,
        voice: selectedVoice,
        timestamp: Date.now(),
        audioUrl: audioUrl
      };

      setHistory(prev => [newAudio, ...prev]);
      
      // Auto-play the new audio
      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        audioRef.current.play();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to generate audio. Please check your API key and try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePlayFromHistory = (url: string) => {
    if (audioRef.current) {
      audioRef.current.src = url;
      audioRef.current.play();
    }
  };

  const clearHistory = () => {
    setHistory([]);
  };

  return (
    <Layout>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Input Controls */}
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
              <i className="fas fa-pencil-alt mr-2 text-indigo-500"></i>
              Text to Speech
            </h2>
            
            <div className="space-y-4">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type or paste the text you want to convert to human-like speech..."
                className="w-full h-48 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all resize-none text-slate-700"
                maxLength={5000}
              />
              <div className="flex justify-between items-center text-xs text-slate-400">
                <span>Maximum 5,000 characters per request</span>
                <span>{text.length} / 5000</span>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Language</label>
                <div className="grid grid-cols-1 gap-2">
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <button
                      key={lang.id}
                      onClick={() => setSelectedLanguage(lang.id)}
                      className={`flex items-center p-3 rounded-lg border text-sm font-medium transition-all ${
                        selectedLanguage === lang.id
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-sm'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span className="mr-3 text-lg">{lang.flag}</span>
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Voice Tone</label>
                <div className="grid grid-cols-1 gap-2">
                  {VOICE_OPTIONS.map((voice) => (
                    <button
                      key={voice.id}
                      onClick={() => setSelectedVoice(voice.id)}
                      className={`flex flex-col items-start p-3 rounded-lg border text-sm transition-all ${
                        selectedVoice === voice.id
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-sm'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span className="font-semibold">{voice.name}</span>
                      <span className="text-xs opacity-70">{voice.description}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col space-y-4">
              {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm flex items-center">
                  <i className="fas fa-exclamation-circle mr-2"></i>
                  {error}
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={isGenerating || !text.trim()}
                className={`w-full py-4 rounded-xl font-bold text-white shadow-lg transition-all flex items-center justify-center space-x-2 ${
                  isGenerating || !text.trim()
                    ? 'bg-slate-300 cursor-not-allowed shadow-none'
                    : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-200 active:scale-[0.98]'
                }`}
              >
                {isGenerating ? (
                  <>
                    <i className="fas fa-circle-notch fa-spin"></i>
                    <span>Humanizing Audio...</span>
                  </>
                ) : (
                  <>
                    <i className="fas fa-magic"></i>
                    <span>Generate Natural Audio</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Player Section */}
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
              <i className="fas fa-play-circle mr-2 text-indigo-500"></i>
              Audio Player
            </h2>
            <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 flex flex-col items-center">
              <div className="mb-4 text-slate-400 italic text-sm">
                {!history.length && !isGenerating ? 'No audio generated yet' : isGenerating ? 'Preparing your voice...' : 'Ready to play'}
              </div>
              <audio ref={audioRef} controls className="w-full h-12" />
            </div>
          </section>
        </div>

        {/* History / Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col h-full max-h-[850px]">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold text-slate-800 flex items-center">
                <i className="fas fa-history mr-2 text-indigo-500"></i>
                History
              </h2>
              {history.length > 0 && (
                <button 
                  onClick={clearHistory}
                  className="text-xs font-semibold text-slate-400 hover:text-red-500 transition-colors"
                >
                  Clear All
                </button>
              )}
            </div>

            <div className="flex-grow overflow-y-auto space-y-4 pr-1 custom-scrollbar">
              {history.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                    <i className="fas fa-clock text-2xl"></i>
                  </div>
                  <p className="text-sm text-slate-400">Your generated audios will appear here for easy access.</p>
                </div>
              ) : (
                history.map((item) => (
                  <div 
                    key={item.id} 
                    className="group bg-slate-50 p-4 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50 transition-all cursor-pointer"
                    onClick={() => handlePlayFromHistory(item.audioUrl)}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-indigo-500">
                        {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <div className="flex space-x-1">
                        <span className="text-[10px] font-bold bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-500">
                          {item.language}
                        </span>
                        <span className="text-[10px] font-bold bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-500">
                          {item.voice}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-slate-700 line-clamp-2 mb-3 font-medium">
                      {item.text}
                    </p>
                    <div className="flex items-center justify-between">
                      <button className="text-indigo-600 text-xs font-bold flex items-center hover:underline">
                        <i className="fas fa-play mr-1.5"></i> Play
                      </button>
                      <a 
                        href={item.audioUrl} 
                        download={`VoxHuman-${item.id.slice(0, 8)}.wav`}
                        className="text-slate-400 hover:text-indigo-600 p-1 transition-colors"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <i className="fas fa-download text-sm"></i>
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-6 pt-6 border-t border-slate-100">
              <div className="bg-indigo-600 rounded-xl p-4 text-white">
                <h3 className="text-sm font-bold mb-1">Human-Feel Technology</h3>
                <p className="text-[11px] opacity-80 leading-relaxed">
                  Unlike standard computer voices, VoxHuman uses neural modeling to add micro-intonations and realistic breathing patterns.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
};

export default App;
