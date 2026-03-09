// netlify/functions/chat.js
// Yeh file SERVER par chalti hai — browser ko API key kabhi nahi dikhti!

exports.handler = async function(event, context) {

  // CORS headers — browser ko allow karo
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json"
  };

  // Preflight request handle karo
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  // Sirf POST allow karo
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method not allowed" })
    };
  }

  try {
    const body = JSON.parse(event.body);
    const { messages, system } = body;

    // ✅ API Key yahan server par safely read hoti hai
    // Browser mein koi nahi dekh sakta!
    const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

    if (!ANTHROPIC_API_KEY) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ error: "API key not configured on server" })
      };
    }

    // Rate limiting — ek request mein zyada tokens nahi
    if (messages && messages.length > 50) {
      return {
        statusCode: 429,
        headers,
        body: JSON.stringify({ error: "Too many messages in conversation" })
      };
    }

    // Anthropic API call — SERVER se hoti hai, browser se nahi!
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 300,
        system: system,
        messages: messages
      })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      return {
        statusCode: response.status,
        headers,
        body: JSON.stringify({
          error: errData.error?.message || "API Error: " + response.status
        })
      };
    }

    const data = await response.json();
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ content: data.content })
    };

  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Server error: " + err.message })
    };
  }
};
