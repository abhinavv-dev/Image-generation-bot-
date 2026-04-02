import { useState } from 'react'
import './App.css'

function App() {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState(null);
  const [error, setError] = useState(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setImageUrl(null);
    setError(null);

    let success = false;
    let attempts = 0;
    const maxAttempts = 10;

    try {
      while (!success && attempts < maxAttempts) {
        attempts++;
        const response = await fetch(
          "https://router.huggingface.co/hf-inference/models/stabilityai/stable-diffusion-xl-base-1.0",
          {
            headers: {
              Authorization: `Bearer ${import.meta.env.VITE_HUGGINGFACE_API_KEY}`,
              "Content-Type": "application/json",
            },
            method: "POST",
            body: JSON.stringify({ inputs: prompt }),
          }
        );

        if (!response.ok) {
          if (response.status === 503) {
            let waitTime = 5; // Default wait 5s
            try {
              const errData = await response.json();
              if (errData.estimated_time) waitTime = Math.ceil(errData.estimated_time);
            } catch(e) {}
            // Wait for model to load
            await new Promise(resolve => setTimeout(resolve, waitTime * 1000));
            continue; // Retry
          }

          let errorMsg = `API Error: ${response.status} ${response.statusText}`;
          try {
            const errData = await response.json();
            if (errData.error) errorMsg = errData.error;
          } catch(e) {}
          throw new Error(errorMsg);
        }

        const blob = await response.blob();
        setImageUrl(URL.createObjectURL(blob));
        success = true;
      }

      if (!success) {
        throw new Error("Generation timed out. The model took too long to load.");
      }
    } catch (err) {
      setError(err.message || 'Failed to generate image. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      {/* Ambient Background Glows */}
      <div className="ambient-glow glow-1"></div>
      <div className="ambient-glow glow-2"></div>
      <div className="ambient-glow glow-3"></div>

      <div className="main-card">
        <header className="hero-section">
          <h1 className="title">Visionary</h1>
          <p className="subtitle">Transform your words into stunning visual art</p>
        </header>

        <div className="input-group">
          <input
            type="text"
            className="text-input"
            placeholder="Describe what you want to see..."
            autoFocus
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
            disabled={loading}
          />
          <button
            className={`generate-btn ${loading ? 'generating' : ''}`}
            onClick={handleGenerate}
            disabled={loading || !prompt.trim()}
          >
            <span className="btn-text">{loading ? 'Generating...' : 'Generate'}</span>
            <div className="btn-glow"></div>
          </button>
        </div>

        <div className="display-section">
          {error && !loading && (
            <div className="error-card">
              <svg className="error-icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <div className="error-content">
                <h3>Generation Failed</h3>
                <p className="error-text">{error}</p>
              </div>
            </div>
          )}

          {!loading && !imageUrl && !error && (
            <div className="placeholder-state">
              <svg className="icon-sparkle" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              <p>Your masterpiece will appear here</p>
            </div>
          )}

          {loading && (
            <div className="skeleton-loader">
              <div className="scanner"></div>
            </div>
          )}

          {imageUrl && !loading && (
            <div className="image-wrapper">
              <img src={imageUrl} alt={prompt} className="generated-image" />
              <div className="image-overlay-glow"></div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App
