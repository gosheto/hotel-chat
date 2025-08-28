export function parseUserQuery(text: string) {
  // Много прост пример, за реален проект използвай библиотека или LLM
  const check_in = text.match(/(\d{1,2}\.\d{1,2})/g)?.[0] || '';
  const check_out = text.match(/(\d{1,2}\.\d{1,2})/g)?.[1] || '';
  const adults = /двама|2/.test(text) ? 2 : 1;
  const children = [...text.matchAll(/(\d{1,2}) години/g)].map(m => parseInt(m[1]));
  return { check_in, check_out, adults, children };
}
