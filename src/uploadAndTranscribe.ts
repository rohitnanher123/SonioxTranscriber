
import fs from "fs/promises";
import path from "path";
import dotenv from "dotenv";

dotenv.config({ override: true });

const SONIOX_API_KEY = process.env.SONIOX_API_KEY;
const SONIOX_API_BASE_URL =
  process.env.SONIOX_API_BASE_URL || "https://api.soniox.com/v1";

const SOURCE_FOLDER = process.env.SOURCE_FOLDER || "";
const WEBHOOK_URL = process.env.WEBHOOK_URL;
const SONIOX_MODEL = process.env.SONIOX_MODEL || "stt-async-v5";
const SONIOX_CONTEXT = process.env.SONIOX_CONTEXT;

if (!SONIOX_API_KEY) {
  throw new Error("SONIOX_API_KEY is missing in .env");
}

if (!SOURCE_FOLDER) {
  throw new Error("SOURCE_FOLDER is missing in .env");
}

if (!WEBHOOK_URL) {
  throw new Error("WEBHOOK_URL is missing in .env");
}

async function uploadFileToSoniox(filePath: string): Promise<string> {
  const fileBuffer = await fs.readFile(filePath);
  const fileName = path.basename(filePath);

  const formData = new FormData();

  const blob = new Blob([fileBuffer], {
    type: "application/octet-stream"
  });

  formData.append("file", blob, fileName);

  console.log(`Uploading: ${fileName}`);

  const response = await fetch(`${SONIOX_API_BASE_URL}/files`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SONIOX_API_KEY}`
    },
    body: formData
  });

  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(
      `Soniox upload failed (${response.status}): ${responseText}`
    );
  }

  const result = JSON.parse(responseText);

  if (!result.id) {
    throw new Error("Soniox upload response does not contain file ID");
  }

  console.log(`Uploaded successfully. File ID: ${result.id}`);

  return result.id;
}

async function createTranscription(fileId: string): Promise<string> {
  const payload: Record<string, any> = {
    file_id: fileId,
    model: SONIOX_MODEL,
    language_hints: ["en", "es"],
    enable_language_identification: true,
    enable_speaker_diarization: true,
    webhook_url: WEBHOOK_URL
  };

  if (SONIOX_CONTEXT) {
    try {
      payload.context = JSON.parse(SONIOX_CONTEXT);
    } catch {
      throw new Error("SONIOX_CONTEXT contains invalid JSON");
    }
  }

  console.log("Creating transcription with payload:");
  console.log(JSON.stringify(payload, null, 2));

  const response = await fetch(
    `${SONIOX_API_BASE_URL}/transcriptions`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${SONIOX_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    }
  );

  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(
      `Soniox transcription creation failed (${response.status}): ${responseText}`
    );
  }

  const result = JSON.parse(responseText);

  if (!result.id) {
    throw new Error("Transcription response does not contain ID");
  }

  console.log(`Transcription submitted successfully. ID: ${result.id}`);

  return result.id;
}

async function processAudioFile(filePath: string): Promise<void> {
  const fileName = path.basename(filePath);

  try {
    console.log(`\nProcessing: ${fileName}`);

    const fileId = await uploadFileToSoniox(filePath);

    const transcriptionId = await createTranscription(fileId);

    console.log(`Completed submission: ${fileName}`);
    console.log(`File ID: ${fileId}`);
    console.log(`Transcription ID: ${transcriptionId}`);

  } catch (error) {
    console.error(`Error processing ${fileName}:`, error);
  }
}

async function processAudioFiles(): Promise<void> {
  console.log("====================================");
  console.log("SONIOX TRANSCRIBER STARTED");
  console.log("====================================");

  console.log(`Source folder: ${SOURCE_FOLDER}`);
  console.log(`Model: ${SONIOX_MODEL}`);

  const files = await fs.readdir(SOURCE_FOLDER);

  const audioFiles = files.filter(file =>
    /\.(mp3|wav|m4a)$/i.test(file)
  );

  if (audioFiles.length === 0) {
    console.log("No audio files found.");
    return;
  }

  console.log(`Found ${audioFiles.length} audio files.`);

  await Promise.all(
    audioFiles.map(file =>
      processAudioFile(path.join(SOURCE_FOLDER, file))
    )
  );

  console.log("\nAll audio files submitted.");
}

processAudioFiles().catch(error => {
  console.error("Application failed:", error);
  process.exitCode = 1;
});
