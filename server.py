import os
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from anthropic import Anthropic
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__, static_folder="static")
CORS(app)

client = Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))


@app.route("/")
def index():
    return send_from_directory("static", "index.html")


@app.route("/api/explain", methods=["POST"])
def explain():
    data = request.get_json()
    sentence = data.get("sentence", "")
    errors = data.get("errors", [])

    if not sentence or not errors:
        return jsonify({"explanations": []})

    error_descriptions = []
    for i, err in enumerate(errors, 1):
        error_descriptions.append(
            f"{i}. \"{err.get('context', '')}\" — LanguageTool says: {err.get('message', '')} "
            f"(rule: {err.get('rule', 'unknown')}). "
            f"Suggested fix: {', '.join(err.get('replacements', [])) or 'none'}"
        )

    prompt = (
        f"The user spoke this German sentence:\n\"{sentence}\"\n\n"
        f"LanguageTool found these errors:\n" + "\n".join(error_descriptions) + "\n\n"
        "For each error, provide a JSON array of objects with these fields:\n"
        "- \"error_index\": the error number (1-based)\n"
        "- \"rule\": a short grammar rule name in English (e.g. \"Accusative case after preposition 'mit'\")\n"
        "- \"explanation\": 1-2 sentence explanation in English of why it's wrong and the correct form\n"
        "- \"tip\": a short memorable learning tip in English\n\n"
        "Respond ONLY with the JSON array, no markdown fences, no extra text."
    )

    try:
        response = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=1024,
            messages=[{"role": "user", "content": prompt}],
        )
        text = response.content[0].text.strip()
        # Strip markdown fences if Claude adds them despite instructions
        if text.startswith("```"):
            text = text.split("\n", 1)[1]
            if text.endswith("```"):
                text = text[: text.rfind("```")]
            text = text.strip()

        import json
        explanations = json.loads(text)
        return jsonify({"explanations": explanations})
    except Exception as e:
        print(f"Claude API error: {e}")
        return jsonify({"explanations": [], "error": str(e)}), 500


if __name__ == "__main__":
    app.run(debug=True, port=5000)
