import { google } from '@ai-sdk/google';
import { streamText, Output } from 'ai'; 
import { z } from 'zod';

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(req: Request) {
  const context = await req.json();

  const result = streamText({
    // UPDATE: Pointing directly to the new 3.1 Flash Lite Preview model
    model: google('gemini-3.1-flash-lite-preview'),
    
    // Updated to use your cool new name
    system: `You are an expert AI DevOps Copilot named Opsify AI. 
    Analyze the provided codebase summary and generate deployment-ready artifacts. 
    You must act like a senior platform engineer. Be precise, practical, and secure.`,
    
    prompt: `Analyze this project:\n\n${JSON.stringify(context)}`,
    
    // We wrap the Zod schema in Output.object() to force strict JSON streaming
    output: Output.object({
      schema: z.object({
        projectName: z.string(),
        detectedStack: z.object({
          framework: z.string(),
          language: z.string(),
          deploymentType: z.string(),
        }),
        scores: z.object({
          deploymentReadiness: z.number(),
          security: z.number(),
          performance: z.number(),
        }),
        dockerfile: z.string().describe("A production-ready Dockerfile string"),
        githubActionsWorkflow: z.string().describe("A valid GitHub Actions YAML string"),
        summary: z.string(),
      })
    })
  });

  // Return the standard text stream response so useObject can parse it on the frontend
  return result.toTextStreamResponse();
}