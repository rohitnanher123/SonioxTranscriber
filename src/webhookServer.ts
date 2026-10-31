 import express, { Request, Response } from "express";
import fs from "fs/promises";
import path from "path";
import dotenv from "dotenv";
import { convertToTextFormat } from "./formatters/convertToTextFormat";
import { convertToScribbleFormat, saveScribbleFile } from "./formatters/sonioxToScribbleFormatter";


dotenv.config({ override: true });

const SONIOX_API_KEY = process.env.SONIOX_API_KEY!;
const SONIOX_API_BASE_URL = process.env.SONIOX_API_BASE_URL!;
const DEST_FOLDER = process.env.DEST_FOLDER || "./transcripts";
const RAW_SONIOX_OUTPUT = process.env.RAW_SONIOX_OUTPUT || "./raw_transcripts";
const SONIOX_PLAIN_TEXT_FOLDER =
  process.env.SONIOX_PLAIN_TEXT_FOLDER || "./soniox_plain_text";

const app = express();
app.use(express.json());

// -------------------- MERGE TOKENS -------------------- //
interface Token {
  text: string;
  speaker?: string;
  start_ms?: number;
  end_ms?: number;
  confidence?: number;
  language?: string;
}

interface Word {
  text: string;
  start_ms?: number;
  end_ms?: number;
  speaker?: string;
  confidence?: number;
  language?: string;
}

function mergeTokensToWords(tokens: Token[]): Word[] {
  const words: Word[] = [];
  let currentWord: Word | null = null;

  for (const token of tokens) {
    if (token.language !== "en") {
      continue;
    }
    const { text, speaker, start_ms, end_ms, confidence, language } = token;

    if (text.startsWith(" ")) {
      if (currentWord) words.push(currentWord);
      currentWord = {
        text: text.trimStart(),
        start_ms,
        end_ms,
        speaker,
        confidence,
        language,
      };
    } else {
      if (currentWord) {
        currentWord.text += text;
        if (end_ms !== undefined) currentWord.end_ms = end_ms;
      } else {
        currentWord = { text, start_ms, end_ms, speaker, confidence, language };
      }
    }
  }

  if (currentWord) words.push(currentWord);
  return words;
}

// -------------------- FETCH HELPERS -------------------- //
async function fetchJSON(url: string, options: RequestInit = {}): Promise<any> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${SONIOX_API_KEY}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Fetch error ${res.status}: ${text}`);
  }

  return res.json();
}

// -------------------- FETCH AND SAVE TRANSCRIPT -------------------- //
async function fetchAndSaveTranscript(transcriptionId: string): Promise<void> {
  const data = await fetchJSON(
    `${SONIOX_API_BASE_URL}/transcriptions/${transcriptionId}/transcript`,
  );

  const tokens: Token[] = data.tokens || [];
  // Check whether translated tokens exist
  // const hasTranslation = tokens.some(
  //   (token: any) => token.translation_status === "translation"
  // );

  // // If translation exists, keep only English translated tokens.
  // // Otherwise keep all original tokens.
  // const filteredTokens = hasTranslation
  //   ? tokens.filter(
  //       (token: any) =>
  //         token.translation_status === "translation" &&
  //         token.language === "en"
  //     )
  //   : tokens;
  const words = mergeTokensToWords(tokens);

  const jsonPath_a = path.join(RAW_SONIOX_OUTPUT, `${transcriptionId}.json`);
  await fs.writeFile(jsonPath_a, JSON.stringify(data, null, 4), "utf-8");

  data.tokens = words;

  const jsonPath = path.join(DEST_FOLDER, `${transcriptionId}.json`);
  await fs.writeFile(jsonPath, JSON.stringify(data, null, 4), "utf-8");

  const SonioxPlainText = await convertToTextFormat(data);
  const textPath = path.join(
    SONIOX_PLAIN_TEXT_FOLDER,
    `${transcriptionId}.txt`,
  );
  await fs.writeFile(textPath, SonioxPlainText, "utf-8");

  const scribbleData = await convertToScribbleFormat(data);
  await saveScribbleFile(scribbleData, transcriptionId);

  console.log(
    `Saved transcript ${transcriptionId} (JSON + Scribble) in ${DEST_FOLDER}`,
  );
}

// async function fetchAndSaveTranscript(transcriptionId: string): Promise<void> {
//   const data = await fetchJSON(
//     `${SONIOX_API_BASE_URL}/transcriptions/${transcriptionId}/transcript`
//   );

//   const tokens: any[] = data.tokens || [];

//   // Save the full raw Soniox response for debugging/reference
//   const rawPath = path.join(RAW_SONIOX_OUTPUT, `${transcriptionId}.json`);
//   await fs.writeFile(rawPath, JSON.stringify(data, null, 4), "utf-8");

//   // Detect whether translated English tokens are present
//   const hasTranslation = tokens.some(
//     (token) => token.translation_status === "translation"
//   );

//   // If translation exists, keep only translated English tokens.
//   // Otherwise keep all original tokens (Spanish).
//   const plainTextTokens = hasTranslation
//     ? tokens.filter(
//         (token) =>
//           token.translation_status === "translation"
//       )
//     : tokens;

//   // Generate speaker-based plain text
//   const plainText = await convertToTextFormat({
//     tokens: plainTextTokens,
//   });

//   // Save plain text file
//   const textPath = path.join(
//     SONIOX_PLAIN_TEXT_FOLDER,
//     `${transcriptionId}.txt`
//   );
//   await fs.writeFile(textPath, plainText, "utf-8");

//   console.log(
//     `Saved plain text transcript ${transcriptionId} in ${SONIOX_PLAIN_TEXT_FOLDER}`
//   );
// }

// -------------------- GET TRANSCRIPTION INFO -------------------- //
async function getTranscriptionInfo(transcriptionId: string): Promise<any> {
  return fetchJSON(`${SONIOX_API_BASE_URL}/transcriptions/${transcriptionId}`);
}

// -------------------- DELETE -------------------- //
async function deleteTranscription(transcriptionId: string): Promise<void> {
  try {
    const res = await fetch(
      `${SONIOX_API_BASE_URL}/transcriptions/${transcriptionId}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${SONIOX_API_KEY}` },
      },
    );

    if (res.status === 204) {
      console.log(`Deleted transcription ${transcriptionId}`);
    } else {
      const text = await res.text();
      console.log(
        `Failed to delete transcription ${transcriptionId}: ${res.status} ${text}`,
      );
    }
  } catch (err) {
    console.error(`Error deleting transcription ${transcriptionId}:`, err);
  }
}

async function deleteFile(fileId: string): Promise<void> {
  try {
    const res = await fetch(`${SONIOX_API_BASE_URL}/files/${fileId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${SONIOX_API_KEY}` },
    });

    if (res.status === 204) {
      console.log(`Deleted file ${fileId}`);
    } else {
      const text = await res.text();
      console.log(`Failed to delete file ${fileId}: ${res.status} ${text}`);
    }
  } catch (err) {
    console.error(`Error deleting file ${fileId}:`, err);
  }
}

// -------------------- WEBHOOK HANDLER -------------------- //
app.post("/soniox-webhook", async (req: Request, res: Response) => {
  try {
    const data = req.body;
    const transcriptionId = data?.id;
    const status = data?.status;

    if (!transcriptionId) {
      return res.status(400).json({ error: "Missing transcription ID" });
    }

    console.log(
      `Webhook received for transcription ${transcriptionId} (status: ${status})`,
    );

    if (status === "completed") {
      const info = await getTranscriptionInfo(transcriptionId);
      const fileId = info?.file_id;

      await fetchAndSaveTranscript(transcriptionId);
     // await deleteTranscription(transcriptionId);

      if (fileId) await deleteFile(fileId);
    } else if (status === "error") {
      console.error(`Transcription ${transcriptionId} failed:`, data);
      //await deleteTranscription(transcriptionId);

  const details = await fetchJSON(
    `/transcriptions/${transcriptionId}`
  );

  console.error("SONIOX FAILURE DETAILS:");
  console.error(JSON.stringify(details, null, 2));
      return
    }

    return res.json({ success: true });
  } catch (err: any) {
    console.error("Error handling webhook:", err);
    return res.status(500).json({ error: err.message });
  }
});

// -------------------- START SERVER -------------------- //
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Soniox Webhook server running on http://localhost:${PORT}`);
});