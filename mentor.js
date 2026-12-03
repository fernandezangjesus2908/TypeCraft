'use strict';

/**
 * TypeCraft · motor de notas y mentoría
 * - Genera apuntes Markdown a partir de los diagnósticos de TypeScript.
 * - Prepara el prompt socrático que recibe la IA.
 * - Habla con proveedores gratuitos (Pollinations, Gemini, Groq).
 * Nunca escribe la solución completa en las notas locales.
 */

const PROVIDERS = {
  pollinations: {
    id: 'pollinations',
    label: 'Pollinations',
    tagline: 'IA gratuita · sin clave',
    model: 'openai-fast',
    needsKey: false,
    help: 'https://pollinations.ai'
  },
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    tagline: 'Clave gratuita de AI Studio',
    model: 'gemini-2.5-flash',
    needsKey: true,
    help: 'https://aistudio.google.com/app/apikey'
  },
  groq: {
    id: 'groq',
    label: 'Groq',
    tagline: 'Clave gratuita · respuestas rápidas',
    model: 'llama-3.3-70b-versatile',
    needsKey: true,
    help: 'https://console.groq.com/keys'
  },
  local: {
    id: 'local',
    label: 'Solo pistas locales',
    tagline: 'Sin conexión, sin IA',
    model: '',
    needsKey: false,
    help: ''
  }
};

const HINTS = {
  1005: {
    title: 'Falta un signo o una palabra',
    explain: 'El analizador sintáctico esperaba otro token. TypeScript no puede comprobar tipos hasta que la estructura está completa.',
    hint: 'Mira justo antes del final de la línea señalada: comas, paréntesis, llaves, corchetes o dos puntos suelen ser los sospechosos.',
    question: '¿Cada apertura de llave, paréntesis o corchete tiene su cierre en el lugar correcto?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/basic-types.html'
  },
  1128: {
    title: 'Un bloque necesita llaves',
    explain: 'La forma del código no coincide con la gramática que espera TypeScript, normalmente porque falta abrir o cerrar un bloque `{ ... }`.',
    hint: 'Cuenta las llaves de la función o del objeto y comprueba que la sentencia anterior no haya quedado sin cerrar.',
    question: '¿Dónde empieza y dónde termina exactamente este bloque?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/functions.html'
  },
  2304: {
    title: 'Un nombre no existe en este contexto',
    explain: 'La variable, función, tipo o importación no está declarada o está fuera del ámbito donde intentas usarla.',
    hint: 'Comprueba el ámbito: una variable de una función no vive fuera de ella. Revisa también erratas, mayúsculas e importaciones.',
    question: '¿Dónde se declara ese nombre y en qué bloque sigue siendo visible?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html'
  },
  2307: {
    title: 'No se encuentra el módulo',
    explain: 'TypeCraft compila un único archivo en un entorno virtual. Los imports relativos no apuntan a archivos reales y los paquetes externos no están instalados.',
    hint: 'Para practicar, evita imports o usa solo lo que hay en este archivo. Si estás aprendiendo módulos, el concepto se puede razonar sin ejecutar el import.',
    question: '¿Necesitas realmente ese módulo para entender el concepto que estás practicando?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/modules.html'
  },
  2322: {
    title: 'Un valor no encaja con el tipo declarado',
    explain: 'El tipo real del valor no es compatible con el tipo que espera la variable, la propiedad o el retorno. TypeScript está señalando una promesa incumplida.',
    hint: 'Escribe al lado de cada valor qué tipo inferiría TypeScript. Después compáralo con el tipo declarado, propiedad por propiedad.',
    question: '¿Qué esperabas guardar y qué estás guardando de verdad?',
    resource: 'https://www.typescriptlang.org/docs/handbook/type-compatibility.html'
  },
  2339: {
    title: 'Una propiedad no existe en ese tipo',
    explain: 'Estás accediendo a una propiedad que no forma parte de la forma declarada del objeto. TypeScript protege el contrato del tipo.',
    hint: 'Revisa la definición del tipo o interfaz y la ortografía de la propiedad. Si la propiedad puede faltar, quizá necesites `?` o una comprobación.',
    question: '¿La propiedad forma parte del contrato o estás asumiendo una forma que el tipo no promete?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/objects.html'
  },
  2345: {
    title: 'Un argumento no coincide con el parámetro',
    explain: 'La función espera un tipo concreto y recibe otro. El error está en la relación entre el argumento y la firma de la función.',
    hint: 'Lee la firma de la función de izquierda a derecha: cuenta parámetros y compara el tipo de cada argumento con su parámetro.',
    question: '¿Qué contrato declara la función y qué le estás entregando?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/functions.html'
  },
  2353: {
    title: 'El objeto tiene una propiedad de más',
    explain: 'En un literal de objeto, TypeScript comprueba que todas las propiedades declaradas existan y que no haya propiedades desconocidas.',
    hint: 'Compara las claves del literal con las claves del tipo. Si la propiedad es legítima, el tipo es el que debe cambiar; si no, sobra.',
    question: '¿La propiedad sobra en el valor o falta en el tipo?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/objects.html'
  },
  2367: {
    title: 'La comparación parece imposible',
    explain: 'Los dos lados de la comparación tienen tipos que no se solapan. TypeScript sospecha que nunca podrá ser verdadera.',
    hint: 'Comprueba si estás comparando tipos distintos (por ejemplo, un string con un number) o si una variable cambió de forma antes de la comparación.',
    question: '¿Qué tipos tienen realmente los dos lados justo antes de compararlos?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html'
  },
  2531: {
    title: 'Puede ser null o undefined',
    explain: 'Con la comprobación estricta, TypeScript no permite usar un valor hasta que demuestres que existe en ese punto.',
    hint: 'Añade una guarda (`if (valor)`) o usa `?.` cuando el acceso sea opcional. No lo silencies con `!` sin justificar por qué es seguro.',
    question: '¿Qué evidencia tienes de que el valor no es null en esta línea?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html#truthiness-narrowing'
  },
  2540: {
    title: 'Intento de modificar algo de solo lectura',
    explain: 'Una propiedad `readonly` o una tupla inmutable no se puede reasignar después de crearse.',
    hint: 'Decide si el dato debe ser mutable. Si no lo es, crea un objeto nuevo con el cambio en vez de modificar el original.',
    question: '¿Debe cambiar este dato o estás construyendo una versión nueva?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/objects.html#readonly-properties'
  },
  2551: {
    title: 'Posible errata en una propiedad',
    explain: 'TypeScript no encuentra esa propiedad, pero conoce una muy parecida. Suele ser un error de escritura.',
    hint: 'Copia el nombre exacto desde la definición del tipo en lugar de escribirlo de nuevo.',
    question: '¿Qué diferencia hay entre el nombre que escribiste y el que declare el tipo?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/objects.html'
  },
  2554: {
    title: 'Número de argumentos incorrecto',
    explain: 'La llamada entrega más o menos argumentos de los que declara la firma de la función.',
    hint: 'Cuenta parámetros y argumentos. Revisa si algún parámetro tiene un valor por defecto o es opcional.',
    question: '¿Qué espera la firma y cuántos valores le estás pasando?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/functions.html#optional-parameters'
  },
  2739: {
    title: 'Faltan propiedades en el objeto',
    explain: 'El tipo exige propiedades que el literal no incluye. El objeto está incompleto respecto al contrato.',
    hint: 'Enumera las propiedades del tipo y marca las que tiene tu objeto. Si una es opcional, el tipo debería reflejarlo.',
    question: '¿Qué propiedades promete el tipo y cuáles existen de verdad?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/objects.html'
  },
  2741: {
    title: 'Falta una propiedad obligatoria',
    explain: 'El objeto no cumple el contrato porque le falta una de las propiedades requeridas.',
    hint: 'Revisa el tipo y añade la propiedad que falta, o replantea si debería ser opcional.',
    question: '¿Qué parte del contrato no se está cumpliendo?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/objects.html'
  },
  7006: {
    title: 'Un parámetro no tiene tipo y no se puede inferir',
    explain: 'Con `noImplicitAny`, TypeScript necesita saber el tipo del parámetro. Si no puede inferirlo por contexto, debes declararlo.',
    hint: 'Pregúntate qué forma tiene el valor que va a recibir el parámetro y anótalo en la firma.',
    question: '¿Qué tipo de dato entra realmente en esta función?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/functions.html#parameter-type-annotations'
  },
  7031: {
    title: 'Un enlace de parámetro no tiene tipo',
    explain: 'En un callback, TypeScript no puede deducir el tipo del parámetro y el modo estricto no permite un `any` implícito.',
    hint: 'Esta vez el tipo suele estar en la firma de la función que recibe el callback. Mira qué te ofrece esa firma.',
    question: '¿Quién llama a este callback y con qué tipo de valor?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/functions.html#function-type-expressions'
  },
  18046: {
    title: 'Un valor es de tipo unknown',
    explain: '`unknown` obliga a comprobar el valor antes de usarlo. Es una protección, no un castigo.',
    hint: 'Estrecha el tipo con `typeof`, una comprobación de propiedades o una guarda propia.',
    question: '¿Qué comprobación demuestra que ese valor ya tiene la forma que necesitas?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html#the-unknown-type'
  },
  18048: {
    title: 'El valor podría ser undefined',
    explain: 'La propiedad o variable puede no existir en ese punto. El acceso directo es inseguro.',
    hint: 'Usa una guarda o `?.`. Después del `if`, comprueba que TypeScript ya considera seguro el acceso.',
    question: '¿Qué condición garantiza que el valor existe justo aquí?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html#optional-chaining'
  },
  2588: {
    title: 'No puedes reasignar una constante',
    explain: '`const` impide reasignar el enlace. El contenido de un objeto todavía puede cambiar, pero el nombre no.',
    hint: 'Decide si necesitas otro nombre para el nuevo valor o si deberías construir un objeto nuevo.',
    question: '¿Qué intentas cambiar: el enlace o el contenido?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#const-declarations'
  },
  2769: {
    title: 'La sobrecarga no coincide',
    explain: 'Ninguna de las firmas disponibles acepta esa combinación de argumentos.',
    hint: 'Compara los argumentos con cada firma. A veces el problema está en un solo valor.',
    question: '¿Qué firma esperabas usar y qué argumentos le estás pasando?',
    resource: 'https://www.typescriptlang.org/docs/handbook/2/functions.html'
  }
};

const FALLBACKS = [
  {
    test: (message) => /not assignable|assignable to/i.test(message),
    hint: HINTS[2322]
  },
  {
    test: (message) => /does not exist on type|Property .* does not exist/i.test(message),
    hint: HINTS[2339]
  },
  {
    test: (message) => /possibly .*null|possibly .*undefined/i.test(message),
    hint: HINTS[2531]
  },
  {
    test: (message) => /implicitly has an .*any|implicitly any/i.test(message),
    hint: HINTS[7006]
  }
];

function getHint(diagnostic) {
  return HINTS[diagnostic.code] || FALLBACKS.find((entry) => entry.test(diagnostic.message || ''))?.hint || {
    title: diagnostic.code < 2000 ? 'Revisa la forma del código' : 'Revisa el contrato de tipos',
    explain: diagnostic.code < 2000
      ? 'El compilador encontró una construcción que no encaja con la sintaxis que espera TypeScript.'
      : 'TypeScript encontró una relación entre valores y tipos que no puede garantizar.',
    hint: 'Divide la línea en partes pequeñas y pregúntate qué tipo tiene cada una. Cambia una sola cosa y vuelve a compilar.',
    question: '¿Qué esperaba el compilador y qué encontró realmente?',
    resource: 'https://www.typescriptlang.org/docs/'
  };
}

function formatWhen(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('es-ES', {
      dateStyle: 'long',
      timeStyle: 'short'
    }).format(date);
  } catch (error) {
    return date.toISOString();
  }
}

function errorLocation(diagnostic) {
  if (!diagnostic.line) return 'sin ubicación';
  return `línea ${diagnostic.line}, columna ${diagnostic.column}`;
}

function plainInline(text) {
  return String(text || '')
    .replace(/\|/g, '\\|')
    .replace(/\n/g, ' ')
    .slice(0, 420);
}

function sourceSnippet(diagnostic) {
  const text = String(diagnostic.sourceLine || '').trim();
  if (!text) return '';
  return text.length > 180 ? `${text.slice(0, 177)}…` : text;
}

function uniqueHints(diagnostics) {
  const seen = new Set();
  const concepts = [];
  for (const diagnostic of diagnostics) {
    const hint = getHint(diagnostic);
    const key = `${diagnostic.code}|${hint.title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    concepts.push({ code: diagnostic.code, hint });
  }
  return concepts;
}

function buildLocalNotes({ code = '', diagnostics = [], fileName = 'mi-espacio.ts', strict = true } = {}) {
  const when = formatWhen();
  const total = diagnostics.length;
  const concepts = uniqueHints(diagnostics);
  const lines = [];
  lines.push('# Cuaderno del mentor · TypeCraft');
  lines.push('');
  lines.push(`> ${when} · \`${fileName}\` · ${total === 1 ? '1 error' : `${total} errores`} · modo ${strict ? 'estricto' : 'flexible'}`);
  lines.push('>');
  lines.push('> Estas notas son una **guía para pensar**. No contienen la solución completa: la corrección la haces tú.');
  lines.push('');
  lines.push('## Lo que ha detectado el compilador');
  lines.push('');
  lines.push('| # | Código | Ubicación | Mensaje |');
  lines.push('|---|--------|-----------|---------|');
  diagnostics.forEach((diagnostic, index) => {
    lines.push(`| ${index + 1} | TS${diagnostic.code} | ${errorLocation(diagnostic)} | ${plainInline(diagnostic.message)} |`);
  });
  lines.push('');
  lines.push('### Fragmentos señalados');
  diagnostics.slice(0, 8).forEach((diagnostic, index) => {
    const snippet = sourceSnippet(diagnostic);
    lines.push('');
    lines.push(`**${index + 1}. TS${diagnostic.code} · ${errorLocation(diagnostic)}**`);
    lines.push('');
    lines.push(`> ${plainInline(diagnostic.message)}`);
    if (snippet) {
      lines.push('');
      lines.push('```ts');
      lines.push(snippet);
      lines.push('```');
    }
  });
  lines.push('');
  if (concepts.length) {
    lines.push('## Conceptos que conviene revisar');
    concepts.forEach(({ code, hint }) => {
      lines.push('');
      lines.push(`### ${hint.title} · TS${code}`);
      lines.push('');
      lines.push(`**Qué ocurre:** ${hint.explain}`);
      lines.push('');
      lines.push(`**Pista:** ${hint.hint}`);
      lines.push('');
      lines.push(`**Pregúntate:** ${hint.question}`);
      if (hint.resource) {
        lines.push('');
        lines.push(`**Para leer:** [Documentación de TypeScript](${hint.resource})`);
      }
    });
    lines.push('');
  }
  lines.push('## Ruta de tres pasos');
  lines.push('');
  lines.push('1. **Localiza el desajuste.** Compara el tipo esperado con el valor real en la línea señalada; no cambies nada todavía.');
  lines.push('2. **Formula una hipótesis.** Escribe en una frase qué crees que está mal y por qué. Si no puedes, vuelve al concepto de arriba.');
  lines.push('3. **Cambia una sola cosa.** Recompila. Si aparece otro error, es información nueva: repite el proceso.');
  lines.push('');
  lines.push('## Micro-ejercicio');
  lines.push('');
  lines.push('Sin mirar la solución, escribe un ejemplo mínimo de 3–6 líneas que reproduzca el mismo tipo de desajuste. Después corrígelo y anota qué regla de tipos aprendiste.');
  lines.push('');
  lines.push('## Antes de pedir la respuesta');
  lines.push('');
  lines.push('- ¿Puedo explicar con mis palabras qué espera el compilador?');
  lines.push('- ¿He comprobado el tipo de cada valor, no solo el nombre de la variable?');
  lines.push('- ¿Mi cambio soluciona el concepto o solo esconde el error?');
  lines.push('');
  lines.push('## Recursos oficiales');
  lines.push('');
  lines.push('- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)');
  lines.push('- [Everyday Types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html)');
  lines.push('- [Type Compatibility](https://www.typescriptlang.org/docs/handbook/type-compatibility.html)');
  lines.push('- [Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)');
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('*Notas generadas localmente por TypeCraft. La IA no ha intervenido en esta versión.*');
  lines.push('');
  return lines.join('\n');
}

function buildPrompt({ code = '', diagnostics = [], fileName = 'mi-espacio.ts', strict = true } = {}) {
  const system = [
    'Eres "Mentor", el tutor de TypeScript de TypeCraft. Enseñas a una persona que está aprendiendo.',
    '',
    'REGLAS ABSOLUTAS:',
    '1. Nunca des la solución completa ni reescribas el archivo corregido. No entregues un diff final ni el código entero arreglado.',
    '2. Enseña el concepto que hay detrás del error, no solo el arreglo superficial.',
    '3. Da pistas progresivas: de la más suave a la más concreta. La última pista puede señalar el lugar exacto, pero no la línea corregida.',
    '4. Puedes usar fragmentos ilustrativos de 1–3 líneas como mucho, y solo para explicar un concepto, nunca la corrección del ejercicio.',
    '5. Termina con una pregunta socrática y un micro-ejercicio para que la persona practique.',
    '6. Si el código no tiene errores, dilo y propone una mejora pequeña que refuerce un concepto, sin reescribirlo.',
    '7. Responde en español claro y cercano. No inventes APIs ni comportamientos: si algo es dudoso, dilo.',
    '8. No repitas el mensaje del compilador sin traducirlo a lenguaje humano.',
    '9. Agrupa errores por concepto si hay varios parecidos.',
    '',
    'FORMATO OBLIGATORIO (Markdown, sin envolver todo en un bloque de código):',
    '## Qué está pasando',
    'Una explicación breve y humana, en 2–3 frases.',
    '',
    '## El concepto',
    'Explica la regla de TypeScript con una analogía o un ejemplo mínimo. Sin resolver el ejercicio.',
    '',
    '## Pistas progresivas',
    '1. Pista suave…',
    '2. Pista media…',
    '3. Pista concreta, sin dar la línea corregida.',
    '',
    '## Preguntas para pensar',
    '- 2 o 3 preguntas socráticas.',
    '',
    '## Micro-ejercicio',
    'Un ejercicio corto y distinto que refuerce el mismo concepto.',
    '',
    '## Autochequeo',
    'Una lista de 2–3 comprobaciones que la persona puede hacer sola antes de volver a compilar.',
    '',
    'Recuerda: el objetivo es que la persona aprenda a corregir, no que copie una solución.'
  ].join('\n');

  const errorLines = diagnostics.map((diagnostic, index) => (
    `${index + 1}. TS${diagnostic.code} en ${errorLocation(diagnostic)}: ${plainInline(diagnostic.message)}`
  )).join('\n');

  const hintLines = uniqueHints(diagnostics).map(({ code, hint }) => (
    `- TS${code} · ${hint.title}: ${hint.hint}`
  )).join('\n');

  const user = [
    `Archivo: ${fileName}`,
    `Modo estricto: ${strict ? 'sí' : 'no'}`,
    '',
    'CÓDIGO ACTUAL (no lo reescribas):',
    '```ts',
    String(code).slice(0, 12000),
    '```',
    '',
    'DIAGNÓSTICOS DEL COMPILADOR:',
    errorLines || 'Sin errores.',
    '',
    'PISTAS LOCALES DE APOYO (puedes inspirarte, pero no las copies literalmente):',
    hintLines || 'Sin pistas locales.',
    '',
    'Escribe las notas para la persona. No incluyas la solución ni el archivo corregido.'
  ].join('\n');

  return { system, user };
}

function cleanAIResponse(text) {
  let clean = String(text || '').trim();
  if (!clean) return '';
  if (/^```(?:markdown|md)?\s*\n[\s\S]*\n```$/i.test(clean)) {
    clean = clean.replace(/^```(?:markdown|md)?\s*\n/i, '').replace(/\n```$/i, '').trim();
  }
  return clean.slice(0, 18000);
}

function buildAIHeader({ fileName = 'mi-espacio.ts', diagnostics = [], providerLabel = 'IA', model = '' } = {}) {
  const when = formatWhen();
  const total = diagnostics.length;
  return [
    '# Mentoría de TypeCraft',
    '',
    `> ${when} · \`${fileName}\` · ${total === 1 ? '1 error' : `${total} errores`} · ${providerLabel}${model ? ` (${model})` : ''}`,
    '>',
    '> La IA propone **pistas y preguntas**, no soluciones. Contrástala con la documentación y decide tú el cambio.',
    ''
  ].join('\n');
}

function buildAIAttachment({ diagnostics = [] } = {}) {
  const lines = [
    '',
    '---',
    '',
    '## Anexo · diagnóstico técnico',
    '',
    'Estos son los mensajes originales del compilador, por si quieres revisarlos mientras trabajas:',
    ''
  ];
  diagnostics.forEach((diagnostic, index) => {
    lines.push(`${index + 1}. **TS${diagnostic.code}** · ${errorLocation(diagnostic)} — ${plainInline(diagnostic.message)}`);
    if (diagnostic.sourceLine) {
      lines.push('');
      lines.push('```ts');
      lines.push(sourceSnippet(diagnostic));
      lines.push('```');
      lines.push('');
    }
  });
  lines.push('*Notas generadas por TypeCraft. La IA puede equivocarse; tu criterio manda.*');
  lines.push('');
  return lines.join('\n');
}

async function readJsonResponse(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`La respuesta del proveedor no es JSON válido. ${text.slice(0, 160)}`);
  }
}

async function requestPollinations({ system, user, model }) {
  const response = await fetch('https://text.pollinations.ai/openai', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify({
      model: model || 'openai-fast',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ],
      temperature: 0.35,
      max_tokens: 1400,
      referrer: 'typecraft-app'
    }),
    signal: AbortSignal.timeout(45000)
  });
  const data = await readJsonResponse(response);
  if (!response.ok) {
    throw new Error(`Pollinations respondió ${response.status}. ${JSON.stringify(data).slice(0, 180)}`);
  }
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('Pollinations devolvió una respuesta vacía.');
  return text;
}

async function requestGemini({ system, user, model, apiKey }) {
  if (!apiKey) throw new Error('Añade una clave de Google AI Studio en Ajustes.');
  const cleanModel = (model || 'gemini-2.5-flash').replace(/^models\//, '');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cleanModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { temperature: 0.35, maxOutputTokens: 1500, topP: 0.9 }
    }),
    signal: AbortSignal.timeout(45000)
  });
  const data = await readJsonResponse(response);
  if (!response.ok) {
    throw new Error(`Gemini respondió ${response.status}. ${data?.error?.message || ''}`.trim());
  }
  const text = data?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('\n');
  if (!text) throw new Error('Gemini devolvió una respuesta vacía.');
  return text;
}

async function requestGroq({ system, user, model, apiKey }) {
  if (!apiKey) throw new Error('Añade una clave de Groq en Ajustes.');
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model || 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ],
      temperature: 0.35,
      max_tokens: 1400
    }),
    signal: AbortSignal.timeout(45000)
  });
  const data = await readJsonResponse(response);
  if (!response.ok) {
    throw new Error(`Groq respondió ${response.status}. ${data?.error?.message || ''}`.trim());
  }
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('Groq devolvió una respuesta vacía.');
  return text;
}

async function consultMentor(settings = {}, payload = {}) {
  const provider = PROVIDERS[settings.provider] || PROVIDERS.pollinations;
  if (provider.id === 'local') {
    throw new Error('El proveedor está en modo local. Activa una IA en Ajustes.');
  }
  if (provider.needsKey && !settings.apiKey) {
    throw new Error(`El proveedor ${provider.label} necesita una clave. Añádela en Ajustes o usa Pollinations.`);
  }
  const { system, user } = buildPrompt(payload);
  const model = settings.model || provider.model;
  const args = { system, user, model, apiKey: settings.apiKey };
  let text;
  if (provider.id === 'gemini') text = await requestGemini(args);
  else if (provider.id === 'groq') text = await requestGroq(args);
  else text = await requestPollinations(args);
  const clean = cleanAIResponse(text);
  if (!clean) throw new Error('La IA devolvió una respuesta vacía.');
  return { text: clean, provider: provider.id, providerLabel: provider.label, model };
}

function buildEnrichedNotes({ aiText, payload }) {
  return [
    buildAIHeader({
      fileName: payload.fileName,
      diagnostics: payload.diagnostics,
      providerLabel: payload.providerLabel,
      model: payload.model
    }),
    aiText.trim(),
    buildAIAttachment({ diagnostics: payload.diagnostics })
  ].join('\n');
}

module.exports = {
  PROVIDERS,
  buildLocalNotes,
  buildPrompt,
  buildEnrichedNotes,
  consultMentor,
  getHint,
  uniqueHints,
  formatWhen
};
