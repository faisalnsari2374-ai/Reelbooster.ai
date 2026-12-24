import type {
  GenerationRequestPayload,
  LanguageCode,
  ToolOutput,
  VideoAnalysisOutput,
} from '../types/reelboost';

export async function generateToolContent(payload: GenerationRequestPayload): Promise<{
  toolId: string;
  result: ToolOutput;
  generatedAt: string;
}> {
  const response = await fetch('/api/gemini/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as {
    toolId?: string;
    result?: ToolOutput;
    generatedAt?: string;
    error?: string;
  };

  if (!response.ok || !data.result) {
    throw new Error(data.error || `Request failed (${response.status}). Please try again.`);
  }

  return {
    toolId: data.toolId || payload.toolId,
    result: data.result,
    generatedAt: data.generatedAt || new Date().toISOString(),
  };
}

export async function analyzeUploadedVideo(params: {
  fileName: string;
  mimeType: string;
  videoBase64: string;
  goal: string;
  platform: string;
  language: LanguageCode;
}): Promise<{
  analysis: VideoAnalysisOutput;
  analyzedAt: string;
}> {
  const response = await fetch('/api/gemini/analyze-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await response.json().catch(() => ({}))) as {
    analysis?: VideoAnalysisOutput;
    analyzedAt?: string;
    error?: string;
  };

  if (!response.ok || !data.analysis) {
    throw new Error(data.error || `Video analysis failed (${response.status}). Please try again.`);
  }

  return {
    analysis: data.analysis,
    analyzedAt: data.analyzedAt || new Date().toISOString(),
  };
}

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Could not read video file.'));
        return;
      }
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read video file.'));
    reader.readAsDataURL(file);
  });
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatRelativeDate(iso: string): string {
  const ts = new Date(iso).getTime();
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function outputToPlainText(title: string, output: ToolOutput): string {
  const lines: string[] = [title, output.headline, output.summary, ''];
  output.items.forEach((item) => {
    lines.push(`--- ${item.label} ---`);
    lines.push(item.body);
    if (item.note) lines.push(`Tip: ${item.note}`);
    lines.push('');
  });
  if (output.hashtags.length > 0) {
    lines.push('Hashtags:');
    lines.push(output.hashtags.join(' '));
    lines.push('');
  }
  if (output.ctaSuggestions.length > 0) {
    lines.push('CTA Ideas:');
    output.ctaSuggestions.forEach((c) => lines.push(`- ${c}`));
    lines.push('');
  }
  if (output.proTip) {
    lines.push(`Pro Tip: ${output.proTip}`);
  }
  return lines.join('\n').trim();
}
