"use client";

import { useState } from "react";
// We can use the stable useObject now instead of experimental!
import { experimental_useObject as useObject, useChat } from "@ai-sdk/react";
import { z } from "zod";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

const analyzeSchema = z.object({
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
  dockerfile: z.string(),
  githubActionsWorkflow: z.string(),
  summary: z.string(),
});

export default function HostPilotWorkspace() {
  const [projectInput, setProjectInput] = useState("");
  
  // FIX 1: We manually track the chat input state for V5
  const [chatInput, setChatInput] = useState("");

  const { object, submit, isLoading } = useObject({
    api: "/api/analyze",
    schema: analyzeSchema,
  });

  // FIX 2: useChat is massively simplified in V5
  const { messages, sendMessage } = useChat();

  return (
    <div className="h-screen w-full flex flex-col bg-background text-foreground">
      {/* Top Navbar */}
      <header className="flex h-14 items-center border-b px-4 lg:px-6">
        <h1 className="font-bold text-xl tracking-tight">Opsify AI</h1>
        <Badge variant="outline" className="ml-4 bg-zinc-100 dark:bg-zinc-800">
          Beta Workspace
        </Badge>
        
        {object?.detectedStack && (
          <div className="ml-auto flex gap-2">
            <Badge className="bg-blue-600 text-white hover:bg-blue-600">
              {object.detectedStack.framework}
            </Badge>
            <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
              {object.detectedStack.deploymentType}
            </Badge>
          </div>
        )}
      </header>

      {/* Main 3-Panel Workspace */}
      <ResizablePanelGroup orientation="horizontal" className="flex-1">
        
        {/* PANEL 1: Project Input */}
        <ResizablePanel defaultSize={20} minSize={15} className="bg-zinc-50 dark:bg-zinc-950">
          <div className="flex h-full flex-col p-4 border-r">
            <h2 className="font-semibold mb-4 text-sm">Project Source</h2>
            <Textarea 
              placeholder="Paste your package.json or project description here..." 
              className="min-h-75 resize-none mb-4 font-mono text-xs"
              value={projectInput}
              onChange={(e) => setProjectInput(e.target.value)}
            />
            <Button 
              className="w-full font-semibold" 
              onClick={() => submit(projectInput)}
              disabled={isLoading || !projectInput}
            >
              {isLoading ? "Analyzing..." : "Analyze Codebase"}
            </Button>
          </div>
        </ResizablePanel>

        <ResizableHandle withHandle />

        {/* PANEL 2: Generated Artifacts */}
        <ResizablePanel defaultSize={50} minSize={30}>
          <ScrollArea className="h-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-semibold">Generated Dockerfile</h2>
              {object?.scores && (
                <Badge variant="secondary">
                  Readiness: {object.scores.deploymentReadiness}/100
                </Badge>
              )}
            </div>
            
            <div className="rounded-md bg-zinc-950 p-4 font-mono text-sm text-green-400 mb-6 min-h-100 shadow-inner whitespace-pre-wrap">
              {object?.dockerfile ? object.dockerfile : <span className="text-zinc-500">Waiting for project analysis...</span>}
            </div>
            
            {object?.summary && (
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200 rounded-md text-sm">
                <strong>AI Summary:</strong> {object.summary}
              </div>
            )}
          </ScrollArea>
        </ResizablePanel>

        <ResizableHandle withHandle />
        
        {/* PANEL 3: AI Copilot Chat */}
        <ResizablePanel defaultSize={30} minSize={20} className="bg-zinc-50 dark:bg-zinc-950">
          <div className="flex h-full flex-col p-4 border-l">
            <h2 className="font-semibold mb-4 text-sm">Copilot Insights</h2>
            
            <ScrollArea className="flex-1 border rounded-md bg-background p-4 mb-4 shadow-sm">
              {messages.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  System initialized. I am ready to review your architecture or answer questions about the generated Dockerfile.
                </p>
              ) : (
                <div className="flex flex-col gap-4">
                  {messages.map((m) => (
                    <div key={m.id} className={m.role === 'user' ? 'text-blue-600 font-semibold' : 'text-zinc-800 dark:text-zinc-200'}>
                      <span className="text-xs text-zinc-400 block mb-1 uppercase tracking-wider">
                        {m.role === 'user' ? 'You' : 'Opsify AI'}
                      </span>
                      {/* FIX 3: V5 iterates over parts instead of content */}
                      <div className="text-sm whitespace-pre-wrap">
                        {m.parts?.map((part, i) => (
                          part.type === 'text' ? <span key={i}>{part.text}</span> : null
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
            
            {/* FIX 4: Form manually triggers sendMessage and clears input */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatInput.trim()) return;
                sendMessage({ text: chatInput });
                setChatInput("");
              }} 
              className="flex gap-2"
            >
              <Textarea 
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask Opsify to modify the Dockerfile..." 
                className="min-h-10 max-h-30 resize-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (!chatInput.trim()) return;
                    sendMessage({ text: chatInput });
                    setChatInput("");
                  }
                }}
              />
              <Button type="submit" className="h-auto px-4 bg-blue-600 hover:bg-blue-700 text-white">
                Send
              </Button>
            </form>
          </div>
        </ResizablePanel>

      </ResizablePanelGroup>
    </div>
  );
}