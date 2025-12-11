# scripts/add_symbol.py
import argparse
import json
from pathlib import Path

BASE = Path(__file__).resolve().parents[1]
CONF_PATH = BASE / "config" / "symbols.json"

def load_symbols():
    if not CONF_PATH.exists():
        return []
    with CONF_PATH.open("r", encoding="utf-8") as f:
        data = json.load(f)
    return data.get("symbols", [])

def save_symbols(symbols):
    CONF_PATH.parent.mkdir(parents=True, exist_ok=True)
    with CONF_PATH.open("w", encoding="utf-8") as f:
        json.dump({"symbols": symbols}, f, ensure_ascii=False, indent=2)

def main():
    parser = argparse.ArgumentParser(description="Add new symbol to config.")
    parser.add_argument("--symbol", required=True, help="티커 심볼 예: JEPQ, JEPI, O")
    parser.add_argument("--type", required=True, help="종목 타입 예: covered_call_monthly, reit_monthly")
    args = parser.parse_args()

    new_symbol = args.symbol.upper()
    new_type = args.type

    symbols = load_symbols()

    # 이미 있는지 체크
    for item in symbols:
      if item["symbol"].upper() == new_symbol:
          print(f"[add_symbol] {new_symbol} 이미 존재합니다. 아무 작업도 하지 않습니다.")
          return

    symbols.append({"symbol": new_symbol, "type": new_type})
    # 심볼 알파벳 순으로 정렬 (선택)
    symbols = sorted(symbols, key=lambda x: x["symbol"])

    save_symbols(symbols)
    print(f"[add_symbol] 추가 완료: {new_symbol} ({new_type})")

if __name__ == "__main__":
    main()
