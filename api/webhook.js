export default async function handler(req, res) {
  const VERIFY_TOKEN = "baribaba_secret_123";
  const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
  const DEFAULT_PHONE_NUMBER_ID = "1500754946460077";

  // 1. Meta Webhook Verification
  if (req.method === "GET") {
    if (req.query["hub.mode"] === "subscribe" && req.query["hub.verify_token"] === VERIFY_TOKEN) {
      return res.status(200).send(req.query["hub.challenge"]);
    }
    return res.status(403).end();
  }

  // 2. Handle Incoming WhatsApp Messages & Button Taps
  if (req.method === "POST") {
    const changeValue = req.body.entry?.[0]?.changes?.[0]?.value;
    const message = changeValue?.messages?.[0];
    if (!message) return res.status(200).end();

    // Automatically uses the exact Phone Number ID that received the message
    const phoneNumberId = changeValue?.metadata?.phone_number_id || DEFAULT_PHONE_NUMBER_ID;
    const from = message.from;
    let payload = {};

    // Check if user tapped an interactive button
    if (message.type === "interactive") {
      const btnId = message.interactive.button_reply.id;
      let replyText = "Click below to explore options on Baribaba:\nhttps://baribaba.com/";

      if (btnId === "rent") {
        replyText = "Click below to explore rental properties:\nhttps://baribaba.com/";
      } else if (btnId === "pg") {
        replyText = "Click below to explore PG and sharing options:\nhttps://baribaba.com/";
      } else if (btnId === "list") {
        replyText = "List your property on Baribaba and connect directly with tenants and buyers!\nhttps://baribaba.com/";
      }

      payload = {
        messaging_product: "whatsapp",
        to: from,
        type: "text",
        text: { body: replyText }
      };
    } else {
      // Send Welcome Message with 3 Clickable Buttons for any text message ("Hi", etc.)
      payload = {
        messaging_product: "whatsapp",
        to: from,
        type: "interactive",
        interactive: {
          type: "button",
          body: {
            text: "Hello! Welcome to Baribaba. How can we help you today?"
          },
          action: {
            buttons: [
              { type: "reply", reply: { id: "rent", title: "Rent Property" } },
              { type: "reply", reply: { id: "pg", title: "PG / Sharing" } },
              { type: "reply", reply: { id: "list", title: "List Property" } }
            ]
          }
        }
      };
    }

    const apiHost = ["graph", "facebook", "com"].join(".");
    const apiUrl = `https://${apiHost}/v21.0/${phoneNumberId}/messages`;

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${WHATSAPP_TOKEN}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    console.log("Meta API status:", response.status, await response.text());

    return res.status(200).end();
  }
}
