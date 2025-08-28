"use client";

import React, { useState } from "react";
import ChatResults from "./ChatResults";
import { parseUserQueryAI } from "../lib/parseUserQueryAI";

type Message = {
  sender: "user" | "bot";
  text?: string;
  offers?: unknown[];
};

type Offer = {
  title: string;
  location: string;
  validFrom: string;
  validTo: string;
  variations: string[];
  link: string;
  image: string | null;
};

export default function ChatUI() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");

  const sendMessage = async () => {
    if (!input.trim()) return;

    // Добавяме съобщението на потребителя
    const userMsg: Message = { sender: "user", text: input };
    setMessages((prev) => [...prev, userMsg]);

    // 1. Парсваме с AI
        const { city, check_in, check_out, adults, children } =
          await parseUserQueryAI(input);

    // Изпращаме заявка към API-то
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location: city, 
        checkIn: check_in,
        checkOut: check_out,
        adults: adults,
        children: children,
      }),
    });

    const data = await res.json();

    // Добавяме отговора на бота
    const botMsg: Message = { sender: "bot", offers: data.results };
    setMessages((prev) => [...prev, botMsg]);

    setInput("");
  };

  return (
    <div className="flex flex-col h-screen bg-gray-100">
      {/* Историята на чата */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
            {msg.sender === "user" ? (
              <div className="bg-blue-600 text-white px-4 py-2 rounded-2xl max-w-xs shadow">
                {msg.text}
              </div>
            ) : (
              <div className="bg-white px-4 py-2 rounded-2xl shadow max-w-2xl">
                {msg.offers ? (
                  <ChatResults offers={msg.offers as Offer[]} />
                ) : (
                  <p className="text-gray-700">{msg.text}</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Input поле */}
      <div className="p-4 bg-white border-t flex gap-2">
        <input
          type="text"
          className="flex-1 px-4 py-2 border rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-400"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Напиши: Търся хотел..."
        />
        <button
          onClick={sendMessage}
          className="px-4 py-2 bg-blue-600 text-white rounded-2xl hover:bg-blue-700 transition"
        >
          Изпрати
        </button>
      </div>
    </div>
  );
}
