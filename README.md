# AI-Powered Stock Portfolio Dashboard 🚀

A full-stack, microservices-based web application that provides real-time stock analysis, historical data tracking, and AI-powered price forecasting using Machine Learning.

This project is built to demonstrate modern full-stack development, integrating a **React** frontend, a **Node.js (Express)** API Gateway, and a **Python (FastAPI)** data science microservice powered by **PostgreSQL**.

## 🏗 Architecture & Tech Stack

- **Frontend**: React, Vite, Chart.js, Vanilla CSS (Custom Design System)
- **Backend (API Gateway)**: Node.js, Express.js
- **Database**: PostgreSQL, `pg` (Node Postgres)
- **Data Science Microservice**: Python, FastAPI, `yfinance`, `scikit-learn`, `pandas`, `numpy`

### Data Flow
1. **User** searches for a stock ticker (e.g., AAPL) on the React Dashboard.
2. **React** makes a REST API request to the **Node.js** proxy server.
3. **Node.js** routes the request to the **Python FastAPI** microservice.
4. **Python** fetches real-time financial data via `yfinance` and runs a Linear Regression model via `scikit-learn` to predict future prices.
5. The result is sent back through Node.js to the frontend for visualization.
6. **User** can save stocks to their Watchlist, which is stored securely in **PostgreSQL**.

## ✨ Features
- **Live Stock Data**: Fetches real market cap, volume, and 52-week highs/lows.
- **Machine Learning Forecasts**: Uses Scikit-Learn to train a Linear Regression model on 60 days of historical data to predict a 7-day future target price.
- **PostgreSQL Watchlist**: Persistent storage allowing users to save their favorite stocks to a personal watchlist.
- **Responsive Premium UI**: A highly polished, responsive dashboard with custom CSS and interactive Chart.js graphs.

---

## 🛠 Setup Instructions

### Prerequisites
- Node.js (v18+)
- Python (v3.10+)
- PostgreSQL (Installed and running locally)

### 1. Database Setup
Ensure PostgreSQL is running. Create a `.env` file in the `server` directory:
```env
PORT=5001
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=postgres
```
Run the database initialization script:
```bash
cd server
node init-db.js
```

### 2. Run the Node.js Server
```bash
cd server
npm install
node server.js
```

### 3. Run the Python Data Microservice
Open a new terminal:
```bash
cd python-service
python -m venv venv
# Activate venv:
# Windows: .\venv\Scripts\activate
# Mac/Linux: source venv/bin/activate
pip install fastapi uvicorn yfinance scikit-learn pandas numpy
uvicorn main:app --reload --port 8000
```

### 4. Run the React Frontend
Open a new terminal:
```bash
cd client
npm install
npm run dev
```

Visit `http://localhost:5173/` in your browser!

---

## 👨‍💻 Developed By
[Your Name] - Full Stack Developer
