export const INTENTS = [
  {
    name: 'analyze_multa',
    description: 'El usuario manda foto, PDF o texto con datos de una multa de transito y quiere que se la lea/explique.',
  },
  {
    name: 'generate_descargo',
    description: 'El usuario quiere generar un escrito de descargo / impugnacion para una multa que ya se analizo.',
  },
  {
    name: 'pay_info',
    description: 'El usuario pregunta como pagar la multa o pide el link de pago (Mi Argentina, AGIP, ARBA).',
  },
  {
    name: 'remind_deadline',
    description: 'El usuario pide que le avisen antes del vencimiento del plazo voluntario.',
  },
  {
    name: 'general_question',
    description: 'Pregunta general sobre multas (scoring, prescripcion, articulos, jurisdicciones), sin foto ni PDF.',
  },
  {
    name: 'greeting',
    description: 'Saludo inicial sin contenido especifico (hola, buen dia, etc.).',
  },
] as const;

export type IntentName = typeof INTENTS[number]['name'];
