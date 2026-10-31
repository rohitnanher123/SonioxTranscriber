interface Token {
  text: string;
  speaker?: string;
}



/**
 * Converts Soniox transcript JSON into speaker-based plain text
 */
export async function convertToTextFormat(data: any): Promise<string> {
  const tokens: Token[] = data?.tokens || [];

  let result: string[] = [];
  let currentSpeaker: string | null = null;
  let currentLine: string[] = [];

  for (const token of tokens) {
    if (!token?.text) continue;

    const speaker = token.speaker ?? "unknown";

    // Speaker change → flush previous line
    if (currentSpeaker !== speaker) {
      if (currentLine.length > 0 && currentSpeaker !== null) {
        result.push(
          `Speaker ${currentSpeaker}: ${currentLine.join(" ").trim()}`
        );
      }

      currentSpeaker = speaker;
      currentLine = [];
    }

    currentLine.push(token.text);
  }

  // Flush last speaker block
  if (currentLine.length > 0 && currentSpeaker !== null) {
    result.push(
      `Speaker ${currentSpeaker}: ${currentLine.join(" ").trim()}`
    );
  }

  return result.join("\n\n");
}
