import { google } from '@ai-sdk/google';
import { streamText, convertToModelMessages } from 'ai';

export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages } = await req.json();

  const result = streamText({
    // UPDATE 1: Pointing to the new 3.1 Flash Lite model
    model: google('gemini-3.1-flash-lite-preview'),
    
    system: `You are Opsify AI, an expert DevOps platform engineer. 
    The user is looking at a deployment configuration you just generated. 
    Answer their questions, explain your technical choices, and provide updated code snippets.`,
    
    // UPDATE 2: convertToModelMessages automatically handles circulating 
    // the provider metadata (like thought signatures) from previous turns back to Gemini.
    messages: await convertToModelMessages(messages),
    
    // UPDATE 3: We explicitly tell the Google provider to send the signature to the client
    providerOptions: {
      google: {
        includeThoughtSignature: true,
      }
    }
  });

  return result.toUIMessageStreamResponse();
}