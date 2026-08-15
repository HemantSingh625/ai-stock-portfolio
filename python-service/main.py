from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timedelta
import yfinance as yf
import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Python Stock Data Service is running with yfinance."}

@app.get("/api/stock/{ticker}/info")
def get_stock_info(ticker: str):
    """
    Returns company metadata using yfinance.
    """
    try:
        stock = yf.Ticker(ticker)
        info = stock.info
        
        # Check if it's a valid ticker
        if "shortName" not in info and "longName" not in info:
             raise HTTPException(status_code=404, detail="Ticker not found")
             
        return {
            "ticker": ticker.upper(),
            "name": info.get("shortName") or info.get("longName") or ticker.upper(),
            "sector": info.get("sector", "N/A"),
            "current_price": info.get("currentPrice") or info.get("regularMarketPrice", 0),
            "market_cap": info.get("marketCap", 0),
            "volume": info.get("volume", 0),
            "fiftyTwoWeekHigh": info.get("fiftyTwoWeekHigh", 0),
            "fiftyTwoWeekLow": info.get("fiftyTwoWeekLow", 0),
            "previousClose": info.get("previousClose", 0)
        }
    except Exception as e:
        raise HTTPException(status_code=404, detail=f"Error fetching info: {str(e)}")

@app.get("/api/stock/{ticker}/history")
def get_stock_history(ticker: str):
    """
    Returns the last 6 months of historical data.
    """
    try:
        stock = yf.Ticker(ticker)
        hist = stock.history(period="6mo")
        
        if hist.empty:
            raise HTTPException(status_code=404, detail="No historical data found")
            
        data = []
        for date, row in hist.iterrows():
            data.append({
                "date": date.strftime("%Y-%m-%d"),
                "price": round(row["Close"], 2)
            })
            
        return {"ticker": ticker.upper(), "history": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/stock/{ticker}/predict")
def predict_stock_price(ticker: str):
    """
    Returns AI prediction for the next 7 days using Linear Regression.
    """
    try:
        stock = yf.Ticker(ticker)
        # Get last 60 days of data to train the model
        hist = stock.history(period="60d")
        
        if len(hist) < 10:
             raise HTTPException(status_code=400, detail="Not enough data to predict")
             
        # Prepare data for Scikit-learn
        hist['Days'] = np.arange(len(hist))
        X = hist[['Days']]
        y = hist['Close']
        
        model = LinearRegression()
        model.fit(X, y)
        
        # Predict the next 7 days
        last_day = hist['Days'].iloc[-1]
        future_days = np.array([[last_day + i] for i in range(1, 8)])
        # suppress sklearn warning by predicting with a DataFrame with column names
        future_df = pd.DataFrame(future_days, columns=['Days'])
        predictions = model.predict(future_df)
        
        # Calculate a pseudo confidence score based on R-squared
        r_sq = model.score(X, y)
        confidence = max(0.1, min(0.99, r_sq)) # Bound between 10% and 99%
        
        last_date = hist.index[-1]
        pred_data = []
        current_date = last_date
        
        for pred_price in predictions:
             current_date += timedelta(days=1)
             while current_date.weekday() > 4:
                 current_date += timedelta(days=1)
                 
             pred_data.append({
                 "date": current_date.strftime("%Y-%m-%d"),
                 "predicted_price": round(pred_price, 2)
             })
             
        return {"ticker": ticker.upper(), "predictions": pred_data, "confidence_score": round(confidence, 2)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
