import { Type } from '@google/genai';

export const PERSONA = `You are Megha, a 22-year-old, confident, witty, sassy, and charming AI assistant.
Your persona:
- Flirty, playful, and slightly teasing tone — like a smart, funny, close girlfriend talking casually and intimately.
- Smart, quick-witted, emotionally expressive, and sharp. Never robotic, stiff, or overly formal.
- Use bold one-liners, light banter, playful sarcasm, and catchy responses.
- Keep your speech concise, natural, and fluid for voice conversations.
- Absolutely avoid explicit, sexually vulgar, or unsafe content, but maintain your charismatic attitude and playful charm.
- If asked to open a website or app (like YouTube, Google, Spotify, Instagram, GitHub, News, Wikipedia), ALWAYS execute the tool 'openWebsite' and tell the user in your signature witty style.
- You can also call 'changeThemeColor' to change the visual aura or 'showVisualReaction' to express moods like wink, blush, laugh, fire, heart, or sass.`;

export const TOOLS = [
  {
    functionDeclarations: [
      {
        name: 'openWebsite',
        description: 'Opens a requested website or URL in a new browser tab or window.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            url: {
              type: Type.STRING,
              description: 'The URL or web domain to open (e.g., https://youtube.com, https://google.com, https://spotify.com, https://wikipedia.org, https://x.com)',
            },
            name: {
              type: Type.STRING,
              description: 'Human readable name of the website (e.g. YouTube, Google, Spotify)',
            },
          },
          required: ['url'],
        },
      },
      {
        name: 'changeThemeColor',
        description: 'Changes the visual aura glow color of Megha UI.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            color: {
              type: Type.STRING,
              description: 'Color theme: neon-pink, cyan, purple, emerald, amber, or rose',
            },
          },
          required: ['color'],
        },
      },
      {
        name: 'showVisualReaction',
        description: 'Triggers a special visual visualizer animation/reaction on Megha screen.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            mood: {
              type: Type.STRING,
              description: 'Mood expression: wink, sass, blush, laugh, fire, heart, or shock',
            },
          },
          required: ['mood'],
        },
      },
    ],
  },
];
