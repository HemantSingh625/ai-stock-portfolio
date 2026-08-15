require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'stock_portfolio',
  password: process.env.DB_PASSWORD || 'password',
  port: process.env.DB_PORT || 5432,
});

// Proxy to Python Service
const PYTHON_SERVICE_URL = 'http://127.0.0.1:8000';

app.get('/api/stock/:ticker/info', async (req, res) => {
    try {
        const response = await axios.get(`${PYTHON_SERVICE_URL}/api/stock/${req.params.ticker}/info`);
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch info from Python service" });
    }
});

app.get('/api/stock/:ticker/history', async (req, res) => {
    try {
        const response = await axios.get(`${PYTHON_SERVICE_URL}/api/stock/${req.params.ticker}/history`);
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch history from Python service" });
    }
});

app.get('/api/stock/:ticker/predict', async (req, res) => {
    try {
        const response = await axios.get(`${PYTHON_SERVICE_URL}/api/stock/${req.params.ticker}/predict`);
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch prediction from Python service" });
    }
});

// Watchlist CRUD Endpoints (PostgreSQL)

// Get all watchlist items
app.get('/api/watchlist', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM watchlist ORDER BY added_at DESC');
        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: "Database error while fetching watchlist." });
    }
});

// Add a stock to watchlist
app.post('/api/watchlist', async (req, res) => {
    const { ticker } = req.body;
    if (!ticker) return res.status(400).json({ error: "Ticker is required." });
    
    try {
        const result = await pool.query(
            'INSERT INTO watchlist (ticker) VALUES ($1) ON CONFLICT (ticker) DO NOTHING RETURNING *',
            [ticker.toUpperCase()]
        );
        res.json(result.rows[0] || { message: "Already in watchlist" });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: "Database error while adding to watchlist." });
    }
});

// Remove a stock from watchlist
app.delete('/api/watchlist/:ticker', async (req, res) => {
    try {
        await pool.query('DELETE FROM watchlist WHERE ticker = $1', [req.params.ticker.toUpperCase()]);
        res.json({ message: "Successfully removed from watchlist." });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: "Database error while removing from watchlist." });
    }
});

app.listen(PORT, () => {
    console.log(`Node Server running on port ${PORT}`);
});
