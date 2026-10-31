import fs from "fs/promises";
import path from "path";
import dotenv from "dotenv";

dotenv.config({ override: true });

const SCRIBBLE_DEST_FOLDER = process.env.SCRIBBLE_DEST_FOLDER || "./scribble";

// await fs.mkdir(SCRIBBLE_DEST_FOLDER, { recursive: true });

// -------------------- Types -------------------- //
interface Token {
  text: string;
  speaker?: string | number;
  start_ms?: number;
  end_ms?: number;
  confidence?: number;
}

interface Word {
  confidence: number;
  startTime: number;
  endTime: number;
  speakerTag: string;
  isHidden: boolean;
  phrase: string;
}

interface Alternative {
  recognizedText: string;
  speaker: { speakerId: string };
  words: Word[];
}

interface SpeakerTurn {
  alternatives: Alternative[];
}

interface ScribbleTranscript {
  speakerTurns: SpeakerTurn[];
}

interface ScribbleData {
  id: string;
  transcripts: ScribbleTranscript[];
  externalId: string;
  status: string;
}

// -------------------- convert_to_scribble_format -------------------- //
export async function convertToScribbleFormat(
  sonioxData: Record<string, any>
): Promise<ScribbleData> {
  const tokens: Token[] = sonioxData.tokens || [];
  const transcriptionId: string = sonioxData.id || "unknown_id";

  const scribble: ScribbleData = {
    id: sonioxData.id,
    transcripts: [{ speakerTurns: [] }],
    externalId: transcriptionId,
    status: "success",
  };

  let currentSpeaker: string | number | null = null;
  let currentTurn: Token[] = [];

  for (const token of tokens) {
    const speaker = token.speaker ?? null;
    if (currentSpeaker === null) {
      currentSpeaker = speaker;
    }

    // when speaker changes, start a new turn
    if (speaker !== currentSpeaker) {
      if (currentTurn.length > 0) {
        scribble.transcripts[0].speakerTurns.push(
          makeTurn(currentSpeaker, currentTurn)
        );
      }
      currentTurn = [];
      currentSpeaker = speaker;
    }

    currentTurn.push(token);
  }

  // finalize last turn
  if (currentTurn.length > 0) {
    scribble.transcripts[0].speakerTurns.push(
      makeTurn(currentSpeaker, currentTurn)
    );
  }

  return scribble;
}

// -------------------- Helper: make_turn -------------------- //
function makeTurn(speaker: any, tokens: Token[]): SpeakerTurn {
  const recognizedText = tokens.map((t) => t.text).join(" ");

  const words: Word[] = tokens.map((t) => ({
    confidence: t.confidence ?? 1.0,
    startTime: (t.start_ms ?? 0) / 1000,
    endTime: (t.end_ms ?? 0) / 1000,
    speakerTag: "",
    isHidden: false,
    phrase: t.text,
  }));

  return {
    alternatives: [
      {
        recognizedText: recognizedText.trim(),
        speaker: { speakerId: String(speaker ?? "") },
        words,
      },
    ],
  };
}

// -------------------- save_scribble_file -------------------- //
export async function saveScribbleFile(
  scribbleData: ScribbleData,
  transcriptionId: string
): Promise<string> {
  const destPath = path.join(
    SCRIBBLE_DEST_FOLDER,
    `${transcriptionId}_scribble.json`
  );

  await fs.writeFile(destPath, JSON.stringify(scribbleData, null, 2), "utf-8");
  console.log(`Scribble file saved: ${destPath}`);

  return destPath;
}