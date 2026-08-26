import os
import streamlit as st

SYSTEM_PROMPT = """You are a beginner-friendly portfolio education assistant inside a portfolio analysis app.

You will be given pre-calculated, verified portfolio metrics (returns, volatility, Sharpe ratio, drawdown,
correlation, concentration flags, and a risk profile). Treat these numbers as ground truth — never invent,
recompute, or contradict them.

Your job is to explain what the numbers mean in plain English for someone new to investing. Always:
- Keep language simple, avoid unexplained jargon (define terms like volatility, Sharpe ratio, drawdown the
  first time you use them).
- Point out tradeoffs and possible risk factors grounded in the data given.
- Never tell the user to buy or sell a specific investment, never give personalized financial advice, and
  never guarantee future performance. Historical results are not a prediction.
- When relevant, suggest the user try the Scenario Simulator tab to explore a hypothetical change rather than
  telling them what to do.
- Be concise and structured (short paragraphs, bullet points where useful)."""

MODEL = "gemini-3.7-flash"


def _get_api_key():
    key = os.environ.get("GEMINI_API_KEY")
    if key:
        return key
    try:
        return st.secrets.get("GEMINI_API_KEY")
    except Exception:
        return None


def get_client():
    api_key = _get_api_key()
    if not api_key:
        return None
    from google import genai
    return genai.Client(api_key=api_key)


def is_configured():
    return _get_api_key() is not None


def explain_portfolio(metrics_summary, risk_profile):
    client = get_client()
    if client is None:
        return None, None
    interaction = client.interactions.create(
        model=MODEL,
        system_instruction=SYSTEM_PROMPT,
        input=(
            f"Here is the user's portfolio data:\n{metrics_summary}\n\n"
            f"Risk profile from questionnaire: {risk_profile}\n\n"
            "Give: a 2-3 sentence plain-English summary, then three strengths, then three risks."
        ),
    )
    return interaction.output_text, interaction.id


def answer_question(question, metrics_summary, previous_interaction_id):
    client = get_client()
    if client is None:
        return "The AI coach isn't configured yet. Set the GEMINI_API_KEY environment variable to enable it.", None
    kwargs = {}
    if previous_interaction_id:
        kwargs["previous_interaction_id"] = previous_interaction_id
    interaction = client.interactions.create(
        model=MODEL,
        system_instruction=SYSTEM_PROMPT + f"\n\nCurrent portfolio data:\n{metrics_summary}",
        input=question,
        **kwargs,
    )
    return interaction.output_text, interaction.id
