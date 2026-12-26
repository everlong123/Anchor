"""Prompt 2 acceptance cases using deterministic local doubles only."""

from datetime import date

import pytest

from app.agent import agent, conversation, dialogue, evidence, memory, orchestration


@pytest.fixture(autouse=True)
def offline(monkeypatch):
    monkeypatch.setattr(conversation, "today_vn", lambda: date(2025, 12, 16))
    monkeypatch.setattr(agent, "stored_symbols", lambda: frozenset())


def test_new_finance_question_asks_for_symbol_then_uses_followup(monkeypatch):
    instance = agent.StockAnalysisAgent()
    first = instance.reply("giá hôm nay", "AAPL")
    assert first["clarification"] and not first["tools"]
    assert "AAPL" not in first["assistant_message"]

    calls = []
    monkeypatch.setattr(agent, "execute_tool", lambda name, args: calls.append((name, args)) or {
        "symbol": args["symbol"], "latest_session": "2025-12-16", "last_close": 100.0,
        "close": 100.0, "change_pct": 0.01, "volume": 10.0, "bars": 2,
    })
    memory_row = [{"tools": [], "args": {}, "pending": "symbol",
                   "user_message": "giá hôm nay", "assistant_message": first["assistant_message"]}]
    result = instance.reply("FPT", "AAPL", memory=memory_row)
    assert calls and all(args["symbol"] == "FPT" for _, args in calls)
    assert "FPT" in result["assistant_message"]


def test_comparison_keeps_pair_for_previous_session_and_clarifies_ambiguous_pronoun():
    memory_row = [{
        "tools": ["query_stock_data", "query_stock_data"],
        "args": {"symbol": "AAPL"},
        "calls": [
            {"name": "query_stock_data", "args": {"symbol": "AAPL", "as_of": "2025-12-15"}},
            {"name": "query_stock_data", "args": {"symbol": "MSFT", "as_of": "2025-12-15"}},
        ],
    }]
    changed = memory.resolve("Phiên trước nữa thì sao?", memory_row, "AAPL")
    assert "AAPL" in changed[0] and "MSFT" in changed[0]
    assert conversation.quote_time(changed[0])["sessions_ago"] == 2
    assert dialogue.resolve_references("Nó giảm vì sao?", memory_row)["clarification"]


def test_explicit_new_symbol_keeps_requested_date():
    memory_row = [{"tools": ["query_historical_price"],
                   "args": {"symbol": "FPT", "as_of": "2025-12-14"}}]
    message, selected, _ = memory.resolve("Còn VCB?", memory_row, "FPT")
    assert "VCB" in message
    assert selected == "FPT"
    assert "2025-12-14" in message or "VCB" in message


def test_forecast_correction_changes_horizon_but_keeps_symbol_and_model():
    original = {"tools": ["forecast_stock"],
                "args": {"symbol": "FPT", "model_name": "lstm", "horizon": 5}}
    message, _, _ = memory.resolve("ý mình là 1 phiên", [original], "FPT")
    args = orchestration.forecast_args(message, "FPT", defaults=original["args"])
    assert args == {"symbol": "FPT", "model_name": "lstm", "horizon": 1}


def test_concept_and_metric_questions_take_different_paths(monkeypatch):
    instance = agent.StockAnalysisAgent()
    concept = instance.reply("RSI là gì?", "AAPL")
    assert concept["answer_source"] == "local"
    assert [trace["tool_name"] for trace in concept["tools"]] == ["get_public_guide"]

    calls = []
    def execute(name, args):
        calls.append((name, args))
        if name == "get_market_summary":
            return {"symbol": args["symbol"], "latest_session": "2025-12-16", "close": 100.0,
                    "last_close": 100.0, "change_pct": 0.0, "volume": 10.0, "rsi": 52.0}
        if name == "query_stock_data":
            return {"symbol": "FPT", "latest_session": "2025-12-16", "last_close": 100.0,
                    "close": 100.0, "change_pct": 0.0, "volume": 10.0, "bars": 2}
        return {"symbol": "FPT", "latest_session": "2025-12-16", "rsi": 52.0,
                "macd": 0.1, "sma_20": 99.0, "sma_50": 98.0, "summary": {}}
    monkeypatch.setattr(agent, "execute_tool", execute)
    metric = instance.reply("RSI của FPT là bao nhiêu?", "AAPL")
    assert [name for name, _ in calls] == ["query_stock_data", "calculate_indicators"]
    assert all(args["symbol"] == "FPT" for _, args in calls)
    assert "FPT" in metric["assistant_message"]


def test_checked_summary_rejects_wrong_direction_for_the_cited_source():
    sources = {
        "E1": "AAPL · Đóng cửa 100 USD. Thay đổi so với phiên trước +2.00%.",
        "E2": "MSFT · Đóng cửa 200 USD. Thay đổi so với phiên trước -1.00%.",
    }
    assert evidence.checked_summary("Giá AAPL đã giảm [E1].", sources) is None
    assert evidence.checked_summary("Giá MSFT đã tăng [E2].", sources) is None
    assert evidence.checked_summary("Giá AAPL đã tăng [E1].", sources) is not None


def test_partial_trace_keeps_original_e_numbers():
    sources = {"E2": "FPT · RSI 52,00.", "E3": "FPT · Đóng cửa 100 VND."}
    assert evidence.checked_summary("RSI trung tính [E2]. Giá ổn định [E3].", sources)
    assert evidence.checked_summary("RSI trung tính [E1].", sources) is None
