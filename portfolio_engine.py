import numpy as np
import pandas as pd
import yfinance as yf

TRADING_DAYS = 252
SINGLE_POSITION_THRESHOLD = 0.25
SECTOR_THRESHOLD = 0.50


def fetch_price_history(tickers, period="3y"):
    data = yf.download(tickers, period=period, auto_adjust=True, progress=False)["Close"]
    if isinstance(data, pd.Series):
        data = data.to_frame(name=tickers[0])
    return data.dropna()


def fetch_sector_map(tickers):
    sectors = {}
    for t in tickers:
        try:
            sectors[t] = yf.Ticker(t).info.get("sector") or "Unknown"
        except Exception:
            sectors[t] = "Unknown"
    return sectors


def compute_weights(holdings):
    total = sum(holdings.values())
    return {t: v / total for t, v in holdings.items()}


def daily_returns(prices):
    return prices.pct_change().dropna()


def portfolio_return_series(returns, weights):
    w = np.array([weights[t] for t in returns.columns])
    return returns.dot(w)


def annualized_return(port_returns):
    growth = (1 + port_returns).prod()
    n_years = len(port_returns) / TRADING_DAYS
    if n_years <= 0:
        return 0.0
    return growth ** (1 / n_years) - 1


def annualized_volatility(port_returns):
    return port_returns.std() * np.sqrt(TRADING_DAYS)


def sharpe_ratio(ann_return, ann_vol, risk_free_rate=0.04):
    if ann_vol == 0:
        return 0.0
    return (ann_return - risk_free_rate) / ann_vol


def max_drawdown(port_returns):
    cum = (1 + port_returns).cumprod()
    peak = cum.cummax()
    drawdown = (cum - peak) / peak
    return drawdown.min()


def herfindahl_diversification(weights):
    hhi = sum(w ** 2 for w in weights.values())
    effective_n = 1 / hhi if hhi > 0 else 0
    return hhi, effective_n


def average_pairwise_correlation(corr_matrix):
    n = len(corr_matrix)
    if n < 2:
        return 0.0
    off_diag_sum = corr_matrix.values.sum() - n
    pair_count = n * (n - 1)
    return off_diag_sum / pair_count


def concentration_flags(weights, sector_map=None):
    flags = []
    largest_ticker, largest_weight = max(weights.items(), key=lambda kv: kv[1])
    if largest_weight >= SINGLE_POSITION_THRESHOLD:
        flags.append(
            f"{largest_ticker} makes up {largest_weight:.0%} of the portfolio — "
            "a large single-position concentration."
        )
    if sector_map:
        sector_weights = {}
        for t, w in weights.items():
            sector = sector_map.get(t, "Unknown")
            sector_weights[sector] = sector_weights.get(sector, 0) + w
        for sector, w in sector_weights.items():
            if sector != "Unknown" and w >= SECTOR_THRESHOLD:
                flags.append(f"The {sector} sector represents {w:.0%} of the portfolio.")
    return flags


def portfolio_metrics(prices, weights, risk_free_rate=0.04):
    returns = daily_returns(prices)
    port_returns = portfolio_return_series(returns, weights)
    ann_ret = annualized_return(port_returns)
    ann_vol = annualized_volatility(port_returns)
    sharpe = sharpe_ratio(ann_ret, ann_vol, risk_free_rate)
    mdd = max_drawdown(port_returns)
    corr = returns.corr()
    hhi, effective_n = herfindahl_diversification(weights)
    avg_corr = average_pairwise_correlation(corr)
    cumulative_growth = (1 + port_returns).cumprod()
    return {
        "annualized_return": ann_ret,
        "annualized_volatility": ann_vol,
        "sharpe_ratio": sharpe,
        "max_drawdown": mdd,
        "correlation_matrix": corr,
        "average_pairwise_correlation": avg_corr,
        "effective_n": effective_n,
        "portfolio_returns": port_returns,
        "cumulative_growth": cumulative_growth,
    }


def _bucket(value, breakpoints, labels):
    for bp, label in zip(breakpoints, labels[:-1]):
        if value < bp:
            return label
    return labels[-1]


def volatility_label(ann_vol):
    return _bucket(ann_vol, [0.15, 0.25], ["Relatively stable price movements", "Moderate price swings", "Large, sometimes dramatic price swings"])


def sharpe_label(sharpe):
    return _bucket(sharpe, [0, 0.5, 1.0], ["Historically lost money relative to a risk-free return", "Low reward for the risk taken", "Reasonable reward for the risk taken", "Strong historical reward relative to risk taken"])


def drawdown_label(mdd):
    return _bucket(abs(mdd), [0.10, 0.25], ["Mild historical declines", "Moderate historical declines", "Severe historical declines"])


def diversification_label(effective_n, avg_corr):
    if effective_n < 2:
        return "Low — a small number of positions drive most of the portfolio."
    if avg_corr >= 0.7:
        return f"Moderate on paper (effective {effective_n:.1f} positions) but holdings are highly correlated and may move together."
    if effective_n < 4:
        return "Moderate — some concentration remains across positions."
    return "Relatively high — value is spread across several, less-correlated positions."


def interpretation_table(weights, metrics):
    largest_ticker, largest_weight = max(weights.items(), key=lambda kv: kv[1])
    rows = [
        {"Category": "Annualized return", "Result": f"{metrics['annualized_return']:.1%}", "Plain-English interpretation": "How quickly the portfolio historically grew per year"},
        {"Category": "Volatility", "Result": f"{metrics['annualized_volatility']:.1%}", "Plain-English interpretation": volatility_label(metrics["annualized_volatility"])},
        {"Category": "Sharpe ratio", "Result": f"{metrics['sharpe_ratio']:.2f}", "Plain-English interpretation": sharpe_label(metrics["sharpe_ratio"])},
        {"Category": "Maximum drawdown", "Result": f"{metrics['max_drawdown']:.1%}", "Plain-English interpretation": drawdown_label(metrics["max_drawdown"])},
        {"Category": "Largest holding", "Result": f"{largest_ticker} ({largest_weight:.0%})", "Plain-English interpretation": "A large share of the portfolio depends on one investment" if largest_weight >= SINGLE_POSITION_THRESHOLD else "No single position dominates the portfolio"},
        {"Category": "Diversification", "Result": f"Effective {metrics['effective_n']:.1f} positions", "Plain-English interpretation": diversification_label(metrics["effective_n"], metrics["average_pairwise_correlation"])},
    ]
    return pd.DataFrame(rows)


RISK_QUESTIONS = [
    {
        "question": "How long until you plan to use this money?",
        "options": ["Less than 1 year", "1–3 years", "3–7 years", "7+ years"],
        "points": [1, 2, 3, 4],
    },
    {
        "question": "If your portfolio dropped 20% in a month, what would you do?",
        "options": ["Sell everything", "Sell some of it", "Hold and wait", "Buy more while it's down"],
        "points": [1, 2, 3, 4],
    },
    {
        "question": "What's your main goal with this money?",
        "options": ["Preserve what I have", "Generate income", "Balanced growth", "Maximize long-term growth"],
        "points": [1, 2, 3, 4],
    },
    {
        "question": "How would you describe your investing experience?",
        "options": ["None", "Some", "Experienced", "Advanced"],
        "points": [1, 2, 3, 4],
    },
    {
        "question": "How likely are you to need this money on short notice?",
        "options": ["Very likely, within a year", "Possibly within 3 years", "Unlikely for 5+ years", "No foreseeable need"],
        "points": [1, 2, 3, 4],
    },
]


def score_risk_profile(answer_indices):
    score = sum(RISK_QUESTIONS[i]["points"][idx] for i, idx in enumerate(answer_indices))
    if score <= 8:
        return "Conservative", score
    if score <= 13:
        return "Moderate", score
    if score <= 17:
        return "Growth-oriented", score
    return "Aggressive", score
