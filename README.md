# Soniox Transcriber

A TypeScript-based speech-to-text application that integrates with the Soniox Speech-to-Text API to convert audio files into structured transcripts using asynchronous transcription, webhook callbacks, speaker diarization, and language identification.

The project demonstrates how to build an audio transcription workflow using Node.js, Express, and modern speech AI APIs.

## Overview

Soniox Transcriber accepts audio files, submits them to the Soniox API for asynchronous transcription, receives completion notifications through a webhook, and processes the returned transcript into readable and structured formats.

### Key Features

- Audio Upload: Supports audio file submission, including MP3, WAV, and M4A.
- Asynchronous Transcription: Uses the Soniox `stt-async-v5` transcription workflow.
- Webhook Integration: Receives transcription completion notifications through an Express webhook endpoint.
- Speaker Diarization: Identifies different speakers and organizes transcript segments accordingly.
- Language Identification: Supports language identification and configurable language hints.
- Context-Aware Transcription: Supports optional transcription context to improve recognition of domain-specific terminology.
- Transcript Processing: Converts transcription tokens into readable text and structured output.
- Multiple Output Formats: Generates JSON and TXT outputs.
- Custom Formatting: Includes an adapter for transforming transcript data into a structured Scribble-compatible format.

## Technology Stack

| Category | Technologies |
|---|---|
| Language | TypeScript, JavaScript |
| Runtime | Node.js |
| Backend | Express.js |
| Speech AI | Soniox Speech-to-Text API |
| Integration | REST APIs, Webhooks |
| Configuration | dotenv |
| Package Management | npm |

## Architecture

```mermaid
flowchart TD
    A[Audio File] --> B[Node.js Application]
    B --> C[Upload Audio to Soniox API]
    C --> D[Asynchronous Transcription]
    D --> E[Soniox Webhook Callback]
    E --> F[Fetch Transcription Results]
    F --> G[Process Transcript Tokens]
    G --> H[Speaker Diarization]
    H --> I[Format Transcript]
    I --> J[JSON Output]
    I --> K[TXT Output]
    I --> L[Scribble-Compatible Output]
```

## Transcription Workflow

1. The application accepts an audio file.
2. The audio file is uploaded to the Soniox API.
3. An asynchronous transcription request is created using `stt-async-v5`.
4. Optional configuration such as language hints, diarization, and transcription context is supplied.
5. Soniox processes the audio and sends a webhook notification when processing is complete.
6. The application retrieves the transcription result using the transcription ID.
7. Transcript tokens are processed and grouped into readable text.
8. Speaker information is used to organize the conversation.
9. The final transcript is formatted and saved in the configured output format.

## Project Setup

### Prerequisites

- Node.js
- npm
- Soniox API account
- Soniox API key

### 1. Clone the Repository

```bash
git clone https://github.com/rohitnanher123/SonioxTranscriber.git
cd SonioxTranscriber
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root.

```env
SONIOX_API_KEY=your_soniox_api_key
PORT=3000
SCRIBBLE_DEST_FOLDER=./output
```

Replace the placeholder with your actual Soniox API key.

Important: Never commit your `.env` file or expose API credentials in source code.

### 4. Build the Project

```bash
npm run build
```

Run this command if the build script is configured in `package.json`.

### 5. Start the Application

Use the start or development command configured in your `package.json`.

For local webhook testing, expose your local application through a secure tunnelling service such as ngrok and configure the resulting public webhook URL in your Soniox transcription workflow.

## Example Output

### Text Transcript

```text
Speaker 1: Hello, how are you today?

Speaker 2: I am doing well. Thank you.

Speaker 1: Let's get started.
```

### Structured JSON

The application can generate structured transcript data containing information such as:

- Recognized text
- Speaker identifiers
- Word-level information
- Transcript alternatives
- Timing and token information returned by the transcription API

The exact output depends on the selected formatter and available transcription response data.

## Concepts Demonstrated

- Integrating third-party AI APIs
- Asynchronous processing
- REST API communication
- Webhook-based event handling
- Speech-to-text processing
- Speaker diarization
- Language identification
- Token processing and transformation
- Environment-based configuration
- TypeScript application development

## Security Considerations

- Keep API keys in environment variables.
- Do not commit `.env` files or credentials.
- Validate incoming webhook requests before processing them.
- Validate transcription IDs and API responses.
- Use appropriate request timeouts and error handling.
- Avoid storing real patient audio, transcripts, or confidential information in the repository.
- Use synthetic or non-sensitive sample data for demonstrations.

## Current Scope and Limitations

This repository is an independent learning and proof-of-concept project demonstrating Soniox API integration and transcript processing.

It is not intended to represent a production-ready clinical documentation platform.

Production deployments would require additional controls, including webhook authentication, retry and recovery mechanisms, concurrency management, structured monitoring, automated testing, and appropriate data-retention policies.

## Future Improvements

- Add automated unit and integration tests.
- Implement robust webhook authentication.
- Add retry and failure-recovery mechanisms.
- Improve multilingual token processing.
- Add configurable concurrency limits for audio uploads.
- Introduce structured logging and monitoring.
- Add additional transcript output adapters.
- Improve configuration validation and error handling.

## Author

Rohit Nanher

Software Engineer | .NET Backend | Healthcare Technology | Speech AI | GenAI

- GitHub: https://github.com/rohitnanher123
- LinkedIn: https://www.linkedin.com/in/rohit-nanher/

---

Built as an independent project to explore speech AI integration, asynchronous transcription workflows, and structured audio transcript processing.
