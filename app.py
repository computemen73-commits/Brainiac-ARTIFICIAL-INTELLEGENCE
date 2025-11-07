from flask import Flask, render_template, request, jsonify
import requests
from bs4 import BeautifulSoup
import wikipediaapi
import google.generativeai as genai
import re
import random
import asyncio
import websockets
from flask_sock import Sock

app = Flask(__name__)
sock = Sock(app)

# ---------------- GOOGLE GEMINI API SETUP ----------------
genai.configure(api_key="AIzaSyAU1_81B3G1yvx2wNZZTA8wl96VfleSDZA")
model = genai.GenerativeModel("models/gemini-2.5-flash")

# ---------------- Wikipedia API ----------------
wiki = wikipediaapi.Wikipedia(
    user_agent="NeuraGlowAI/1.0 (https://neuraglow.local)",
    language="en"
)

# ---------------- Clean AI text ----------------
def clean_reply(text):
    """Cleans Gemini output without cutting off length."""
    if not text:
        return "No valid reply."
    text = re.sub(r'\s+', ' ', text.replace("\n", " ")).strip()
    return text


# ---------------- Detect Identity/Creator Questions ----------------
def detect_intent(message):
    msg = message.lower()
    who_patterns = [
        r"\bwho\s+are\s+you\b",
        r"\bwhat\s+is\s+your\s+name\b",
        r"\btum\s*kon\s*ho\b",
        r"\btumhara\s*naam\s*kya\s*hai\b",
        r"\btum\s*kya\s*ho\b",
    ]
    creator_patterns = [
        r"\bwho\s+created\s+you\b",
        r"\bwho\s+made\s+you\b",
        r"\bwho\s+invented\s+you\b",
        r"\bkis\s+ne\s*tumhe\s+banaya\b",
        r"\bcreator\b"
    ]
    for p in who_patterns:
        if re.search(p, msg):
            return "identity"
    for p in creator_patterns:
        if re.search(p, msg):
            return "creator"
    return "normal"


# ---------------- Gemini AI Chat ----------------
def ai_chat_response(user_input):
    intent = detect_intent(user_input)

    if intent == "identity":
        return "My name is BRAINIAC AI — your intelligent assistant."
    if intent == "creator":
        return "I was created by Abdullah."

    system_instruction = (
        "Provide detailed, well-structured answers in natural paragraph format like DeepSeek. "
        "Write like a friendly assistant. Avoid lists, markdown, or system info."
    )

    prompt = f"{system_instruction}\n\nUser: {user_input}\n\nAssistant:"

    try:
        response = model.generate_content(prompt)
        if hasattr(response, "text") and response.text:
            text = response.text
        elif hasattr(response, "candidates") and response.candidates:
            text = response.candidates[0].content.parts[0].text
        else:
            text = "No response received."

        text = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', text)
        text = re.sub(r'\n\s*\n', '</p><p>', text)
        if not text.startswith('<p>'):
            text = f'<p>{text}</p>'
        return clean_reply(text)
    except Exception as e:
        return f"<p>AI error: {e}</p>"


# ---------------- Wikipedia Search ----------------
def search_wikipedia(query):
    try:
        page = wiki.page(query)
        return page.summary[:400] if page.exists() else "No results found on Wikipedia."
    except Exception:
        return "Wikipedia search failed."


# ---------------- Google Search ----------------
def search_google(query):
    try:
        url = f"https://www.google.com/search?q={query}"
        headers = {"User-Agent": "Mozilla/5.0"}
        r = requests.get(url, headers=headers, timeout=5)
        soup = BeautifulSoup(r.text, "html.parser")

        links = []
        for g in soup.find_all("a"):
            href = g.get("href")
            if href and "url?q=" in href:
                clean_link = href.split("url?q=")[1].split("&")[0]
                if not any(x in clean_link for x in ["google.com", "youtube.com", "policies.google.com"]):
                    links.append(clean_link)

        return links[:3] if links else ["No Google results."]
    except Exception:
        return ["Google search failed."]


# ---------------- Math Problem Generator ----------------
def generate_math_problem(mode="quick"):
    if mode == "quick":
        operations = ['+', '-', '*']
        op = random.choice(operations)
        if op == '+':
            a, b = random.randint(1, 50), random.randint(1, 50)
            answer = a + b
        elif op == '-':
            a, b = random.randint(1, 100), random.randint(1, a)
            answer = a - b
        else:
            a, b = random.randint(1, 12), random.randint(1, 12)
            answer = a * b
        problem = f"{a} {op} {b} = ?"
        return problem, answer

    elif mode == "duel":
        operations = ['+', '-', '*', '/']
        op = random.choice(operations)
        if op == '+':
            a, b = random.randint(50, 200), random.randint(50, 200)
            answer = a + b
        elif op == '-':
            a, b = random.randint(100, 300), random.randint(1, 100)
            answer = a - b
        elif op == '*':
            a, b = random.randint(2, 15), random.randint(2, 15)
            answer = a * b
        else:
            b = random.randint(2, 12)
            a = b * random.randint(2, 12)
            answer = a // b
        problem = f"{a} {op} {b} = ?"
        return problem, answer

    elif mode == "sniper":
        a, b = random.randint(1, 20), random.randint(1, 20)
        op = random.choice(['+', '-', '*'])
        if op == '+':
            answer = a + b
        elif op == '-':
            answer = a - b
        else:
            answer = a * b
        problem = f"{a} {op} {b} = ?"
        choices = [answer]
        while len(choices) < 4:
            wrong = answer + random.randint(-5, 5)
            if wrong != answer and wrong not in choices and wrong > 0:
                choices.append(wrong)
        random.shuffle(choices)
        return problem, answer, choices

    return "2 + 2 = ?", 4


# ---------------- Flask Routes ----------------
@app.route("/")
def index():
    return render_template("a.html")


@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json()
    query = data.get("query", "")
    ai_reply = ai_chat_response(query)
    wiki_result = search_wikipedia(query)
    google_links = search_google(query)
    return jsonify({
        "ai_response": ai_reply,
        "wikipedia": wiki_result,
        "google_links": google_links
    })


@app.route("/api/chat", methods=["POST"])
def chat_api():
    data = request.get_json()
    user_input = data.get("message", "")
    reply = ai_chat_response(user_input)
    return jsonify({"response": reply})


@app.route("/api/math/problem", methods=["POST"])
def math_problem():
    data = request.get_json()
    mode = data.get("mode", "quick")
    if mode == "sniper":
        problem, answer, choices = generate_math_problem(mode)
        return jsonify({"problem": problem, "answer": answer, "choices": choices})
    else:
        problem, answer = generate_math_problem(mode)
        return jsonify({"problem": problem, "answer": answer})


# ---------------- 🎙️ Brainiac Man Full-Duplex Voice API ----------------
@sock.route("/voice")
def voice(ws):
    """
    WebSocket bridge for full-duplex voice chat between browser and Gemini.
    """
    async def relay():
        uri = "wss://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:streamGenerateContent?key=AIzaSyAU1_81B3G1yvx2wNZZTA8wl96VfleSDZA"
        async with websockets.connect(uri) as gem:
            async def user_to_gemini():
                while True:
                    data = await asyncio.to_thread(ws.receive)
                    if not data:
                        break
                    await gem.send(data)

            async def gemini_to_user():
                async for msg in gem:
                    ws.send(msg)

            await asyncio.gather(user_to_gemini(), gemini_to_user())

    asyncio.run(relay())


if __name__ == "__main__":
    app.run(debug=True)
