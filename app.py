import numpy as np
import pandas as pd
import streamlit as st
import matplotlib.pyplot as plt

import portfolio_engine as pe
import ai_coach

st.set_page_config(page_title="Portfolio Coach", layout="wide")

if "analyzed" not in st.session_state:
    st.session_state.analyzed = False

with st.sidebar:
    st.header("Controls")
    if st.button("Start Over"):
        st.session_state.clear()
        st.rerun()

st.markdown(
    """
    <style>
    .main-title { font-size: 44px; font-weight: 800; text-align: center; margin-bottom: 5px; }
    .subtitle { font-size: 17px; text-align: center; color: #666; margin-bottom: 20px; }
    </style>
    """,
    unsafe_allow_html=True,
)
st.markdown('<div class="main-title">Portfolio Coach</div>', unsafe_allow_html=True)
st.markdown(
    '<div class="subtitle">Understand what you own, how risky it is, and how it fits your goals — in plain English.</div>',
    unsafe_allow_html=True,
)
st.caption(
    "Educational tool only — not financial advice. Historical performance does not predict future returns."
)


@st.cache_data(show_spinner="Fetching market data...")
def cached_price_history(tickers, period):
    return pe.fetch_price_history(list(tickers), period)


@st.cache_data(show_spinner="Looking up sectors...")
def cached_sector_map(tickers):
    return pe.fetch_sector_map(list(tickers))


def parse_holdings_df(df):
    holdings = {}
    for _, row in df.iterrows():
        ticker = str(row.get("Ticker", "")).strip().upper()
        try:
            amount = float(row.get("Amount Invested ($)", 0))
        except (TypeError, ValueError):
            amount = 0
        if ticker and amount > 0:
            holdings[ticker] = holdings.get(ticker, 0) + amount
    return holdings


def run_analysis(holdings, period, risk_free_rate):
    tickers = list(holdings.keys())
    prices = cached_price_history(tuple(sorted(tickers)), period)
    missing = [t for t in tickers if t not in prices.columns]
    if missing:
        st.error(f"Couldn't find price data for: {', '.join(missing)}. Check the ticker symbols and try again.")
        return None
    weights = pe.compute_weights(holdings)
    metrics = pe.portfolio_metrics(prices, weights, risk_free_rate)
    sector_map = cached_sector_map(tuple(sorted(tickers)))
    flags = pe.concentration_flags(weights, sector_map)
    return {
        "prices": prices,
        "weights": weights,
        "metrics": metrics,
        "sector_map": sector_map,
        "flags": flags,
    }


def draw_allocation_pie(weights):
    fig, ax = plt.subplots(figsize=(4, 4))
    ax.pie(weights.values(), labels=weights.keys(), autopct="%1.0f%%", startangle=90)
    ax.set_title("Asset Allocation")
    return fig


def draw_sector_bar(weights, sector_map):
    sector_weights = {}
    for t, w in weights.items():
        sector = sector_map.get(t, "Unknown")
        sector_weights[sector] = sector_weights.get(sector, 0) + w
    fig, ax = plt.subplots(figsize=(5, 3))
    ax.bar(sector_weights.keys(), [w * 100 for w in sector_weights.values()], color="#2563eb")
    ax.set_ylabel("% of portfolio")
    ax.set_title("Sector Allocation")
    plt.xticks(rotation=30, ha="right")
    return fig


def draw_correlation_heatmap(corr):
    fig, ax = plt.subplots(figsize=(4.5, 4))
    im = ax.imshow(corr.values, cmap="RdYlGn_r", vmin=-1, vmax=1)
    ax.set_xticks(range(len(corr.columns)))
    ax.set_yticks(range(len(corr.columns)))
    ax.set_xticklabels(corr.columns, rotation=45, ha="right")
    ax.set_yticklabels(corr.columns)
    for i in range(len(corr.columns)):
        for j in range(len(corr.columns)):
            ax.text(j, i, f"{corr.values[i, j]:.2f}", ha="center", va="center", fontsize=8)
    fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
    ax.set_title("Correlation Between Holdings")
    return fig


def metrics_summary_text(weights, metrics, flags, risk_profile):
    lines = [f"{t}: {w:.1%}" for t, w in weights.items()]
    return (
        f"Weights: {', '.join(lines)}\n"
        f"Annualized return: {metrics['annualized_return']:.1%}\n"
        f"Annualized volatility: {metrics['annualized_volatility']:.1%}\n"
        f"Sharpe ratio: {metrics['sharpe_ratio']:.2f}\n"
        f"Max drawdown: {metrics['max_drawdown']:.1%}\n"
        f"Effective number of positions (diversification): {metrics['effective_n']:.1f}\n"
        f"Average pairwise correlation: {metrics['average_pairwise_correlation']:.2f}\n"
        f"Concentration flags: {'; '.join(flags) if flags else 'None'}\n"
        f"Risk profile: {risk_profile}"
    )


if not st.session_state.analyzed:
    st.subheader("1. Enter your portfolio")
    st.caption("Enter what you've invested in dollars — the app calculates weights automatically.")

    default_df = pd.DataFrame({
        "Ticker": ["AAPL", "VTI"],
        "Amount Invested ($)": [1000, 1000],
    })
    edited_df = st.data_editor(default_df, num_rows="dynamic", use_container_width=True, key="holdings_editor")

    csv_file = st.file_uploader("...or upload a CSV with columns Ticker, Amount", type=["csv"])
    if csv_file is not None:
        csv_df = pd.read_csv(csv_file)
        csv_df.columns = [c.strip() for c in csv_df.columns]
        rename_map = {}
        for c in csv_df.columns:
            if c.lower() in ("ticker", "symbol"):
                rename_map[c] = "Ticker"
            if c.lower() in ("amount", "amount invested", "amount invested ($)", "value"):
                rename_map[c] = "Amount Invested ($)"
        csv_df = csv_df.rename(columns=rename_map)
        if "Ticker" in csv_df.columns and "Amount Invested ($)" in csv_df.columns:
            edited_df = csv_df[["Ticker", "Amount Invested ($)"]]
            st.success(f"Loaded {len(edited_df)} holdings from CSV.")
        else:
            st.error("CSV must have Ticker and Amount columns.")

    col1, col2 = st.columns(2)
    with col1:
        period = st.selectbox("Historical period to analyze", ["1y", "2y", "5y", "10y", "max"], index=1)
    with col2:
        risk_free_rate_pct = st.slider("Risk-free rate assumption (for Sharpe ratio)", 0.0, 8.0, 4.0, 0.5, format="%.1f%%")
        risk_free_rate = risk_free_rate_pct / 100

    st.subheader("2. Quick risk questionnaire")
    st.caption("A short educational starting point — not a substitute for personalized financial planning.")
    answer_indices = []
    with st.expander("Answer 5 quick questions", expanded=False):
        for q in pe.RISK_QUESTIONS:
            choice = st.radio(q["question"], q["options"], key=q["question"])
            answer_indices.append(q["options"].index(choice))

    if st.button("Analyze Portfolio", type="primary"):
        holdings = parse_holdings_df(edited_df)
        if not holdings:
            st.error("Add at least one ticker with an amount greater than 0.")
        else:
            result = run_analysis(holdings, period, risk_free_rate)
            if result is not None:
                risk_profile, risk_score = pe.score_risk_profile(answer_indices)
                st.session_state.analyzed = True
                st.session_state.holdings = holdings
                st.session_state.period = period
                st.session_state.risk_free_rate = risk_free_rate
                st.session_state.risk_profile = risk_profile
                st.session_state.risk_score = risk_score
                st.session_state.result = result
                st.session_state.chat_history = []
                st.session_state.ai_summary = None
                st.session_state.last_interaction_id = None
                st.rerun()

else:
    holdings = st.session_state.holdings
    result = st.session_state.result
    weights = result["weights"]
    metrics = result["metrics"]
    flags = result["flags"]
    total_value = sum(holdings.values())
    risk_profile = st.session_state.risk_profile

    with st.expander("Portfolio Setup"):
        st.write(f"Holdings: {holdings}")
        st.write(f"Period analyzed: {st.session_state.period}")
        st.write(f"Risk-free rate: {st.session_state.risk_free_rate:.1%}")
        st.write(f"Risk profile: {risk_profile} (score {st.session_state.risk_score}/20)")

    tab1, tab2, tab3, tab4 = st.tabs(["Dashboard", "Risk Analysis", "AI Coach", "Scenario Simulator"])

    with tab1:
        c1, c2, c3, c4, c5 = st.columns(5)
        c1.metric("Total Value", f"${total_value:,.0f}")
        c2.metric("Annualized Return", f"{metrics['annualized_return']:.1%}")
        c3.metric("Volatility", f"{metrics['annualized_volatility']:.1%}")
        c4.metric("Sharpe Ratio", f"{metrics['sharpe_ratio']:.2f}")
        c5.metric("Max Drawdown", f"{metrics['max_drawdown']:.1%}")

        st.subheader("What this means")
        st.table(pe.interpretation_table(weights, metrics))

        st.subheader("Portfolio Growth")
        st.line_chart(metrics["cumulative_growth"])

        chart_col1, chart_col2 = st.columns(2)
        with chart_col1:
            st.pyplot(draw_allocation_pie(weights))
        with chart_col2:
            if len(set(result["sector_map"].values())) > 1:
                st.pyplot(draw_sector_bar(weights, result["sector_map"]))
            else:
                st.info("Sector data unavailable or all holdings share one sector.")

    with tab2:
        st.subheader("Risk Profile")
        st.info(f"Based on your questionnaire answers, your profile is: **{risk_profile}**.")

        st.subheader("Concentration")
        if flags:
            for f in flags:
                st.warning(f)
        else:
            st.success("No major concentration flags detected.")

        st.subheader("Diversification")
        st.info(pe.diversification_label(metrics["effective_n"], metrics["average_pairwise_correlation"]))

        if len(weights) > 1:
            st.subheader("Correlation Between Holdings")
            st.pyplot(draw_correlation_heatmap(metrics["correlation_matrix"]))
        else:
            st.caption("Add more than one holding to see correlation.")

    with tab3:
        st.subheader("AI Portfolio Coach")
        if not ai_coach.is_configured():
            st.warning(
                "The AI coach isn't configured yet. Set the GEMINI_API_KEY environment variable "
                "(or add it to .streamlit/secrets.toml) to enable AI explanations and Q&A."
            )
        else:
            summary_text = metrics_summary_text(weights, metrics, flags, risk_profile)
            if st.button("Generate AI Summary"):
                with st.spinner("Analyzing your portfolio..."):
                    summary, interaction_id = ai_coach.explain_portfolio(summary_text, risk_profile)
                    st.session_state.ai_summary = summary
                    st.session_state.last_interaction_id = interaction_id
            if st.session_state.get("ai_summary"):
                st.markdown(st.session_state.ai_summary)

            st.divider()
            st.subheader("Ask a follow-up question")
            for msg in st.session_state.chat_history:
                with st.chat_message(msg["role"]):
                    st.write(msg["content"])
            question = st.chat_input("Ask about your portfolio...")
            if question:
                st.session_state.chat_history.append({"role": "user", "content": question})
                with st.spinner("Thinking..."):
                    answer, interaction_id = ai_coach.answer_question(
                        question, summary_text, st.session_state.get("last_interaction_id")
                    )
                    st.session_state.last_interaction_id = interaction_id
                st.session_state.chat_history.append({"role": "assistant", "content": answer})
                st.rerun()

    with tab4:
        st.subheader("Scenario Simulator")
        st.caption("Test hypothetical changes without touching your real portfolio.")

        scenario_default = pd.DataFrame({
            "Ticker": list(holdings.keys()),
            "Amount Invested ($)": list(holdings.values()),
        })
        scenario_df = st.data_editor(scenario_default, num_rows="dynamic", use_container_width=True, key="scenario_editor")

        if st.button("Run Scenario"):
            scenario_holdings = parse_holdings_df(scenario_df)
            if not scenario_holdings:
                st.error("Add at least one ticker with an amount greater than 0.")
            else:
                scenario_result = run_analysis(scenario_holdings, st.session_state.period, st.session_state.risk_free_rate)
                if scenario_result is not None:
                    st.session_state.scenario_result = scenario_result
                    st.session_state.scenario_holdings = scenario_holdings

        if st.session_state.get("scenario_result"):
            s_metrics = st.session_state.scenario_result["metrics"]
            s_weights = st.session_state.scenario_result["weights"]
            s_largest = max(s_weights.values())
            c_largest = max(weights.values())

            st.subheader("Current vs. Hypothetical")
            m1, m2, m3, m4 = st.columns(4)
            m1.metric("Volatility", f"{s_metrics['annualized_volatility']:.1%}",
                       delta=f"{(s_metrics['annualized_volatility'] - metrics['annualized_volatility']):+.1%}")
            m2.metric("Sharpe Ratio", f"{s_metrics['sharpe_ratio']:.2f}",
                       delta=f"{(s_metrics['sharpe_ratio'] - metrics['sharpe_ratio']):+.2f}")
            m3.metric("Max Drawdown", f"{s_metrics['max_drawdown']:.1%}",
                       delta=f"{(s_metrics['max_drawdown'] - metrics['max_drawdown']):+.1%}")
            m4.metric("Largest Position", f"{s_largest:.0%}",
                       delta=f"{(s_largest - c_largest):+.1%}")

            st.pyplot(draw_allocation_pie(s_weights))
