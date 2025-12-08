// src/components/CompanyNews.tsx
import React, { useEffect, useState } from "react";

interface NewsItem {
  symbol: string;
  publishedDate: string;
  publisher: string;
  title: string;
  image: string;
  site: string;
  text: string;
  url: string;
}

interface SentimentData {
  label: 'positive' | 'negative' | 'neutral';
  score: number; // Confidence score 0-1
}

interface CompanyNewsProps {
  symbol: string;
}

const CompanyNews: React.FC<CompanyNewsProps> = ({ symbol }) => {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [sentiments, setSentiments] = useState<Map<number, SentimentData>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [visibleCount, setVisibleCount] = useState(3);

  // Enhanced keyword-based sentiment analysis
  const analyzeSentiment = (title: string, text: string): SentimentData => {
    // Combine title and text for analysis
    const fullText = `${title} ${text}`.toLowerCase();
    
    // Comprehensive financial sentiment keywords
    const positiveIndicators = {
      strong: ['beat', 'beats', 'exceed', 'exceeds', 'surpass', 'outperform', 'outperforms'],
      growth: ['growth', 'grow', 'growing', 'expansion', 'increase', 'increased', 'rising', 'surge', 'soar', 'jump'],
      profit: ['profit', 'profitable', 'earnings', 'revenue', 'income', 'gains', 'return'],
      market: ['bullish', 'buy', 'upgrade', 'upgraded', 'upside', 'breakout', 'rally', 'recover'],
      innovation: ['innovation', 'innovative', 'breakthrough', 'revolutionary', 'cutting-edge', 'leading'],
      performance: ['record', 'high', 'strong', 'solid', 'robust', 'positive', 'success', 'successful'],
      deals: ['partnership', 'acquisition', 'deal', 'contract', 'agreement', 'expand', 'launch']
    };
    
    const negativeIndicators = {
      weak: ['miss', 'misses', 'missed', 'below', 'under', 'underperform', 'weak', 'weakness'],
      decline: ['decline', 'declining', 'decrease', 'decreased', 'drop', 'dropping', 'fall', 'falling', 'plunge'],
      loss: ['loss', 'losses', 'deficit', 'debt', 'writedown', 'impairment', 'charge'],
      market: ['bearish', 'sell', 'downgrade', 'downgraded', 'downside', 'crash', 'correction'],
      problems: ['lawsuit', 'investigation', 'probe', 'scandal', 'fraud', 'violation', 'penalty'],
      performance: ['low', 'poor', 'negative', 'concern', 'concerns', 'worried', 'fear', 'risk'],
      operations: ['layoff', 'layoffs', 'cut', 'cuts', 'restructuring', 'bankruptcy', 'shutdown']
    };
    
    // Count weighted scores
    let positiveScore = 0;
    let negativeScore = 0;
    let matchCount = 0;
    
    // Check positive indicators with weights
    Object.entries(positiveIndicators).forEach(([category, words]) => {
      words.forEach(word => {
        const regex = new RegExp(`\\b${word}\\b`, 'gi');
        const matches = fullText.match(regex);
        if (matches) {
          const weight = category === 'strong' || category === 'profit' ? 2 : 1;
          positiveScore += matches.length * weight;
          matchCount += matches.length;
        }
      });
    });
    
    // Check negative indicators with weights
    Object.entries(negativeIndicators).forEach(([category, words]) => {
      words.forEach(word => {
        const regex = new RegExp(`\\b${word}\\b`, 'gi');
        const matches = fullText.match(regex);
        if (matches) {
          const weight = category === 'weak' || category === 'loss' ? 2 : 1;
          negativeScore += matches.length * weight;
          matchCount += matches.length;
        }
      });
    });
    
    // Check for intensity modifiers
    const intensifiers = ['very', 'extremely', 'highly', 'significantly', 'substantially'];
    const diminishers = ['slightly', 'somewhat', 'marginally', 'barely'];
    
    intensifiers.forEach(word => {
      if (fullText.includes(word)) {
        if (positiveScore > negativeScore) positiveScore *= 1.2;
        else if (negativeScore > positiveScore) negativeScore *= 1.2;
      }
    });
    
    diminishers.forEach(word => {
      if (fullText.includes(word)) {
        if (positiveScore > negativeScore) positiveScore *= 0.8;
        else if (negativeScore > positiveScore) negativeScore *= 0.8;
      }
    });
    
    // Calculate final sentiment
    const totalScore = positiveScore + negativeScore;
    
    if (totalScore === 0) {
      return { label: 'neutral', score: 0.5 };
    }
    
    const sentimentRatio = (positiveScore - negativeScore) / totalScore;
    const confidence = Math.min(0.95, 0.5 + (matchCount * 0.05)); // Higher match count = higher confidence
    
    if (sentimentRatio > 0.3) {
      return { label: 'positive', score: confidence };
    } else if (sentimentRatio < -0.3) {
      return { label: 'negative', score: confidence };
    } else {
      return { label: 'neutral', score: Math.max(0.4, confidence - 0.1) };
    }
  };

  useEffect(() => {
    const fetchNews = async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `${import.meta.env.VITE_PROXY_API_BASE_URL}/companyNews/${symbol}`
        );
        if (!res.ok) {
          throw new Error(`Failed to fetch news: ${res.status}`);
        }
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setNews(data);
          
          // Analyze sentiment for each news item
          const sentimentMap = new Map<number, SentimentData>();
          data.forEach((item: NewsItem, index: number) => {
            const sentiment = analyzeSentiment(item.title, item.text);
            sentimentMap.set(index, sentiment);
          });
          setSentiments(sentimentMap);
        } else {
          setError("No news found for this company.");
        }
      } catch (err) {
        setError("Failed to fetch news data.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, [symbol]);

  // Helper to truncate text
  const truncateText = (text: string, limit: number): string => {
    if (text.length <= limit) return text;
    return text.substring(0, limit) + "...";
  };

  // Get sentiment badge style
  const getSentimentStyle = (sentiment: SentimentData | undefined) => {
    if (!sentiment) return { color: '#666', icon: '•', text: 'Unknown' };
    
    switch (sentiment.label) {
      case 'positive':
        return { 
          color: 'rgba(34, 197, 94, 1)', 
          bgColor: 'rgba(34, 197, 94, 0.1)',
          icon: '↑', 
          text: 'Positive' 
        };
      case 'negative':
        return { 
          color: 'rgba(239, 68, 68, 1)', 
          bgColor: 'rgba(239, 68, 68, 0.1)',
          icon: '↓', 
          text: 'Negative' 
        };
      default:
        return { 
          color: 'rgba(156, 163, 175, 1)', 
          bgColor: 'rgba(156, 163, 175, 0.1)',
          icon: '→', 
          text: 'Neutral' 
        };
    }
  };

  if (loading) {
    return <div style={{ color: "white" }}>Loading news...</div>;
  }

  if (error) {
    return <div style={{ color: "white" }}>{error}</div>;
  }

  if (news.length === 0) {
    return null;
  }

  // Slice news based on the visible count
  const displayedNews = news.slice(0, visibleCount);
  
  // Calculate sentiment overview
  const sentimentCounts = {
    positive: Array.from(sentiments.values()).filter(s => s.label === 'positive').length,
    neutral: Array.from(sentiments.values()).filter(s => s.label === 'neutral').length,
    negative: Array.from(sentiments.values()).filter(s => s.label === 'negative').length
  };

  // Calculate overall market sentiment
  const getOverallSentiment = () => {
    const total = sentimentCounts.positive + sentimentCounts.negative + sentimentCounts.neutral;
    if (total === 0) return 'Neutral';
    
    const positiveRatio = sentimentCounts.positive / total;
    const negativeRatio = sentimentCounts.negative / total;
    
    if (positiveRatio > 0.5) return 'Bullish';
    if (negativeRatio > 0.5) return 'Bearish';
    if (positiveRatio > negativeRatio) return 'Slightly Bullish';
    if (negativeRatio > positiveRatio) return 'Slightly Bearish';
    return 'Mixed';
  };

  return (
    <div style={{ color: "white", marginTop: "1rem", paddingTop: "1rem" }}>
      <h2 style={{ fontSize: "1.8rem", marginBottom: "1rem" }}>News</h2>
      
      <hr style={{ marginBottom: "1.5rem", borderColor: "rgba(255,255,255,0.2)" }} />

      <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem", fontSize: "0.95rem" }}>
        {displayedNews.map((item, index) => {
          const sentiment = sentiments.get(index);
          const sentimentStyle = getSentimentStyle(sentiment);
          
          return (
            <div
              key={index}
              style={{
                display: "flex",
                gap: "1.4rem",
                padding: "1rem",
                borderRadius: "6px",
                transition: "background-color 0.2s",
                cursor: "pointer",
                position: "relative",
              }}
              onMouseEnter={(e) =>
                ((e.currentTarget as HTMLDivElement).style.backgroundColor = "#333")
              }
              onMouseLeave={(e) =>
                ((e.currentTarget as HTMLDivElement).style.backgroundColor = "transparent")
              }
            >
              {item.image && (
                <img
                  src={item.image}
                  alt={item.title}
                  style={{
                    width: "120px",
                    height: "120px",
                    objectFit: "cover",
                    borderRadius: "6px",
                  }}
                />
              )}
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "0.5rem" }}>
                  <p style={{ margin: 0, color: "#999", fontSize: "0.8rem" }}>
                    {item.publisher} •{" "}
                    {new Date(item.publishedDate).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                  
                  {sentiment && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        padding: '0.15rem 0.5rem',
                        borderRadius: '12px',
                        fontSize: '0.75rem',
                        fontWeight: 'bold',
                        color: sentimentStyle.color,
                        backgroundColor: sentimentStyle.bgColor,
                        border: `1px solid ${sentimentStyle.color}`,
                      }}
                      title={`Confidence: ${Math.round(sentiment.score * 100)}%`}
                    >
                      <span style={{ fontSize: '0.9rem' }}>{sentimentStyle.icon}</span>
                      {sentimentStyle.text}
                    </span>
                  )}
                </div>
                
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    textDecoration: "none",
                    color: "white",
                    fontWeight: "bold",
                    fontSize: "1rem",
                    display: "inline-block",
                    margin: "0.2rem 0",
                  }}
                >
                  {item.title}
                </a>
                <p style={{ margin: "0.7rem 0 0" }}>
                  {truncateText(item.text, 200)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sentiment Overview */}
      {sentiments.size > 0 && (
        <div style={{
          marginTop: "1.5rem",
          padding: "1rem",
          borderRadius: "8px",
          backgroundColor: "rgba(255, 255, 255, 0.05)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
        }}>
          <h3 style={{ fontSize: "1rem", marginBottom: "0.5rem", color: "rgba(204, 247, 89, 1)" }}>
            Sentiment Analysis • {getOverallSentiment()}
          </h3>
          <div style={{ display: "flex", gap: "2rem", fontSize: "0.9rem" }}>
            <div>
              <span style={{ color: "rgba(34, 197, 94, 1)" }}>
                <span style={{ fontSize: "1.2rem", fontWeight: "bold" }}>{sentimentCounts.positive}</span> Positive
              </span>
            </div>
            <div>
              <span style={{ color: "rgba(156, 163, 175, 1)" }}>
                <span style={{ fontSize: "1.2rem", fontWeight: "bold" }}>{sentimentCounts.neutral}</span> Neutral
              </span>
            </div>
            <div>
              <span style={{ color: "rgba(239, 68, 68, 1)" }}>
                <span style={{ fontSize: "1.2rem", fontWeight: "bold" }}>{sentimentCounts.negative}</span> Negative
              </span>
            </div>
          </div>
          
          {/* Visual sentiment bar */}
          <div style={{ 
            marginTop: "1rem",
            height: "8px",
            borderRadius: "4px",
            backgroundColor: "rgba(255, 255, 255, 0.1)",
            display: "flex",
            overflow: "hidden"
          }}>
            {sentimentCounts.positive > 0 && (
              <div style={{
                width: `${(sentimentCounts.positive / sentiments.size) * 100}%`,
                backgroundColor: "rgba(34, 197, 94, 1)",
                transition: "width 0.3s"
              }} />
            )}
            {sentimentCounts.neutral > 0 && (
              <div style={{
                width: `${(sentimentCounts.neutral / sentiments.size) * 100}%`,
                backgroundColor: "rgba(156, 163, 175, 1)",
                transition: "width 0.3s"
              }} />
            )}
            {sentimentCounts.negative > 0 && (
              <div style={{
                width: `${(sentimentCounts.negative / sentiments.size) * 100}%`,
                backgroundColor: "rgba(239, 68, 68, 1)",
                transition: "width 0.3s"
              }} />
            )}
          </div>
        </div>
      )}

      {visibleCount < news.length && (
        <button
          onClick={() => setVisibleCount(prev => prev + 5)}
          style={{
            marginTop: "2rem",
            marginBottom: "1rem",
            backgroundColor: "transparent",
            border: "1px solid rgba(204, 247, 89, 1)",
            color: "rgba(204, 247, 89, 1)",
            padding: "0.5rem 1.2rem",
            marginLeft: "50%",
            transform: "translateX(-50%)",
            borderRadius: "999px",
            cursor: "pointer",
            fontWeight: "bold",
            transition: "all 0.2s"
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = "rgba(204, 247, 89, 0.1)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "transparent";
          }}
        >
          Show More
        </button>
      )}
    </div>
  );
};

export default CompanyNews;