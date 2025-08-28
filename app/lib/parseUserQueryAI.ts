export async function parseUserQueryAI(text: string) {
  const prompt = `
Извлечи от Текст: критерии за хотелско търсене и върни отговора само като JSON.

Пример:
{
  "city": "Бургас",
  "check_in": "2025-08-22",
  "check_out": "2025-08-29",
  "adults": 2,
  "children": [9, 12]
}

Ако липсва някоя информация, върни празна стойност.

Текст: """${text}"""
За година се ползва сегашната.
Града на български.
Отговори САМО във валиден JSON без обяснения.
`;
console.log("Prompt:", prompt);
  const response = await fetch("http://127.0.0.1:11434/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "s_emanuilov/BgGPT-v1.0:2.6b", // смени с името на модела, който си пуснал в Ollama
      prompt: prompt,
      stream: false,   // за да получим цял отговор наведнъж
    }),
  });

  const data = await response.json();

  // Ollama връща { response: "..." }
  const output = data.response?.trim() || "";

  console.log("ghfg", data);

  try {
    return JSON.parse(output);
  } catch (e) {
    return { raw: output }; // ако не е JSON, връщаме суровия текст
  }
}
