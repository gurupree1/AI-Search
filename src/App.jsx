import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

const SUGGESTED_SEARCHES = [
  "Taj Mahal",
  "React JS",
  "Best places to visit in India",
];

const TRENDING_TOPICS = ["History", "Travel", "Science"];

async function fetchAiSearchResult(query) {
  const response = await fetch("/api/ai-search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.message || "The AI search service failed.");
  }

  return payload.result;
}

function SearchForm({ query, isLoading, onQueryChange, onSubmit, onClear }) {
  return (
    <form className="search-form" onSubmit={onSubmit}>
      <label htmlFor="ai-search">Ask AI Search</label>
      <div className="search-field">
        <span aria-hidden="true" className="search-icon">
          ⌕
        </span>
        <input
          id="ai-search"
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search Taj Mahal, React JS, history, travel, science..."
        />
        {query && (
          <button
            type="button"
            className="clear-button"
            onClick={onClear}
            aria-label="Clear search"
            title="Clear search"
          >
            ✕
          </button>
        )}
        <button type="submit" disabled={isLoading} className="search-button">
          {isLoading ? "Searching..." : "Search"}
        </button>
      </div>
    </form>
  );
}

function ResultCard({ result }) {
  const [copied, setCopied] = useState(false);

  if (!result) {
    return (
      <section className="empty-state" aria-label="AI search empty state">
        <div className="empty-mark">AI</div>
        <h2>Ask anything and get a structured AI answer.</h2>
        <p>
          Results appear with a summary, confidence score, key takeaways, and
          source signals so the output feels ready for a real product.
        </p>
      </section>
    );
  }

  const handleCopy = () => {
    const text = `${result.title}\n\n${result.summary}`;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <section className="result-card" aria-live="polite">
      <div className="result-header">
        <div className="result-title-section">
          <p className="eyebrow">Generated result</p>
          <h2>{result.title}</h2>
        </div>
        <div className="result-actions">
          <button
            className="action-button copy-button"
            onClick={handleCopy}
            title="Copy result"
            aria-label="Copy result to clipboard"
          >
            {copied ? "✓ Copied" : "📋 Copy"}
          </button>
          <div className="confidence">
            <span>{result.confidence}%</span>
            <span className="confidence-label">confidence</span>
          </div>
        </div>
      </div>

      <p className="summary">{result.summary}</p>

      <div className="insight-grid">
        <div className="insight-section">
          <h3>Key insights</h3>
          <ul className="insight-list">
            {result.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>

        <div className="source-section">
          <h3>Source signals</h3>
          <div className="source-list">
            {result.sources.map((source) => (
              <article key={source.name} className="source-item">
                <span className="source-name">{source.name}</span>
                <strong className="source-type">{source.type}</strong>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function LoadingPanel() {
  return (
    <section className="loading-panel" aria-live="polite" aria-busy="true">
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-line short" />
      <div className="skeleton-grid">
        <div className="skeleton box" />
        <div className="skeleton box" />
      </div>
    </section>
  );
}

function App() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const resultAreaRef = useRef(null);

  const helperText = useMemo(() => {
    if (isLoading) return "Scanning trusted signals and composing an answer...";
    if (error) return "Try a different search phrase or submit again.";
    return "Production-style AI search UI powered by Gemini.";
  }, [error, isLoading]);

  useEffect(() => {
    if (!isLoading && result) {
      resultAreaRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [isLoading, result]);

  const runSearch = async (searchTerm) => {
    if (!searchTerm.trim()) {
      setError("Enter a search question to generate an AI result.");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const nextResult = await fetchAiSearchResult(searchTerm);
      setResult(nextResult);
    } catch (searchError) {
      setResult(null);
      setError(searchError.message);
    } finally {
      setIsLoading(false);
    }
  };
  const handleSubmit = (event) => {
    event.preventDefault();
    runSearch(query);
  };

  const handleSuggestionClick = (suggestion) => {
    setQuery(suggestion);
    setError("");
    runSearch(suggestion);
  };

  const handleClear = () => {
    setQuery("");
    setResult(null);
    setError("");
  };

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">AI Search Component</p>
          <h1>Find clear answers from complex information.</h1>
          <p>
            Search any topic and get a direct AI-generated answer with useful
            facts, context, and next questions.
          </p>
        </div>

        <SearchForm
          query={query}
          isLoading={isLoading}
          onQueryChange={setQuery}
          onSubmit={handleSubmit}
          onClear={handleClear}
        />

        <p className="helper-text">{helperText}</p>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        <div className="suggestions" aria-label="Suggested searches">
          {SUGGESTED_SEARCHES.map((suggestion) => (
            <button
              type="button"
              key={suggestion}
              onClick={() => handleSuggestionClick(suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </div>
      </section>
      

      <section className="workspace">
        <aside className="status-panel" aria-label="Search context">
          <div className="status-card primary">
            <span>3.4s</span>
            average answer time
          </div>
          <div className="topic-list">
            <h2>Trending context</h2>
            {TRENDING_TOPICS.map((topic) => (
              <div className="topic-row" key={topic}>
                <span>{topic}</span>
                <strong>Live</strong>
              </div>
            ))}
          </div>
        </aside>

        <div className="result-area" ref={resultAreaRef}>
          {isLoading ? <LoadingPanel /> : <ResultCard result={result} />}
        </div>
      </section>
    </main>
  );
}

export default App;










