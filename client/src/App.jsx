import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import './App.css';
import './index.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const API_BASE_URL = 'http://localhost:5001/api';

function App() {
  const [ticker, setTicker] = useState('AAPL');
  const [searchInput, setSearchInput] = useState('');
  const [infoData, setInfoData] = useState(null);
  const [historyData, setHistoryData] = useState(null);
  const [predictionData, setPredictionData] = useState(null);
  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchWatchlist = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/watchlist`);
      setWatchlist(res.data);
    } catch (err) {
      console.error("Failed to load watchlist (Is PostgreSQL running?)", err);
    }
  };

  const fetchData = async (symbol) => {
    setLoading(true);
    setError(null);
    try {
      const [infoRes, historyRes, predictRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/stock/${symbol}/info`),
        axios.get(`${API_BASE_URL}/stock/${symbol}/history`),
        axios.get(`${API_BASE_URL}/stock/${symbol}/predict`)
      ]);
      setInfoData(infoRes.data);
      setHistoryData(historyRes.data);
      setPredictionData(predictRes.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch data. Ensure Node.js and Python servers are running and the ticker is valid.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(ticker);
    fetchWatchlist();
  }, [ticker]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setTicker(searchInput.toUpperCase().trim());
      setSearchInput('');
    }
  };

  const toggleWatchlist = async () => {
      if (!infoData) return;
      const isInWatchlist = watchlist.some(item => item.ticker === infoData.ticker);
      try {
          if (isInWatchlist) {
              await axios.delete(`${API_BASE_URL}/watchlist/${infoData.ticker}`);
          } else {
              await axios.post(`${API_BASE_URL}/watchlist`, { ticker: infoData.ticker });
          }
          fetchWatchlist();
      } catch (err) {
          console.error(err);
          alert("Database error: Make sure PostgreSQL is configured properly in server/.env");
      }
  };

  const removeFromWatchlist = async (e, symbol) => {
      e.stopPropagation();
      try {
          await axios.delete(`${API_BASE_URL}/watchlist/${symbol}`);
          fetchWatchlist();
      } catch(err) {
          console.error(err);
      }
  };

  const chartData = historyData ? {
    labels: historyData.history.map(item => item.date),
    datasets: [
      {
        label: `${historyData.ticker} Price`,
        data: historyData.history.map(item => item.price),
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 2,
        tension: 0.2,
        fill: true,
        pointRadius: 0,
        pointHitRadius: 10,
      },
    ],
  } : null;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        mode: 'index',
        intersect: false,
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        titleColor: '#fff',
        bodyColor: '#fff',
        padding: 10,
        displayColors: false,
      }
    },
    interaction: {
      mode: 'nearest',
      axis: 'x',
      intersect: false
    },
    scales: {
        x: {
            grid: { display: false }
        },
        y: {
            border: { display: false },
            grid: { color: '#f1f5f9' },
            ticks: {
               callback: function(value, index, ticks) {
                   return '$' + value;
               }
            }
        }
    }
  };

  const formatNumber = (num) => {
      if (!num) return 'N/A';
      if (num >= 1e12) return (num / 1e12).toFixed(2) + 'T';
      if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
      if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
      return num.toLocaleString();
  };

  const getPriceChange = () => {
      if (!infoData || !infoData.current_price || !infoData.previousClose) return null;
      const diff = infoData.current_price - infoData.previousClose;
      const percent = (diff / infoData.previousClose) * 100;
      return {
          amount: diff,
          percent: percent,
          isPositive: diff >= 0
      };
  };

  const change = getPriceChange();
  const isInWatchlist = infoData && watchlist.some(item => item.ticker === infoData.ticker);

  return (
    <div className="app-container">
      <aside className="sidebar">
        <h2>Stock AI <span className="premium-badge">PRO</span></h2>
        <ul>
          <li className="active">Dashboard</li>
          <li>Portfolio</li>
          <li>Market News</li>
          <li>Settings</li>
        </ul>
        
        <div className="sidebar-watchlist">
            <h3>Your Watchlist</h3>
            {watchlist.length === 0 ? (
                <p className="empty-text">No stocks saved yet.</p>
            ) : (
                <ul className="watchlist-items">
                    {watchlist.map(item => (
                        <li key={item.id} onClick={() => setTicker(item.ticker)}>
                            <span>{item.ticker}</span>
                            <button className="remove-btn" onClick={(e) => removeFromWatchlist(e, item.ticker)}>×</button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
      </aside>
      
      <main className="main-content">
        <header className="header">
          <form className="search-bar" onSubmit={handleSearch}>
            <div className="search-wrapper">
                <span className="search-icon">🔍</span>
                <input 
                type="text" 
                placeholder="Search by Ticker (e.g. AAPL, TSLA, NVDA)" 
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                />
            </div>
            <button type="submit">Analyze</button>
          </form>
          <div className="user-profile">
            <div className="avatar"></div>
            <span>John Doe</span>
          </div>
        </header>
        
        <div className="dashboard">
          {loading && <div className="loading"><div className="spinner"></div><p>Running AI Models for {ticker}...</p></div>}
          {error && <div className="error">⚠️ {error}</div>}

          {!loading && !error && infoData && historyData && predictionData && (
            <div className="dashboard-content fade-in">
              <div className="company-header">
                  <div className="company-info">
                      <div className="title-row">
                          <h1>{infoData.name} <span className="ticker-badge">{infoData.ticker}</span></h1>
                          <button 
                            className={`watchlist-btn ${isInWatchlist ? 'added' : ''}`}
                            onClick={toggleWatchlist}
                          >
                            {isInWatchlist ? '★ In Watchlist' : '☆ Save to Watchlist'}
                          </button>
                      </div>
                      <p className="sector">{infoData.sector}</p>
                  </div>
                  <div className="price-info">
                      <div className="current-price">${infoData.current_price.toFixed(2)}</div>
                      {change && (
                          <div className={`price-change ${change.isPositive ? 'positive' : 'negative'}`}>
                              {change.isPositive ? '▲' : '▼'} ${Math.abs(change.amount).toFixed(2)} ({Math.abs(change.percent).toFixed(2)}%)
                          </div>
                      )}
                  </div>
              </div>

              <div className="metrics-grid">
                  <div className="metric-card">
                      <span className="metric-label">Market Cap</span>
                      <span className="metric-value">${formatNumber(infoData.market_cap)}</span>
                  </div>
                  <div className="metric-card">
                      <span className="metric-label">Volume</span>
                      <span className="metric-value">{formatNumber(infoData.volume)}</span>
                  </div>
                  <div className="metric-card">
                      <span className="metric-label">52W High</span>
                      <span className="metric-value">${infoData.fiftyTwoWeekHigh?.toFixed(2) || 'N/A'}</span>
                  </div>
                  <div className="metric-card">
                      <span className="metric-label">52W Low</span>
                      <span className="metric-value">${infoData.fiftyTwoWeekLow?.toFixed(2) || 'N/A'}</span>
                  </div>
              </div>

              <div className="charts-container">
                <div className="card chart-card">
                  <div className="card-header">
                      <h3>6-Month Historical Performance</h3>
                  </div>
                  <div className="chart-wrapper">
                      <Line options={chartOptions} data={chartData} />
                  </div>
                </div>
                
                <div className="card prediction-card">
                  <div className="card-header">
                      <h3>AI Forecast (7 Days)</h3>
                      <span className="model-badge">Linear Regression</span>
                  </div>
                  
                  {predictionData.predictions && predictionData.predictions.length > 0 && (
                      <div className="prediction-content">
                          <div className="main-prediction">
                              <p className="pred-label">Target Price ({predictionData.predictions[6].date})</p>
                              <div className={`price ${predictionData.predictions[6].predicted_price >= infoData.current_price ? 'positive' : 'negative'}`}>
                                  ${predictionData.predictions[6].predicted_price.toFixed(2)}
                              </div>
                              <div className="confidence-bar">
                                  <div className="confidence-fill" style={{width: `${(predictionData.confidence_score * 100)}%`}}></div>
                              </div>
                              <p className="confidence-text">Model Confidence: {(predictionData.confidence_score * 100).toFixed(0)}%</p>
                          </div>
                          
                          <div className="forecast-list">
                              <h4>Daily Projections</h4>
                              <ul>
                                  {predictionData.predictions.map((p, index) => (
                                      <li key={index}>
                                          <span className="date">{p.date}</span>
                                          <strong className={p.predicted_price >= infoData.current_price ? 'positive-text' : 'negative-text'}>
                                              ${p.predicted_price.toFixed(2)}
                                          </strong>
                                      </li>
                                  ))}
                              </ul>
                          </div>
                      </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
