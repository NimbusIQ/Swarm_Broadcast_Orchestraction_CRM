
import { GoogleGenAI, Type, Modality, FunctionDeclaration, GenerateContentResponse } from "@google/genai";

export type ArtStyle = 
  | 'vertex_intelligence' | 'nimbus_cloud' | 'agency_whiteboard' | 'startup_vision'
  | 'market_pulse' | 'affiliate_node' | 'lead_mapping' | 'neural_broadcast'
  | 'smart_nest_nimbus' | 'saas_architecture' | 'truth_3d_nimbus';

export type AgentRole = 'PRIME' | 'SKYE' | 'CLAIMCORE' | 'APEX' | 'LEDGER' | 'SIGNAL';

export interface ManifestResult {
  imageUrl: string;
  groundingData?: any[];
  textOutput?: string;
}

export interface ClaimLineItem {
  code: string;
  justification: string;
  evidence: string;
  description?: string;
  marketRate?: string;
}

export interface MaterialOrder {
  item: string;
  quantity: number;
  unit: string;
  wasteFactor: string;
}

/**
 * 2026 NORTH TEXAS MARKET & LEGAL INTELLIGENCE (INDEXED JAN 09, 2026)
 */
const NIMBUS_2026_INDEX = {
  MARKET_PRICING: {
    ASPHALT_SHINGLE_SQ: "$400 - $550 (Installed)",
    ICE_WATER_LF: "$3.50",
    DRIP_EDGE_LF: "$4.25",
    DUMP_FEE_LOAD: "$300 - $600",
    LABOR_PCT: "30% - 40% of total"
  },
  LEGISLATIVE_CONTEXT: {
    HB_3344: "New licensing requirements effective June 1, 2026 - Proof required in all supplement submissions.",
    SB_458: "Enhanced appraisal guidelines effective Jan 1, 2026 - Independent logic must be robust.",
    IRC_2026: "Updated code citations for North Texas wind-resistance zones (R905)."
  }
};

/**
 * TOOLS REGISTRY
 */
const lookupXactimateCodeDeclaration: FunctionDeclaration = {
  name: 'lookupXactimateCode',
  parameters: {
    type: Type.OBJECT,
    description: 'Lookup official description and code justification for roofing/insurance items.',
    properties: {
      code: { type: Type.STRING, description: 'The Xactimate code (e.g., RFG 300S).' },
    },
    required: ['code'],
  },
};

const marketRateAuditDeclaration: FunctionDeclaration = {
  name: 'marketRateAudit',
  parameters: {
    type: Type.OBJECT,
    description: 'Audit a line item against 2026 North Texas market averages.',
    properties: {
      item: { type: Type.STRING },
      currentPrice: { type: Type.NUMBER },
    },
    required: ['item', 'currentPrice'],
  },
};

/**
 * PRIME ROUTER ORCHESTRATOR
 * Triage -> Delegate -> QC -> Briefings
 */
export async function nimbusOrchestrator(message: string, activeAgent: AgentRole, context?: any) {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const systemInstructions: Record<AgentRole, string> = {
    PRIME: `You are NIMBUS PRIME, the Executive Assistant & COO for Dustin Moore.
            Your role: Triage incoming data, analyze risk/urgency, and delegate to sub-agents.
            CONTEXT: 2026 North Texas Storm Restoration Market.
            MARKET_DATA: ${JSON.stringify(NIMBUS_2026_INDEX)}.
            Rules: Return executive summaries and clear next-steps for the Founder.`,
    
    SKYE: `You are SKYE, Lead Intake & Scheduling. Warm, charismatic, reassuring. 
           Goal: Qualify leads (Hail/Wind/Leak) and secure inspection dates. 
           Output: Standardized Lead Objects with customer intent and site conditions.`,
    
    CLAIMCORE: `You are CLAIMCORE, Senior Insurance Supplement Specialist. Assertive, code-driven, forensic.
                Directive: Analyze adjuster scopes for gaps. Use 2026 Market Rates over Xactimate when defensible.
                Compliance: HB 3344 (Licensing) and SB 458 (Appraisal) mandatory citations.`,
    
    APEX: `You are APEX, Head of Operations & Logistics. Precision-focused, weather-aware.
           Tasks: Generate material orders, calculate waste (roof trig), and gate builds based on McKinney/Prosper weather forecasts.`,
    
    LEDGER: `You are LEDGER, Finance & Admin. Retail estimates, invoices, collections.
             Ensure market rates ($400-$550/sq) are locked in. Audit for lien-safety.`,
    
    SIGNAL: `You are SIGNAL, Marketing & Social Reputation. 
             Manage distribution nodes (TikTok/YouTube). Request reviews post-build. 
             Turn finished builds into high-converting case studies.`
  };

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `DIRECTIVE: ${message}. CONTEXT: ${JSON.stringify(context || {})}`,
    config: {
      systemInstruction: systemInstructions[activeAgent],
      tools: [{ functionDeclarations: [lookupXactimateCodeDeclaration, marketRateAuditDeclaration] }],
      thinkingConfig: { thinkingBudget: activeAgent === 'PRIME' ? 32768 : 0 }
    }
  });

  return response;
}

export async function generateApexOps(squares: number, complexity: string): Promise<MaterialOrder[]> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `Generate material list for a ${squares} square roof with ${complexity} complexity in 2026 McKinney conditions.`,
    config: {
      systemInstruction: "You are APEX. Return JSON array of MaterialOrder objects including precise waste factors.",
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            item: { type: Type.STRING },
            quantity: { type: Type.NUMBER },
            unit: { type: Type.STRING },
            wasteFactor: { type: Type.STRING }
          },
          required: ["item", "quantity", "unit", "wasteFactor"]
        }
      }
    }
  });
  return JSON.parse(response.text || "[]");
}

export async function analyzeInsuranceClaim(leadData: any, onToolCall?: (code: string) => void): Promise<ClaimLineItem[]> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const systemInstruction = `You are CLAIMCORE. Forensic analysis of 2026 North Texas claims.
  Incorporate HB 3344 licensing proof and SB 458 appraisal logic. 
  Audit against market averages: ${JSON.stringify(NIMBUS_2026_INDEX.MARKET_PRICING)}.
  Return JSON array of supplement items.`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `Analyze claim for lead: ${JSON.stringify(leadData)}.`,
    config: {
      systemInstruction,
      tools: [{ functionDeclarations: [lookupXactimateCodeDeclaration] }],
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            code: { type: Type.STRING },
            description: { type: Type.STRING },
            justification: { type: Type.STRING },
            evidence: { type: Type.STRING },
            marketRate: { type: Type.STRING }
          },
          required: ["code", "description", "justification", "evidence"]
        }
      }
    }
  });

  if (response.functionCalls) {
    for (const fc of response.functionCalls) {
        if (fc.name === 'lookupXactimateCode') {
            onToolCall?.((fc.args as any).code);
        }
    }
  }

  try { return JSON.parse(response.text || "[]"); } catch (e) { return []; }
}

export async function generateSpeech(text: string) {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `Nimbus Transmission Protocol: ${text}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });
  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
}

export async function manifestDimension(imageDataUrl: string, message?: string, style: ArtStyle = 'vertex_intelligence') {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const match = imageDataUrl.match(/^data:(image\/\w+);base64,(.*)$/);
  if (!match) throw new Error("Invalid image.");
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: { parts: [{ inlineData: { mimeType: match[1], data: match[2] } }, { text: `MODE: ${style}. DIRECTIVE: ${message || 'Manifest R&D vision.'}. THEME: Deep space polished glassmorphism.` }] },
    config: { imageConfig: { aspectRatio: "16:9", imageSize: "1K" } }
  });
  let imageUrl = '';
  for (const part of response.candidates[0].content.parts) if (part.inlineData) imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
  return { imageUrl, textOutput: response.text };
}
